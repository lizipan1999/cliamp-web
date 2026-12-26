export const EQ_FREQS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
export const EQ_LABELS = ["60", "170", "310", "600", "1K", "3K", "6K", "12K", "14K", "16K"];

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "Lo-Fi": [4, 3, 1, -2, -4, -3, -1, 1, 2, 2],
  "Bass Boost": [8, 6, 4, 2, 0, 0, 0, 0, 0, 0],
  Rock: [5, 3, -1, -2, -1, 2, 4, 5, 5, 5],
  Electronic: [5, 4, 1, 0, -2, 2, 1, 3, 4, 5],
  Jazz: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
  Classical: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4],
  Vocal: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
};

export const EQ_PRESET_NAMES = [...Object.keys(EQ_PRESETS), "Custom"];

export function clampGain(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-12, Math.min(12, Math.round(value * 10) / 10));
}
