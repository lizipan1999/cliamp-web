export type ThemeId =
  | "tokyo-night"
  | "classic-winamp"
  | "catppuccin"
  | "gruvbox"
  | "nord";

export type RepeatMode = "off" | "all" | "one";
export type VizMode = "spectrum" | "scope";
export type LibraryTab = "stations" | "queue";
export type MobileView = "deck" | "eq" | "library";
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
  eqOpen: boolean;
  eq: EqState;
  favorites: string[];
  customStations: Station[];
  hiddenBuiltins: string[];
}
