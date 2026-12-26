export type Lang = "zh" | "en";

const LANG_KEY = "cliamp.lang";

const en = {
  brand: "CLIAMP",
  language: "Language",
  theme: "Theme",
  help: "Keymap",
  focused: "FOCUSED",
  playlist: "Playlist",
  settings: "Settings",
  source: "SRC",
  volume: "VOL",
  equalizer: "EQ",
  shuffle: "SHF",
  repeat: "RPT",
  speed: "SPD",
  radio: "Radio",
  local: "Local",
  favorites: "Favorites",
  custom: "Custom",
  idleTicker: "Drop audio files or pick a station",
  seek: "Seek",
  live: "LIVE",
  file: "FILE",
  kbps: "kbps",
  bypass: "EQ/FFT BYPASS",
  visualizer: "Visualizer",
  vizBars: "Bars",
  vizMirror: "Mirror",
  vizScope: "Scope",
  vizOff: "Off",
  vizFull: "Full-screen visualizer",
  welcome: "Choose a station or open local files. Playback stays in this browser.",
  drop: "Drop audio files or a playlist",
  keyboard: "Cliamp keymap",
  close: "Close",
  confirm: "Enter confirm",
  cancel: "Esc cancel",
  searchStations: "Filter playlist",
  filterRadio: "Search Radio Browser",
  filterTheme: "Filter themes",
  urlPrompt: "Stream URL or .m3u / .pls",
  urlHint: "Enter load · Esc cancel",
  radioBrowser: "Radio Browser",
  radioSearchName: "Name / keyword",
  radioCountry: "Country or code",
  radioLanguage: "Language",
  radioSearch: "Search",
  radioSearching: "Searching Radio Browser…",
  radioLoadFailed: "Radio Browser could not be reached. Try again.",
  radioNoResults: "No Radio Browser stations match.",
  radioBuiltin: "Built-in stations",
  radioDirectory: "Radio Browser directory",
  radioHls: "HLS",
  hlsError: "This HLS stream could not be played. It may be offline or blocked by CORS.",
  hlsUnsupported: "This browser cannot play HLS streams.",
  radioHttpOnly: "This station is HTTP-only and cannot play on this HTTPS page.",
  radioUnplayable: "This station cannot be played in the browser.",
  radioSaved: "Saved {name} to the playlist.",
  radioMeta: "{country} · {language} · {codec} · {bitrate}",
  themePicker: "Theme picker",
  vizPicker: "Visualizer picker",
  emptyQueue: "Drop MP3, FLAC, WAV, OGG, M4A, Opus, or WebM files, or press o.",
  noStations: "No stations match.",
  noFavorites: "No favorite stations yet.",
  noTracks: "No tracks match.",
  noCustom: "No custom streams yet. Press u to add a URL.",
  customStream: "Custom stream",
  importedStream: "Imported stream",
  pressPlay: "Press play to start audio.",
  pressPlayAgain: "Press play again to start audio.",
  streamError: "This stream could not be played.",
  fileError: "This file could not be played.",
  playbackError: "Playback error.",
  timeout: "The stream timed out while connecting.",
  badUrl: "Enter an http or https stream URL.",
  badPlaylistUrl: "Playlist URL must be http or https.",
  importing: "Importing playlist…",
  importFailed: "Could not fetch that playlist. Download the .m3u/.pls file and import it.",
  noPlaylistStreams: "No playable http(s) streams found in that playlist.",
  connectingTo: "Connecting to {name}…",
  playingTrack: "Playing {name}",
  addedFiles: "Added {count} file to the queue.",
  addedFilesPlural: "Added {count} files to the queue.",
  addedStation: "Added {name}.",
  importedStreams: "Imported {count} stream.",
  importedStreamsPlural: "Imported {count} streams.",
  removedItem: "Removed {name}.",
  favorited: "Favorited {name}.",
  unfavorited: "Removed favorite {name}.",
  cannotRemove: "Built-in stations stay in the radio list.",
  speedLocalOnly: "Speed applies to local tracks.",
  mutedOn: "Muted",
  mutedOff: "Unmuted",
  shuffleOn: "Shuffle on",
  shuffleOff: "Shuffle off",
  repeatOff: "Off",
  repeatAll: "All",
  repeatOne: "One",
  statusIdle: "IDLE",
  statusConnecting: "CONNECTING",
  statusLive: "LIVE",
  statusPlaying: "PLAYING",
  statusPaused: "PAUSED",
  statusStopped: "STOPPED",
  statusError: "ERROR",
  hintPlay: "Play",
  hintFocus: "Focus",
  hintMove: "Move",
  hintFiles: "Files",
  hintUrl: "URL",
  hintRadio: "Radio",
  hintTheme: "Theme",
  hintHelp: "Help",
  hintLang: "Lang",
  hintViz: "Viz",
  groupPlayback: "Playback",
  groupFocus: "Focused control",
  groupNav: "Playlist",
  groupOverlay: "Overlays",
  groupGlobal: "Global",
  helpSpace: "Play / Pause",
  helpStop: "Stop",
  helpNext: "Next track or station",
  helpPrev: "Previous; restart local track after 3s",
  helpSeek: "Seek −/+5s when Playlist is focused",
  helpSeekFar: "Seek −/+30s",
  helpTab: "Cycle Playlist → Source → Volume → EQ → Shuffle → Repeat → Speed",
  helpMove: "Move playlist cursor, wraps",
  helpEnter: "Play selected item",
  helpFilter: "Filter the playlist",
  helpDelete: "Remove custom or local item",
  helpFav: "Toggle favorite",
  helpSource: "Switch Radio / Local / Favorites / Custom",
  helpVolume: "Adjust volume",
  helpMute: "Mute / Unmute",
  helpEq: "Select EQ band / adjust gain",
  helpPreset: "Cycle EQ preset forward / backward",
  helpShuffle: "Toggle shuffle",
  helpRepeat: "Cycle repeat Off / All / One",
  helpSpeed: "Change local playback speed by 0.25x",
  helpFiles: "Open local audio files",
  helpUrl: "Add a stream URL or playlist",
  helpRadio: "Open Radio Browser: search, play, favorite",
  helpRadioFav: "Save or favorite the selected Radio Browser station",
  helpTheme: "Open the theme picker",
  helpViz: "Cycle visualizer style",
  helpVizPick: "Open the visualizer picker",
  helpFullViz: "Toggle full-screen visualizer",
  helpLang: "Switch Simplified Chinese / English",
  helpHelp: "Open or close this keymap",
  helpEsc: "Close overlay, filter, or return to Playlist",
  genreGroovesalad: "Ambient / downtempo",
  genreDronezone: "Ambient / drone",
  genreSpacestation: "Space electronica",
  genreDefcon: "Electronic / hacking",
  genreLush: "Vocal electronica",
  genreVaporwaves: "Vaporwave",
  genreSuburbsofgoa: "World / Asian beats",
  genreCoderadio: "Focus / instrumental",
  presetFlat: "Flat",
  presetLofi: "Lo-Fi",
  presetBass: "Bass Boost",
  presetRock: "Rock",
  presetElectronic: "Electronic",
  presetJazz: "Jazz",
  presetClassical: "Classical",
  presetVocal: "Vocal",
  presetCustom: "Custom",
  themeTokyo: "Tokyo Night",
  themeWinamp: "Classic Winamp",
  themeCatppuccin: "Catppuccin Mocha",
  themeGruvbox: "Gruvbox Dark",
  themeNord: "Nord",
  on: "On",
  off: "Off",
  pos: "{index}/{total}",
} as const;

const zh: Record<keyof typeof en, string> = {
  brand: "CLIAMP",
  language: "语言",
  theme: "主题",
  help: "快捷键",
  focused: "焦点",
  playlist: "播放列表",
  settings: "设置",
  source: "音源",
  volume: "音量",
  equalizer: "均衡",
  shuffle: "随机",
  repeat: "循环",
  speed: "速度",
  radio: "电台",
  local: "本地",
  favorites: "收藏",
  custom: "自定义",
  idleTicker: "拖入音频文件，或选择一个电台",
  seek: "进度",
  live: "直播",
  file: "文件",
  kbps: "kbps",
  bypass: "均衡/频谱旁路",
  visualizer: "可视化",
  vizBars: "柱状",
  vizMirror: "镜像",
  vizScope: "波形",
  vizOff: "关闭",
  vizFull: "全屏可视化",
  welcome: "选择电台或打开本地文件。音频只在这个浏览器里播放。",
  drop: "拖入音频文件或播放列表",
  keyboard: "Cliamp 快捷键",
  close: "关闭",
  confirm: "Enter 确认",
  cancel: "Esc 取消",
  searchStations: "筛选播放列表",
  filterRadio: "搜索 Radio Browser",
  filterTheme: "筛选主题",
  urlPrompt: "音频流地址或 .m3u / .pls",
  urlHint: "Enter 加载 · Esc 取消",
  radioBrowser: "Radio Browser",
  radioSearchName: "名称 / 关键词",
  radioCountry: "国家或代码",
  radioLanguage: "语言",
  radioSearch: "搜索",
  radioSearching: "正在搜索 Radio Browser…",
  radioLoadFailed: "无法连接 Radio Browser，请稍后重试。",
  radioNoResults: "没有匹配的 Radio Browser 电台。",
  radioBuiltin: "内置电台",
  radioDirectory: "Radio Browser 目录",
  radioHls: "HLS",
  hlsError: "无法播放这个 HLS 音频流。它可能已离线，或被 CORS 拦截。",
  hlsUnsupported: "当前浏览器无法播放 HLS 音频流。",
  radioHttpOnly: "这个电台只有 HTTP，无法在当前 HTTPS 页面播放。",
  radioUnplayable: "这个电台无法在浏览器中播放。",
  radioSaved: "已将 {name} 保存到播放列表。",
  radioMeta: "{country} · {language} · {codec} · {bitrate}",
  themePicker: "主题选择",
  vizPicker: "可视化选择",
  emptyQueue: "拖入 MP3、FLAC、WAV、OGG、M4A、Opus 或 WebM，或按 o。",
  noStations: "没有匹配的电台。",
  noFavorites: "还没有收藏的电台。",
  noTracks: "没有匹配的曲目。",
  noCustom: "还没有自定义音频流。按 u 添加地址。",
  customStream: "自定义音频流",
  importedStream: "导入的音频流",
  pressPlay: "请按播放以开始出声。",
  pressPlayAgain: "请再按一次播放以开始出声。",
  streamError: "无法播放这个音频流。",
  fileError: "无法播放这个文件。",
  playbackError: "播放出错。",
  timeout: "连接音频流超时。",
  badUrl: "请输入 http 或 https 音频流地址。",
  badPlaylistUrl: "播放列表地址必须是 http 或 https。",
  importing: "正在导入播放列表…",
  importFailed: "无法获取该播放列表。请下载 .m3u/.pls 文件后再导入。",
  noPlaylistStreams: "播放列表里没有可播放的 http(s) 音频流。",
  connectingTo: "正在连接 {name}…",
  playingTrack: "正在播放 {name}",
  addedFiles: "已将 {count} 个文件加入队列。",
  addedFilesPlural: "已将 {count} 个文件加入队列。",
  addedStation: "已添加 {name}。",
  importedStreams: "已导入 {count} 个音频流。",
  importedStreamsPlural: "已导入 {count} 个音频流。",
  removedItem: "已移除 {name}。",
  favorited: "已收藏 {name}。",
  unfavorited: "已取消收藏 {name}。",
  cannotRemove: "内置电台会保留在电台列表中。",
  speedLocalOnly: "播放速度仅对本地曲目生效。",
  mutedOn: "已静音",
  mutedOff: "已取消静音",
  shuffleOn: "随机开",
  shuffleOff: "随机关",
  repeatOff: "关",
  repeatAll: "全部",
  repeatOne: "单曲",
  statusIdle: "待机",
  statusConnecting: "连接中",
  statusLive: "直播",
  statusPlaying: "播放中",
  statusPaused: "已暂停",
  statusStopped: "已停止",
  statusError: "错误",
  hintPlay: "播放",
  hintFocus: "焦点",
  hintMove: "移动",
  hintFiles: "文件",
  hintUrl: "地址",
  hintRadio: "电台",
  hintTheme: "主题",
  hintHelp: "帮助",
  hintLang: "语言",
  hintViz: "可视化",
  groupPlayback: "播放",
  groupFocus: "焦点控件",
  groupNav: "播放列表",
  groupOverlay: "浮层",
  groupGlobal: "全局",
  helpSpace: "播放 / 暂停",
  helpStop: "停止",
  helpNext: "下一首或下一个电台",
  helpPrev: "上一首；本地曲目超过 3 秒则从头播放",
  helpSeek: "播放列表获得焦点时后退 / 前进 5 秒",
  helpSeekFar: "后退 / 前进 30 秒",
  helpTab: "循环：播放列表 → 音源 → 音量 → 均衡 → 随机 → 循环 → 速度",
  helpMove: "移动播放列表光标，首尾相接",
  helpEnter: "播放选中项",
  helpFilter: "筛选播放列表",
  helpDelete: "移除自定义或本地项目",
  helpFav: "切换收藏",
  helpSource: "切换 电台 / 本地 / 收藏 / 自定义",
  helpVolume: "调节音量",
  helpMute: "静音 / 取消静音",
  helpEq: "选择均衡频段 / 调节增益",
  helpPreset: "向前 / 向后切换均衡预设",
  helpShuffle: "开关随机播放",
  helpRepeat: "循环：关 / 全部 / 单曲",
  helpSpeed: "本地播放速度每次变化 0.25x",
  helpFiles: "打开本地音频文件",
  helpUrl: "添加音频流地址或播放列表",
  helpRadio: "打开 Radio Browser：搜索、播放、收藏",
  helpRadioFav: "保存或收藏选中的 Radio Browser 电台",
  helpTheme: "打开主题选择",
  helpViz: "切换可视化样式",
  helpVizPick: "打开可视化选择",
  helpFullViz: "开关全屏可视化",
  helpLang: "切换简体中文 / English",
  helpHelp: "打开或关闭本快捷键表",
  helpEsc: "关闭浮层、筛选，或回到播放列表",
  genreGroovesalad: "氛围 / 慢摇",
  genreDronezone: "氛围 / 无人机音乐",
  genreSpacestation: "太空电子",
  genreDefcon: "电子 / 黑客",
  genreLush: "人声电子",
  genreVaporwaves: "蒸汽波",
  genreSuburbsofgoa: "世界 / 亚洲节拍",
  genreCoderadio: "专注 / 器乐",
  presetFlat: "平坦",
  presetLofi: "低保真",
  presetBass: "低音增强",
  presetRock: "摇滚",
  presetElectronic: "电子",
  presetJazz: "爵士",
  presetClassical: "古典",
  presetVocal: "人声",
  presetCustom: "自定义",
  themeTokyo: "东京夜",
  themeWinamp: "经典 Winamp",
  themeCatppuccin: "Catppuccin 摩卡",
  themeGruvbox: "Gruvbox 深色",
  themeNord: "Nord",
  on: "开",
  off: "关",
  pos: "{index}/{total}",
};

export type MessageKey = keyof typeof en;

const dictionaries: Record<Lang, Record<MessageKey, string>> = { en, zh };

export function isLang(value: unknown): value is Lang {
  return value === "zh" || value === "en";
}

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // Ignore storage access errors and fall through to the browser language.
  }
  const preferred = [...(navigator.languages ?? []), navigator.language];
  if (preferred.some((item) => item && item.toLowerCase().startsWith("zh"))) return "zh";
  return "en";
}

export function saveLang(lang: Lang): void {
  localStorage.setItem(LANG_KEY, lang);
}

export function t(lang: Lang, key: MessageKey, vars?: Record<string, string | number>): string {
  let text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return text;
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

export function presetKey(name: string): MessageKey {
  switch (name) {
    case "Flat":
      return "presetFlat";
    case "Lo-Fi":
      return "presetLofi";
    case "Bass Boost":
      return "presetBass";
    case "Rock":
      return "presetRock";
    case "Electronic":
      return "presetElectronic";
    case "Jazz":
      return "presetJazz";
    case "Classical":
      return "presetClassical";
    case "Vocal":
      return "presetVocal";
    default:
      return "presetCustom";
  }
}

export function themeKey(id: string): MessageKey {
  switch (id) {
    case "classic-winamp":
      return "themeWinamp";
    case "catppuccin":
      return "themeCatppuccin";
    case "gruvbox":
      return "themeGruvbox";
    case "nord":
      return "themeNord";
    default:
      return "themeTokyo";
  }
}

export function statusKey(status: string): MessageKey {
  switch (status) {
    case "CONNECTING":
      return "statusConnecting";
    case "LIVE":
      return "statusLive";
    case "PLAYING":
      return "statusPlaying";
    case "PAUSED":
      return "statusPaused";
    case "STOPPED":
      return "statusStopped";
    case "ERROR":
      return "statusError";
    default:
      return "statusIdle";
  }
}

export function vizKey(mode: string): MessageKey {
  switch (mode) {
    case "mirror":
      return "vizMirror";
    case "scope":
      return "vizScope";
    case "off":
      return "vizOff";
    default:
      return "vizBars";
  }
}
