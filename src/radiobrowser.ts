import type { Station } from "./types";

const FALLBACK_MIRRORS = ["de1.api.radio-browser.info", "fi1.api.radio-browser.info", "at1.api.radio-browser.info"];

export interface RadioBrowserStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage?: string;
  tags?: string;
  country?: string;
  countrycode?: string;
  language?: string;
  codec?: string;
  bitrate?: number;
  hls?: number;
  lastcheckok?: number;
}

export interface RadioSearchQuery {
  name?: string;
  country?: string;
  language?: string;
  limit?: number;
}

let mirrors: string[] | null = null;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = current;
  }
  return copy;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function discoverMirrors(): Promise<string[]> {
  if (mirrors && mirrors.length > 0) return mirrors;
  try {
    const servers = await fetchJson<{ name?: string }[]>("https://all.api.radio-browser.info/json/servers");
    const names = [...new Set(servers.map((server) => server.name).filter((name): name is string => Boolean(name)))];
    mirrors = shuffle(names.length > 0 ? names : FALLBACK_MIRRORS);
  } catch {
    mirrors = shuffle(FALLBACK_MIRRORS);
  }
  return mirrors;
}

async function rbFetch<T>(path: string): Promise<T> {
  const hosts = await discoverMirrors();
  let lastError: unknown;
  for (const host of hosts) {
    try {
      return await fetchJson<T>(`https://${host}${path}`);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Radio Browser request failed");
}

function encode(value: string): string {
  return encodeURIComponent(value.trim());
}

export function isHlsStation(station: Pick<RadioBrowserStation, "url" | "url_resolved" | "codec" | "hls">): boolean {
  const url = `${station.url_resolved || ""} ${station.url || ""}`;
  return station.hls === 1 || /\.m3u8(\?|$)/i.test(url) || (station.codec || "").toUpperCase() === "HLS";
}

export function playableStreamUrl(raw: string, pageProtocol = location.protocol): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (pageProtocol === "https:" && url.protocol === "http:") return null;
    if (/\.m3u8(\?|$)/i.test(url.pathname + url.search)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function toStation(entry: RadioBrowserStation): Station | null {
  const resolved = entry.url_resolved || entry.url;
  if (!entry.stationuuid || !entry.name || !resolved) return null;
  const tags = (entry.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 4).join(", ");
  return {
    id: `rb-${entry.stationuuid}`,
    name: entry.name.slice(0, 120),
    genre: tags || entry.country || "Radio Browser",
    urls: [resolved, entry.url].filter((url, index, list) => Boolean(url) && list.indexOf(url) === index),
    bitrate: typeof entry.bitrate === "number" ? entry.bitrate : 0,
    builtin: false,
    homepage: entry.homepage,
    country: entry.country,
    language: entry.language,
    tags,
    codec: entry.codec,
    hls: isHlsStation(entry),
    radioBrowserUuid: entry.stationuuid,
  };
}

export async function searchRadioBrowser(query: RadioSearchQuery): Promise<RadioBrowserStation[]> {
  const params = new URLSearchParams({
    hidebroken: "true",
    order: query.name || query.country || query.language ? "votes" : "clickcount",
    reverse: "true",
    limit: String(query.limit ?? 40),
  });
  if (query.name?.trim()) params.set("name", query.name.trim());
  if (query.country?.trim()) {
    const country = query.country.trim();
    if (/^[a-z]{2}$/i.test(country)) params.set("countrycode", country.toUpperCase());
    else params.set("country", country);
  }
  if (query.language?.trim()) params.set("language", query.language.trim());
  return rbFetch<RadioBrowserStation[]>(`/json/stations/search?${params.toString()}`);
}

export async function clickRadioBrowser(uuid: string): Promise<RadioBrowserStation | null> {
  try {
    const result = await rbFetch<{ ok?: boolean; url?: string; name?: string }>(`/json/url/${encode(uuid)}`);
    if (!result?.url) return null;
    return {
      stationuuid: uuid,
      name: result.name || "",
      url: result.url,
      url_resolved: result.url,
    };
  } catch {
    return null;
  }
}
