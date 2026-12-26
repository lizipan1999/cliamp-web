import type { VizMode } from "./types";

const BLOCKS = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
const SCOPE_CHARS = ["─", "▁", "▂", "▃", "▄", "▅", "▆", "▇"];

export class Visualizer {
  private target: HTMLElement;
  private analyser: AnalyserNode | null = null;
  private mode: VizMode = "bars";
  private playing = false;
  private bypassed = false;
  private frame = 0;
  private raf = 0;
  private freq = new Uint8Array(1024);
  private time = new Uint8Array(2048);
  private last = "";

  constructor(target: HTMLElement) {
    this.target = target;
  }

  setAnalyser(analyser: AnalyserNode | null): void {
    this.analyser = analyser;
  }

  setMode(mode: VizMode): void {
    this.mode = mode;
    this.last = "";
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  setBypassed(bypassed: boolean): void {
    this.bypassed = bypassed;
  }

  start(): void {
    if (this.raf) return;
    const tick = () => {
      this.draw();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private draw(): void {
    this.frame += 1;
    const cols = Math.max(16, Math.floor(this.target.clientWidth / 8) || 48);
    const rows = Math.max(3, Math.floor(this.target.clientHeight / 16) || 5);
    let text = "";
    if (this.mode === "off") {
      text = Array.from({ length: rows }, () => " ".repeat(cols)).join("\n");
    } else if (this.mode === "scope") {
      text = this.renderScope(cols, rows);
    } else if (this.mode === "mirror") {
      text = this.renderMirror(cols, rows);
    } else {
      text = this.renderBars(cols, rows);
    }
    if (text !== this.last) {
      this.target.textContent = text;
      this.last = text;
    }
  }

  private sampleSpectrum(bars: number): number[] {
    const values = new Array<number>(bars).fill(0);
    if (this.analyser && !this.bypassed && this.playing) {
      if (this.freq.length !== this.analyser.frequencyBinCount) {
        this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      }
      this.analyser.getByteFrequencyData(this.freq);
      const usable = Math.floor(this.freq.length * 0.72);
      for (let i = 0; i < bars; i += 1) {
        const start = Math.floor((i / bars) ** 1.35 * usable);
        const end = Math.max(start + 1, Math.floor(((i + 1) / bars) ** 1.35 * usable));
        let sum = 0;
        for (let j = start; j < end; j += 1) sum += this.freq[j] ?? 0;
        values[i] = sum / (end - start) / 255;
      }
      return values;
    }

    const t = this.frame / 18;
    for (let i = 0; i < bars; i += 1) {
      if (!this.playing) {
        values[i] = 0.04 + 0.02 * Math.sin(t + i);
      } else {
        const wave =
          0.28 +
          0.22 * Math.sin(t * 1.7 + i * 0.45) +
          0.16 * Math.sin(t * 0.9 + i * 0.18) +
          0.1 * Math.sin(t * 2.6 + i);
        values[i] = Math.max(0.06, Math.min(0.92, wave * (this.bypassed ? 0.85 : 0.35)));
      }
    }
    return values;
  }

  private renderBars(cols: number, rows: number): string {
    const values = this.sampleSpectrum(cols);
    const lines: string[] = [];
    for (let row = 0; row < rows; row += 1) {
      const fromBottom = rows - 1 - row;
      let line = "";
      for (let i = 0; i < cols; i += 1) {
        const filled = (values[i] ?? 0) * rows;
        if (filled >= fromBottom + 1) line += "█";
        else if (filled > fromBottom) {
          const frac = filled - fromBottom;
          line += BLOCKS[Math.max(1, Math.min(8, Math.round(frac * 8)))] ?? "▄";
        } else line += " ";
      }
      lines.push(line);
    }
    return lines.join("\n");
  }

  private renderMirror(cols: number, rows: number): string {
    const values = this.sampleSpectrum(cols);
    const mid = (rows - 1) / 2;
    const lines: string[] = [];
    for (let row = 0; row < rows; row += 1) {
      let line = "";
      for (let i = 0; i < cols; i += 1) {
        const reach = (values[i] ?? 0) * mid;
        const dist = Math.abs(row - mid);
        if (dist <= reach) line += dist > reach - 0.6 ? "▄" : "█";
        else line += row === Math.round(mid) ? "─" : " ";
      }
      lines.push(line);
    }
    return lines.join("\n");
  }

  private renderScope(cols: number, rows: number): string {
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => " "));
    const mid = Math.floor(rows / 2);
    for (let x = 0; x < cols; x += 1) grid[mid]![x] = "─";

    const sampleAt = (index: number): number => {
      if (this.analyser && !this.bypassed && this.playing) {
        if (this.time.length !== this.analyser.fftSize) {
          this.time = new Uint8Array(this.analyser.fftSize);
        }
        this.analyser.getByteTimeDomainData(this.time);
        const at = Math.floor((index / Math.max(1, cols - 1)) * (this.time.length - 1));
        return ((this.time[at] ?? 128) - 128) / 128;
      }
      const t = this.frame / 10;
      const n = index / Math.max(1, cols - 1);
      if (!this.playing) return 0.04 * Math.sin(n * 10 + t);
      return 0.55 * Math.sin(n * 18 + t) + 0.22 * Math.sin(n * 41 + t * 1.7);
    };

    for (let x = 0; x < cols; x += 1) {
      const value = Math.max(-1, Math.min(1, sampleAt(x)));
      const y = Math.round((1 - (value + 1) / 2) * (rows - 1));
      const row = Math.max(0, Math.min(rows - 1, y));
      grid[row]![x] = SCOPE_CHARS[Math.min(SCOPE_CHARS.length - 1, Math.abs(row - mid))] ?? "▄";
    }
    return grid.map((line) => line.join("")).join("\n");
  }
}
