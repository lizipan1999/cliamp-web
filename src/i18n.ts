export type Lang = "zh" | "en";

const LANG_KEY = "cliamp.lang";

const en = {
  brandSub: "web deck",
  theme: "Theme",
  language: "Language",
  help: "Keyboard shortcuts",
  sections: "Player sections",
  deck: "Deck",
  eq: "EQ",
  library: "Library",
  main: "MAIN",
  ready: "READY",
  radio: "RADIO",
  local: "LOCAL",
  idleTicker: "Drop audio files or pick a station",
  seek: "Seek",
  prev: "Previous (p)",
  playPause: "Play / Pause (Space)",
  stop: "Stop",
  next: "Next (n)",
  shuffle: "Shuffle",
  shuffleOn: "Shuffle on",
  repeatOff: "Repeat off",
  repeatAll: "Repeat all",
  repeatOne: "Repeat one",
  mute: "Mute",
  unmute: "Unmute",
  vol: "Vol",
  welcome: "Choose a station or open local files. Playback stays in this browser.",
  equalizer: "EQUALIZER",
  hide: "Hide",
  show: "Show",
  eqOn: "EQ On",
  eqOff: "EQ Off",
  preset: "Preset",
  pre: "Pre",
  stations: "Stations",
  queue: "Queue",
  favorites: "Favorites",
  searchStations: "Search stations  /",
  filterQueue: "Filter queue  /",
  stationName: "Station name",
  streamUrl: "https:// stream or .m3u / .pls URL",
  add: "Add",
  openFiles: "Open files",
  importPlaylist: "Import playlist",
  clearQueue: "Clear queue",
  fineprint: "SomaFM and freeCodeCamp streams are for personal listening. Custom stations stay in this browser.",
  drop: "Drop audio files or a playlist",
  keyboard: "Keyboard",
  close: "Close",
  spectrum: "Spectrum",
  scope: "Scope",
  liveFft: "Live FFT",
  oscilloscope: "Oscilloscope",
  ambientBypass: "Ambient · EQ bypassed",
  bypass: "EQ/FFT BYPASS",
  kbps: "kbps",
  file: "FILE",
  live: "LIVE",
  visualizer: "Audio visualizer",
  radioStations: "Radio stations",
  localQueue: "Local queue",
  favorite: "Favorite",
  unfavorite: "Remove favorite",
  deleteStation: "Delete station",
  removeTrack: "Remove track",
  noFavorites: "No favorite stations yet.",
  noStations: "No stations match.",
  emptyQueue: "Drop MP3, FLAC, WAV, OGG, M4A, Opus, or WebM files here.",
  noTracks: "No tracks match.",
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
  statusIdle: "IDLE",
  statusConnecting: "CONNECTING",
  statusLive: "LIVE",
  statusPlaying: "PLAYING",
  statusPaused: "PAUSED",
  statusStopped: "STOPPED",
  statusError: "ERROR",
  helpSpace: "Play / Pause",
  helpNext: "Next / Previous",
  helpVolume: "Volume up / down",
  helpSeek: "Seek −5s / +5s",
  helpMute: "Mute",
  helpShuffle: "Shuffle",
  helpRepeat: "Repeat off / all / one",
  helpEq: "Equalizer panel",
  helpTheme: "Cycle theme",
  helpSearch: "Search",
  helpHelp: "This help",
  helpLang: "Switch language",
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
  hertz: "{label} hertz",
} as const;

const zh: Record<keyof typeof en, string> = {
  brandSub: "网页播放器",
  theme: "主题",
  language: "语言",
  help: "键盘快捷键",
  sections: "播放器分区",
  deck: "唱机",
  eq: "均衡器",
  library: "曲库",
  main: "主机",
  ready: "就绪",
  radio: "电台",
  local: "本地",
  idleTicker: "拖入音频文件，或选择一个电台",
  seek: "进度",
  prev: "上一首 (p)",
  playPause: "播放 / 暂停 (空格)",
  stop: "停止",
  next: "下一首 (n)",
  shuffle: "随机",
  shuffleOn: "随机开",
  repeatOff: "循环关",
  repeatAll: "循环全部",
  repeatOne: "单曲循环",
  mute: "静音",
  unmute: "取消静音",
  vol: "音量",
  welcome: "选择电台或打开本地文件。音频只在这个浏览器里播放。",
  equalizer: "均衡器",
  hide: "收起",
  show: "展开",
  eqOn: "均衡开",
  eqOff: "均衡关",
  preset: "预设",
  pre: "前级",
  stations: "电台",
  queue: "队列",
  favorites: "收藏",
  searchStations: "搜索电台  /",
  filterQueue: "筛选队列  /",
  stationName: "电台名称",
  streamUrl: "https:// 音频流或 .m3u / .pls 地址",
  add: "添加",
  openFiles: "打开文件",
  importPlaylist: "导入播放列表",
  clearQueue: "清空队列",
  fineprint: "SomaFM 与 freeCodeCamp 电台仅供个人收听。自定义电台保存在此浏览器中。",
  drop: "拖入音频文件或播放列表",
  keyboard: "键盘",
  close: "关闭",
  spectrum: "频谱",
  scope: "波形",
  liveFft: "实时频谱",
  oscilloscope: "示波器",
  ambientBypass: "环境动画 · 均衡已旁路",
  bypass: "均衡/频谱旁路",
  kbps: "kbps",
  file: "文件",
  live: "直播",
  visualizer: "音频可视化",
  radioStations: "电台列表",
  localQueue: "本地队列",
  favorite: "收藏",
  unfavorite: "取消收藏",
  deleteStation: "删除电台",
  removeTrack: "移除曲目",
  noFavorites: "还没有收藏的电台。",
  noStations: "没有匹配的电台。",
  emptyQueue: "把 MP3、FLAC、WAV、OGG、M4A、Opus 或 WebM 文件拖到这里。",
  noTracks: "没有匹配的曲目。",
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
  statusIdle: "待机",
  statusConnecting: "连接中",
  statusLive: "直播",
  statusPlaying: "播放中",
  statusPaused: "已暂停",
  statusStopped: "已停止",
  statusError: "错误",
  helpSpace: "播放 / 暂停",
  helpNext: "下一首 / 上一首",
  helpVolume: "音量增大 / 减小",
  helpSeek: "后退 / 前进 5 秒",
  helpMute: "静音",
  helpShuffle: "随机播放",
  helpRepeat: "循环：关 / 全部 / 单曲",
  helpEq: "均衡器面板",
  helpTheme: "切换主题",
  helpSearch: "搜索",
  helpHelp: "打开或关闭本帮助",
  helpLang: "切换语言",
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
  hertz: "{label} 赫兹",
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
  const candidates = [navigator.language, ...(navigator.languages ?? [])];
  if (candidates.some((item) => item.toLowerCase().startsWith("zh"))) return "zh";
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
