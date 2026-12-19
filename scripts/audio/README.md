# InkStain Chinese Instrument UI Sound Pack

生成入口：

```powershell
E:/Environment/Python3.12/python.exe scripts/audio/generate_ui_sounds.py
```

## 设计

- 全部声源来自真实中国乐器录音：古筝、琵琶、二胡、笛子、锣；不使用振荡器、合成噪声、MIDI 渲染或虚拟乐器。
- 在 D 大调五声音阶（D–E–F#–A–B）内组织短句；error 用二胡 C5 的短弓轻叹作柔和转折。
- 处理仅限裁切、变速定音、轻微均衡/噪声门、包络与统一轻量厅堂空间。
- WAV 源为 48 kHz / 24-bit stereo；Web MP3 为 48 kHz stereo 192 kbps。
- 频谱验证图：`scripts/audio/analysis/ui-sound-spectrogram.png`；素材来源与许可见 `scripts/audio/CREDITS.md`。

## 成品指标

| 文件 | 时长 | 峰值 | 感知响度 | 乐器与短句 |
| --- | ---: | ---: | ---: | --- |
| ui-hover.mp3 | 0.360 s | -6.00 dBFS | RMS -23.90 dBFS | 古筝 E4 单音轻拨，保留自然衰减 |
| ui-tap.mp3 | 0.420 s | -4.20 dBFS | -20.30 LUFS | 琵琶 D5 短拨，以极轻古筝 A3 托底 |
| ui-toggle.mp3 | 0.640 s | -4.20 dBFS | -21.09 LUFS | 古筝 A3→D4 上行两拨，琵琶 A4 轻声回应 |
| ui-open.mp3 | 0.880 s | -2.50 dBFS | -22.52 LUFS | 琵琶 D5→F#5 上行，古筝 A3 承托，笛子 B4 气声铺尾 |
| ui-close.mp3 | 0.800 s | -3.20 dBFS | -19.99 LUFS | 琵琶 F#5→D5 下行，与 open 构成镜像，古筝 A3 轻收 |
| ui-page.mp3 | 1.040 s | -3.20 dBFS | -18.55 LUFS | 苏州传统录音中的古筝自然扫弦，古筝 A3 轻托 |
| ui-error.mp3 | 0.840 s | -9.80 dBFS | -18.65 LUFS | 二胡 C5 短弓轻叹，叠琵琶 A4 与古筝 A3，柔和提示而非电子警报 |
| ui-success.mp3 | 1.360 s | -2.50 dBFS | -21.17 LUFS | 古筝 D–F#–A–D 上行琶音，琵琶 F#5 点亮，笛子 A5 与轻锣收束 |

## 说明

`ui-hover` 短于 0.4 秒，表中响度为片段 RMS，仅用于相对校验；其余条目为整段 integrated LUFS。

所有声音都以真实乐器录音为声源，混响与滤波只用于统一空间和收敛边缘，不生成任何电子音色。

## 重建素材

仓库已包含精简后的无损乐器片段 `scripts/audio/instruments/*.flac`，离线即可重建。若需从 Freesound 重新抓取并裁片，先运行 `prepare_sources.py`；下载缓存位于 `scripts/audio/raw/`，不需要提交。
