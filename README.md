# CLIAMP Web

**English** · [简体中文](#简体中文)

CLIAMP Web is a full-viewport terminal music player for the browser. Opening the page shows a Cliamp-style TUI: monospace type, Unicode box titles, a playlist cursor, a settings pane, a block visualizer, and a bottom key-hint bar. It plays internet radio and local audio with the same keyboard-first interaction model as [Cliamp](https://cliamp.stream/).

Audio stays in the browser. There is no account, backend, or install step beyond a local dev server.

Repository: [https://github.com/lizipan1999/cliamp-web](https://github.com/lizipan1999/cliamp-web)

## Features

- **Authentic Cliamp TUI.** The window is a `100dvh × 100vw` terminal: `┌─ Playlist ─┐` panes, inverse-video cursor `▶`, progress meter `━━━━●────`, Unicode spectrum `▁▂▃▄▅▆▇█`, and a compact hint bar.
- **Keyboard-first, touch-friendly.** `Tab` cycles Playlist → Source → Volume → EQ → Shuffle → Repeat → Speed. Every row, pill, EQ band, and hint is also clickable.
- **Bilingual interface.** On first visit, any `zh-*` entry in `navigator.languages` / `navigator.language` opens Simplified Chinese; otherwise the player opens in English. Press `L` or `[中/EN]` to toggle. The manual choice is saved in `localStorage`.
- **Built-in stations.** HTTPS streams for SomaFM Groove Salad, Drone Zone, Space Station Soma, DEF CON Radio, Lush, Vaporwaves, and Suburbs of Goa, plus freeCodeCamp Code Radio.
- **Radio Browser.** Press `R` to search the public [Radio Browser](https://www.radio-browser.info/) directory by name, country, and language. Play HTTPS MP3/AAC streams and HLS `.m3u8` stations, or save a station with `*` / `b`.
- **HLS playback.** Safari and some mobile browsers play HLS natively. Other browsers use hls.js. Custom `.m3u8` URLs work the same way. If an HLS stream fails, the status line shows a bilingual error.
- **Custom streams and playlists.** Press `u` to add a stream URL, an `.m3u8` HLS address, or an `.m3u` / `.pls` playlist. Custom stations and favorites stay in `localStorage`.
- **Local files and queue.** Press `o` or drag files onto the terminal. Supports MP3, FLAC, WAV, OGG, M4A, Opus, and WebM.
- **Web Audio engine.** A real 10-band equalizer from 60 Hz to 16 kHz, FFT visualizer, and automatic fallback when a radio stream blocks CORS.
- **Five themes.** Tokyo Night, Classic Winamp, Catppuccin Mocha, Gruvbox Dark, and Nord. Press `t` for the theme picker with live preview.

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

Tokyo Night, Classic Winamp, Catppuccin Mocha, Gruvbox Dark, and Nord.

## Keyboard shortcuts

Shortcuts follow Cliamp. They are ignored while you type in a field, except `Esc` and `Ctrl+K`.

| Key | Action |
| --- | --- |
| `Tab` / `Shift+Tab` | Cycle Playlist → Source → Volume → EQ → Shuffle → Repeat → Speed |
| `j` `k` / `↑` `↓` | Move playlist cursor (wraps) |
| `Enter` | Play the selected item |
| `/` | Filter the playlist |
| `d` / `Delete` | Remove a custom or local item |
| `*` / `b` | Toggle favorite |
| `Space` | Play / Pause |
| `s` | Stop |
| `>` `.` | Next track or station |
| `<` `,` | Previous; restart a local track after 3 seconds |
| `←` `→` | Seek −/+5s when Playlist is focused |
| `Shift+←` `Shift+→` | Seek −/+30s |
| `o` | Open local audio files |
| `u` | Add a stream URL or playlist |
| `R` | Open Radio Browser: search by name, country, and language; `Enter` plays; `*` / `b` saves a favorite |
| `e` / `Alt+E` | Cycle EQ preset forward / backward |
| `t` | Theme picker (`j`/`k` preview, `Enter` confirm, `Esc` cancel) |
| `v` / `Ctrl+V` | Cycle visualizer / open visualizer picker |
| `f` | Full-screen visualizer |
| `L` | Switch Simplified Chinese / English |
| `?` / `Ctrl+K` | Open the keymap |

Focused controls:

| Control | Keys |
| --- | --- |
| Source | `←` `→` / `h` `l` switch Radio / Local / Favorites / Custom |
| Volume | `→` `↑` `l` `k` raise, `←` `↓` `h` `j` lower, `m` mute |
| EQ | `←` `→` / `h` `l` select a band, `↑` `↓` / `k` `j` adjust gain |
| Shuffle | `Enter` or any arrow / `h j k l` toggles |
| Repeat | `Enter` or `→` `↑` `l` `k` cycles Off / All / One; reverse keys go backward |
| Speed | `→` `↑` `l` `k` / `]` +0.25x, `←` `↓` `h` `j` / `[` −0.25x for local tracks (0.5x–2.0x) |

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

SomaFM streams are for personal listening. See [SomaFM](https://somafm.com/) and [freeCodeCamp Code Radio](https://coderadio.freecodecamp.org/). The directory search uses the public [Radio Browser](https://www.radio-browser.info/) API. Station audio is played from those services; this project does not host the broadcasts. HLS (`.m3u8`) streams play natively where the browser supports them, and through hls.js elsewhere.

## License

[MIT](LICENSE)

---

# 简体中文

CLIAMP Web 是一款铺满浏览器窗口的终端音乐播放器。打开页面后看到的是 Cliamp 风格的 TUI：等宽字体、Unicode 框线标题、播放列表光标、设置栏、块状可视化和底部快捷键提示。网络电台和本地音频都在页面里播放，操作逻辑与 [Cliamp](https://cliamp.stream/) 一致。

音频只在浏览器中播放。不需要账号或后端，本地开发只需启动开发服务器。

仓库地址：[https://github.com/lizipan1999/cliamp-web](https://github.com/lizipan1999/cliamp-web)

## 功能

- **原汁原味的 Cliamp TUI。** 窗口是 `100dvh × 100vw` 的终端界面：`┌─ 播放列表 ─┐` 分区、反白光标 `▶`、进度条 `━━━━●────`、Unicode 频谱 `▁▂▃▄▅▆▇█`，以及底部快捷键栏。
- **键盘优先，也可触控。** `Tab` 按 播放列表 → 音源 → 音量 → 均衡 → 随机 → 循环 → 速度 切换焦点。每一行、每个选项、每段均衡和底部提示都可以点击。
- **中英双语。** 首次访问时，只要 `navigator.languages` / `navigator.language` 里有以 `zh` 开头的语言，就默认简体中文，否则默认英文。按 `L` 或 `[中/EN]` 切换，手动选择保存在 `localStorage`。
- **内置电台。** 通过 HTTPS 播放 SomaFM 的 Groove Salad、Drone Zone、Space Station Soma、DEF CON Radio、Lush、Vaporwaves、Suburbs of Goa，以及 freeCodeCamp Code Radio。
- **Radio Browser。** 按 `R` 打开公共目录 [Radio Browser](https://www.radio-browser.info/)，可按名称、国家和语言搜索。可播放 HTTPS 的 MP3/AAC 电台和 HLS `.m3u8` 电台，并用 `*` / `b` 保存。
- **HLS 播放。** Safari 和部分手机浏览器可原生播放 HLS，其他浏览器使用 hls.js。自定义 `.m3u8` 地址同样可以播放。如果 HLS 失败，状态栏会显示中英双语错误。
- **自定义音频流和播放列表。** 按 `u` 添加音频流地址、`.m3u8` HLS 地址或 `.m3u` / `.pls` 播放列表。自定义电台和收藏保存在 `localStorage`。
- **本地文件和队列。** 按 `o` 或把文件拖进终端窗口。支持 MP3、FLAC、WAV、OGG、M4A、Opus、WebM。
- **Web Audio 引擎。** 真正的 10 段均衡器（60 Hz 到 16 kHz）、FFT 可视化；电台不允许 CORS 时会自动回退，保证仍能出声。
- **五套主题。** 东京夜、经典 Winamp、Catppuccin 摩卡、Gruvbox 深色、Nord。按 `t` 打开主题选择，移动光标即可预览。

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

东京夜、经典 Winamp、Catppuccin 摩卡、Gruvbox 深色、Nord。

## 键盘快捷键

快捷键与 Cliamp 一致。在输入框中打字时不会触发，但 `Esc` 和 `Ctrl+K` 仍然有效。

| 按键 | 作用 |
| --- | --- |
| `Tab` / `Shift+Tab` | 循环：播放列表 → 音源 → 音量 → 均衡 → 随机 → 循环 → 速度 |
| `j` `k` / `↑` `↓` | 移动播放列表光标，首尾相接 |
| `Enter` | 播放选中项 |
| `/` | 筛选播放列表 |
| `d` / `Delete` | 移除自定义或本地项目 |
| `*` / `b` | 切换收藏 |
| `Space` | 播放 / 暂停 |
| `s` | 停止 |
| `>` `.` | 下一首或下一个电台 |
| `<` `,` | 上一首；本地曲目超过 3 秒则从头播放 |
| `←` `→` | 播放列表获得焦点时后退 / 前进 5 秒 |
| `Shift+←` `Shift+→` | 后退 / 前进 30 秒 |
| `o` | 打开本地音频文件 |
| `u` | 添加音频流地址或播放列表 |
| `R` | 打开 Radio Browser：按名称、国家、语言搜索；`Enter` 播放；`*` / `b` 保存收藏 |
| `e` / `Alt+E` | 向前 / 向后切换均衡预设 |
| `t` | 主题选择（`j`/`k` 预览，`Enter` 确认，`Esc` 取消） |
| `v` / `Ctrl+V` | 切换可视化 / 打开可视化选择 |
| `f` | 全屏可视化 |
| `L` | 切换简体中文 / English |
| `?` / `Ctrl+K` | 打开快捷键表 |

焦点控件：

| 控件 | 按键 |
| --- | --- |
| 音源 | `←` `→` / `h` `l` 切换 电台 / 本地 / 收藏 / 自定义 |
| 音量 | `→` `↑` `l` `k` 增大，`←` `↓` `h` `j` 减小，`m` 静音 |
| 均衡 | `←` `→` / `h` `l` 选择频段，`↑` `↓` / `k` `j` 调节增益 |
| 随机 | `Enter` 或任意方向键 / `h j k l` 开关 |
| 循环 | `Enter` 或 `→` `↑` `l` `k` 按 关 / 全部 / 单曲 向前切换，反向按键向后切换 |
| 速度 | 本地曲目用 `→` `↑` `l` `k` / `]` 增加 0.25x，用 `←` `↓` `h` `j` / `[` 减少 0.25x（0.5x–2.0x） |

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

SomaFM 音频流仅供个人收听。参见 [SomaFM](https://somafm.com/) 和 [freeCodeCamp Code Radio](https://coderadio.freecodecamp.org/)。目录搜索使用公共的 [Radio Browser](https://www.radio-browser.info/) API。电台音频由这些服务提供，本项目不托管广播内容。HLS（`.m3u8`）音频流在浏览器支持时原生播放，否则通过 hls.js 播放。

## 许可证

[MIT](LICENSE)
