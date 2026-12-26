import { EQ_PRESETS, clampGain } from "./eq";
import type { EqState, PersistedState, RepeatMode, SourcePill, Station, ThemeId, VizMode } from "./types";
import { THEMES } from "./themes";

const KEY = "cliamp.state.v1";

const DEFAULT_EQ: EqState = {
  enabled: true,
  preset: "Flat",
  preamp: 0,
  gains: [...EQ_PRESETS.Flat],
};

export const DEFAULT_STATE: PersistedState = {
  theme: "tokyo-night",
  volume: 0.82,
  muted: false,
  shuffle: false,
  repeat: "off",
  viz: "bars",
  speed: 1,
  sourcePill: "radio",
  eq: DEFAULT_EQ,
  favorites: [],
  customStations: [],
  hiddenBuiltins: [],
};

function isTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && THEMES.some((theme) => theme.id === value);
}

function isRepeat(value: unknown): value is RepeatMode {
  return value === "off" || value === "all" || value === "one";
}

function isViz(value: unknown): value is VizMode {
  return value === "bars" || value === "mirror" || value === "scope" || value === "off";
}

function isSourcePill(value: unknown): value is SourcePill {
  return value === "radio" || value === "local" || value === "favorites" || value === "custom";
}

function sanitizeViz(value: unknown): VizMode {
  if (value === "spectrum") return "bars";
  if (value === "scope") return "scope";
  return isViz(value) ? value : DEFAULT_STATE.viz;
}

function sanitizeSpeed(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 1;
  const stepped = Math.round(value * 4) / 4;
  return Math.min(2, Math.max(0.5, stepped));
}

function sanitizeStation(value: unknown): Station | null {
  if (!value || typeof value !== "object") return null;
  const station = value as Partial<Station>;
  if (typeof station.id !== "string" || typeof station.name !== "string") return null;
  if (!Array.isArray(station.urls) || station.urls.length === 0) return null;
  const urls = station.urls.filter((url): url is string => typeof url === "string" && /^https?:\/\//i.test(url));
  if (urls.length === 0) return null;
  return {
    id: station.id,
    name: station.name.slice(0, 120),
    genre: typeof station.genre === "string" ? station.genre.slice(0, 80) : "Custom stream",
    genreKey: typeof station.genreKey === "string" ? station.genreKey : "customStream",
    urls,
    bitrate: typeof station.bitrate === "number" ? station.bitrate : 0,
    builtin: false,
    homepage: typeof station.homepage === "string" ? station.homepage : undefined,
    country: typeof station.country === "string" ? station.country.slice(0, 80) : undefined,
    language: typeof station.language === "string" ? station.language.slice(0, 80) : undefined,
    tags: typeof station.tags === "string" ? station.tags.slice(0, 160) : undefined,
    codec: typeof station.codec === "string" ? station.codec.slice(0, 24) : undefined,
    hls: Boolean(station.hls),
    radioBrowserUuid: typeof station.radioBrowserUuid === "string" ? station.radioBrowserUuid : undefined,
  };
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(KEY);
    const themeOnly = localStorage.getItem("cliamp.theme");
    if (!raw) {
      const state = structuredClone(DEFAULT_STATE);
      if (isTheme(themeOnly)) state.theme = themeOnly;
      return state;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState> & { viz?: unknown; eqOpen?: unknown };
    const eq = parsed.eq ?? DEFAULT_EQ;
    const gains = Array.isArray(eq.gains) ? eq.gains.slice(0, 10).map(clampGain) : [...DEFAULT_EQ.gains];
    while (gains.length < 10) gains.push(0);
    return {
      theme: isTheme(parsed.theme) ? parsed.theme : isTheme(themeOnly) ? themeOnly : DEFAULT_STATE.theme,
      volume: typeof parsed.volume === "number" ? Math.min(1, Math.max(0, parsed.volume)) : DEFAULT_STATE.volume,
      muted: Boolean(parsed.muted),
      shuffle: Boolean(parsed.shuffle),
      repeat: isRepeat(parsed.repeat) ? parsed.repeat : "off",
      viz: sanitizeViz(parsed.viz),
      speed: sanitizeSpeed(parsed.speed),
      sourcePill: isSourcePill(parsed.sourcePill) ? parsed.sourcePill : "radio",
      eq: {
        enabled: eq.enabled !== false,
        preset: typeof eq.preset === "string" ? eq.preset : "Flat",
        preamp: clampGain(typeof eq.preamp === "number" ? eq.preamp : 0),
        gains,
      },
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter((id) => typeof id === "string") : [],
      customStations: Array.isArray(parsed.customStations)
        ? parsed.customStations.map(sanitizeStation).filter((station): station is Station => station !== null)
        : [],
      hiddenBuiltins: Array.isArray(parsed.hiddenBuiltins)
        ? parsed.hiddenBuiltins.filter((id) => typeof id === "string")
        : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state: PersistedState): void {
  localStorage.setItem(KEY, JSON.stringify(state));
  localStorage.setItem("cliamp.theme", state.theme);
}
