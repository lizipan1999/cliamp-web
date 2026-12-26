import type Hls from "hls.js";
import { EQ_FREQS, clampGain } from "./eq";
import type { EqState } from "./types";

export type EngineMode = "webaudio" | "direct";

export interface EngineEvents {
  onStatus?: () => void;
  onEnded?: () => void;
  onTime?: () => void;
}

interface LoadRequest {
  urls: string[];
  live: boolean;
  preferCors: boolean;
}

export class AudioEngine {
  audio: HTMLAudioElement;
  private host: HTMLElement;
  private context: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preamp: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private volumeNode: GainNode | null = null;
  private mode: EngineMode = "direct";
  private captured = false;
  private graphReady = false;
  private volume = 0.82;
  private muted = false;
  private playbackRate = 1;
  private eq: EqState = {
    enabled: true,
    preset: "Flat",
    preamp: 0,
    gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
  private generation = 0;
  private live = false;
  private connecting = false;
  private lastError: string | null = null;
  private events: EngineEvents;
  private hls: Hls | null = null;

  constructor(host: HTMLElement, events: EngineEvents = {}) {
    this.host = host;
    this.events = events;
    this.audio = this.createAudio(false);
  }

  getMode(): EngineMode {
    return this.mode;
  }

  isBypassed(): boolean {
    return this.mode !== "webaudio" || !this.graphReady;
  }

  getAnalyser(): AnalyserNode | null {
    return this.mode === "webaudio" ? this.analyser : null;
  }

  getError(): string | null {
    return this.lastError;
  }

  isLive(): boolean {
    return this.live;
  }

  isConnecting(): boolean {
    return this.connecting;
  }

  async unlock(): Promise<void> {
    const context = this.ensureContext();
    if (context.state === "suspended") {
      await context.resume();
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyOutput();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyOutput();
  }

  setPlaybackRate(rate: number): void {
    this.playbackRate = Math.min(2, Math.max(0.5, rate));
    this.audio.playbackRate = this.playbackRate;
  }

  setEq(eq: EqState): void {
    this.eq = {
      enabled: eq.enabled,
      preset: eq.preset,
      preamp: clampGain(eq.preamp),
      gains: eq.gains.map(clampGain),
    };
    this.applyEq();
  }

  getCurrentTime(): number {
    return this.audio.currentTime || 0;
  }

  getDuration(): number {
    const duration = this.audio.duration;
    return Number.isFinite(duration) ? duration : 0;
  }

  seek(seconds: number): void {
    if (this.live) return;
    const duration = this.getDuration();
    if (!duration) return;
    this.audio.currentTime = Math.min(duration, Math.max(0, seconds));
  }

  seekBy(delta: number): void {
    this.seek(this.getCurrentTime() + delta);
  }

  async play(): Promise<void> {
    this.lastError = null;
    await this.unlock();
    if (!this.audio.src) return;
    await this.audio.play();
  }

  pause(): void {
    this.audio.pause();
  }

  stop(): void {
    this.generation += 1;
    this.destroyHls();
    this.audio.pause();
    if (!this.live) {
      try {
        this.audio.currentTime = 0;
      } catch {
        // Ignore seek failures on an unloaded element.
      }
    } else {
      this.audio.removeAttribute("src");
      this.audio.load();
    }
    this.connecting = false;
    this.events.onStatus?.();
  }

  async loadAndPlay(request: LoadRequest): Promise<void> {
    const token = ++this.generation;
    this.live = request.live;
    this.lastError = null;
    this.connecting = true;
    this.events.onStatus?.();

    const urls = request.urls.filter(Boolean);
    let lastFailure = "failed";

    for (const url of urls) {
      if (token !== this.generation) return;
      const hls = isHlsUrl(url);

      if (request.preferCors) {
        const corsResult = await this.trySource(url, true, true, token);
        if (token !== this.generation) return;
        if (corsResult === "ok" || corsResult === "aborted") return;
        lastFailure = corsResult;
      }

      const localOrFallback = await this.trySource(url, false, request.preferCors ? false : true, token);
      if (token !== this.generation) return;
      if (localOrFallback === "ok" || localOrFallback === "aborted") return;
      lastFailure = localOrFallback;

      if (!request.preferCors) {
        const direct = await this.trySource(url, false, false, token);
        if (token !== this.generation) return;
        if (direct === "ok" || direct === "aborted") return;
        lastFailure = direct;
      }

      if (hls && lastFailure === "failed") lastFailure = "hls";
    }

    if (token !== this.generation) return;
    this.connecting = false;
    this.lastError = lastFailure;
    this.events.onStatus?.();
  }

  private async trySource(
    url: string,
    cors: boolean,
    webaudio: boolean,
    token: number,
  ): Promise<"ok" | "aborted" | string> {
    this.prepareElement(cors, webaudio);
    this.mode = webaudio ? "webaudio" : "direct";
    const hls = isHlsUrl(url);

    try {
      await this.unlock();
      if (hls) {
        const attached = await this.attachHls(url);
        if (!attached) return "hls-unsupported";
      } else {
        this.audio.src = url;
        this.audio.load();
      }
      if (webaudio) this.attachGraph();
      if (webaudio && !this.graphReady) {
        this.mode = "direct";
      }
      await this.audio.play();
      if (token !== this.generation) return "aborted";
      await this.waitUntilAudible(token);
      if (token !== this.generation) return "aborted";
      this.connecting = false;
      this.lastError = null;
      this.applyOutput();
      this.events.onStatus?.();
      return "ok";
    } catch (error) {
      if (token !== this.generation) return "aborted";
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        this.connecting = false;
        this.lastError = "press-play";
        this.events.onStatus?.();
        return "ok";
      }
      this.audio.pause();
      if (error instanceof Error && error.message.includes("timed out")) return "timeout";
      if (error instanceof Error && error.message.startsWith("hls")) return error.message;
      return hls ? "hls" : "failed";
    }
  }

  private waitUntilAudible(token: number): Promise<void> {
    if (this.audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !this.audio.error) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("timeout"));
      }, 14000);

      const onReady = () => {
        cleanup();
        if (token !== this.generation) resolve();
        else resolve();
      };
      const onError = () => {
        cleanup();
        const mediaError = this.audio.error;
        reject(new Error(mediaError ? "failed" : "failed"));
      };
      const cleanup = () => {
        window.clearTimeout(timeout);
        this.audio.removeEventListener("playing", onReady);
        this.audio.removeEventListener("loadeddata", onReady);
        this.audio.removeEventListener("error", onError);
      };
      this.audio.addEventListener("playing", onReady);
      this.audio.addEventListener("loadeddata", onReady);
      this.audio.addEventListener("error", onError);
    });
  }

  private async attachHls(url: string): Promise<boolean> {
    this.destroyHls();
    if (canPlayNativeHls(this.audio)) {
      this.audio.src = url;
      this.audio.load();
      return true;
    }
    const HlsCtor = (await import("hls.js")).default;
    if (!HlsCtor.isSupported()) return false;
    await new Promise<void>((resolve, reject) => {
      const hls = new HlsCtor({ enableWorker: true });
      this.hls = hls;
      const timeout = window.setTimeout(() => {
        cleanup();
        reject(new Error("timeout"));
      }, 14000);
      const onParsed = () => {
        cleanup();
        resolve();
      };
      const onError = (_event: string, data: { fatal?: boolean }) => {
        if (!data.fatal) return;
        cleanup();
        reject(new Error("hls"));
      };
      const cleanup = () => {
        window.clearTimeout(timeout);
        hls.off(HlsCtor.Events.MANIFEST_PARSED, onParsed);
        hls.off(HlsCtor.Events.ERROR, onError);
      };
      hls.on(HlsCtor.Events.MANIFEST_PARSED, onParsed);
      hls.on(HlsCtor.Events.ERROR, onError);
      hls.loadSource(url);
      hls.attachMedia(this.audio);
    });
    return true;
  }

  private destroyHls(): void {
    if (!this.hls) return;
    this.hls.destroy();
    this.hls = null;
  }

  private prepareElement(cors: boolean, webaudio: boolean): void {
    this.destroyHls();
    const needsFresh = this.captured || this.audio.crossOrigin === "anonymous" !== cors;
    if (needsFresh || (!webaudio && this.captured)) {
      this.replaceAudio(cors);
      return;
    }
    this.audio.pause();
    this.audio.removeAttribute("src");
    if (cors) this.audio.crossOrigin = "anonymous";
    else {
      this.audio.removeAttribute("crossorigin");
    }
  }

  private replaceAudio(cors: boolean): void {
    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio.load();
    this.audio.remove();
    this.disconnectGraph();
    this.captured = false;
    this.graphReady = false;
    this.source = null;
    this.audio = this.createAudio(cors);
  }

  private createAudio(cors: boolean): HTMLAudioElement {
    const audio = document.createElement("audio");
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audio.hidden = true;
    audio.playbackRate = this.playbackRate;
    if (cors) audio.crossOrigin = "anonymous";
    this.host.append(audio);
    this.bindAudio(audio);
    return audio;
  }

  private ensureContext(): AudioContext {
    if (!this.context) {
      const Ctor =
        window.AudioContext ||
        (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error("Web Audio is not available in this browser.");
      this.context = new Ctor();
    }
    return this.context;
  }

  private attachGraph(): void {
    if (this.graphReady && this.source && this.captured) {
      this.mode = "webaudio";
      this.applyEq();
      this.applyOutput();
      return;
    }
    const context = this.ensureContext();
    try {
      this.source = context.createMediaElementSource(this.audio);
      this.captured = true;
    } catch {
      this.mode = "direct";
      this.graphReady = false;
      return;
    }

    this.preamp = context.createGain();
    this.filters = EQ_FREQS.map((frequency) => {
      const filter = context.createBiquadFilter();
      filter.type = "peaking";
      filter.frequency.value = frequency;
      filter.Q.value = 1.15;
      filter.gain.value = 0;
      return filter;
    });
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.72;
    this.volumeNode = context.createGain();

    let node: AudioNode = this.source;
    node.connect(this.preamp);
    node = this.preamp;
    for (const filter of this.filters) {
      node.connect(filter);
      node = filter;
    }
    node.connect(this.analyser);
    this.analyser.connect(this.volumeNode);
    this.volumeNode.connect(context.destination);

    this.graphReady = true;
    this.mode = "webaudio";
    this.applyEq();
    this.applyOutput();
  }

  private disconnectGraph(): void {
    try {
      this.source?.disconnect();
      this.preamp?.disconnect();
      this.filters.forEach((filter) => filter.disconnect());
      this.analyser?.disconnect();
      this.volumeNode?.disconnect();
    } catch {
      // Nodes may already be disconnected with the previous element.
    }
    this.filters = [];
    this.preamp = null;
    this.analyser = null;
    this.volumeNode = null;
  }

  private applyEq(): void {
    if (!this.preamp || this.filters.length === 0) return;
    const enabled = this.eq.enabled && this.mode === "webaudio";
    this.preamp.gain.value = enabled ? dbToGain(this.eq.preamp) : 1;
    this.filters.forEach((filter, index) => {
      filter.gain.value = enabled ? (this.eq.gains[index] ?? 0) : 0;
    });
  }

  private applyOutput(): void {
    const level = this.muted ? 0 : this.volume;
    if (this.mode === "webaudio" && this.volumeNode && this.graphReady) {
      this.audio.volume = 1;
      this.audio.muted = false;
      this.volumeNode.gain.value = level;
    } else {
      this.audio.muted = this.muted;
      this.audio.volume = this.volume;
    }
    this.audio.playbackRate = this.playbackRate;
  }

  private bindAudio(audio: HTMLAudioElement): void {
    audio.addEventListener("play", () => this.events.onStatus?.());
    audio.addEventListener("pause", () => this.events.onStatus?.());
    audio.addEventListener("playing", () => {
      this.connecting = false;
      this.events.onStatus?.();
    });
    audio.addEventListener("waiting", () => {
      if (!audio.paused) {
        this.connecting = true;
        this.events.onStatus?.();
      }
    });
    audio.addEventListener("timeupdate", () => this.events.onTime?.());
    audio.addEventListener("durationchange", () => this.events.onTime?.());
    audio.addEventListener("ended", () => this.events.onEnded?.());
  }
}

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function isHlsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return /\.m3u8(\?|$)/i.test(`${parsed.pathname}${parsed.search}`);
  } catch {
    return /\.m3u8(\?|$)/i.test(url);
  }
}

function canPlayNativeHls(audio: HTMLAudioElement): boolean {
  return audio.canPlayType("application/vnd.apple.mpegurl") !== "" || audio.canPlayType("application/x-mpegURL") !== "";
}
