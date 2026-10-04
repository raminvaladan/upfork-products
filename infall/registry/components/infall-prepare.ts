import type { CoreOptions } from "@/components/infall-core";

// Small on purpose (no three.js): BlackHole.tsx imports it statically, so the render worker can start the moment
// the page's script runs, without waiting for the engine's own chunk.

export function makeCanvas() {
  const canvas = document.createElement("canvas");
  // hidden until its first frame: until then whatever is behind it shows (a stand-in, or the page)
  canvas.style.cssText = "position:absolute;inset:0;z-index:1;width:100%;height:100%;display:block;visibility:hidden";
  return canvas;
}

/**
 * The browser can hand a page canvas to a worker, and the bundle can find the worker's file (a single-file bundle
 * has no import.meta.url). Whether the worker then gets WebGL 2 shows only when it tries.
 */
export const workersDraw = () =>
  typeof Worker === "function" &&
  typeof HTMLCanvasElement === "function" &&
  "transferControlToOffscreen" in HTMLCanvasElement.prototype &&
  typeof import.meta.url === "string";

/** Hands `canvas` to a new render worker and creates the renderer there. Throws if the browser refuses either. */
export function startWorker(canvas: HTMLCanvasElement, options: CoreOptions): Worker {
  const offscreen = canvas.transferControlToOffscreen();
  const worker = new Worker(new URL("./infall-render.worker.ts", import.meta.url), { type: "module" });
  worker.postMessage({ type: "init", canvas: offscreen, options }, [offscreen]);
  return worker;
}

/** A render worker started by prepareBlackHole(), with its canvas, waiting for a black hole to take it over. */
export type Prepared = { canvas: HTMLCanvasElement; worker: Worker; error?: string };
let prepared: Prepared | null = null;

/**
 * Starts the slow part before any black hole is mounted: a render worker creates its GPU context, compiles the
 * shaders and works out the light paths while the page is still hydrating, and the first black hole mounted takes
 * it over with its own settings and start time. Call it once, as early as you can, in the browser. A worker no black
 * hole claims within 15 s is stopped. Does nothing where workers cannot draw.
 */
export function prepareBlackHole() {
  if (prepared || typeof window === "undefined" || !workersDraw()) return;
  try {
    const canvas = makeCanvas();
    // held: no first frame until a black hole says when
    const worker = startWorker(canvas, { startAt: Infinity });
    const p: Prepared = { canvas, worker };
    worker.onmessage = (e: MessageEvent) => {
      if (e.data.type === "error") p.error = e.data.message;
    };
    // handled: the black hole that claims it starts afresh
    worker.onerror = (e) => {
      e.preventDefault();
      p.error = e.message || "render worker failed";
    };
    prepared = p;
    setTimeout(() => {
      if (prepared !== p) return;
      prepared = null;
      worker.terminate();
    }, 15000);
  } catch {}
}

/** Takes the prepared worker, if there is one (only once). */
export function claimPrepared(): Prepared | null {
  const p = prepared;
  prepared = null;
  return p;
}
