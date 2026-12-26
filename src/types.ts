export type ThemeId =
  | "tokyo-night"
  | "classic-winamp"
  | "catppuccin"
  | "gruvbox"
  | "nord";

export type RepeatMode = "off" | "all" | "one";
export type VizMode = "bars" | "mirror" | "scope" | "off";
export type SourcePill = "radio" | "local" | "favorites" | "custom";
export type FocusPane =
  | "playlist"
  | "source"
  | "volume"
  | "eq"
  | "shuffle"
  | "repeat"
  | "speed";
export type OverlayKind = "none" | "help" | "theme" | "radio" | "url" | "viz" | "filter";
export type PlaybackStatus =
  | "IDLE"
  | "CONNECTING"
  | "LIVE"
  | "PLAYING"
  | "PAUSED"
  | "STOPPED"
  | "ERROR";

export type SourceKind = "radio" | "local";

export interface Station {
  id: string;
  name: string;
  genre: string;
  genreKey?: string;
  urls: string[];
  bitrate: number;
  builtin: boolean;
  homepage?: string;
  country?: string;
  language?: string;
  tags?: string;
  codec?: string;
  hls?: boolean;
  radioBrowserUuid?: string;
}

export interface LocalTrack {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface EqState {
  enabled: boolean;
  preset: string;
  preamp: number;
  gains: number[];
}

export interface PersistedState {
  theme: ThemeId;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  viz: VizMode;
  speed: number;
  sourcePill: SourcePill;
  eq: EqState;
  favorites: string[];
  customStations: Station[];
  hiddenBuiltins: string[];
}

export interface PlaylistItem {
  id: string;
  kind: "station" | "track";
  name: string;
  detail: string;
  favorite: boolean;
  removable: boolean;
  playing: boolean;
}
