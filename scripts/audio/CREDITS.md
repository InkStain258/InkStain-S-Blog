# InkStain 中国乐器 UI 音效来源与许可

本音效包只使用真实中国乐器录音。下表列出所有实际进入成品的原始录音；不包含试听后剔除的素材。

## 原始录音

| 成品中的用途 | 原始录音 | 作者 | 来源 | 许可 |
| --- | --- | --- | --- | --- |
| 古筝 A3 单音，以及据此变速定音的 D4 / E4 / A4 / D5 | `GUZHENG - instrument- Single Note - Sound` | nanliu_music | [Freesound 847157](https://freesound.org/people/nanliu_music/sounds/847157/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| 古筝 F#4、`ui-page` 的苏州传统古筝扫弦 | `chinese_music_guzheng02.wav` | mmiron | [Freesound 546978](https://freesound.org/people/mmiron/sounds/546978/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 琵琶 D4 / D5 / F#5 单音及上行、下行两音句 | `chinese_music_pipa_voice.wav` | mmiron | [Freesound 546977](https://freesound.org/people/mmiron/sounds/546977/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 二胡 C5 短句 | `Erhu sample` | irzirgpznj | [Freesound 477169](https://freesound.org/people/irzirgpznj/sounds/477169/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| 笛子 B4 气声与 A5 尾音 | `DiZi Chinese Flute Sample 2.aif` | Gorgoroth6669 | [Freesound 108242](https://freesound.org/people/Gorgoroth6669/sounds/108242/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ui-success` 的低电平锣底 | `Gong.wav` | airtaxi | [Freesound 76886](https://freesound.org/people/airtaxi/sounds/76886/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

## 修改说明

- 所有素材都从对应录音中截取短乐句或单音；`scripts/audio/instruments/*.flac` 保存了用于重建的无损片段。
- 琵琶录音通过变速整体移调并校正到 D 宫女调；古筝 CC0 单音仅用于补充 D 大调五声音阶中的同源单音。
- 只做裁切、变速定音、轻度高通/低通、噪声门、包络、层叠与轻量共享厅堂空间；没有使用振荡器、噪声合成、MIDI 渲染、物理建模或自动生成旋律。
- 未使用任何 BY-NC 素材；试听过的 `Pipa-A4.wav` 未进入仓库成品。

## 署名

若单独分发本音效包或其衍生音效，请保留以上作者、来源链接与许可信息，尤其是 mmiron 的两段 CC BY 4.0 苏州传统音乐录音，并根据许可标明已做截取、移调与混音处理。
