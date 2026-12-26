# CLIAMP Web

**English** · [简体中文](#简体中文)

CLIAMP Web is a browser music player inspired by [Cliamp](https://cliamp.stream/), Omarchy's retro terminal player, and the Winamp 2.x deck. It plays internet radio and local audio directly in the page, with a monospace LCD layout, a 10-band equalizer, and a spectrum visualizer.

Audio stays in the browser. There is no account, backend, or install step beyond a local dev server.

Repository: [https://github.com/lizipan1999/cliamp-web](https://github.com/lizipan1999/cliamp-web)

## Features

- **Bilingual interface.** Switch instantly with **中 / EN**. The choice is saved in `localStorage`. If nothing is saved, a `zh-*` browser language opens in Simplified Chinese; otherwise the player opens in English.
- **Built-in stations.** HTTPS streams for SomaFM Groove Salad, Drone Zone, Space Station Soma, DEF CON Radio, Lush, Vaporwaves, and Suburbs of Goa, plus freeCodeCamp Code Radio. Status badges show `CONNECTING`, `LIVE`, `PAUSED`, and `ERROR`.
- **Custom streams and playlists.** Add or delete a stream URL, import an `.m3u` / `.pls` file, or fetch a playlist URL. Custom stations and favorites stay in `localStorage`.
- **Local files and queue.** Drag and drop or pick MP3, FLAC, WAV, OGG, M4A, Opus, and WebM files. Play, skip, remove, clear, shuffle, repeat, and filter the queue.
- **Web Audio engine.** A real 10-band `BiquadFilterNode` equalizer from 60 Hz to 16 kHz, with presets, plus a canvas spectrum analyzer and oscilloscope. Local files and CORS-enabled streams run through the equalizer and FFT. If a remote stream blocks CORS, playback falls back to a plain `<audio>` element so the stream still plays, the visualizer switches to an ambient animation, and the deck shows that EQ/FFT is bypassed.
- **Five themes.** Tokyo Night, Classic Winamp, Catppuccin Mocha, Gruvbox Dark, and Nord. Press `t` or use the theme menu. The theme is saved in `localStorage`.
- **Desktop and mobile.** The deck, equalizer, and library sit side by side on a wide screen and become touch-friendly tabs on a narrow screen.

## Built-in stations

| Station | Genre | Source |
| --- | --- | --- |
| Groove Salad | Ambient / downtempo | [SomaFM](https://somafm.com/groovesalad/) |
| Drone Zone | Ambient / drone | [SomaFM](https://somafm.com/dronezone/) |
| Space Station Soma | Space electronica | [SomaFM](https://somafm.com/spacestation/) |
| DEF CON Radio | Electronic / hacking | [SomaFM](https://somafm.com/defcon/) |
| Lush | Vocal electronica | [SomaFM](https://somafm.com/lush/) |
| Vaporwaves | Vaporwave | [SomaFM](https://somafm.com/vaporwaves/) |
| Suburbs of Goa | World / Asian beats | [SomaFM](https://somafm.com/suburbsofgoa/) |
| freeCodeCamp Code Radio | Focus / instrumental | [freeCodeCamp](https://coderadio.freecodecamp.org/) |

## Themes

Tokyo Night, Classic Winamp, Catppuccin Mocha, Gruvbox Dark, and Nord. Cycle them with `t` or the theme menu.

## Keyboard shortcuts

Shortcuts are ignored while you are typing in a field.

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `n` / `p` | Next / Previous track or station |
| `↑` / `↓` | Volume up / down |
| `←` / `→` | Seek −5s / +5s for local files |
| `m` | Mute / Unmute |
| `s` | Toggle shuffle |
| `r` | Cycle repeat: off / all / one |
| `e` | Show or hide the equalizer |
| `t` | Cycle theme |
| `/` | Focus search |
| `?` | Open or close the shortcut help |
| `Esc` | Close the shortcut help |

## Development

Requires Node.js 22 or newer.

```bash
git clone https://github.com/lizipan1999/cliamp-web.git
cd cliamp-web
npm ci
npm run dev
```

The dev server listens on [http://127.0.0.1:5173](http://127.0.0.1:5173).

```bash
npm run build
npm run preview
```

`npm run build` type-checks the project and writes the production files to `dist/`. `npm run preview` serves that build on [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Radio credit

SomaFM streams are for personal listening. See [SomaFM](https://somafm.com/) and [freeCodeCamp Code Radio](https://coderadio.freecodecamp.org/). Station audio is played from those services; this project does not host the broadcasts.

## License

[MIT](LICENSE)

---

# 简体中文

CLIAMP Web 是一款浏览器音乐播放器，灵感来自 Omarchy 的复古终端播放器 [Cliamp](https://cliamp.stream/) 和 Winamp 2.x 主机面板。它可以在页面里直接播放网络电台和本地音频，界面是等宽字体的液晶布局，并带有 10 段均衡器和频谱可视化。

音频只在浏览器中播放。不需要账号或后端，本地开发只需启动开发服务器。

仓库地址：[https://github.com/lizipan1999/cliamp-web](https://github.com/lizipan1999/cliamp-web)

## 功能

- **中英双语。** 用顶部的 **中 / EN** 即时切换，选择保存在 `localStorage`。如果还没有保存过语言，浏览器语言为 `zh-*` 时默认简体中文，否则默认英文。
- **内置电台。** 通过 HTTPS 播放 SomaFM 的 Groove Salad、Drone Zone、Space Station Soma、DEF CON Radio、Lush、Vaporwaves、Suburbs of Goa，以及 freeCodeCamp Code Radio。状态会显示连接中、直播、暂停和错误。
- **自定义音频流和播放列表。** 可以添加或删除音频流地址，导入 `.m3u` / `.pls` 文件，或读取播放列表网址。自定义电台和收藏保存在 `localStorage`。
- **本地文件和队列。** 拖放或选择 MP3、FLAC、WAV、OGG、M4A、Opus、WebM。支持播放、切歌、移除、清空、随机、循环和筛选队列。
- **Web Audio 引擎。** 真正的 10 段 `BiquadFilterNode` 均衡器，频率从 60 Hz 到 16 kHz，带预设，并提供画布频谱和示波器。本地文件和支持 CORS 的音频流会经过均衡器和 FFT。如果远程电台不允许 CORS，播放会回退到普通 `<audio>`，保证仍能出声；此时可视化改为环境动画，并提示均衡器和频谱已旁路。
- **五套主题。** 东京夜、经典 Winamp、Catppuccin 摩卡、Gruvbox 深色、Nord。按 `t` 或使用主题菜单，主题保存在 `localStorage`。
- **桌面和手机。** 宽屏上主机、均衡器和曲库并排显示；窄屏上改为适合触控的分页。

## 内置电台

| 电台 | 风格 | 来源 |
| --- | --- | --- |
| Groove Salad | 氛围 / 慢摇 | [SomaFM](https://somafm.com/groovesalad/) |
| Drone Zone | 氛围 / 无人机音乐 | [SomaFM](https://somafm.com/dronezone/) |
| Space Station Soma | 太空电子 | [SomaFM](https://somafm.com/spacestation/) |
| DEF CON Radio | 电子 / 黑客 | [SomaFM](https://somafm.com/defcon/) |
| Lush | 人声电子 | [SomaFM](https://somafm.com/lush/) |
| Vaporwaves | 蒸汽波 | [SomaFM](https://somafm.com/vaporwaves/) |
| Suburbs of Goa | 世界 / 亚洲节拍 | [SomaFM](https://somafm.com/suburbsofgoa/) |
| freeCodeCamp Code Radio | 专注 / 器乐 | [freeCodeCamp](https://coderadio.freecodecamp.org/) |

## 主题

东京夜、经典 Winamp、Catppuccin 摩卡、Gruvbox 深色、Nord。按 `t` 或使用主题菜单切换。

## 键盘快捷键

在输入框中打字时，这些快捷键不会触发。

| 按键 | 作用 |
| --- | --- |
| `Space` | 播放 / 暂停 |
| `n` / `p` | 下一首 / 上一首，或下一个 / 上一个电台 |
| `↑` / `↓` | 音量增大 / 减小 |
| `←` / `→` | 本地文件后退 / 前进 5 秒 |
| `m` | 静音 / 取消静音 |
| `s` | 开关随机播放 |
| `r` | 循环：关 / 全部 / 单曲 |
| `e` | 显示或隐藏均衡器 |
| `t` | 切换主题 |
| `/` | 聚焦搜索 |
| `?` | 打开或关闭快捷键帮助 |
| `Esc` | 关闭快捷键帮助 |

## 本地开发

需要 Node.js 22 或更新版本。

```bash
git clone https://github.com/lizipan1999/cliamp-web.git
cd cliamp-web
npm ci
npm run dev
```

开发服务器地址是 [http://127.0.0.1:5173](http://127.0.0.1:5173)。

```bash
npm run build
npm run preview
```

`npm run build` 会做类型检查，并把生产文件写到 `dist/`。`npm run preview` 在 [http://127.0.0.1:4173](http://127.0.0.1:4173) 提供这份构建结果。

## 电台说明

SomaFM 音频流仅供个人收听。参见 [SomaFM](https://somafm.com/) 和 [freeCodeCamp Code Radio](https://coderadio.freecodecamp.org/)。电台音频由这些服务提供，本项目不托管广播内容。

## 许可证

[MIT](LICENSE)
