import { AudioEngine } from "./engine";
import { EQ_LABELS, EQ_PRESET_NAMES, EQ_PRESETS, clampGain } from "./eq";
import {
  detectLang,
  presetKey,
  saveLang,
  statusKey,
  t,
  themeKey,
  type Lang,
  type MessageKey,
} from "./i18n";
import { looksLikePlaylist, parsePlaylist, safeHttpUrl } from "./playlists";
import { BUILTIN_STATIONS } from "./stations";
import { loadState, saveState } from "./storage";
import { THEMES, nextTheme } from "./themes";
import type {
  LibraryTab,
  LocalTrack,
  MobileView,
  PlaybackStatus,
  RepeatMode,
  SourceKind,
  Station,
} from "./types";
import { Visualizer } from "./visualizer";

const AUDIO_EXT = /\.(mp3|flac|wav|ogg|oga|m4a|aac|opus|webm)$/i;

export class CliampApp {
  private root: HTMLElement;
  private state = loadState();
  private lang: Lang = detectLang();
  private engine!: AudioEngine;
  private visualizer: Visualizer | null = null;
  private stations: Station[] = [];
  private queue: LocalTrack[] = [];
  private order: number[] = [];
  private source: SourceKind | null = null;
  private stationId: string | null = null;
  private trackId: string | null = null;
  private tab: LibraryTab = "stations";
  private mobileView: MobileView = "deck";
  private favoritesOnly = false;
  private query = "";
  private stopped = true;
  private listenStarted = 0;
  private listenAccum = 0;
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
    const canvas = this.$<HTMLCanvasElement>("#viz");
    this.visualizer = new Visualizer(canvas);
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
    const eqBands = EQ_LABELS.map(
      (label, index) => `
        <label class="eq-band">
          <input type="range" min="-12" max="12" step="0.5" value="0" data-band="${index}" aria-label="${this.tr("hertz", { label })}" />
          <span>${label}</span>
        </label>`,
    ).join("");

    const presets = EQ_PRESET_NAMES.map(
      (name) => `<option value="${name}">${this.tr(presetKey(name))}</option>`,
    ).join("");
    const themes = THEMES.map(
      (theme) => `<option value="${theme.id}">${this.tr(themeKey(theme.id))}</option>`,
    ).join("");

    return `
      <div class="shell">
        <header class="topbar">
          <div class="brand">
            <span class="brand-mark">▮▮</span>
            <div>
              <strong>CLIAMP</strong>
              <small id="brand-sub">${this.tr("brandSub")}</small>
            </div>
          </div>
          <div class="top-actions">
            <button type="button" class="lang-switch" id="btn-lang" aria-label="${this.tr("language")}">
              <span data-lang="zh">中</span><span>/</span><span data-lang="en">EN</span>
            </button>
            <label class="theme-pick">
              <span id="theme-label">${this.tr("theme")}</span>
              <select id="theme-select" aria-label="${this.tr("theme")}">${themes}</select>
            </label>
            <button type="button" class="ghost" id="btn-help" title="${this.tr("help")}">?</button>
          </div>
        </header>

        <nav class="mobile-tabs" aria-label="${this.tr("sections")}">
          <button type="button" data-view="deck">${this.tr("deck")}</button>
          <button type="button" data-view="eq">${this.tr("eq")}</button>
          <button type="button" data-view="library">${this.tr("library")}</button>
        </nav>

        <main class="layout">
          <section class="panel deck" data-panel="deck">
            <div class="titlebar">
              <span id="label-main">${this.tr("main")}</span>
              <span id="deck-source">${this.tr("ready")}</span>
            </div>
            <div class="lcd">
              <div class="lcd-row">
                <span class="status-pill" id="status-pill">${this.tr("statusIdle")}</span>
                <span class="badge" id="bitrate-badge">-- ${this.tr("kbps")}</span>
                <span class="badge warn hidden" id="bypass-badge">${this.tr("bypass")}</span>
              </div>
              <div class="ticker" id="ticker" aria-live="polite">
                <span id="ticker-text">${this.tr("idleTicker")}</span>
              </div>
              <div class="lcd-row times">
                <span id="time-elapsed">00:00</span>
                <span id="time-total">00:00</span>
              </div>
              <canvas id="viz" width="640" height="120" aria-label="${this.tr("visualizer")}"></canvas>
              <div class="viz-tools">
                <button type="button" class="chip" id="btn-viz">${this.tr("spectrum")}</button>
                <span class="hint" id="viz-hint">${this.tr("liveFft")}</span>
              </div>
            </div>

            <label class="seek-wrap">
              <span class="sr" id="seek-label">${this.tr("seek")}</span>
              <input id="seek" type="range" min="0" max="1000" value="0" />
            </label>

            <div class="transport">
              <button type="button" class="deck-btn" id="btn-prev" title="${this.tr("prev")}">⏮</button>
              <button type="button" class="deck-btn play" id="btn-play" title="${this.tr("playPause")}">▶</button>
              <button type="button" class="deck-btn" id="btn-stop" title="${this.tr("stop")}">■</button>
              <button type="button" class="deck-btn" id="btn-next" title="${this.tr("next")}">⏭</button>
            </div>

            <div class="deck-row">
              <button type="button" class="chip" id="btn-shuffle" title="${this.tr("shuffle")}">${this.tr("shuffle")}</button>
              <button type="button" class="chip" id="btn-repeat" title="${this.tr("helpRepeat")}">${this.tr("repeatOff")}</button>
              <button type="button" class="chip" id="btn-mute" title="${this.tr("mute")}">${this.tr("mute")}</button>
              <label class="vol">
                <span id="vol-label">${this.tr("vol")}</span>
                <input id="volume" type="range" min="0" max="100" value="82" />
              </label>
            </div>
            <p class="status-line" id="status-line">${this.tr("welcome")}</p>
          </section>

          <section class="panel eq" data-panel="eq">
            <div class="titlebar">
              <span id="label-eq">${this.tr("equalizer")}</span>
              <button type="button" class="title-btn" id="btn-eq-toggle">${this.tr("hide")}</button>
            </div>
            <div class="eq-body" id="eq-body">
              <div class="eq-toolbar">
                <button type="button" class="chip" id="btn-eq-on">${this.tr("eqOn")}</button>
                <label>
                  <span id="preset-label">${this.tr("preset")}</span>
                  <select id="eq-preset">${presets}</select>
                </label>
                <label class="preamp">
                  <span id="pre-label">${this.tr("pre")}</span>
                  <input id="preamp" type="range" min="-12" max="12" step="0.5" value="0" />
                  <span id="preamp-val">0.0</span>
                </label>
              </div>
              <div class="eq-bands">${eqBands}</div>
            </div>
          </section>

          <section class="panel library" data-panel="library">
            <div class="titlebar">
              <span id="label-library">${this.tr("library")}</span>
              <span id="library-count">0</span>
            </div>
            <div class="lib-tabs">
              <button type="button" data-tab="stations">${this.tr("stations")}</button>
              <button type="button" data-tab="queue">${this.tr("queue")}</button>
              <button type="button" class="chip" id="btn-fav-filter">${this.tr("favorites")}</button>
            </div>
            <div class="lib-tools">
              <input id="search" type="search" placeholder="${this.tr("searchStations")}" autocomplete="off" />
            </div>
            <div class="list" id="station-list" role="listbox" aria-label="${this.tr("radioStations")}"></div>
            <div class="list hidden" id="queue-list" role="listbox" aria-label="${this.tr("localQueue")}"></div>

            <form class="add-form" id="add-form">
              <input id="station-name" type="text" maxlength="80" placeholder="${this.tr("stationName")}" />
              <input id="station-url" type="url" placeholder="${this.tr("streamUrl")}" />
              <button type="submit" class="chip" id="btn-add">${this.tr("add")}</button>
            </form>
            <div class="lib-actions">
              <button type="button" class="chip" id="btn-open">${this.tr("openFiles")}</button>
              <button type="button" class="chip" id="btn-import">${this.tr("importPlaylist")}</button>
              <button type="button" class="chip" id="btn-clear">${this.tr("clearQueue")}</button>
            </div>
            <p class="fineprint" id="fineprint">${this.tr("fineprint")}</p>
            <input id="file-audio" type="file" accept="audio/*,.mp3,.flac,.wav,.ogg,.oga,.m4a,.aac,.opus,.webm" multiple hidden />
            <input id="file-playlist" type="file" accept=".m3u,.m3u8,.pls,audio/x-mpegurl,audio/x-scpls" hidden />
          </section>
        </main>
      </div>

      <div class="drop-overlay hidden" id="drop-overlay">${this.tr("drop")}</div>

      <dialog id="help-dialog">
        <form method="dialog" class="help-card">
          <h2 id="help-title">${this.tr("keyboard")}</h2>
          <dl>
            <div><dt>Space</dt><dd data-help="helpSpace">${this.tr("helpSpace")}</dd></div>
            <div><dt>n / p</dt><dd data-help="helpNext">${this.tr("helpNext")}</dd></div>
            <div><dt>↑ / ↓</dt><dd data-help="helpVolume">${this.tr("helpVolume")}</dd></div>
            <div><dt>← / →</dt><dd data-help="helpSeek">${this.tr("helpSeek")}</dd></div>
            <div><dt>m</dt><dd data-help="helpMute">${this.tr("helpMute")}</dd></div>
            <div><dt>s</dt><dd data-help="helpShuffle">${this.tr("helpShuffle")}</dd></div>
            <div><dt>r</dt><dd data-help="helpRepeat">${this.tr("helpRepeat")}</dd></div>
            <div><dt>e</dt><dd data-help="helpEq">${this.tr("helpEq")}</dd></div>
            <div><dt>t</dt><dd data-help="helpTheme">${this.tr("helpTheme")}</dd></div>
            <div><dt>/</dt><dd data-help="helpSearch">${this.tr("helpSearch")}</dd></div>
            <div><dt>?</dt><dd data-help="helpHelp">${this.tr("helpHelp")}</dd></div>
          </dl>
          <button type="submit" class="chip" id="btn-close-help">${this.tr("close")}</button>
        </form>
      </dialog>
    `;
  }

  private bind(): void {
    this.$("#btn-play").addEventListener("click", () => void this.togglePlay());
    this.$("#btn-stop").addEventListener("click", () => this.stop());
    this.$("#btn-prev").addEventListener("click", () => void this.prev());
    this.$("#btn-next").addEventListener("click", () => void this.next());
    this.$("#btn-mute").addEventListener("click", () => this.toggleMute());
    this.$("#btn-shuffle").addEventListener("click", () => this.toggleShuffle());
    this.$("#btn-repeat").addEventListener("click", () => this.cycleRepeat());
    this.$("#btn-viz").addEventListener("click", () => this.toggleViz());
    this.$("#btn-help").addEventListener("click", () => this.toggleHelp());
    this.$("#btn-lang").addEventListener("click", () => this.toggleLang());
    this.$("#btn-eq-toggle").addEventListener("click", () => this.toggleEqPanel());
    this.$("#btn-eq-on").addEventListener("click", () => this.toggleEq());
    this.$("#btn-fav-filter").addEventListener("click", () => this.toggleFavorites());
    this.$("#btn-open").addEventListener("click", () => this.$<HTMLInputElement>("#file-audio").click());
    this.$("#btn-import").addEventListener("click", () => this.$<HTMLInputElement>("#file-playlist").click());
    this.$("#btn-clear").addEventListener("click", () => this.clearQueue());

    this.$<HTMLSelectElement>("#theme-select").addEventListener("change", (event) => {
      const value = (event.target as HTMLSelectElement).value;
      if (THEMES.some((theme) => theme.id === value)) {
        this.state.theme = value as typeof this.state.theme;
        this.applyTheme();
        this.persist();
        this.renderChrome();
      }
    });

    this.$<HTMLInputElement>("#volume").addEventListener("input", (event) => {
      const value = Number((event.target as HTMLInputElement).value) / 100;
      this.state.volume = value;
      this.state.muted = false;
      this.engine.setVolume(value);
      this.engine.setMuted(false);
      this.persist();
      this.renderChrome();
    });

    this.$<HTMLInputElement>("#seek").addEventListener("input", (event) => {
      if (this.source !== "local") return;
      const duration = this.engine.getDuration();
      if (!duration) return;
      const ratio = Number((event.target as HTMLInputElement).value) / 1000;
      this.engine.seek(duration * ratio);
      this.renderTime();
    });

    this.$<HTMLSelectElement>("#eq-preset").addEventListener("change", (event) => {
      this.applyPreset((event.target as HTMLSelectElement).value);
    });

    this.$<HTMLInputElement>("#preamp").addEventListener("input", (event) => {
      this.state.eq.preamp = clampGain(Number((event.target as HTMLInputElement).value));
      this.state.eq.preset = "Custom";
      this.engine.setEq(this.state.eq);
      this.persist();
      this.renderEq();
    });

    this.root.querySelectorAll<HTMLInputElement>("[data-band]").forEach((input) => {
      input.addEventListener("input", () => {
        const index = Number(input.dataset.band);
        this.state.eq.gains[index] = clampGain(Number(input.value));
        this.state.eq.preset = "Custom";
        this.engine.setEq(this.state.eq);
        this.persist();
        this.renderEq();
      });
    });

    this.$<HTMLInputElement>("#search").addEventListener("input", (event) => {
      this.query = (event.target as HTMLInputElement).value;
      this.renderLibrary();
    });

    this.root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        this.tab = button.dataset.tab === "queue" ? "queue" : "stations";
        this.renderLibrary();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        this.mobileView = (button.dataset.view as MobileView) || "deck";
        this.renderChrome();
      });
    });

    this.$("#add-form").addEventListener("submit", (event) => {
      event.preventDefault();
      void this.addFromForm();
    });

    this.$<HTMLInputElement>("#file-audio").addEventListener("change", (event) => {
      const input = event.target as HTMLInputElement;
      if (input.files) this.addFiles(input.files);
      input.value = "";
    });

    this.$<HTMLInputElement>("#file-playlist").addEventListener("change", (event) => {
      const input = event.target as HTMLInputElement;
      const file = input.files?.[0];
      if (file) void this.importPlaylistFile(file);
      input.value = "";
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
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    if (typing) {
      if (event.key === "Escape" && target instanceof HTMLElement) target.blur();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key;
    if (key === " " || key === "Spacebar") {
      if (target instanceof HTMLElement && target.closest("button, a")) return;
      event.preventDefault();
      void this.togglePlay();
      return;
    }
    if (key === "n" || key === "N") {
      event.preventDefault();
      void this.next();
    } else if (key === "p" || key === "P") {
      event.preventDefault();
      void this.prev();
    } else if (key === "ArrowUp") {
      event.preventDefault();
      this.nudgeVolume(0.05);
    } else if (key === "ArrowDown") {
      event.preventDefault();
      this.nudgeVolume(-0.05);
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      if (this.source === "local") this.engine.seekBy(-5);
    } else if (key === "ArrowRight") {
      event.preventDefault();
      if (this.source === "local") this.engine.seekBy(5);
    } else if (key === "m" || key === "M") {
      this.toggleMute();
    } else if (key === "s" || key === "S") {
      this.toggleShuffle();
    } else if (key === "r" || key === "R") {
      this.cycleRepeat();
    } else if (key === "e" || key === "E") {
      this.toggleEqPanel();
    } else if (key === "t" || key === "T") {
      this.cycleTheme();
    } else if (key === "/") {
      event.preventDefault();
      this.mobileView = "library";
      this.renderChrome();
      this.$<HTMLInputElement>("#search").focus();
    } else if (key === "?" || (key === "/" && event.shiftKey)) {
      event.preventDefault();
      this.toggleHelp();
    } else if (key === "Escape") {
      const dialog = this.$<HTMLDialogElement>("#help-dialog");
      if (dialog.open) dialog.close();
    }
  }

  private toggleLang(): void {
    this.lang = this.lang === "zh" ? "en" : "zh";
    saveLang(this.lang);
    this.applyDocumentLang();
    this.applyStaticCopy();
    this.renderAll();
  }

  private applyStaticCopy(): void {
    this.$("#brand-sub").textContent = this.tr("brandSub");
    this.$("#btn-lang").setAttribute("aria-label", this.tr("language"));
    this.$("#theme-label").textContent = this.tr("theme");
    this.$("#theme-select").setAttribute("aria-label", this.tr("theme"));
    this.$("#btn-help").setAttribute("title", this.tr("help"));
    this.root.querySelector(".mobile-tabs")?.setAttribute("aria-label", this.tr("sections"));
    const viewButtons = this.root.querySelectorAll<HTMLButtonElement>("[data-view]");
    viewButtons.forEach((button) => {
      const view = button.dataset.view;
      button.textContent = view === "eq" ? this.tr("eq") : view === "library" ? this.tr("library") : this.tr("deck");
    });
    this.$("#label-main").textContent = this.tr("main");
    this.$("#bypass-badge").textContent = this.tr("bypass");
    this.$("#viz").setAttribute("aria-label", this.tr("visualizer"));
    this.$("#seek-label").textContent = this.tr("seek");
    this.$("#btn-prev").setAttribute("title", this.tr("prev"));
    this.$("#btn-play").setAttribute("title", this.tr("playPause"));
    this.$("#btn-stop").setAttribute("title", this.tr("stop"));
    this.$("#btn-next").setAttribute("title", this.tr("next"));
    this.$("#btn-shuffle").setAttribute("title", this.tr("shuffle"));
    this.$("#btn-repeat").setAttribute("title", this.tr("helpRepeat"));
    this.$("#btn-mute").setAttribute("title", this.tr("mute"));
    this.$("#vol-label").textContent = this.tr("vol");
    this.$("#label-eq").textContent = this.tr("equalizer");
    this.$("#preset-label").textContent = this.tr("preset");
    this.$("#pre-label").textContent = this.tr("pre");
    this.$("#label-library").textContent = this.tr("library");
    this.root.querySelector('[data-tab="stations"]')!.textContent = this.tr("stations");
    this.root.querySelector('[data-tab="queue"]')!.textContent = this.tr("queue");
    this.$("#btn-fav-filter").textContent = this.tr("favorites");
    this.$("#station-list").setAttribute("aria-label", this.tr("radioStations"));
    this.$("#queue-list").setAttribute("aria-label", this.tr("localQueue"));
    this.$<HTMLInputElement>("#station-name").placeholder = this.tr("stationName");
    this.$<HTMLInputElement>("#station-url").placeholder = this.tr("streamUrl");
    this.$("#btn-add").textContent = this.tr("add");
    this.$("#btn-open").textContent = this.tr("openFiles");
    this.$("#btn-import").textContent = this.tr("importPlaylist");
    this.$("#btn-clear").textContent = this.tr("clearQueue");
    this.$("#fineprint").textContent = this.tr("fineprint");
    this.$("#drop-overlay").textContent = this.tr("drop");
    this.$("#help-title").textContent = this.tr("keyboard");
    this.$("#btn-close-help").textContent = this.tr("close");
    this.root.querySelectorAll<HTMLElement>("[data-help]").forEach((node) => {
      const key = node.dataset.help as MessageKey | undefined;
      if (key) node.textContent = this.tr(key);
    });
    this.root.querySelectorAll<HTMLOptionElement>("#theme-select option").forEach((option) => {
      option.textContent = this.tr(themeKey(option.value));
    });
    this.root.querySelectorAll<HTMLOptionElement>("#eq-preset option").forEach((option) => {
      option.textContent = this.tr(presetKey(option.value));
    });
    this.root.querySelectorAll<HTMLInputElement>("[data-band]").forEach((input) => {
      const index = Number(input.dataset.band);
      input.setAttribute("aria-label", this.tr("hertz", { label: EQ_LABELS[index] ?? "" }));
    });
  }

  private async togglePlay(): Promise<void> {
    await this.engine.unlock();
    const audio = this.engine.audio;
    if (!this.source) {
      if (this.queue.length > 0) await this.playQueueIndex(this.order[0] ?? 0);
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
    if (this.source === "local" || (this.source === null && this.tab === "queue")) {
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
    this.tab = "stations";
    this.setStatus("connectingTo", { name: station.name });
    this.renderAll();
    this.updateMediaSession(station.name, this.tr("radio"));
    await this.engine.loadAndPlay({ urls: station.urls, live: true, preferCors: true });
    if (this.engine.getError()) this.setStatus(this.errorKey(this.engine.getError(), "streamError"));
    else this.statusMessage = { key: "welcome" };
    if (!this.engine.getError()) {
      this.$("#status-line").textContent = `${station.name} · ${this.stationGenre(station)}`;
    }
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
    this.tab = "queue";
    this.setStatus("playingTrack", { name: track.name });
    this.renderAll();
    this.updateMediaSession(track.name, this.tr("local"));
    await this.engine.loadAndPlay({ urls: [track.url], live: false, preferCors: false });
    if (this.engine.getError()) this.setStatus(this.errorKey(this.engine.getError(), "fileError"));
    this.renderTransport();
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
    this.tab = "queue";
    this.mobileView = "library";
    this.setStatus(files.length === 1 ? "addedFiles" : "addedFilesPlural", { count: files.length });
    this.renderAll();
    if (!this.source) void this.playQueueIndex(this.order[0] ?? 0);
  }

  private clearQueue(): void {
    if (this.source === "local") this.stop();
    for (const track of this.queue) URL.revokeObjectURL(track.url);
    this.queue = [];
    this.order = [];
    this.trackId = null;
    if (this.source === "local") this.source = null;
    this.renderAll();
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

  private async addFromForm(): Promise<void> {
    const nameInput = this.$<HTMLInputElement>("#station-name");
    const urlInput = this.$<HTMLInputElement>("#station-url");
    const raw = urlInput.value.trim();
    if (!raw) return;
    if (/\.(m3u8?|pls)(\?|$)/i.test(raw) || /\/m3u\//i.test(raw)) {
      await this.importPlaylistUrl(raw);
      urlInput.value = "";
      return;
    }
    const url = safeHttpUrl(raw);
    if (!url) {
      this.setStatus("badUrl");
      return;
    }
    this.addCustomStation(nameInput.value.trim() || hostLabel(url), url);
    nameInput.value = "";
    urlInput.value = "";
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
    this.persist();
    this.tab = "stations";
    this.setStatus("addedStation", { name: station.name });
    this.renderLibrary();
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
    this.persist();
    this.tab = "stations";
    this.setStatus(entries.length === 1 ? "importedStreams" : "importedStreamsPlural", { count: entries.length });
    this.renderLibrary();
  }

  private toggleFavorite(id: string): void {
    const set = new Set(this.state.favorites);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    this.state.favorites = [...set];
    this.persist();
    this.renderLibrary();
  }

  private deleteStation(id: string): void {
    this.state.customStations = this.state.customStations.filter((station) => station.id !== id);
    this.state.favorites = this.state.favorites.filter((fav) => fav !== id);
    this.stations = this.composeStations();
    if (this.stationId === id) this.stop();
    this.persist();
    this.renderLibrary();
  }

  private toggleMute(): void {
    this.state.muted = !this.state.muted;
    this.engine.setMuted(this.state.muted);
    this.persist();
    this.renderChrome();
  }

  private nudgeVolume(delta: number): void {
    this.state.volume = Math.min(1, Math.max(0, this.state.volume + delta));
    this.state.muted = false;
    this.engine.setVolume(this.state.volume);
    this.engine.setMuted(false);
    this.persist();
    this.renderChrome();
  }

  private toggleShuffle(): void {
    this.state.shuffle = !this.state.shuffle;
    this.rebuildOrder();
    this.persist();
    this.renderChrome();
  }

  private cycleRepeat(): void {
    const order: RepeatMode[] = ["off", "all", "one"];
    const index = order.indexOf(this.state.repeat);
    this.state.repeat = order[(index + 1) % order.length] ?? "off";
    this.persist();
    this.renderChrome();
  }

  private toggleViz(): void {
    this.state.viz = this.state.viz === "spectrum" ? "scope" : "spectrum";
    this.visualizer?.setMode(this.state.viz);
    this.persist();
    this.renderChrome();
  }

  private toggleEq(): void {
    this.state.eq.enabled = !this.state.eq.enabled;
    this.engine.setEq(this.state.eq);
    this.persist();
    this.renderEq();
  }

  private toggleEqPanel(): void {
    this.state.eqOpen = !this.state.eqOpen;
    this.persist();
    this.renderChrome();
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
    this.renderEq();
  }

  private cycleTheme(): void {
    this.state.theme = nextTheme(this.state.theme);
    this.applyTheme();
    this.persist();
    this.renderChrome();
  }

  private toggleFavorites(): void {
    this.favoritesOnly = !this.favoritesOnly;
    this.tab = "stations";
    this.renderLibrary();
  }

  private toggleHelp(): void {
    const dialog = this.$<HTMLDialogElement>("#help-dialog");
    if (dialog.open) dialog.close();
    else dialog.showModal();
  }

  private stationGenre(station: Station): string {
    if (station.genreKey) return this.tr(station.genreKey as MessageKey);
    return station.genre;
  }

  private visibleStations(): Station[] {
    const q = this.query.trim().toLowerCase();
    return this.stations.filter((station) => {
      if (this.favoritesOnly && !this.state.favorites.includes(station.id)) return false;
      if (!q) return true;
      return `${station.name} ${station.genre} ${this.stationGenre(station)}`.toLowerCase().includes(q);
    });
  }

  private visibleQueue(): LocalTrack[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.queue;
    return this.queue.filter((track) => track.name.toLowerCase().includes(q));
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
    this.renderEq();
    this.renderLibrary();
    this.renderTransport();
    this.renderTime();
    this.renderStatusLine();
  }

  private renderChrome(): void {
    this.root.dataset.view = this.mobileView;
    this.root.dataset.eq = this.state.eqOpen ? "open" : "closed";
    this.$<HTMLSelectElement>("#theme-select").value = this.state.theme;
    this.$("#btn-shuffle").classList.toggle("on", this.state.shuffle);
    this.$("#btn-shuffle").textContent = this.state.shuffle ? this.tr("shuffleOn") : this.tr("shuffle");
    const repeatLabel =
      this.state.repeat === "off" ? this.tr("repeatOff") : this.state.repeat === "all" ? this.tr("repeatAll") : this.tr("repeatOne");
    this.$("#btn-repeat").textContent = repeatLabel;
    this.$("#btn-repeat").classList.toggle("on", this.state.repeat !== "off");
    this.$("#btn-mute").textContent = this.state.muted ? this.tr("unmute") : this.tr("mute");
    this.$("#btn-mute").classList.toggle("on", this.state.muted);
    this.$<HTMLInputElement>("#volume").value = String(Math.round(this.state.volume * 100));
    this.$("#btn-viz").textContent = this.state.viz === "spectrum" ? this.tr("spectrum") : this.tr("scope");
    this.$("#btn-eq-toggle").textContent = this.state.eqOpen ? this.tr("hide") : this.tr("show");
    this.$("#btn-fav-filter").classList.toggle("on", this.favoritesOnly);
    this.root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((button) => {
      button.classList.toggle("on", button.dataset.view === this.mobileView);
    });
    this.root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
      button.classList.toggle("on", button.dataset.tab === this.tab);
    });
    this.root.querySelectorAll<HTMLElement>("#btn-lang [data-lang]").forEach((node) => {
      node.classList.toggle("on", node.dataset.lang === this.lang);
    });
    this.$("#theme-select").setAttribute("title", this.tr(themeKey(this.state.theme)));
  }

  private renderEq(): void {
    this.$("#btn-eq-on").textContent = this.state.eq.enabled ? this.tr("eqOn") : this.tr("eqOff");
    this.$("#btn-eq-on").classList.toggle("on", this.state.eq.enabled);
    this.$<HTMLSelectElement>("#eq-preset").value = this.state.eq.preset;
    this.$<HTMLInputElement>("#preamp").value = String(this.state.eq.preamp);
    this.$("#preamp-val").textContent = this.state.eq.preamp.toFixed(1);
    this.root.querySelectorAll<HTMLInputElement>("[data-band]").forEach((input) => {
      const index = Number(input.dataset.band);
      input.value = String(this.state.eq.gains[index] ?? 0);
      input.disabled = !this.state.eq.enabled;
    });
  }

  private renderLibrary(): void {
    const stationList = this.$("#station-list");
    const queueList = this.$("#queue-list");
    stationList.classList.toggle("hidden", this.tab !== "stations");
    queueList.classList.toggle("hidden", this.tab !== "queue");
    this.$("#search").setAttribute("placeholder", this.tab === "queue" ? this.tr("filterQueue") : this.tr("searchStations"));

    if (this.tab === "stations") {
      const stations = this.visibleStations();
      this.$("#library-count").textContent = `${stations.length}`;
      stationList.replaceChildren();
      if (stations.length === 0) {
        stationList.append(emptyRow(this.favoritesOnly ? this.tr("noFavorites") : this.tr("noStations")));
      }
      for (const station of stations) {
        stationList.append(this.stationRow(station));
      }
    } else {
      const tracks = this.visibleQueue();
      this.$("#library-count").textContent = `${this.queue.length}`;
      queueList.replaceChildren();
      if (this.queue.length === 0) {
        queueList.append(emptyRow(this.tr("emptyQueue")));
      } else if (tracks.length === 0) {
        queueList.append(emptyRow(this.tr("noTracks")));
      }
      tracks.forEach((track, index) => {
        queueList.append(this.trackRow(track, index));
      });
    }
  }

  private stationRow(station: Station): HTMLElement {
    const row = document.createElement("div");
    row.className = "row";
    row.setAttribute("role", "option");
    if (station.id === this.stationId && this.source === "radio") row.classList.add("current");
    const fav = this.state.favorites.includes(station.id);

    const play = document.createElement("button");
    play.type = "button";
    play.className = "row-main";
    play.innerHTML = `<span class="row-title"></span><span class="row-sub"></span>`;
    play.querySelector(".row-title")!.textContent = station.name;
    const bitrate = station.bitrate ? ` · ${station.bitrate} ${this.tr("kbps")}` : "";
    play.querySelector(".row-sub")!.textContent = `${this.stationGenre(station)}${bitrate}`;
    play.addEventListener("click", () => void this.playStation(station.id));

    const star = document.createElement("button");
    star.type = "button";
    star.className = "icon-btn";
    star.title = fav ? this.tr("unfavorite") : this.tr("favorite");
    star.textContent = fav ? "★" : "☆";
    star.addEventListener("click", () => this.toggleFavorite(station.id));

    row.append(play, star);
    if (!station.builtin) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "icon-btn";
      del.title = this.tr("deleteStation");
      del.textContent = "✕";
      del.addEventListener("click", () => this.deleteStation(station.id));
      row.append(del);
    }
    return row;
  }

  private trackRow(track: LocalTrack, index: number): HTMLElement {
    const row = document.createElement("div");
    row.className = "row";
    if (track.id === this.trackId && this.source === "local") row.classList.add("current");
    const play = document.createElement("button");
    play.type = "button";
    play.className = "row-main";
    play.innerHTML = `<span class="row-title"></span><span class="row-sub"></span>`;
    play.querySelector(".row-title")!.textContent = `${index + 1}. ${track.name}`;
    play.querySelector(".row-sub")!.textContent = `${formatBytes(track.size)} · ${track.type || "audio"}`;
    play.addEventListener("click", () => void this.playTrack(track.id));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-btn";
    del.title = this.tr("removeTrack");
    del.textContent = "✕";
    del.addEventListener("click", () => this.removeTrack(track.id));
    row.append(play, del);
    return row;
  }

  private renderTransport(): void {
    const status = this.currentStatus();
    const pill = this.$("#status-pill");
    pill.textContent = this.tr(statusKey(status));
    pill.dataset.status = status;
    const playing = status === "LIVE" || status === "PLAYING";
    this.$("#btn-play").textContent = playing ? "❚❚" : "▶";
    this.$("#deck-source").textContent =
      this.source === "radio" ? this.tr("radio") : this.source === "local" ? this.tr("local") : this.tr("ready");

    const title = this.nowPlayingTitle();
    const ticker = this.$("#ticker-text");
    ticker.textContent = title;
    this.$("#ticker").classList.toggle("scroll", title.length > 28);

    const station = this.stations.find((item) => item.id === this.stationId);
    const bitrate = station?.bitrate
      ? `${station.bitrate} ${this.tr("kbps")}`
      : this.source === "local"
        ? this.tr("file")
        : `-- ${this.tr("kbps")}`;
    this.$("#bitrate-badge").textContent = bitrate;

    const bypassed = Boolean(this.source) && this.engine.isBypassed() && !this.engine.audio.paused;
    this.$("#bypass-badge").classList.toggle("hidden", !bypassed);
    this.$("#viz-hint").textContent = bypassed
      ? this.tr("ambientBypass")
      : this.state.viz === "scope"
        ? this.tr("oscilloscope")
        : this.tr("liveFft");

    this.visualizer?.setAnalyser(this.engine.getAnalyser());
    this.visualizer?.setBypassed(this.engine.isBypassed());
    this.visualizer?.setPlaying(playing);
    this.visualizer?.setMode(this.state.viz);

    const seek = this.$<HTMLInputElement>("#seek");
    seek.disabled = this.source !== "local";

    if (status === "ERROR") this.setStatus(this.errorKey(this.engine.getError(), this.source === "local" ? "fileError" : "streamError"));
    else if (this.engine.getError() === "press-play") this.setStatus("pressPlay");
    document.title = this.source ? `${title} · CLIAMP` : "CLIAMP";
    this.renderLibrary();
    this.renderStatusLine();
  }

  private renderTime(): void {
    if (!this.visualizer) return;
    const elapsedEl = this.$("#time-elapsed");
    const totalEl = this.$("#time-total");
    const seek = this.$<HTMLInputElement>("#seek");
    if (this.source === "radio") {
      const elapsed = this.radioElapsed();
      elapsedEl.textContent = formatTime(elapsed);
      totalEl.textContent = this.tr("live");
      seek.value = "0";
      return;
    }
    const current = this.engine.getCurrentTime();
    const duration = this.engine.getDuration();
    elapsedEl.textContent = formatTime(current);
    totalEl.textContent = duration ? formatTime(duration) : "00:00";
    if (duration > 0 && document.activeElement !== seek) {
      seek.value = String(Math.round((current / duration) * 1000));
    }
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
      this.$("#status-line").textContent = `${station.name} · ${this.stationGenre(station)}`;
      return;
    }
    this.$("#status-line").textContent = this.tr(this.statusMessage.key, this.statusMessage.vars);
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

function emptyRow(text: string): HTMLElement {
  const row = document.createElement("div");
  row.className = "empty";
  row.textContent = text;
  return row;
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

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Custom stream";
  }
}
