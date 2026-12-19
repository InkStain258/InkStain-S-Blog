"""Generate the InkStain Chinese-instrument UI sound set.

Run:
  E:/Environment/Python3.12/python.exe scripts/audio/generate_ui_sounds.py

All audible layers are cut from real recordings of guzheng, pipa, erhu, dizi
and Chinese gong. No oscillator, synthetic noise, MIDI renderer or virtual
instrument is used. Editing is limited to trimming, tuning by varispeed,
gentle EQ/noise-gate cleanup, envelopes and a light shared room ambience.
"""

from __future__ import annotations

import json
import math
import subprocess
from fractions import Fraction
from pathlib import Path

import matplotlib
import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from pedalboard import HighpassFilter, LowpassFilter, NoiseGate, Pedalboard, Reverb
from scipy.signal import resample_poly

matplotlib.use('Agg')
import matplotlib.pyplot as plt  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
INSTRUMENT_DIR = ROOT / 'scripts' / 'audio' / 'instruments'
SOURCE_DIR = ROOT / 'scripts' / 'audio' / 'source'
OUT_DIR = ROOT / 'public' / 'sounds'
ANALYSIS_DIR = ROOT / 'scripts' / 'audio' / 'analysis'

SR = 48000

# Measured pitches of the source recordings. Varispeed changes pitch and
# duration together, matching the shorter natural decay of higher strings.
GUZHENG_A3_HZ = 219.4
PIPA_TO_D_RATIO = 1.2287
DIZI_B4_RATIO = 493.883 / 505.0
DIZI_A5_RATIO = 880.0 / 890.0

NOTE_HZ = {
	'D4': 293.66,
	'E4': 329.63,
	'Fs4': 369.99,
	'A4': 440.0,
	'D5': 587.33,
}


def db(value: float) -> float:
	return 10.0 ** (value / 20.0)


def to_stereo(audio: np.ndarray) -> np.ndarray:
	audio = audio.T.astype(np.float64, copy=False)
	if audio.shape[0] == 1:
		return np.repeat(audio, 2, axis=0)
	if audio.shape[0] > 2:
		mono = audio[:2].mean(axis=0)
		return np.stack((mono, mono))
	return audio


def normalize_peak(audio: np.ndarray, target_db: float = 0.0) -> np.ndarray:
	peak = float(np.max(np.abs(audio)))
	return audio * (db(target_db) / max(peak, 1e-12))


def resample_audio(audio: np.ndarray, source_rate: int, target_rate: int = SR) -> np.ndarray:
	if source_rate == target_rate:
		return audio
	divisor = math.gcd(source_rate, target_rate)
	return resample_poly(
		audio,
		target_rate // divisor,
		source_rate // divisor,
		axis=1,
	)


def varispeed(audio: np.ndarray, ratio: float) -> np.ndarray:
	fraction = Fraction(ratio).limit_denominator(4000)
	return resample_poly(audio, fraction.denominator, fraction.numerator, axis=1)


def trim_attack(audio: np.ndarray, threshold_db: float = -40.0, pre_ms: float = 8.0) -> np.ndarray:
	level = np.abs(audio).max(axis=0)
	window = max(1, int(SR * 0.006))
	envelope = np.convolve(level, np.ones(window) / window, mode='same')
	threshold = float(envelope.max()) * db(threshold_db)
	hits = np.flatnonzero(envelope >= threshold)
	if not len(hits):
		return audio
	start = max(0, int(hits[0]) - int(SR * pre_ms / 1000))
	return audio[:, start:]


def fade_edges(audio: np.ndarray, fade_in_ms: float, fade_out_ms: float) -> np.ndarray:
	out = audio.copy()
	frames = out.shape[1]
	fade_in = min(frames, int(SR * fade_in_ms / 1000))
	fade_out = min(frames, int(SR * fade_out_ms / 1000))
	if fade_in > 1:
		curve = 0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, fade_in))
		out[:, :fade_in] *= curve
	if fade_out > 1:
		curve = 0.5 + 0.5 * np.cos(np.linspace(0.0, math.pi, fade_out))
		out[:, -fade_out:] *= curve
	return out


def prepare_instrument(
	name: str,
	*,
	duration: float,
	speed: float = 1.0,
	highpass_hz: float = 80.0,
	lowpass_hz: float = 12000.0,
	gate_db: float | None = -43.0,
	gate_ratio: float = 8.0,
	trim_db: float | None = -40.0,
	pre_ms: float = 8.0,
	fade_in_ms: float = 2.0,
	fade_out_ms: float = 220.0,
) -> np.ndarray:
	audio, source_rate = sf.read(INSTRUMENT_DIR / f'{name}.flac', always_2d=True)
	audio = resample_audio(to_stereo(audio), source_rate)
	if trim_db is not None:
		audio = trim_attack(audio, trim_db, pre_ms)
	if speed != 1.0:
		audio = varispeed(audio, speed)
	target = int(round(duration * SR))
	if audio.shape[1] < target:
		audio = np.pad(audio, ((0, 0), (0, target - audio.shape[1])))
	else:
		audio = audio[:, :target]
	audio = normalize_peak(audio)

	board: list[object] = []
	if highpass_hz:
		board.append(HighpassFilter(cutoff_frequency_hz=highpass_hz))
	if lowpass_hz:
		board.append(LowpassFilter(cutoff_frequency_hz=lowpass_hz))
	if gate_db is not None:
		board.append(
			NoiseGate(
				threshold_db=gate_db,
				ratio=gate_ratio,
				attack_ms=2.0,
				release_ms=120.0,
			)
		)
	if board:
		audio = Pedalboard(board)(audio, SR)

	audio = normalize_peak(audio)
	return fade_edges(audio, fade_in_ms, fade_out_ms)


def guzheng_from_a3(note: str, **kwargs: object) -> np.ndarray:
	speed = NOTE_HZ[note] / GUZHENG_A3_HZ
	return prepare_instrument('guzheng-a3', speed=speed, **kwargs)


def pipa(name: str, **kwargs: object) -> np.ndarray:
	return prepare_instrument(name, speed=PIPA_TO_D_RATIO, **kwargs)


def place(mix: np.ndarray, audio: np.ndarray, at_seconds: float, gain_db: float) -> None:
	start = int(round(at_seconds * SR))
	if start >= mix.shape[1]:
		return
	count = min(audio.shape[1], mix.shape[1] - start)
	mix[:, start : start + count] += audio[:, :count] * db(gain_db)


def finish(
	duration: float,
	layers: list[tuple[np.ndarray, float, float]],
	*,
	peak_db: float,
	reverb_wet: float = 0.06,
	room_size: float = 0.32,
	damping: float = 0.58,
	fade_in_ms: float = 2.5,
	fade_out_ms: float = 260.0,
) -> np.ndarray:
	mix = np.zeros((2, int(round(duration * SR))), dtype=np.float64)
	for audio, at_seconds, gain_db in layers:
		place(mix, audio, at_seconds, gain_db)
	if reverb_wet > 0:
		mix = Pedalboard(
			[
				Reverb(
					room_size=room_size,
					damping=damping,
					wet_level=reverb_wet,
					dry_level=1.0,
					width=0.66,
				)
			]
		)(mix, SR)
	mix = mix[:, : int(round(duration * SR))]
	mix = fade_edges(mix, fade_in_ms, fade_out_ms)
	return normalize_peak(mix, peak_db)


def build_pack() -> list[dict]:
	pack: list[dict] = []

	# Hover: one clean, soft guzheng E4 pluck, transposed from the CC0 A3 note.
	hover = finish(
		0.36,
		[
			(
				guzheng_from_a3(
					'E4',
					duration=0.40,
					highpass_hz=170,
					lowpass_hz=8000,
					gate_db=None,
					trim_db=-48,
					pre_ms=4,
					fade_in_ms=3,
					fade_out_ms=280,
				),
				0.0,
				0.0,
			)
		],
		peak_db=-6.0,
		reverb_wet=0.035,
		room_size=0.27,
		damping=0.64,
		fade_in_ms=3,
		fade_out_ms=250,
	)
	pack.append(
		{
			'name': 'ui-hover',
			'audio': hover,
			'duration': 0.36,
			'peak_db': -6.0,
			'instruments': ['古筝'],
			'composition': '古筝 E4 单音轻拨，保留自然衰减',
		}
	)

	# Tap: a crisp pipa D5 pluck with a faint guzheng A3 body.
	tap = finish(
		0.42,
		[
			(
				pipa(
					'pipa-d5',
					duration=0.42,
					highpass_hz=120,
					lowpass_hz=12500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=1.5,
					fade_out_ms=310,
				),
				0.0,
				0.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=0.40,
					highpass_hz=70,
					lowpass_hz=10000,
					gate_db=-44,
					trim_db=-38,
					pre_ms=4,
					fade_in_ms=1.5,
					fade_out_ms=300,
				),
				0.004,
				-12.0,
			),
		],
		peak_db=-4.2,
		reverb_wet=0.04,
		room_size=0.28,
		damping=0.62,
		fade_in_ms=1.5,
		fade_out_ms=300,
	)
	pack.append(
		{
			'name': 'ui-tap',
			'audio': tap,
			'duration': 0.42,
			'peak_db': -4.2,
			'instruments': ['琵琶', '古筝'],
			'composition': '琵琶 D5 短拨，以极轻古筝 A3 托底',
		}
	)

	# Toggle: clean guzheng A3 -> D4, with a barely audible pipa A4 answer.
	toggle = finish(
		0.64,
		[
			(
				prepare_instrument(
					'guzheng-a3',
					duration=0.60,
					highpass_hz=100,
					lowpass_hz=11500,
					gate_db=None,
					trim_db=-48,
					pre_ms=4,
					fade_in_ms=1.5,
					fade_out_ms=350,
				),
				0.0,
				0.0,
			),
			(
				guzheng_from_a3(
					'D4',
					duration=0.56,
					highpass_hz=110,
					lowpass_hz=11500,
					gate_db=None,
					trim_db=-48,
					pre_ms=4,
					fade_in_ms=1.5,
					fade_out_ms=340,
				),
				0.105,
				-1.5,
			),
			(
				pipa(
					'pipa-a4',
					duration=0.48,
					highpass_hz=190,
					lowpass_hz=10500,
					gate_db=-44,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=1.5,
					fade_out_ms=300,
				),
				0.205,
				-10.5,
			),
		],
		peak_db=-4.2,
		reverb_wet=0.06,
		room_size=0.30,
		damping=0.58,
		fade_in_ms=2.0,
		fade_out_ms=340,
	)
	pack.append(
		{
			'name': 'ui-toggle',
			'audio': toggle,
			'duration': 0.64,
			'peak_db': -4.2,
			'instruments': ['古筝', '琵琶'],
			'composition': '古筝 A3→D4 上行两拨，琵琶 A4 轻声回应',
		}
	)

	# Open: pipa D5 -> F#5 rising reply, grounded by guzheng and a dizi breath.
	open_sound = finish(
		0.88,
		[
			(
				pipa(
					'pipa-rise',
					duration=0.82,
					highpass_hz=130,
					lowpass_hz=12500,
					gate_db=-42,
					trim_db=-37,
					pre_ms=6,
					fade_in_ms=1.5,
					fade_out_ms=330,
				),
				0.0,
				0.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=0.86,
					highpass_hz=70,
					lowpass_hz=11000,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=520,
				),
				0.0,
				-8.5,
			),
			(
				prepare_instrument(
					'dizi-b4',
					duration=0.62,
					speed=DIZI_B4_RATIO,
					highpass_hz=220,
					lowpass_hz=8000,
					gate_db=-44,
					gate_ratio=6,
					trim_db=-48,
					pre_ms=18,
					fade_in_ms=28,
					fade_out_ms=400,
				),
				0.23,
				-14.5,
			),
		],
		peak_db=-2.5,
		reverb_wet=0.07,
		room_size=0.34,
		damping=0.56,
		fade_in_ms=2.0,
		fade_out_ms=380,
	)
	pack.append(
		{
			'name': 'ui-open',
			'audio': open_sound,
			'duration': 0.88,
			'peak_db': -2.5,
			'instruments': ['琵琶', '古筝', '笛子'],
			'composition': '琵琶 D5→F#5 上行，古筝 A3 承托，笛子 B4 气声铺尾',
		}
	)

	# Close: the mirrored pipa F#5 -> D5 figure with a low guzheng anchor.
	close_sound = finish(
		0.80,
		[
			(
				pipa(
					'pipa-fall',
					duration=0.78,
					highpass_hz=130,
					lowpass_hz=11500,
					gate_db=-42,
					trim_db=-37,
					pre_ms=6,
					fade_in_ms=1.5,
					fade_out_ms=330,
				),
				0.0,
				0.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=0.76,
					highpass_hz=70,
					lowpass_hz=10500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=480,
				),
				0.025,
				-10.0,
			),
		],
		peak_db=-3.2,
		reverb_wet=0.06,
		room_size=0.31,
		damping=0.60,
		fade_in_ms=2.0,
		fade_out_ms=340,
	)
	pack.append(
		{
			'name': 'ui-close',
			'audio': close_sound,
			'duration': 0.80,
			'peak_db': -3.2,
			'instruments': ['琵琶', '古筝'],
			'composition': '琵琶 F#5→D5 下行，与 open 构成镜像，古筝 A3 轻收',
		}
	)

	# Page: an actual solo guzheng glissando from the Suzhou recording.
	page = finish(
		1.04,
		[
			(
				prepare_instrument(
					'guzheng-gliss',
					duration=1.02,
					highpass_hz=140,
					lowpass_hz=12500,
					gate_db=-39,
					trim_db=None,
					pre_ms=12,
					fade_in_ms=10,
					fade_out_ms=380,
				),
				0.0,
				0.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=1.0,
					highpass_hz=70,
					lowpass_hz=10000,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=650,
				),
				0.0,
				-11.0,
			),
		],
		peak_db=-3.2,
		reverb_wet=0.07,
		room_size=0.36,
		damping=0.56,
		fade_in_ms=8,
		fade_out_ms=380,
	)
	pack.append(
		{
			'name': 'ui-page',
			'audio': page,
			'duration': 1.04,
			'peak_db': -3.2,
			'instruments': ['古筝'],
			'composition': '苏州传统录音中的古筝自然扫弦，古筝 A3 轻托',
		}
	)

	# Error: an erhu C5 sigh over pipa A4 and guzheng A3, avoiding a harsh buzzer.
	error = finish(
		0.84,
		[
			(
				prepare_instrument(
					'erhu-c5',
					duration=0.80,
					highpass_hz=160,
					lowpass_hz=7200,
					gate_db=-45,
					gate_ratio=6,
					trim_db=-40,
					pre_ms=12,
					fade_in_ms=4,
					fade_out_ms=330,
				),
				0.0,
				0.0,
			),
			(
				pipa(
					'pipa-a4',
					duration=0.74,
					highpass_hz=160,
					lowpass_hz=9500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=6,
					fade_in_ms=2,
					fade_out_ms=420,
				),
				0.0,
				-7.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=0.82,
					highpass_hz=70,
					lowpass_hz=9500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=600,
				),
				0.0,
				-10.0,
			),
		],
		peak_db=-9.8,
		reverb_wet=0.075,
		room_size=0.35,
		damping=0.64,
		fade_in_ms=4,
		fade_out_ms=340,
	)
	pack.append(
		{
			'name': 'ui-error',
			'audio': error,
			'duration': 0.84,
			'peak_db': -9.8,
			'instruments': ['二胡', '琵琶', '古筝'],
			'composition': '二胡 C5 短弓轻叹，叠琵琶 A4 与古筝 A3，柔和提示而非电子警报',
		}
	)

	# Success: a restrained D-major pentatonic chamber flourish.
	success = finish(
		1.36,
		[
			(
				prepare_instrument(
					'gong',
					duration=1.25,
					highpass_hz=70,
					lowpass_hz=6500,
					gate_db=-40,
					gate_ratio=5,
					trim_db=-38,
					pre_ms=10,
					fade_in_ms=3,
					fade_out_ms=650,
				),
				0.0,
				-16.0,
			),
			(
				prepare_instrument(
					'guzheng-a3',
					duration=1.30,
					highpass_hz=65,
					lowpass_hz=11000,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=750,
				),
				0.0,
				-6.5,
			),
			(
				guzheng_from_a3(
					'D4',
					duration=1.04,
					highpass_hz=80,
					lowpass_hz=12000,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=2,
					fade_out_ms=600,
				),
				0.0,
				0.0,
			),
			(
				prepare_instrument(
					'guzheng-fs4',
					duration=0.70,
					highpass_hz=150,
					lowpass_hz=12000,
					gate_db=-42,
					trim_db=-39,
					pre_ms=6,
					fade_in_ms=1.5,
					fade_out_ms=430,
				),
				0.085,
				-2.5,
			),
			(
				guzheng_from_a3(
					'A4',
					duration=0.88,
					highpass_hz=120,
					lowpass_hz=12500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=1.5,
					fade_out_ms=560,
				),
				0.175,
				-2.5,
			),
			(
				guzheng_from_a3(
					'D5',
					duration=0.66,
					highpass_hz=120,
					lowpass_hz=12500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=1.5,
					fade_out_ms=400,
				),
				0.265,
				0.0,
			),
			(
				pipa(
					'pipa-fs5',
					duration=0.55,
					highpass_hz=180,
					lowpass_hz=12500,
					gate_db=-43,
					trim_db=-38,
					pre_ms=5,
					fade_in_ms=1.5,
					fade_out_ms=300,
				),
				0.335,
				-5.5,
			),
			(
				prepare_instrument(
					'dizi-a5',
					duration=0.82,
					speed=DIZI_A5_RATIO,
					highpass_hz=260,
					lowpass_hz=8200,
					gate_db=-44,
					gate_ratio=6,
					trim_db=-48,
					pre_ms=18,
					fade_in_ms=38,
					fade_out_ms=480,
				),
				0.43,
				-15.0,
			),
		],
		peak_db=-2.5,
		reverb_wet=0.09,
		room_size=0.39,
		damping=0.54,
		fade_in_ms=2.5,
		fade_out_ms=520,
	)
	pack.append(
		{
			'name': 'ui-success',
			'audio': success,
			'duration': 1.36,
			'peak_db': -2.5,
			'instruments': ['古筝', '琵琶', '笛子', '锣'],
			'composition': '古筝 D–F#–A–D 上行琶音，琵琶 F#5 点亮，笛子 A5 与轻锣收束',
		}
	)

	return pack


def write_source(name: str, audio: np.ndarray) -> Path:
	path = SOURCE_DIR / f'{name}.wav'
	sf.write(path, audio.T, SR, format='WAV', subtype='PCM_24')
	return path


def write_spectrogram(pack: list[dict]) -> None:
	fig, axes = plt.subplots(2, 4, figsize=(15, 6.5), constrained_layout=True)
	for index, item in enumerate(pack):
		audio, sample_rate = sf.read(item['path'], always_2d=True)
		mono = audio.mean(axis=1)
		ax = axes[index // 4][index % 4]
		ax.specgram(mono, NFFT=1024, Fs=sample_rate, noverlap=768, cmap='magma', vmin=-105)
		ax.set_yscale('symlog', linthresh=180)
		ax.set_ylim(50, 18000)
		ax.set_title(item['name'], fontsize=10)
		ax.set_xlabel('seconds')
		ax.set_ylabel('Hz')
	fig.savefig(ANALYSIS_DIR / 'ui-sound-spectrogram.png', dpi=105)
	plt.close(fig)


def analyze(audio: np.ndarray, duration: float) -> tuple[float, float | None, float]:
	mono = audio.mean(axis=0)
	peak_db = 20 * math.log10(max(1e-12, float(np.max(np.abs(audio)))))
	rms_db = 20 * math.log10(max(1e-12, float(np.sqrt(np.mean(mono**2)))))
	if duration >= 0.4:
		try:
			lufs = float(pyln.Meter(SR).integrated_loudness(mono))
		except ValueError:
			lufs = None
	else:
		lufs = None
	return peak_db, lufs, rms_db


def main() -> None:
	SOURCE_DIR.mkdir(parents=True, exist_ok=True)
	OUT_DIR.mkdir(parents=True, exist_ok=True)
	ANALYSIS_DIR.mkdir(parents=True, exist_ok=True)

	pack = build_pack()
	for item in pack:
		item['path'] = write_source(item['name'], item['audio'])

	manifest_sounds: dict[str, dict] = {}
	report_lines = [
		'# InkStain Chinese Instrument UI Sound Pack',
		'',
		'生成入口：',
		'',
		'```powershell',
		'E:/Environment/Python3.12/python.exe scripts/audio/generate_ui_sounds.py',
		'```',
		'',
		'## 设计',
		'',
		'- 全部声源来自真实中国乐器录音：古筝、琵琶、二胡、笛子、锣；不使用振荡器、合成噪声、MIDI 渲染或虚拟乐器。',
		'- 在 D 大调五声音阶（D–E–F#–A–B）内组织短句；error 用二胡 C5 的短弓轻叹作柔和转折。',
		'- 处理仅限裁切、变速定音、轻微均衡/噪声门、包络与统一轻量厅堂空间。',
		'- WAV 源为 48 kHz / 24-bit stereo；Web MP3 为 48 kHz stereo 192 kbps。',
		'- 频谱验证图：`scripts/audio/analysis/ui-sound-spectrogram.png`；素材来源与许可见 `scripts/audio/CREDITS.md`。',
		'',
		'## 成品指标',
		'',
		'| 文件 | 时长 | 峰值 | 感知响度 | 乐器与短句 |',
		'| --- | ---: | ---: | ---: | --- |',
	]

	for item in pack:
		name = item['name']
		wav = item['path']
		mp3 = OUT_DIR / f'{name}.mp3'
		subprocess.run(
			[
				'ffmpeg',
				'-hide_banner',
				'-loglevel',
				'error',
				'-y',
				'-i',
				str(wav),
				'-codec:a',
				'libmp3lame',
				'-b:a',
				'192k',
				'-ar',
				'48000',
				'-ac',
				'2',
				str(mp3),
			],
			check=True,
		)
		audio, sample_rate = sf.read(wav, always_2d=True)
		playback = audio.T
		actual_duration = audio.shape[0] / sample_rate
		peak_db, lufs, rms_db = analyze(playback, actual_duration)
		manifest_sounds[name] = {
			'src': f'/sounds/{name}.mp3',
			'duration': round(actual_duration, 3),
			'enabled': True,
			'peakDb': round(peak_db, 2),
			'loudnessLufs': None if lufs is None else round(lufs, 2),
			'rmsDb': None if lufs is not None else round(rms_db, 2),
			'bitrateKbps': 192,
			'instruments': item['instruments'],
			'composition': item['composition'],
		}
		lufs_text = f'RMS {rms_db:.2f} dBFS' if lufs is None else f'{lufs:.2f} LUFS'
		report_lines.append(
			f'| {name}.mp3 | {actual_duration:.3f} s | {peak_db:.2f} dBFS | {lufs_text} | {item["composition"]} |'
		)
		print(
			f'{name}\t{actual_duration:.3f}s\t{peak_db:.2f} dBFS\t{lufs_text}\t'
			f'{" | ".join(item["instruments"])}'
		)

	write_spectrogram(pack)

	manifest = {
		'version': 3,
		'format': 'mp3',
		'sampleRate': 48000,
		'bitrateKbps': 192,
		'generator': 'scripts/audio/generate_ui_sounds.py',
		'license': 'mixed CC0-1.0 / CC-BY-4.0, see scripts/audio/CREDITS.md',
		'palette': ['古筝', '琵琶', '二胡', '笛子', '锣'],
		'key': 'D major pentatonic / erhu C5 for error',
		'sounds': manifest_sounds,
	}
	(OUT_DIR / 'manifest.json').write_text(
		json.dumps(manifest, indent=2, ensure_ascii=False) + '\n',
		encoding='utf-8',
	)

	readme = '\n'.join(
		report_lines
		+ [
			'',
			'## 说明',
			'',
			'`ui-hover` 短于 0.4 秒，表中响度为片段 RMS，仅用于相对校验；其余条目为整段 integrated LUFS。',
			'',
			'所有声音都以真实乐器录音为声源，混响与滤波只用于统一空间和收敛边缘，不生成任何电子音色。',
			'',
			'## 重建素材',
			'',
			'仓库已包含精简后的无损乐器片段 `scripts/audio/instruments/*.flac`，离线即可重建。若需从 Freesound 重新抓取并裁片，先运行 `prepare_sources.py`；下载缓存位于 `scripts/audio/raw/`，不需要提交。',
		]
	)
	(ROOT / 'scripts' / 'audio' / 'README.md').write_text(readme + '\n', encoding='utf-8')


if __name__ == '__main__':
	main()
