import type { CoreApi, CoreOptions } from "@/components/infall-core";
import { claimPrepared, makeCanvas, startWorker, workersDraw } from "@/components/infall-prepare";
import { DEFAULT_SETTINGS, type BlackHoleSettings } from "@/components/infall-settings";

export type BlackHoleStats = {
  /** Frames per second over the last second or so. */
  fps: number;
  /** Size the light paths are traced at, in pixels. */
  width: number;
  height: number;
};

/**
 * Where the camera is right now, including the pointer swing and the scroll dive: its angles (degrees), its distance
 * from the hole (Schwarzschild radii) and how far the boost has risen (0 to 1).
 */
export type BlackHoleView = { inclination: number; azimuth: number; distance: number; boost: number };

export type BlackHoleOptions = {
  settings?: Partial<BlackHoleSettings>;
  /** Lower the traced resolution when the frame rate drops, raise it again when there is room (default true). */
  adaptive?: boolean;
  /** Draw still frames only (prefers-reduced-motion): no intro, no pointer swing. */
  reduced?: boolean;
  /** Open with the intro: stars, then the disk lighting up from the inside out (default true). */
  intro?: boolean;
  /** Earliest first frame, in ms on the page's clock (performance.now): lets the page's own entrance finish first. */
  startAfter?: number;
  /**
   * Render in a Web Worker on an OffscreenCanvas where the browser can (default true): creating the GPU context,
   * compiling the shaders and every frame then happen off the page's main thread, which never waits on them.
   */
  worker?: boolean;
  /** Called once a second with the measured frame rate. */
  onStats?: (stats: BlackHoleStats) => void;
  /** WebGL 2 is missing or failed: the box keeps whatever is behind it. */
  onError?: (message: string) => void;
  /** The first frame is on the canvas (until then the canvas is hidden and whatever is behind it shows). */
  onFirstFrame?: () => void;
  /** The GPU took the context away: the black hole has stopped. Dispose of it and start a new one, or keep a stand-in. */
  onLost?: () => void;
};

export type BlackHoleApi = {
  /** Pause while off screen or in a hidden tab; resumes where the disk left off. */
  setActive(active: boolean): void;
  setSettings(settings: Partial<BlackHoleSettings>): void;
  getSettings(): BlackHoleSettings;
  /** Pointer position over the hero, -1 to 1 on each axis (0, 0 = centre or gone): the camera swings toward it. */
  setPointer(x: number, y: number): void;
  /** Play the opening again. */
  replayIntro(): void;
  /** 1 while a call to action is hovered: the disk flares and turns faster, easing in and out. */
  setBoost(amount: number): void;
  /**
   * The scroll dive, 0 to 1 (pass it already eased): the camera falls in, rising over the disk and turning round the
   * hole, while the light reddens and dies away, until the shadow fills the frame.
   */
  setDive(progress: number): void;
  getView(): BlackHoleView;
  dispose(): void;
};

type Method = "setSize" | "setActive" | "setSettings" | "setPointer" | "setBoost" | "setDive" | "replayIntro" | "configure";
type Backend = { call(method: Method, args: unknown[]): void; word(image: ImageBitmap | null): void; dispose(): void };

const WORD_W = 2048;
const WORD_H = 512;

/**
 * Draws the backdrop word here, in the page, where its web fonts are, and hands it over as an image. It is drawn
 * upside down, which is the way up a texture wants it.
 */
async function drawWord(s: BlackHoleSettings): Promise<ImageBitmap | null> {
  if (!s.word) return null;
  try {
    await document.fonts?.load(`${s.wordWeight} 100px ${s.wordFont}`);
  } catch {}
  const canvas = document.createElement("canvas");
  canvas.width = WORD_W;
  canvas.height = WORD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.translate(0, WORD_H);
  ctx.scale(1, -1);
  // letter by letter, so the spacing works in every browser; then fit the whole word to the canvas
  const chars = Array.from(s.word);
  let size = 300;
  ctx.font = `${s.wordWeight} ${size}px ${s.wordFont}`;
  const total = chars.reduce((a, ch) => a + ctx.measureText(ch).width, 0) + s.wordSpacing * size * (chars.length - 1);
  size = Math.min(size * ((WORD_W * 0.96) / total), WORD_H * 0.82);
  ctx.font = `${s.wordWeight} ${size}px ${s.wordFont}`;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const gap = s.wordSpacing * size;
  let x = (WORD_W - (widths.reduce((a, w) => a + w, 0) + gap * (chars.length - 1))) / 2;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "middle";
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, WORD_H / 2);
    x += widths[i] + gap;
  });
  return createImageBitmap(canvas);
}

/**
 * Mounts a canvas in `container` (which should be positioned) and draws the black hole into it: in a worker where
 * the browser can (taking over the one prepareBlackHole() started, if any), else on the main thread. A worker that
 * cannot get WebGL 2 hands over to the main thread. Errors (no WebGL 2 at all) arrive through `onError`; the box
 * then stays empty.
 */
export function createBlackHole(container: HTMLElement, options: BlackHoleOptions = {}): BlackHoleApi {
  let settings: BlackHoleSettings = { ...DEFAULT_SETTINGS, ...options.settings };
  let view: BlackHoleView = { inclination: settings.inclination, azimuth: settings.azimuth, distance: settings.distance, boost: 0 };
  let disposed = false;
  let active = true;
  const fail = (message: string) => !disposed && options.onError?.(message);

  // the page's clock and a worker's clock start at different times: hand over an absolute time
  const coreOptions = (): CoreOptions => ({
    settings,
    adaptive: options.adaptive ?? true,
    reduced: options.reduced ?? false,
    intro: options.intro ?? true,
    startAt: performance.timeOrigin + (options.startAfter ?? 0),
  });

  // calls made before the renderer is ready wait here
  let backend: Backend | null = null;
  const queue: [Method, unknown[]][] = [];
  let pendingWord: ImageBitmap | null | undefined;
  const call = (method: Method, ...args: unknown[]) => {
    if (backend) backend.call(method, args);
    else queue.push([method, args]);
  };
  const attach = (b: Backend) => {
    backend = b;
    for (const [m, a] of queue.splice(0)) b.call(m, a);
    if (pendingWord !== undefined) b.word(pendingWord);
    pendingWord = undefined;
  };

  let canvas: HTMLCanvasElement | null = null;
  const mount = (next: HTMLCanvasElement) => {
    if (canvas?.isConnected) canvas.replaceWith(next);
    else container.appendChild(next);
    canvas = next;
  };

  // size, in CSS pixels and the device pixel ratio (which changes when the window moves to another screen)
  const size = () => call("setSize", container.clientWidth, container.clientHeight, window.devicePixelRatio || 1);

  // the backdrop word, redrawn when its text or font changes
  let wordKey = "";
  const refreshWord = () => {
    const key = [settings.word, settings.wordFont, settings.wordWeight, settings.wordSpacing].join("|");
    if (key === wordKey) return;
    wordKey = key;
    void drawWord(settings).then(
      (image) => {
        if (disposed || key !== wordKey) {
          image?.close();
          return;
        }
        if (backend) backend.word(image);
        else pendingWord = image;
      },
      () => {},
    );
  };

  // the canvas shows from its first frame on
  const firstFrame = () => {
    if (canvas) canvas.style.visibility = "";
    if (!disposed) options.onFirstFrame?.();
  };
  // a lost canvas may be painted blank: hide it, so whatever stands in behind it shows
  const lost = () => {
    if (canvas) canvas.style.visibility = "hidden";
    if (!disposed) options.onLost?.();
  };

  const onMainThread = () => {
    const target = makeCanvas();
    mount(target);
    import("@/components/infall-core").then(({ createCore }) => {
      if (disposed) return;
      try {
        const core = createCore(target, {
          ...coreOptions(),
          tablesInWorker: true,
          onStats: options.onStats,
          onView: (v) => (view = v),
          onFirstFrame: firstFrame,
          onLost: lost,
        });
        attach({
          call: (m, a) => (core[m] as (...args: unknown[]) => void)(...a),
          word: (image) => core.setWord(image),
          dispose: () => core.dispose(),
        });
      } catch (err) {
        fail(String(err));
      }
    }, (err) => fail(String(err)));
  };

  // a worker that cannot draw (no WebGL 2 in workers in this browser) hands over to the main thread, once
  let onWorker = false;
  const toMainThread = () => {
    if (!onWorker || disposed) return;
    onWorker = false;
    backend?.dispose();
    backend = null;
    onMainThread();
    // tell the new renderer what the worker had been told
    size();
    call("setActive", active);
    wordKey = "";
    refreshWord();
  };
  const runOnWorker = (worker: Worker) => {
    onWorker = true;
    worker.onmessage = (e: MessageEvent) => {
      const d = e.data;
      if (d.type === "stats") options.onStats?.(d.stats);
      else if (d.type === "view") view = d.view;
      else if (d.type === "first") firstFrame();
      else if (d.type === "lost") lost();
      else if (d.type === "error") toMainThread();
    };
    worker.onerror = (e) => {
      e.preventDefault();
      toMainThread();
    };
    attach({
      call: (method, args) => worker.postMessage({ type: "call", method, args }),
      word: (image) => worker.postMessage({ type: "word", image }, image ? [image] : []),
      dispose: () => worker.terminate(),
    });
  };

  const wantWorker = options.worker !== false && workersDraw();
  const claimed = wantWorker ? claimPrepared() : null;
  if (claimed && !claimed.error) {
    // prepared before this black hole was mounted: it has been compiling all along
    mount(claimed.canvas);
    runOnWorker(claimed.worker);
    call("configure", coreOptions());
  } else if (wantWorker && !claimed?.error) {
    const fresh = makeCanvas();
    mount(fresh);
    try {
      runOnWorker(startWorker(fresh, coreOptions()));
    } catch {
      // the canvas may already belong to an OffscreenCanvas: the main thread starts on a fresh one
      onWorker = false;
      onMainThread();
    }
  } else {
    // the prepared worker couldn't draw: another wouldn't either
    claimed?.worker.terminate();
    onMainThread();
  }

  const ro = new ResizeObserver(size);
  ro.observe(container);
  let dprQuery: MediaQueryList | null = null;
  const watchDpr = () => {
    dprQuery?.removeEventListener("change", onDpr);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener("change", onDpr);
  };
  const onDpr = () => {
    size();
    watchDpr();
  };
  watchDpr();
  size();
  refreshWord();

  return {
    setActive(next) {
      active = next;
      call("setActive", next);
    },
    setSettings(next) {
      settings = { ...settings, ...next };
      call("setSettings", next);
      refreshWord();
    },
    getSettings: () => ({ ...settings }),
    setPointer: (x, y) => call("setPointer", x, y),
    setBoost: (amount) => call("setBoost", amount),
    setDive: (progress) => call("setDive", progress),
    replayIntro: () => call("replayIntro"),
    getView: () => view,
    dispose() {
      disposed = true;
      ro.disconnect();
      dprQuery?.removeEventListener("change", onDpr);
      backend?.dispose();
      canvas?.remove();
    },
  };
}

export type { CoreApi };

export { prepareBlackHole } from "@/components/infall-prepare";
