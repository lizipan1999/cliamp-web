import type { ThemeId } from "./types";

export const THEMES: { id: ThemeId; label: string }[] = [
  { id: "tokyo-night", label: "Tokyo Night" },
  { id: "classic-winamp", label: "Classic Winamp" },
  { id: "catppuccin", label: "Catppuccin Mocha" },
  { id: "gruvbox", label: "Gruvbox Dark" },
  { id: "nord", label: "Nord" },
];

export function nextTheme(current: ThemeId): ThemeId {
  const index = THEMES.findIndex((theme) => theme.id === current);
  return THEMES[(index + 1) % THEMES.length].id;
}

export function themeLabel(id: ThemeId): string {
  return THEMES.find((theme) => theme.id === id)?.label ?? id;
}
