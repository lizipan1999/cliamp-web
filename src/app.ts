import { AudioEngine } from "./engine";
import { EQ_LABELS, EQ_PRESET_NAMES, EQ_PRESETS, clampGain } from "./eq";
import {
  detectLang,
  presetKey,
  saveLang,
  statusKey,
  t,
  themeKey,
  vizKey,
  type Lang,
  type MessageKey,
} from "./i18n";
import { looksLikePlaylist, parsePlaylist, safeHttpUrl } from "./playlists";
import {
  clickRadioBrowser,
  playableStreamUrl,
  searchRadioBrowser,
  toStation,
  type RadioBrowserStation,
} from "./radiobrowser";
import { BUILTIN_STATIONS } from "./stations";
import { loadState, saveState } from "./storage";
import { THEMES } from "./themes";
import type {
  FocusPane,
  LocalTrack,
  OverlayKind,
  PlaybackStatus,
  PlaylistItem,
  RepeatMode,
  SourceKind,
  SourcePill,
  Station,
  ThemeId,
  VizMode,
} from "./types";
import { Visualizer } from "./visualizer";

const AUDIO_EXT = /\.(mp3|flac|wav|ogg|oga|m4a|aac|opus|webm)$/i;
const FOCUS_ORDER: FocusPane[] = ["playlist", "source", "volume", "eq", "shuffle", "repeat", "speed"];
const SOURCE_PILLS: SourcePill[] = ["radio", "local", "favorites", "custom"];
const VIZ_MODES: VizMode[] = ["bars", "mirror", "scope", "off"];
const REPEAT_ORDER: RepeatMode[] = ["off", "all", "one"];

export class CliampApp {
  private root: HTMLElement;
  private state = loadState();
  private lang: Lang = detectLang();
  private engine!: AudioEngine;
  private visualizer: Visualizer | null = null;
  private fullVisualizer: Visualizer | null = null;
  private stations: Station[] = [];
  private queue: LocalTrack[] = [];
  private order: number[] = [];
  private source: SourceKind | null = null;
  private stationId: string | null = null;
  private trackId: string | null = null;
  private stopped = true;
  private listenStarted = 0;
  private listenAccum = 0;
  private focus: FocusPane = "playlist";
  private cursor = 0;
  private eqBand = 0;
  private overlay: OverlayKind = "none";
  private overlayCursor = 0;
  private overlayQuery = "";
  private filterOpen = false;
  private query = "";
  private fullViz = false;
  private themeBeforePicker: ThemeId = this.state.theme;
  private vizBeforePicker: VizMode = this.state.viz;
  private radioName = "";
  private radioCountry = "";
  private radioLanguage = "";
  private radioResults: RadioBrowserStation[] = [];
  private radioLoading = false;
  private radioError: MessageKey | null = null;
  private radioSearchToken = 0;
  private statusMessage: { key: MessageKey; vars?: Record<string, string | number> } = { key: "welcome" };

  constructor(root: HTMLElement) {
    this.root = root;
    this.stations = this.composeStations();
  }

  mount(): void {
    this.applyTheme();
    this.applyDocumentLang();
    this.root.innerHTML = this.template();
    this.engine = new AudioEngine(this.root, {
      onStatus: () => this.renderTransport(),
      onTime: () => this.renderTime(),
      onEnded: () => this.onEnded(),
    });
    this.engine.setVolume(this.state.volume);
    this.engine.setMuted(this.state.muted);
    this.engine.setEq(this.state.eq);
    this.engine.setPlaybackRate(this.state.speed);
    this.visualizer = new Visualizer(this.$("#viz"));
    this.visualizer.setMode(this.state.viz);
    this.visualizer.start();
    this.bind();
    this.renderAll();
    window.setInterval(() => this.renderTime(), 250);
    window.addEventListener("keydown", (event) => this.onKey(event));
    this.bindDrops();
  }

  private tr(key: MessageKey, vars?: Record<string, string | number>): string {
    return t(this.lang, key, vars);
  }

  private composeStations(): Station[] {
    return [...BUILTIN_STATIONS, ...this.state.customStations];
  }

  private persist(): void {
    saveState(this.state);
  }

  private applyTheme(): void {
    document.documentElement.setAttribute("data-theme", this.state.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    if (meta && bg) meta.setAttribute("content", bg);
  }

  private applyDocumentLang(): void {
    document.documentElement.lang = this.lang === "zh" ? "zh-CN" : "en";
  }

  private template(): string {
    return `
      <div class="tui" id="tui">
        <div class="topstrip" id="topstrip"></div>
        <div class="nowline" id="nowline"></div>
        <pre id="viz" aria-label="${this.tr("visualizer")}"></pre>
        <div class="seekline" id="seekline"></div>
        <div class="filterline hidden" id="filter-wrap">
          <input id="filter" type="search" autocomplete="off" />
        </div>
        <div class="panes">
          <section class="pane" id="pane-playlist" data-focus="playlist">
            <div class="pane-title"><span id="playlist-title"></span><span id="playlist-meta"></span></div>
            <div class="list" id="playlist" role="listbox"></div>
          </section>
          <section class="pane settings" id="pane-settings">
            <div class="pane-title"><span id="settings-title"></span><span id="settings-focus"></span></div>
            <button type="button" class="ctrl" id="ctrl-source" data-focus="source"></button>
            <div class="pills" id="source-pills"></div>
            <button type="button" class="ctrl" id="ctrl-volume" data-focus="volume"></button>
            <button type="button" class="ctrl" id="ctrl-eq" data-focus="eq"></button>
            <div class="eq-bands" id="eq-bands"></div>
            <button type="button" class="ctrl" id="ctrl-shuffle" data-focus="shuffle"></button>
            <button type="button" class="ctrl" id="ctrl-repeat" data-focus="repeat"></button>
            <button type="button" class="ctrl" id="ctrl-speed" data-focus="speed"></button>
          </section>
        </div>
        <div class="statusline" id="status-line"></div>
        <div class="hintbar" id="hintbar"></div>
      </div>
      <div class="drop-overlay hidden" id="drop-overlay"></div>
      <div class="overlay hidden" id="overlay"></div>
      <div class="fullviz hidden" id="fullviz">
        <div class="nowline" id="fullviz-title"></div>
        <pre id="fullviz-viz"></pre>
        <div class="hintbar" id="fullviz-hints"></div>
      </div>
      <input id="file-audio" type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.oga,.m4a,.aac,.opus,.webm" multiple hidden />
    `;
  }

  private bind(): void {
    this.$("#pane-playlist").addEventListener("click", () => this.setFocus("playlist"));
    this.root.querySelectorAll<HTMLElement>("[data-focus]").forEach((node) => {
      node.addEventListener("click", (event) => {
        const pane = node.dataset.focus as FocusPane | undefined;
        if (!pane) return;
        event.stopPropagation();
        this.setFocus(pane);
        if (pane === "shuffle") this.toggleShuffle();
        if (pane === "repeat") this.cycleRepeat(1);
      });
    });
    this.$("#ctrl-volume").addEventListener("click", (event) => {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
      this.setVolume(ratio);
    });
    this.$<HTMLInputElement>("#filter").addEventListener("input", (event) => {
      this.query = (event.target as HTMLInputElement).value;
      this.cursor = 0;
      this.renderPlaylist();
    });
    this.$<HTMLInputElement>("#file-audio").addEventListener("change", (event) => {
      const input = event.target as HTMLInputElement;
      if (input.files) this.addFiles(input.files);
      input.value = "";
    });
    this.$("#seekline").addEventListener("click", (event) => {
      if (this.source !== "local") return;
      const duration = this.engine.getDuration();
      if (!duration) return;
      const rect = this.$("#seekline").getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
      this.engine.seek(duration * ratio);
      this.renderTime();
    });
  }

  private bindDrops(): void {
    const overlay = this.$("#drop-overlay");
    let depth = 0;
    window.addEventListener("dragenter", (event) => {
      event.preventDefault();
      depth += 1;
      overlay.classList.remove("hidden");
    });
    window.addEventListener("dragover", (event) => event.preventDefault());
    window.addEventListener("dragleave", (event) => {
      event.preventDefault();
      depth = Math.max(0, depth - 1);
      if (depth === 0) overlay.classList.add("hidden");
    });
    window.addEventListener("drop", (event) => {
      event.preventDefault();
      depth = 0;
      overlay.classList.add("hidden");
      const files = event.dataTransfer?.files;
      if (!files || files.length === 0) return;
      const playlist = [...files].find((file) => /\.(m3u8?|pls)$/i.test(file.name));
      if (playlist) void this.importPlaylistFile(playlist);
      this.addFiles(files);
    });
  }

  private onKey(event: KeyboardEvent): void {
    const target = event.target;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);

    if (event.key === "Escape") {
      event.preventDefault();
      this.handleEscape();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
      event.preventDefault();
      this.toggleHelp();
      return;
    }
    if (typing) return;

    if (this.fullViz) {
      this.onFullVizKey(event);
      return;
    }
    if (this.overlay !== "none") {
      this.onOverlayKey(event);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      this.cycleFocus(event.shiftKey ? -1 : 1);
      return;
    }
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      void this.togglePlay();
      return;
    }
    if (event.altKey && (event.key === "e" || event.key === "E")) {
      event.preventDefault();
      this.cyclePreset(-1);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && (event.key === "v" || event.key === "V")) {
      event.preventDefault();
      this.openVizPicker();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key;
    if (this.handleFocusedKey(event)) return;

    if (key === "s") {
      this.stop();
    } else if (key === ">" || key === ".") {
      void this.next();
    } else if (key === "<" || key === ",") {
      void this.prev();
    } else if (key === "+" || key === "=") {
      this.nudgeVolume(0.05);
    } else if (key === "-" || key === "_") {
      this.nudgeVolume(-0.05);
    } else if (key === "m" || key === "M" || key === "\\") {
      this.toggleMute();
    } else if (key === "]" ) {
      this.nudgeSpeed(0.25);
    } else if (key === "[") {
      this.nudgeSpeed(-0.25);
    } else if (key === "e") {
      this.cyclePreset(1);
    } else if (key === "o") {
      this.openFiles();
    } else if (key === "u") {
      event.preventDefault();
      this.openUrlPrompt();
    } else if (key === "R") {
      this.openRadio();
    } else if (key === "t") {
      this.openThemePicker();
    } else if (key === "v") {
      this.cycleViz(1);
    } else if (key === "f") {
      this.toggleFullViz();
    } else if (key === "?" || (key === "/" && event.shiftKey)) {
      event.preventDefault();
      this.toggleHelp();
    } else if (key === "L") {
      this.toggleLang();
    } else if (key === "/") {
      event.preventDefault();
      this.openFilter();
    } else if (key === "z") {
      this.toggleShuffle();
    } else if (key === "r") {
      this.cycleRepeat(1);
    } else if (event.shiftKey && (key === "ArrowLeft" || key === "ArrowRight") && this.source === "local") {
      event.preventDefault();
      this.engine.seekBy(key === "ArrowLeft" ? -30 : 30);
    }
  }

  private handleFocusedKey(event: KeyboardEvent): boolean {
    const key = event.key;
    if (this.focus === "playlist") {
      if (key === "j" || key === "ArrowDown") {
        event.preventDefault();
        this.moveCursor(1);
        return true;
      }
      if (key === "k" || key === "ArrowUp") {
        event.preventDefault();
        this.moveCursor(-1);
        return true;
      }
      if (key === "Enter") {
        event.preventDefault();
        void this.playCursor();
        return true;
      }
      if (key === "d" || key === "Delete") {
        this.removeCursor();
        return true;
      }
      if (key === "*" || key === "b") {
        this.favoriteCursor();
        return true;
      }
      if ((key === "ArrowLeft" || key === "ArrowRight") && this.source === "local") {
        event.preventDefault();
        this.engine.seekBy(key === "ArrowLeft" ? -5 : 5);
        return true;
      }
      return false;
    }

    const left = key === "ArrowLeft" || key === "h" || key === "ArrowDown" || key === "j";
    const right = key === "ArrowRight" || key === "l" || key === "ArrowUp" || key === "k";
    if (this.focus === "source") {
      if (key === "ArrowLeft" || key === "h") {
        this.cycleSource(-1);
        return true;
      }
      if (key === "ArrowRight" || key === "l") {
        this.cycleSource(1);
        return true;
      }
      if (key === "Enter") {
        this.applySource(this.state.sourcePill);
        return true;
      }
    }
    if (this.focus === "volume") {
      if (right) {
        this.nudgeVolume(0.05);
        return true;
      }
      if (left) {
        this.nudgeVolume(-0.05);
        return true;
      }
    }
    if (this.focus === "eq") {
      if (key === "ArrowLeft" || key === "h") {
        this.eqBand = (this.eqBand + 9) % 10;
        this.renderSettings();
        return true;
      }
      if (key === "ArrowRight" || key === "l") {
        this.eqBand = (this.eqBand + 1) % 10;
        this.renderSettings();
        return true;
      }
      if (key === "ArrowUp" || key === "k") {
        this.nudgeEq(0.5);
        return true;
      }
      if (key === "ArrowDown" || key === "j") {
        this.nudgeEq(-0.5);
        return true;
      }
    }
    if (this.focus === "shuffle") {
      if (key === "Enter" || left || right || key.startsWith("Arrow") || "hjkl".includes(key)) {
        this.toggleShuffle();
        return true;
      }
    }
    if (this.focus === "repeat") {
      if (key === "Enter" || key === "ArrowRight" || key === "ArrowUp" || key === "l" || key === "k") {
        this.cycleRepeat(1);
        return true;
      }
      if (key === "ArrowLeft" || key === "ArrowDown" || key === "h" || key === "j") {
        this.cycleRepeat(-1);
        return true;
      }
    }
    if (this.focus === "speed") {
      if (right || key === "]") {
        this.nudgeSpeed(0.25);
        return true;
      }
      if (left || key === "[") {
        this.nudgeSpeed(-0.25);
        return true;
      }
    }
    if (key === "Escape" || key === "Backspace" || key === "b") {
      this.setFocus("playlist");
      return true;
    }
    return false;
  }

  private onOverlayKey(event: KeyboardEvent): void {
    const key = event.key;
    if (this.overlay === "url") {
      if (key === "Enter") {
        event.preventDefault();
        void this.submitUrl();
      }
      return;
    }
    if (key === "/" && this.overlay !== "help") {
      event.preventDefault();
      this.$<HTMLInputElement>(this.overlay === "radio" ? "#radio-name" : "#overlay-filter")?.focus();
      return;
    }
    if (this.overlay === "radio" && (key === "*" || key === "b")) {
      this.favoriteRadioCursor();
      return;
    }
    const count = this.overlayCount();
    if (key === "j" || key === "ArrowDown") {
      event.preventDefault();
      this.overlayCursor = count === 0 ? 0 : (this.overlayCursor + 1) % count;
      this.previewOverlay();
      this.renderOverlay();
      return;
    }
    if (key === "k" || key === "ArrowUp") {
      event.preventDefault();
      this.overlayCursor = count === 0 ? 0 : (this.overlayCursor - 1 + count) % count;
      this.previewOverlay();
      this.renderOverlay();
      return;
    }
    if (key === "Enter") {
      event.preventDefault();
      this.confirmOverlay();
    }
  }

  private onFullVizKey(event: KeyboardEvent): void {
    const key = event.key;
    if (key === "f" || key === "q") {
      this.toggleFullViz();
    } else if (key === "v") {
      this.cycleViz(1);
    } else if (key === " " || key === "Spacebar") {
      event.preventDefault();
      void this.togglePlay();
    } else if (key === ">" || key === ".") {
      void this.next();
    } else if (key === "<" || key === ",") {
      void this.prev();
    } else if (key === "?" ) {
      this.toggleHelp();
    } else if (key === "L") {
      this.toggleLang();
    }
  }

  private handleEscape(): void {
    if (this.overlay !== "none") {
      this.closeOverlay(true);
      return;
    }
    if (this.fullViz) {
      this.toggleFullViz();
      return;
    }
    if (this.filterOpen) {
      this.closeFilter();
      return;
    }
    if (this.focus !== "playlist") this.setFocus("playlist");
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
  }

  private toggleLang(): void {
    this.lang = this.lang === "zh" ? "en" : "zh";
    saveLang(this.lang);
    this.applyDocumentLang();
    this.renderAll();
  }

  private setFocus(pane: FocusPane): void {
    this.focus = pane;
    this.renderFocus();
  }

  private cycleFocus(delta: number): void {
    const index = FOCUS_ORDER.indexOf(this.focus);
    this.focus = FOCUS_ORDER[(index + delta + FOCUS_ORDER.length) % FOCUS_ORDER.length] ?? "playlist";
    this.renderFocus();
  }

  private async togglePlay(): Promise<void> {
    await this.engine.unlock();
    const audio = this.engine.audio;
    if (!this.source) {
      const items = this.playlistItems();
      const item = items[this.cursor] ?? items[0];
      if (item) await this.playItem(item);
      else if (this.queue.length > 0) await this.playQueueIndex(this.order[0] ?? 0);
      else if (this.stations[0]) await this.playStation(this.stations[0].id);
      return;
    }
    if (!audio.paused && !audio.ended) {
      this.freezeListenClock();
      this.engine.pause();
      this.stopped = false;
      this.setStatus("statusPaused");
      this.renderTransport();
      return;
    }
    if (this.stopped || !audio.src) {
      if (this.source === "radio" && this.stationId) await this.playStation(this.stationId);
      else if (this.source === "local" && this.trackId) await this.playTrack(this.trackId);
      return;
    }
    try {
      await this.engine.play();
      this.stopped = false;
      this.listenStarted = Date.now();
      this.restorePlayingStatus();
    } catch {
      this.setStatus("pressPlayAgain");
    }
    this.renderTransport();
  }

  private stop(): void {
    this.freezeListenClock();
    this.engine.stop();
    this.stopped = true;
    this.setStatus("statusStopped");
    this.renderTransport();
  }

  private async next(): Promise<void> {
    if (this.source === "local" || (this.source === null && this.state.sourcePill === "local")) {
      await this.stepQueue(1);
      return;
    }
    await this.stepStation(1);
  }

  private async prev(): Promise<void> {
    if (this.source === "local") {
      if (this.engine.getCurrentTime() > 3) {
        this.engine.seek(0);
        return;
      }
      await this.stepQueue(-1);
      return;
    }
    await this.stepStation(-1);
  }

  private async stepStation(delta: number): Promise<void> {
    const list = this.visibleStations();
    if (list.length === 0) return;
    const index = Math.max(0, list.findIndex((station) => station.id === this.stationId));
    const next = list[(index + delta + list.length) % list.length];
    if (next) await this.playStation(next.id);
  }

  private async stepQueue(delta: number): Promise<void> {
    if (this.queue.length === 0) return;
    if (this.order.length !== this.queue.length) this.rebuildOrder();
    let position = this.order.findIndex((index) => this.queue[index]?.id === this.trackId);
    if (position < 0) position = 0;
    else position += delta;
    if (position < 0 || position >= this.order.length) {
      if (this.state.repeat === "all") position = (position + this.order.length) % this.order.length;
      else {
        this.stop();
        return;
      }
    }
    const queueIndex = this.order[position];
    if (queueIndex === undefined) return;
    await this.playQueueIndex(queueIndex);
  }

  private onEnded(): void {
    if (this.source !== "local") return;
    if (this.state.repeat === "one" && this.trackId) {
      void this.playTrack(this.trackId);
      return;
    }
    void this.stepQueue(1);
  }

  private async playStation(id: string): Promise<void> {
    const station = this.stations.find((item) => item.id === id);
    if (!station) return;
    this.source = "radio";
    this.stationId = id;
    this.trackId = null;
    this.stopped = false;
    this.listenStarted = Date.now();
    this.listenAccum = 0;
    this.engine.setPlaybackRate(1);
    this.setStatus("connectingTo", { name: station.name });
    this.renderAll();
    this.updateMediaSession(station.name, this.tr("radio"));
    await this.engine.loadAndPlay({ urls: station.urls, live: true, preferCors: true });
    if (this.engine.getError()) this.setStatus(this.errorKey(this.engine.getError(), "streamError"));
    else this.statusMessage = { key: "welcome" };
    this.renderTransport();
  }

  private async playTrack(id: string): Promise<void> {
    const index = this.queue.findIndex((track) => track.id === id);
    if (index >= 0) await this.playQueueIndex(index);
  }

  private async playQueueIndex(index: number): Promise<void> {
    const track = this.queue[index];
    if (!track) return;
    this.source = "local";
    this.trackId = track.id;
    this.stationId = null;
    this.stopped = false;
    this.engine.setPlaybackRate(this.state.speed);
    this.setStatus("playingTrack", { name: track.name });
    this.renderAll();
    this.updateMediaSession(track.name, this.tr("local"));
    await this.engine.loadAndPlay({ urls: [track.url], live: false, preferCors: false });
    this.engine.setPlaybackRate(this.state.speed);
    if (this.engine.getError()) this.setStatus(this.errorKey(this.engine.getError(), "fileError"));
    this.renderTransport();
  }

  private async playItem(item: PlaylistItem): Promise<void> {
    if (item.kind === "track") await this.playTrack(item.id);
    else await this.playStation(item.id);
  }

  private async playCursor(): Promise<void> {
    const item = this.playlistItems()[this.cursor];
    if (item) await this.playItem(item);
  }

  private addFiles(fileList: FileList | File[]): void {
    const files = [...fileList].filter((file) => file.type.startsWith("audio/") || AUDIO_EXT.test(file.name));
    if (files.length === 0) return;
    for (const file of files) {
      this.queue.push({
        id: `local-${crypto.randomUUID()}`,
        name: file.name.replace(/\.[^.]+$/, ""),
        url: URL.createObjectURL(file),
        size: file.size,
        type: file.type || "audio",
      });
    }
    this.rebuildOrder();
    this.state.sourcePill = "local";
    this.persist();
    this.cursor = Math.max(0, this.playlistItems().length - files.length);
    this.setStatus(files.length === 1 ? "addedFiles" : "addedFilesPlural", { count: files.length });
    this.renderAll();
    if (!this.source) void this.playQueueIndex(this.order[0] ?? 0);
  }

  private removeTrack(id: string): void {
    const index = this.queue.findIndex((track) => track.id === id);
    if (index < 0) return;
    const [removed] = this.queue.splice(index, 1);
    if (removed) URL.revokeObjectURL(removed.url);
    const wasCurrent = this.trackId === id;
    this.rebuildOrder();
    if (wasCurrent) {
      if (this.queue.length === 0) {
        this.stop();
        this.source = null;
        this.trackId = null;
      } else {
        void this.playQueueIndex(Math.min(index, this.queue.length - 1));
      }
    }
    this.cursor = Math.min(this.cursor, Math.max(0, this.playlistItems().length - 1));
    this.renderAll();
  }

  private rebuildOrder(): void {
    this.order = this.queue.map((_, index) => index);
    if (!this.state.shuffle) return;
    for (let i = this.order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const current = this.order[i]!;
      this.order[i] = this.order[j]!;
      this.order[j] = current;
    }
    if (this.trackId) {
      const currentIndex = this.queue.findIndex((track) => track.id === this.trackId);
      const at = this.order.indexOf(currentIndex);
      if (at > 0) {
        this.order.splice(at, 1);
        this.order.unshift(currentIndex);
      }
    }
  }

  private async submitUrl(): Promise<void> {
    const input = this.$<HTMLInputElement>("#url-input");
    const raw = input.value.trim();
    if (!raw) return;
    this.closeOverlay(false);
    if (/\.m3u8(\?|$)/i.test(raw)) {
      const hlsUrl = safeHttpUrl(raw);
      if (!hlsUrl) {
        this.setStatus("badUrl");
        return;
      }
      this.addCustomStation(hostLabel(hlsUrl), hlsUrl);
      return;
    }
    if (/\.(m3u|pls)(\?|$)/i.test(raw) || /\/m3u\//i.test(raw)) {
      await this.importPlaylistUrl(raw);
      return;
    }
    const url = safeHttpUrl(raw);
    if (!url) {
      this.setStatus("badUrl");
      return;
    }
    this.addCustomStation(hostLabel(url), url);
  }

  private addCustomStation(name: string, url: string): void {
    const station: Station = {
      id: `custom-${crypto.randomUUID()}`,
      name: name.slice(0, 80),
      genre: "Custom stream",
      genreKey: "customStream",
      urls: [url],
      bitrate: 0,
      builtin: false,
    };
    this.state.customStations.push(station);
    this.stations = this.composeStations();
    this.state.sourcePill = "custom";
    this.persist();
    this.setStatus("addedStation", { name: station.name });
    this.cursor = Math.max(0, this.playlistItems().length - 1);
    this.renderAll();
  }

  private async importPlaylistUrl(raw: string): Promise<void> {
    const url = safeHttpUrl(raw);
    if (!url) {
      this.setStatus("badPlaylistUrl");
      return;
    }
    this.setStatus("importing");
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const type = response.headers.get("content-type") ?? "";
      if (isHlsPlaylist(url, text, type)) {
        this.addCustomStation(hostLabel(url), url);
        return;
      }
      if (!looksLikePlaylist(text, type, url) && safeHttpUrl(url)) {
        this.addCustomStation(hostLabel(url), url);
        return;
      }
      this.addPlaylistEntries(parsePlaylist(text, url));
    } catch {
      this.setStatus("importFailed");
    }
  }

  private async importPlaylistFile(file: File): Promise<void> {
    const text = await file.text();
    if (isHlsPlaylist(file.name, text, file.type)) {
      this.setStatus("hlsError");
      return;
    }
    this.addPlaylistEntries(parsePlaylist(text));
  }

  private addPlaylistEntries(entries: { name: string; url: string }[]): void {
    if (entries.length === 0) {
      this.setStatus("noPlaylistStreams");
      return;
    }
    for (const entry of entries) {
      this.state.customStations.push({
        id: `custom-${crypto.randomUUID()}`,
        name: entry.name.slice(0, 80),
        genre: "Imported stream",
        genreKey: "importedStream",
        urls: [entry.url],
        bitrate: 0,
        builtin: false,
      });
    }
    this.stations = this.composeStations();
    this.state.sourcePill = "custom";
    this.persist();
    this.setStatus(entries.length === 1 ? "importedStreams" : "importedStreamsPlural", { count: entries.length });
    this.renderAll();
  }

  private toggleFavorite(id: string): void {
    const set = new Set(this.state.favorites);
    const station = this.stations.find((item) => item.id === id);
    if (!station) return;
    if (set.has(id)) {
      set.delete(id);
      this.setStatus("unfavorited", { name: station.name });
    } else {
      set.add(id);
      this.setStatus("favorited", { name: station.name });
    }
    this.state.favorites = [...set];
    this.persist();
    this.renderPlaylist();
  }

  private favoriteCursor(): void {
    const item = this.playlistItems()[this.cursor];
    if (item?.kind === "station") this.toggleFavorite(item.id);
  }

  private removeCursor(): void {
    const item = this.playlistItems()[this.cursor];
    if (!item) return;
    if (item.kind === "track") {
      this.setStatus("removedItem", { name: item.name });
      this.removeTrack(item.id);
      return;
    }
    const station = this.stations.find((entry) => entry.id === item.id);
    if (!station || station.builtin) {
      this.setStatus("cannotRemove");
      return;
    }
    this.state.customStations = this.state.customStations.filter((entry) => entry.id !== station.id);
    this.state.favorites = this.state.favorites.filter((fav) => fav !== station.id);
    this.stations = this.composeStations();
    if (this.stationId === station.id) this.stop();
    this.persist();
    this.setStatus("removedItem", { name: station.name });
    this.cursor = Math.min(this.cursor, Math.max(0, this.playlistItems().length - 1));
    this.renderAll();
  }

  private toggleMute(): void {
    this.state.muted = !this.state.muted;
    this.engine.setMuted(this.state.muted);
    this.persist();
    this.setStatus(this.state.muted ? "mutedOn" : "mutedOff");
    this.renderSettings();
  }

  private setVolume(volume: number): void {
    this.state.volume = Math.min(1, Math.max(0, volume));
    this.state.muted = false;
    this.engine.setVolume(this.state.volume);
    this.engine.setMuted(false);
    this.persist();
    this.renderSettings();
  }

  private nudgeVolume(delta: number): void {
    this.setVolume(this.state.volume + delta);
  }

  private toggleShuffle(): void {
    this.state.shuffle = !this.state.shuffle;
    this.rebuildOrder();
    this.persist();
    this.setStatus(this.state.shuffle ? "shuffleOn" : "shuffleOff");
    this.renderSettings();
    this.renderPlaylist();
  }

  private cycleRepeat(delta: number): void {
    const index = REPEAT_ORDER.indexOf(this.state.repeat);
    this.state.repeat = REPEAT_ORDER[(index + delta + REPEAT_ORDER.length) % REPEAT_ORDER.length] ?? "off";
    this.persist();
    this.renderSettings();
  }

  private nudgeEq(delta: number): void {
    const current = this.state.eq.gains[this.eqBand] ?? 0;
    this.state.eq.gains[this.eqBand] = clampGain(current + delta);
    this.state.eq.preset = "Custom";
    this.engine.setEq(this.state.eq);
    this.persist();
    this.renderSettings();
  }

  private applyPreset(name: string): void {
    const gains = EQ_PRESETS[name];
    if (!gains) {
      this.state.eq.preset = "Custom";
    } else {
      this.state.eq.preset = name;
      this.state.eq.gains = [...gains];
    }
    this.engine.setEq(this.state.eq);
    this.persist();
    this.renderSettings();
  }

  private cyclePreset(delta: number): void {
    const names = EQ_PRESET_NAMES.filter((name) => name !== "Custom" || this.state.eq.preset === "Custom");
    const list = names.length > 0 ? names : EQ_PRESET_NAMES;
    const index = Math.max(0, list.indexOf(this.state.eq.preset));
    const next = list[(index + delta + list.length) % list.length] ?? "Flat";
    this.applyPreset(next);
  }

  private nudgeSpeed(delta: number): void {
    if (this.source === "radio") {
      this.setStatus("speedLocalOnly");
      return;
    }
    const next = Math.min(2, Math.max(0.5, Math.round((this.state.speed + delta) * 4) / 4));
    this.state.speed = next;
    this.engine.setPlaybackRate(next);
    this.persist();
    this.renderSettings();
  }

  private cycleSource(delta: number): void {
    const index = SOURCE_PILLS.indexOf(this.state.sourcePill);
    this.state.sourcePill = SOURCE_PILLS[(index + delta + SOURCE_PILLS.length) % SOURCE_PILLS.length] ?? "radio";
    this.persist();
    this.cursor = 0;
    this.renderAll();
  }

  private applySource(pill: SourcePill): void {
    this.state.sourcePill = pill;
    this.persist();
    this.cursor = 0;
    this.renderAll();
  }

  private cycleViz(delta: number): void {
    const index = VIZ_MODES.indexOf(this.state.viz);
    this.state.viz = VIZ_MODES[(index + delta + VIZ_MODES.length) % VIZ_MODES.length] ?? "bars";
    this.visualizer?.setMode(this.state.viz);
    this.fullVisualizer?.setMode(this.state.viz === "off" ? "bars" : this.state.viz);
    this.persist();
    this.renderChrome();
  }

  private openFiles(): void {
    this.$<HTMLInputElement>("#file-audio").click();
  }

  private openFilter(): void {
    this.filterOpen = true;
    this.setFocus("playlist");
    this.renderChrome();
    this.$<HTMLInputElement>("#filter").focus();
  }

  private closeFilter(): void {
    this.filterOpen = false;
    this.query = "";
    this.$<HTMLInputElement>("#filter").value = "";
    this.$<HTMLInputElement>("#filter").blur();
    this.cursor = 0;
    this.renderAll();
  }

  private openUrlPrompt(): void {
    this.overlay = "url";
    this.renderOverlay();
    queueMicrotask(() => this.$<HTMLInputElement>("#url-input")?.focus());
  }

  private openRadio(): void {
    this.overlay = "radio";
    this.overlayCursor = 0;
    this.overlayQuery = "";
    this.renderOverlay();
    if (this.radioResults.length === 0 && !this.radioLoading) void this.loadRadioDirectory();
  }

  private openThemePicker(): void {
    this.overlay = "theme";
    this.themeBeforePicker = this.state.theme;
    this.overlayCursor = Math.max(0, THEMES.findIndex((theme) => theme.id === this.state.theme));
    this.overlayQuery = "";
    this.renderOverlay();
  }

  private openVizPicker(): void {
    this.overlay = "viz";
    this.vizBeforePicker = this.state.viz;
    this.overlayCursor = Math.max(0, VIZ_MODES.indexOf(this.state.viz));
    this.renderOverlay();
  }

  private toggleHelp(): void {
    if (this.overlay === "help") this.closeOverlay(false);
    else {
      this.overlay = "help";
      this.renderOverlay();
    }
  }

  private toggleFullViz(): void {
    this.fullViz = !this.fullViz;
    const pane = this.$("#fullviz");
    pane.classList.toggle("hidden", !this.fullViz);
    if (this.fullViz) {
      if (!this.fullVisualizer) {
        this.fullVisualizer = new Visualizer(this.$("#fullviz-viz"));
        this.fullVisualizer.start();
      }
      this.fullVisualizer.setMode(this.state.viz === "off" ? "bars" : this.state.viz);
      this.fullVisualizer.setAnalyser(this.engine.getAnalyser());
      this.fullVisualizer.setBypassed(this.engine.isBypassed());
    }
    this.renderChrome();
  }

  private closeOverlay(restore: boolean): void {
    if (restore && this.overlay === "theme") {
      this.state.theme = this.themeBeforePicker;
      this.applyTheme();
    }
    if (restore && this.overlay === "viz") {
      this.state.viz = this.vizBeforePicker;
      this.visualizer?.setMode(this.state.viz);
    }
    this.overlay = "none";
    this.overlayQuery = "";
    this.$("#overlay").classList.add("hidden");
    this.$("#overlay").replaceChildren();
  }

  private overlayCount(): number {
    if (this.overlay === "theme") return this.filteredThemes().length;
    if (this.overlay === "radio") return this.radioRows().length;
    if (this.overlay === "viz") return VIZ_MODES.length;
    return 0;
  }

  private previewOverlay(): void {
    if (this.overlay === "theme") {
      const theme = this.filteredThemes()[this.overlayCursor];
      if (theme) {
        this.state.theme = theme.id;
        this.applyTheme();
      }
    }
    if (this.overlay === "viz") {
      const mode = VIZ_MODES[this.overlayCursor];
      if (mode) {
        this.state.viz = mode;
        this.visualizer?.setMode(mode);
      }
    }
  }

  private confirmOverlay(): void {
    if (this.overlay === "theme") {
      this.persist();
      this.closeOverlay(false);
      this.renderChrome();
      return;
    }
    if (this.overlay === "viz") {
      this.persist();
      this.closeOverlay(false);
      this.renderChrome();
      return;
    }
    if (this.overlay === "radio") {
      void this.playRadioCursor();
    }
  }

  private filteredThemes() {
    const q = this.overlayQuery.trim().toLowerCase();
    return THEMES.filter((theme) => !q || `${theme.label} ${this.tr(themeKey(theme.id))}`.toLowerCase().includes(q));
  }

  private radioRows(): { kind: "builtin" | "directory"; station: Station; raw?: RadioBrowserStation }[] {
    const q = this.radioName.trim().toLowerCase();
    const builtins = BUILTIN_STATIONS.filter((station) => {
      if (this.radioCountry.trim() || this.radioLanguage.trim()) return false;
      if (!q) return true;
      return `${station.name} ${station.genre} ${this.stationGenre(station)}`.toLowerCase().includes(q);
    }).map((station) => ({ kind: "builtin" as const, station }));
    const directory = this.radioResults
      .map((raw) => {
        const station = toStation(raw);
        return station ? { kind: "directory" as const, station, raw } : null;
      })
      .filter((row): row is { kind: "directory"; station: Station; raw: RadioBrowserStation } => row !== null);
    return [...builtins, ...directory];
  }

  private radioPlayableUrl(station: Station, raw?: RadioBrowserStation): { url: string | null; error: MessageKey | null } {
    const candidates = [
      ...(raw ? [raw.url_resolved, raw.url] : []),
      ...station.urls,
    ].filter((url, index, list) => Boolean(url) && list.indexOf(url) === index);
    for (const candidate of candidates) {
      const playable = playableStreamUrl(candidate);
      if (playable) return { url: playable, error: null };
      if (/^http:\/\//i.test(candidate) && location.protocol === "https:") {
        return { url: null, error: "radioHttpOnly" };
      }
    }
    return { url: null, error: "radioUnplayable" };
  }

  private async loadRadioDirectory(): Promise<void> {
    const token = ++this.radioSearchToken;
    this.radioLoading = true;
    this.radioError = null;
    this.renderOverlay();
    try {
      const results = await searchRadioBrowser({
        name: this.radioName,
        country: this.radioCountry,
        language: this.radioLanguage,
        limit: 40,
      });
      if (token !== this.radioSearchToken) return;
      this.radioResults = results;
      this.overlayCursor = 0;
    } catch {
      if (token !== this.radioSearchToken) return;
      this.radioResults = [];
      this.radioError = "radioLoadFailed";
    } finally {
      if (token === this.radioSearchToken) {
        this.radioLoading = false;
        if (this.overlay === "radio") this.renderOverlay();
      }
    }
  }

  private rememberRadioStation(station: Station, url: string): Station {
    const saved: Station = { ...station, urls: [url, ...station.urls.filter((item) => item !== url)] };
    const index = this.state.customStations.findIndex((item) => item.id === saved.id);
    if (index >= 0) this.state.customStations[index] = saved;
    else this.state.customStations.push(saved);
    this.stations = this.composeStations();
    this.persist();
    return saved;
  }

  private async playRadioCursor(): Promise<void> {
    const row = this.radioRows()[this.overlayCursor];
    if (!row) return;
    if (row.kind === "builtin") {
      this.closeOverlay(false);
      this.state.sourcePill = "radio";
      this.persist();
      await this.playStation(row.station.id);
      return;
    }
    let station = row.station;
    if (station.radioBrowserUuid) {
      const clicked = await clickRadioBrowser(station.radioBrowserUuid);
      if (clicked?.url_resolved) {
        station = { ...station, urls: [clicked.url_resolved, ...station.urls.filter((url) => url !== clicked.url_resolved)] };
      }
    }
    const playable = this.radioPlayableUrl(station, row.raw);
    if (!playable.url) {
      this.radioError = playable.error;
      this.setStatus(playable.error ?? "radioUnplayable");
      this.renderOverlay();
      return;
    }
    const saved = this.rememberRadioStation(station, playable.url);
    this.closeOverlay(false);
    this.state.sourcePill = "custom";
    this.persist();
    await this.playStation(saved.id);
  }

  private favoriteRadioCursor(): void {
    const row = this.radioRows()[this.overlayCursor];
    if (!row) return;
    if (row.kind === "builtin") {
      this.toggleFavorite(row.station.id);
      this.renderOverlay();
      return;
    }
    const playable = this.radioPlayableUrl(row.station, row.raw);
    if (!playable.url) {
      this.radioError = playable.error;
      this.setStatus(playable.error ?? "radioUnplayable");
      this.renderOverlay();
      return;
    }
    const saved = this.rememberRadioStation(row.station, playable.url);
    if (!this.state.favorites.includes(saved.id)) this.toggleFavorite(saved.id);
    this.setStatus("radioSaved", { name: saved.name });
    this.renderOverlay();
  }

  private moveCursor(delta: number): void {
    const items = this.playlistItems();
    if (items.length === 0) return;
    this.cursor = (this.cursor + delta + items.length) % items.length;
    this.renderPlaylist();
  }

  private stationGenre(station: Station): string {
    if (station.genreKey) return this.tr(station.genreKey as MessageKey);
    return station.genre;
  }

  private visibleStations(): Station[] {
    const q = this.query.trim().toLowerCase();
    return this.stations.filter((station) => {
      if (this.state.sourcePill === "radio" && !station.builtin) return false;
      if (this.state.sourcePill === "custom" && station.builtin) return false;
      if (this.state.sourcePill === "favorites" && !this.state.favorites.includes(station.id)) return false;
      if (this.state.sourcePill === "local") return false;
      if (!q) return true;
      return `${station.name} ${station.genre} ${this.stationGenre(station)}`.toLowerCase().includes(q);
    });
  }

  private visibleQueue(): LocalTrack[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.queue;
    return this.queue.filter((track) => track.name.toLowerCase().includes(q));
  }

  private playlistItems(): PlaylistItem[] {
    if (this.state.sourcePill === "local") {
      return this.visibleQueue().map((track) => ({
        id: track.id,
        kind: "track" as const,
        name: track.name,
        detail: `${formatBytes(track.size)}`,
        favorite: false,
        removable: true,
        playing: this.source === "local" && this.trackId === track.id,
      }));
    }
    return this.visibleStations().map((station) => ({
      id: station.id,
      kind: "station" as const,
      name: station.name,
      detail: this.stationGenre(station),
      favorite: this.state.favorites.includes(station.id),
      removable: !station.builtin,
      playing: this.source === "radio" && this.stationId === station.id,
    }));
  }

  private currentStatus(): PlaybackStatus {
    const error = this.engine.getError();
    if (error && this.stopped === false && this.engine.audio.paused && !this.engine.isConnecting()) {
      if (error !== "press-play") return "ERROR";
    }
    if (this.engine.isConnecting()) return "CONNECTING";
    if (!this.source) return "IDLE";
    if (this.stopped) return "STOPPED";
    if (this.engine.audio.paused) return "PAUSED";
    return this.source === "radio" ? "LIVE" : "PLAYING";
  }

  private renderAll(): void {
    this.renderChrome();
    this.renderPlaylist();
    this.renderSettings();
    this.renderTransport();
    this.renderTime();
    this.renderStatusLine();
    this.renderFocus();
    if (this.overlay !== "none") this.renderOverlay();
  }

  private renderChrome(): void {
    const tui = this.$("#tui");
    tui.dataset.viz = this.state.viz;
    const status = this.currentStatus();
    this.$("#topstrip").innerHTML = "";
    const brand = document.createElement("span");
    brand.textContent = `┌─ ${this.tr("brand")} ─ ${this.tr(statusKey(status))} ─ ${this.tr(themeKey(this.state.theme))} ─ `;
    const langBtn = document.createElement("button");
    langBtn.type = "button";
    langBtn.className = "lang-btn";
    langBtn.id = "btn-lang";
    langBtn.textContent = this.lang === "zh" ? "[中/EN]" : "[中/EN]";
    langBtn.setAttribute("aria-label", this.tr("language"));
    langBtn.addEventListener("click", () => this.toggleLang());
    const tail = document.createElement("span");
    tail.textContent = ` ─ ${this.tr(vizKey(this.state.viz))} ─┐`;
    this.$("#topstrip").append(brand, langBtn, tail);

    this.$("#drop-overlay").textContent = this.tr("drop");
    this.$("#viz").setAttribute("aria-label", this.tr("visualizer"));
    this.$<HTMLInputElement>("#filter").placeholder = this.tr("searchStations");
    this.$("#filter-wrap").classList.toggle("hidden", !this.filterOpen);
    this.$("#playlist-title").textContent = `┌─ ${this.tr("playlist")} ─┐`;
    this.$("#settings-title").textContent = `┌─ ${this.tr("settings")} ─┐`;
    this.renderHints();
    this.$("#fullviz-title").textContent = `${this.tr("vizFull")} · ${this.nowPlayingTitle()}`;
    this.$("#fullviz-hints").textContent = `[f/Esc] ${this.tr("close")}  [v] ${this.tr("hintViz")}  [Space] ${this.tr("hintPlay")}  [L] ${this.tr("hintLang")}`;
  }

  private renderHints(): void {
    const hints: { key: string; label: string; run: () => void }[] = [
      { key: "Space", label: this.tr("hintPlay"), run: () => void this.togglePlay() },
      { key: "Tab", label: this.tr("hintFocus"), run: () => this.cycleFocus(1) },
      { key: "j/k", label: this.tr("hintMove"), run: () => this.moveCursor(1) },
      { key: "o", label: this.tr("hintFiles"), run: () => this.openFiles() },
      { key: "u", label: this.tr("hintUrl"), run: () => this.openUrlPrompt() },
      { key: "R", label: this.tr("hintRadio"), run: () => this.openRadio() },
      { key: "t", label: this.tr("hintTheme"), run: () => this.openThemePicker() },
      { key: "v", label: this.tr("hintViz"), run: () => this.cycleViz(1) },
      { key: "L", label: this.tr("hintLang"), run: () => this.toggleLang() },
      { key: "?", label: this.tr("hintHelp"), run: () => this.toggleHelp() },
    ];
    const bar = this.$("#hintbar");
    bar.replaceChildren();
    for (const hint of hints) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "hint";
      button.textContent = `[${hint.key}] ${hint.label}`;
      button.addEventListener("click", hint.run);
      bar.append(button);
    }
  }

  private renderFocus(): void {
    this.$("#pane-playlist").classList.toggle("focused", this.focus === "playlist");
    this.root.querySelectorAll<HTMLElement>(".ctrl").forEach((node) => {
      node.classList.toggle("focused", node.dataset.focus === this.focus);
    });
    const label =
      this.focus === "playlist"
        ? this.tr("playlist")
        : this.focus === "source"
          ? this.tr("source")
          : this.focus === "volume"
            ? this.tr("volume")
            : this.focus === "eq"
              ? this.tr("equalizer")
              : this.focus === "shuffle"
                ? this.tr("shuffle")
                : this.focus === "repeat"
                  ? this.tr("repeat")
                  : this.tr("speed");
    this.$("#settings-focus").textContent = `[${this.tr("focused")}: ${label}]`;
    this.$("#playlist-meta").textContent =
      this.focus === "playlist" ? `[${this.tr("focused")}]` : this.tr("pos", { index: this.playlistItems().length === 0 ? 0 : this.cursor + 1, total: this.playlistItems().length });
  }

  private renderPlaylist(): void {
    const list = this.$("#playlist");
    const items = this.playlistItems();
    if (this.cursor >= items.length) this.cursor = Math.max(0, items.length - 1);
    list.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "dim";
      empty.textContent =
        this.state.sourcePill === "local"
          ? this.tr("emptyQueue")
          : this.state.sourcePill === "favorites"
            ? this.tr("noFavorites")
            : this.state.sourcePill === "custom"
              ? this.tr("noCustom")
              : this.query
                ? this.tr("noStations")
                : this.tr("noStations");
      if (this.state.sourcePill === "local" && this.query) empty.textContent = this.tr("noTracks");
      list.append(empty);
      this.renderFocus();
      return;
    }
    items.forEach((item, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "row";
      row.setAttribute("role", "option");
      if (index === this.cursor) row.classList.add("cursor");
      if (item.playing) row.classList.add("playing");
      const marker = index === this.cursor ? "▶" : item.playing ? "▸" : " ";
      const fav = item.favorite ? "★" : " ";
      row.textContent = `${marker} ${String(index + 1).padStart(2, "0")} ${fav} ${item.name}  ${item.detail}`;
      row.addEventListener("click", () => {
        this.setFocus("playlist");
        this.cursor = index;
        this.renderPlaylist();
        void this.playItem(item);
      });
      list.append(row);
    });
    const current = list.querySelector(".cursor");
    current?.scrollIntoView({ block: "nearest" });
    this.renderFocus();
  }

  private renderSettings(): void {
    const mark = (pane: FocusPane) => (this.focus === pane ? "▸" : " ");
    this.$("#ctrl-source").textContent = `${mark("source")} ${this.tr("source")}  ${this.tr(this.state.sourcePill)}`;
    const pills = this.$("#source-pills");
    pills.replaceChildren();
    for (const pill of SOURCE_PILLS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pill";
      button.classList.toggle("on", pill === this.state.sourcePill);
      button.textContent = this.tr(pill);
      button.addEventListener("click", () => {
        this.setFocus("source");
        this.applySource(pill);
      });
      pills.append(button);
    }

    const vol = Math.round(this.state.volume * 100);
    this.$("#ctrl-volume").textContent = `${mark("volume")} ${this.tr("volume")}  ${meter(this.state.muted ? 0 : this.state.volume)}  ${this.state.muted ? this.tr("mutedOn") : `${vol}%`}`;

    this.$("#ctrl-eq").textContent = `${mark("eq")} ${this.tr("equalizer")}  ${this.tr(presetKey(this.state.eq.preset))}  ${EQ_LABELS[this.eqBand]}Hz ${(this.state.eq.gains[this.eqBand] ?? 0).toFixed(1)}dB`;
    const bands = this.$("#eq-bands");
    bands.replaceChildren();
    EQ_LABELS.forEach((label, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "band";
      button.classList.toggle("selected", this.focus === "eq" && index === this.eqBand);
      const gain = this.state.eq.gains[index] ?? 0;
      button.innerHTML = `<span>${eqGlyph(gain)}</span><small>${label}</small><small>${gain.toFixed(0)}</small>`;
      button.addEventListener("click", (event) => {
        this.setFocus("eq");
        this.eqBand = index;
        const rect = button.getBoundingClientRect();
        const up = event.clientY < rect.top + rect.height / 2;
        this.nudgeEq(up ? 0.5 : -0.5);
      });
      bands.append(button);
    });

    this.$("#ctrl-shuffle").textContent = `${mark("shuffle")} ${this.tr("shuffle")}  ${this.state.shuffle ? this.tr("on") : this.tr("off")}`;
    const repeatLabel =
      this.state.repeat === "all" ? this.tr("repeatAll") : this.state.repeat === "one" ? this.tr("repeatOne") : this.tr("repeatOff");
    this.$("#ctrl-repeat").textContent = `${mark("repeat")} ${this.tr("repeat")}  ${repeatLabel}`;
    this.$("#ctrl-speed").textContent = `${mark("speed")} ${this.tr("speed")}  ${this.state.speed.toFixed(2)}x`;
  }

  private renderOverlay(): void {
    const host = this.$("#overlay");
    host.classList.remove("hidden");
    host.replaceChildren();
    const card = document.createElement("div");
    card.className = "overlay-card";
    host.append(card);

    if (this.overlay === "help") {
      card.innerHTML = `<h2>${this.tr("keyboard")}</h2>`;
      const groups: { title: MessageKey; rows: [string, MessageKey][] }[] = [
        {
          title: "groupPlayback",
          rows: [
            ["Space", "helpSpace"],
            ["s", "helpStop"],
            [">  .", "helpNext"],
            ["<  ,", "helpPrev"],
            ["← →", "helpSeek"],
            ["Shift+← →", "helpSeekFar"],
          ],
        },
        {
          title: "groupFocus",
          rows: [
            ["Tab / Shift+Tab", "helpTab"],
            ["SRC ← → h l", "helpSource"],
            ["VOL ← → h j k l", "helpVolume"],
            ["m", "helpMute"],
            ["EQ ← → / ↑ ↓", "helpEq"],
            ["e / Alt+E", "helpPreset"],
            ["SHF Enter", "helpShuffle"],
            ["RPT Enter / ← →", "helpRepeat"],
            ["SPD [ ]", "helpSpeed"],
          ],
        },
        {
          title: "groupNav",
          rows: [
            ["j k ↑ ↓", "helpMove"],
            ["Enter", "helpEnter"],
            ["/", "helpFilter"],
            ["d Delete", "helpDelete"],
            ["*  b", "helpFav"],
          ],
        },
        {
          title: "groupOverlay",
          rows: [
            ["o", "helpFiles"],
            ["u", "helpUrl"],
            ["R", "helpRadio"],
            ["*  b", "helpRadioFav"],
            ["t", "helpTheme"],
            ["v", "helpViz"],
            ["Ctrl+V", "helpVizPick"],
            ["f", "helpFullViz"],
            ["?  Ctrl+K", "helpHelp"],
            ["Esc", "helpEsc"],
          ],
        },
        {
          title: "groupGlobal",
          rows: [["L  [中/EN]", "helpLang"]],
        },
      ];
      for (const group of groups) {
        const wrap = document.createElement("div");
        wrap.className = "overlay-group";
        wrap.innerHTML = `<strong>${this.tr(group.title)}</strong>`;
        for (const [keys, label] of group.rows) {
          const row = document.createElement("div");
          row.className = "help-row";
          row.innerHTML = `<dt></dt><dd></dd>`;
          row.querySelector("dt")!.textContent = keys;
          row.querySelector("dd")!.textContent = this.tr(label);
          wrap.append(row);
        }
        card.append(wrap);
      }
      const close = document.createElement("button");
      close.type = "button";
      close.className = "hint";
      close.textContent = `[Esc] ${this.tr("close")}`;
      close.addEventListener("click", () => this.closeOverlay(false));
      card.append(close);
      return;
    }

    if (this.overlay === "url") {
      card.innerHTML = `<h2>${this.tr("urlPrompt")}</h2>`;
      const input = document.createElement("input");
      input.id = "url-input";
      input.type = "url";
      input.placeholder = this.tr("urlPrompt");
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void this.submitUrl();
        }
      });
      const hint = document.createElement("p");
      hint.className = "dim";
      hint.textContent = this.tr("urlHint");
      card.append(input, hint);
      return;
    }

    const title =
      this.overlay === "theme" ? this.tr("themePicker") : this.overlay === "viz" ? this.tr("vizPicker") : this.tr("radioBrowser");
    card.innerHTML = `<h2>${title}</h2>`;
    if (this.overlay === "radio") {
      this.renderRadioForm(card);
    } else if (this.overlay !== "viz") {
      const filter = document.createElement("input");
      filter.id = "overlay-filter";
      filter.type = "search";
      filter.placeholder = this.tr("filterTheme");
      filter.value = this.overlayQuery;
      filter.addEventListener("input", () => {
        this.overlayQuery = filter.value;
        this.overlayCursor = 0;
        this.previewOverlay();
        this.renderOverlay();
        this.$<HTMLInputElement>("#overlay-filter")?.focus();
      });
      card.append(filter);
    }

    if (this.overlay === "radio") {
      this.renderRadioRows(card);
    } else {
      const rows =
        this.overlay === "theme"
          ? this.filteredThemes().map((theme) => this.tr(themeKey(theme.id)))
          : VIZ_MODES.map((mode) => this.tr(vizKey(mode)));
      rows.forEach((label, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "overlay-row";
        button.classList.toggle("cursor", index === this.overlayCursor);
        button.textContent = `${index === this.overlayCursor ? "▶" : " "} ${label}`;
        button.addEventListener("click", () => {
          this.overlayCursor = index;
          this.previewOverlay();
          this.confirmOverlay();
        });
        card.append(button);
      });
    }
    const hint = document.createElement("p");
    hint.className = "dim";
    hint.textContent = `${this.tr("confirm")} · ${this.tr("cancel")}`;
    card.append(hint);
  }

  private renderRadioForm(card: HTMLElement): void {
    const form = document.createElement("form");
    form.className = "radio-form";
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.radioName = this.$<HTMLInputElement>("#radio-name").value;
      this.radioCountry = this.$<HTMLInputElement>("#radio-country").value;
      this.radioLanguage = this.$<HTMLInputElement>("#radio-language").value;
      void this.loadRadioDirectory();
    });
    const name = document.createElement("input");
    name.id = "radio-name";
    name.type = "search";
    name.placeholder = this.tr("radioSearchName");
    name.value = this.radioName;
    const country = document.createElement("input");
    country.id = "radio-country";
    country.type = "search";
    country.placeholder = this.tr("radioCountry");
    country.value = this.radioCountry;
    const language = document.createElement("input");
    language.id = "radio-language";
    language.type = "search";
    language.placeholder = this.tr("radioLanguage");
    language.value = this.radioLanguage;
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "hint";
    submit.textContent = this.tr("radioSearch");
    form.append(name, country, language, submit);
    card.append(form);
    if (this.radioLoading) {
      const loading = document.createElement("p");
      loading.className = "dim";
      loading.id = "radio-status";
      loading.textContent = this.tr("radioSearching");
      card.append(loading);
    } else if (this.radioError) {
      const error = document.createElement("p");
      error.className = "danger";
      error.id = "radio-status";
      error.textContent = this.tr(this.radioError);
      card.append(error);
    }
  }

  private renderRadioRows(card: HTMLElement): void {
    const rows = this.radioRows();
    if (!this.radioLoading && rows.length === 0) {
      const empty = document.createElement("p");
      empty.className = "dim";
      empty.textContent = this.tr("radioNoResults");
      card.append(empty);
      return;
    }
    let lastKind: "builtin" | "directory" | null = null;
    rows.forEach((row, index) => {
      if (row.kind !== lastKind) {
        const heading = document.createElement("div");
        heading.className = "overlay-group";
        heading.innerHTML = `<strong>${this.tr(row.kind === "builtin" ? "radioBuiltin" : "radioDirectory")}</strong>`;
        card.append(heading);
        lastKind = row.kind;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "overlay-row";
      button.classList.toggle("cursor", index === this.overlayCursor);
      const fav = this.state.favorites.includes(row.station.id) ? "★" : " ";
      button.textContent = `${index === this.overlayCursor ? "▶" : " "} ${fav} ${this.radioRowLabel(row)}`;
      button.addEventListener("click", () => {
        this.overlayCursor = index;
        void this.playRadioCursor();
      });
      card.append(button);
    });
  }

  private radioRowLabel(row: { kind: "builtin" | "directory"; station: Station }): string {
    if (row.kind === "builtin") return `${row.station.name}  ${this.stationGenre(row.station)}`;
    const bitrate = row.station.bitrate ? `${row.station.bitrate} ${this.tr("kbps")}` : "--";
    const playable = this.radioPlayableUrl(row.station);
    const flag = row.station.hls ? "  HLS" : playable.error ? "  !" : "";
    return `${row.station.name}  ${this.tr("radioMeta", {
      country: row.station.country || "--",
      language: row.station.language || row.station.tags || "--",
      codec: row.station.codec || "--",
      bitrate,
    })}${flag}`;
  }

  private renderTransport(): void {
    const status = this.currentStatus();
    const title = this.nowPlayingTitle();
    this.$("#nowline").textContent = `♪ ${title}`;
    this.$("#nowline").title = title;
    const playing = status === "LIVE" || status === "PLAYING";
    const bypassed = Boolean(this.source) && this.engine.isBypassed() && !this.engine.audio.paused;
    this.visualizer?.setAnalyser(this.engine.getAnalyser());
    this.visualizer?.setBypassed(this.engine.isBypassed());
    this.visualizer?.setPlaying(playing);
    this.visualizer?.setMode(this.state.viz);
    this.fullVisualizer?.setAnalyser(this.engine.getAnalyser());
    this.fullVisualizer?.setBypassed(this.engine.isBypassed());
    this.fullVisualizer?.setPlaying(playing);
    if (bypassed) this.$("#nowline").textContent += `  · ${this.tr("bypass")}`;
    if (status === "ERROR") this.setStatus(this.errorKey(this.engine.getError(), this.source === "local" ? "fileError" : "streamError"));
    else if (this.engine.getError() === "press-play") this.setStatus("pressPlay");
    document.title = this.source ? `${title} · CLIAMP` : "CLIAMP";
    this.renderChrome();
    this.renderPlaylist();
    this.renderStatusLine();
  }

  private renderTime(): void {
    const seek = this.$("#seekline");
    if (this.source === "radio") {
      seek.innerHTML = `<span>${formatTime(this.radioElapsed())}</span><span>${meter(0, 24)}</span><span>${this.tr("live")}</span>`;
      return;
    }
    const current = this.engine.getCurrentTime();
    const duration = this.engine.getDuration();
    const ratio = duration > 0 ? current / duration : 0;
    seek.innerHTML = `<span>${formatTime(current)}</span><span>${meter(ratio, 24)}</span><span>${duration ? formatTime(duration) : "00:00"}</span>`;
  }

  private nowPlayingTitle(): string {
    if (this.source === "radio") {
      return this.stations.find((station) => station.id === this.stationId)?.name ?? this.tr("radio");
    }
    if (this.source === "local") {
      return this.queue.find((track) => track.id === this.trackId)?.name ?? this.tr("local");
    }
    return this.tr("idleTicker");
  }

  private freezeListenClock(): void {
    if (this.source !== "radio" || this.stopped) return;
    this.listenAccum = this.radioElapsed();
    this.listenStarted = Date.now();
  }

  private radioElapsed(): number {
    if (this.stopped || !this.listenStarted) return this.listenAccum;
    if (this.engine.audio.paused) return this.listenAccum;
    return this.listenAccum + Math.max(0, (Date.now() - this.listenStarted) / 1000);
  }

  private restorePlayingStatus(): void {
    if (this.source === "radio" && this.stationId) {
      this.statusMessage = { key: "welcome" };
      return;
    }
    const track = this.queue.find((item) => item.id === this.trackId);
    if (track) this.statusMessage = { key: "playingTrack", vars: { name: track.name } };
  }

  private errorKey(error: string | null, fallback: MessageKey): MessageKey {
    if (error === "press-play") return "pressPlay";
    if (error === "timeout") return "timeout";
    if (error === "hls") return "hlsError";
    if (error === "hls-unsupported") return "hlsUnsupported";
    if (error === "failed") return fallback;
    return "playbackError";
  }

  private setStatus(key: MessageKey, vars?: Record<string, string | number>): void {
    this.statusMessage = { key, vars };
    this.renderStatusLine();
  }

  private renderStatusLine(): void {
    const station = this.stations.find((item) => item.id === this.stationId);
    if (this.statusMessage.key === "welcome" && this.source === "radio" && station && !this.engine.getError()) {
      this.$("#status-line").textContent = `└─ ${station.name} · ${this.stationGenre(station)} ─┘`;
      return;
    }
    this.$("#status-line").textContent = `└─ ${this.tr(this.statusMessage.key, this.statusMessage.vars)} ─┘`;
  }

  private updateMediaSession(title: string, artist: string): void {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: "CLIAMP" });
    navigator.mediaSession.setActionHandler("play", () => void this.togglePlay());
    navigator.mediaSession.setActionHandler("pause", () => void this.togglePlay());
    navigator.mediaSession.setActionHandler("previoustrack", () => void this.prev());
    navigator.mediaSession.setActionHandler("nexttrack", () => void this.next());
    navigator.mediaSession.setActionHandler("stop", () => this.stop());
  }

  private $<T extends HTMLElement = HTMLElement>(selector: string): T {
    const node = this.root.querySelector<T>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
  }
}

function meter(ratio: number, width = 18): string {
  const clamped = Math.min(1, Math.max(0, ratio));
  const filled = Math.round(clamped * (width - 1));
  return `${"━".repeat(filled)}●${"─".repeat(Math.max(0, width - 1 - filled))}`;
}

function eqGlyph(gain: number): string {
  if (gain > 6) return "█";
  if (gain > 2) return "▆";
  if (gain > 0) return "▃";
  if (gain < -6) return "▁";
  if (gain < -2) return "▂";
  if (gain < 0) return "▄";
  return "▅";
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function isHlsPlaylist(url: string, text: string, contentType: string): boolean {
  if (/\.m3u8(\?|$)/i.test(url)) return true;
  const type = contentType.toLowerCase();
  if (type.includes("mpegurl") || type.includes("vnd.apple.mpegurl")) {
    return /#EXT-X-/i.test(text);
  }
  return /#EXT-X-(STREAM-INF|TARGETDURATION|MEDIA-SEQUENCE)/i.test(text);
}

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Custom stream";
  }
}
