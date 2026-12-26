export interface PlaylistEntry {
  name: string;
  url: string;
}

export function safeHttpUrl(raw: string, pageProtocol = location.protocol): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (pageProtocol === "https:" && url.protocol === "http:") {
      url.protocol = "https:";
    }
    return url.toString();
  } catch {
    return null;
  }
}

function titleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const last = parsed.pathname.split("/").filter(Boolean).pop();
    return decodeURIComponent(last || parsed.hostname);
  } catch {
    return url;
  }
}

export function parsePlaylist(text: string, baseUrl?: string): PlaylistEntry[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const entries: PlaylistEntry[] = [];
  const plsTitles = new Map<number, string>();
  const plsFiles = new Map<number, string>();

  const resolve = (value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      const absolute = baseUrl ? new URL(trimmed, baseUrl).toString() : trimmed;
      return safeHttpUrl(absolute);
    } catch {
      return safeHttpUrl(trimmed);
    }
  };

  let pendingTitle = "";
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const fileMatch = /^File(\d+)\s*=\s*(.+)$/i.exec(line);
    if (fileMatch) {
      plsFiles.set(Number(fileMatch[1]), fileMatch[2]);
      continue;
    }
    const titleMatch = /^Title(\d+)\s*=\s*(.+)$/i.exec(line);
    if (titleMatch) {
      plsTitles.set(Number(titleMatch[1]), titleMatch[2]);
      continue;
    }
    if (line.startsWith("#EXTINF:")) {
      const comma = line.indexOf(",");
      pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : "";
      continue;
    }
    if (line.startsWith("#") || line.startsWith("[")) continue;

    const url = resolve(line);
    if (!url) continue;
    entries.push({ name: pendingTitle || titleFromUrl(url), url });
    pendingTitle = "";
  }

  if (plsFiles.size > 0) {
    const indexes = [...plsFiles.keys()].sort((a, b) => a - b);
    for (const index of indexes) {
      const url = resolve(plsFiles.get(index) ?? "");
      if (!url) continue;
      entries.push({
        name: plsTitles.get(index) || titleFromUrl(url),
        url,
      });
    }
  }

  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}

export function looksLikePlaylist(text: string, contentType: string, url: string): boolean {
  const type = contentType.toLowerCase();
  if (type.includes("mpegurl") || type.includes("scpls") || type.includes("x-scpls")) return true;
  if (/\.(m3u8?|pls)(\?|$)/i.test(url)) return true;
  const head = text.slice(0, 400).toLowerCase();
  return head.includes("#extm3u") || head.includes("[playlist]") || head.includes("file1=");
}
