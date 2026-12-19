"""Prepare compact, lossless excerpts of the Chinese instrument recordings.

The Freesound previews are downloaded to ``scripts/audio/raw`` and are only
used as a cache. The committed outputs under ``scripts/audio/instruments``
contain the exact recorded passages needed by ``generate_ui_sounds.py``.

Run:
  E:/Environment/Python3.12/python.exe scripts/audio/prepare_sources.py
"""

from __future__ import annotations

from pathlib import Path
from urllib.request import Request, urlopen

import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT / 'scripts' / 'audio' / 'raw'
OUT_DIR = ROOT / 'scripts' / 'audio' / 'instruments'

SOURCES = {
	'847157': (
		'fs_847157_GUZHENG-instrument-Single-Note-Sound.mp3',
		'https://cdn.freesound.org/previews/847/847157_18537710-hq.mp3',
	),
	'546978': (
		'fs_546978_chinese_music_guzheng02-wav.mp3',
		'https://cdn.freesound.org/previews/546/546978_1565498-hq.mp3',
	),
	'546977': (
		'fs_546977_chinese_music_pipa_voice-wav.mp3',
		'https://cdn.freesound.org/previews/546/546977_1565498-hq.mp3',
	),
	'477169': (
		'fs_477169_Erhu-sample.mp3',
		'https://cdn.freesound.org/previews/477/477169_10194539-hq.mp3',
	),
	'108242': (
		'fs_108242_DiZi-Chinese-Flute-Sample-2.mp3',
		'https://cdn.freesound.org/previews/108/108242_1169296-hq.mp3',
	),
	'76886': (
		'fs_76886_Gong-wav.mp3',
		'https://cdn.freesound.org/previews/76/76886_1051883-hq.mp3',
	),
}

# (output stem, Freesound id, start seconds, end seconds)
CLIPS = [
	('guzheng-a3', '847157', 0.02, 1.95),
	('guzheng-fs4', '546978', 1.34, 1.94),
	('guzheng-gliss', '546978', 1.91, 3.08),
	('pipa-d5', '546977', 0.74, 1.62),
	('pipa-fs5', '546977', 10.97, 11.64),
	('pipa-a4', '546977', 3.05, 3.99),
	('pipa-rise', '546977', 1.68, 2.42),
	('pipa-fall', '546977', 4.01, 5.04),
	('erhu-c5', '477169', 0.00, 1.06),
	('dizi-b4', '108242', 0.49, 1.95),
	('dizi-a5', '108242', 12.78, 14.28),
	('gong', '76886', 0.92, 3.25),
]


def ensure_raw() -> None:
	RAW_DIR.mkdir(parents=True, exist_ok=True)
	for filename, url in SOURCES.values():
		target = RAW_DIR / filename
		if target.exists() and target.stat().st_size > 1024:
			continue
		print(f'downloading {filename}')
		request = Request(url, headers={'User-Agent': 'InkStain sound-pack builder'})
		with urlopen(request, timeout=120) as response, target.open('wb') as output:
			output.write(response.read())


def main() -> None:
	ensure_raw()
	OUT_DIR.mkdir(parents=True, exist_ok=True)
	cache: dict[str, tuple[object, int]] = {}
	for name, source_id, start, end in CLIPS:
		if source_id not in cache:
			filename, _ = SOURCES[source_id]
			audio, sample_rate = sf.read(RAW_DIR / filename, always_2d=True)
			cache[source_id] = (audio, sample_rate)
		audio, sample_rate = cache[source_id]
		first = max(0, int(round(start * sample_rate)))
		last = min(len(audio), int(round(end * sample_rate)))
		excerpt = audio[first:last]
		target = OUT_DIR / f'{name}.flac'
		sf.write(target, excerpt, sample_rate, format='FLAC', subtype='PCM_24')
		print(
			f'{target.relative_to(ROOT)}  {len(excerpt) / sample_rate:.3f}s  '
			f'{sample_rate}Hz  {excerpt.shape[1]}ch'
		)


if __name__ == '__main__':
	main()
