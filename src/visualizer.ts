import type { VizMode } from "./types";

export class Visualizer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private analyser: AnalyserNode | null = null;
  private mode: VizMode = "spectrum";
  private playing = false;
  private bypassed = false;
  private peaks: number[] = [];
  private frame = 0;
  private raf = 0;
  private freq = new Uint8Array(1024);
  private time = new Uint8Array(2048);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable.");
    this.ctx = ctx;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  setAnalyser(analyser: AnalyserNode | null): void {
    this.analyser = analyser;
  }

  setMode(mode: VizMode): void {
    this.mode = mode;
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

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(rect.width * dpr));
    const height = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  private draw(): void {
    this.frame += 1;
    this.resize();
    const { width, height } = this.canvas;
    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue("--lcd-bg").trim() || "#101018";
    const fg = styles.getPropertyValue("--lcd-fg").trim() || "#9ece6a";
    const accent = styles.getPropertyValue("--accent").trim() || "#7aa2f7";
    const dim = styles.getPropertyValue("--lcd-dim").trim() || "#3b4261";

    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, width, height);

    if (this.mode === "scope") {
      this.drawScope(width, height, fg, dim);
    } else {
      this.drawSpectrum(width, height, fg, accent, dim);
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

  private drawSpectrum(width: number, height: number, fg: string, accent: string, dim: string): void {
    const bars = width < 420 ? 24 : 40;
    const values = this.sampleSpectrum(bars);
    if (this.peaks.length !== bars) this.peaks = new Array(bars).fill(0);
    const gap = Math.max(1, Math.floor(width * 0.006));
    const barWidth = (width - gap * (bars + 1)) / bars;

    for (let i = 0; i < bars; i += 1) {
      const value = values[i] ?? 0;
      this.peaks[i] = Math.max(value, (this.peaks[i] ?? 0) - 0.018);
      const barHeight = Math.max(2, value * (height - 8));
      const x = gap + i * (barWidth + gap);
      const y = height - barHeight - 3;
      const gradient = this.ctx.createLinearGradient(0, height, 0, 0);
      gradient.addColorStop(0, fg);
      gradient.addColorStop(1, accent);
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(x, y, barWidth, barHeight);
      const peakY = height - (this.peaks[i] ?? 0) * (height - 8) - 4;
      this.ctx.fillStyle = dim;
      this.ctx.fillRect(x, peakY, barWidth, 2);
    }
  }

  private drawScope(width: number, height: number, fg: string, dim: string): void {
    this.ctx.strokeStyle = dim;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(0, height / 2);
    this.ctx.lineTo(width, height / 2);
    this.ctx.stroke();

    this.ctx.strokeStyle = fg;
    this.ctx.lineWidth = Math.max(1.5, width / 480);
    this.ctx.beginPath();

    if (this.analyser && !this.bypassed && this.playing) {
      if (this.time.length !== this.analyser.fftSize) {
        this.time = new Uint8Array(this.analyser.fftSize);
      }
      this.analyser.getByteTimeDomainData(this.time);
      for (let i = 0; i < this.time.length; i += 1) {
        const x = (i / (this.time.length - 1)) * width;
        const y = ((this.time[i] ?? 128) / 255) * height;
        if (i === 0) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
    } else {
      const t = this.frame / 10;
      for (let x = 0; x < width; x += 1) {
        const n = x / width;
        const amp = this.playing ? height * 0.28 : height * 0.04;
        const y =
          height / 2 +
          Math.sin(n * 18 + t) * amp * 0.6 +
          Math.sin(n * 41 + t * 1.7) * amp * 0.25;
        if (x === 0) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
    }
    this.ctx.stroke();
  }
}
