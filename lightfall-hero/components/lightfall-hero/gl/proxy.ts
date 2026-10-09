/**
 * Starts the engine where it costs the page least.
 *
 * 1. In a worker, when the browser can hand a canvas to one (OffscreenCanvas) and the bundle can find the worker's
 *    file: context creation, shader compiles and every frame happen off the main thread. The page gets a proxy with
 *    the engine's methods; calls become messages.
 * 2. Otherwise — no OffscreenCanvas, a single-file bundle with no worker URL, a worker without WebGL2 — on the main
 *    thread, on a fresh canvas (a canvas handed to a worker can't be taken back). That engine is loaded only then.
 *
 * Either way the canvas is made here (class "lf-gl") and put first in `host`; the promise rejects when neither path
 * can draw, and the caller shows its fallback.
 */
import type { Engine, EngineEvents } from "./engine";

/** What LightfallCanvas uses of an engine, whichever thread it runs on. */
export type EngineHandle = Pick<
  Engine,
  "configure" | "setLook" | "resize" | "pulse" | "block" | "pointer" | "setMask" | "setScroll" | "setVisible" | "pause" | "resume" | "start" | "freeze" | "fps" | "scale" | "gpuMs" | "dispose"
> & { readonly thread: "worker" | "main"; readonly canvas: HTMLCanvasElement };

function makeCanvas(host: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.className = "lf-gl";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  return canvas;
}

/** The browser can hand a canvas to a worker, and this bundle knows where its worker file is. */
export const workersCanDraw = () =>
  typeof Worker === "function" &&
  typeof HTMLCanvasElement === "function" &&
  "transferControlToOffscreen" in HTMLCanvasElement.prototype &&
  typeof import.meta.url === "string";

function inWorker(host: HTMLElement, events: EngineEvents): Promise<EngineHandle> {
  return new Promise((resolve, reject) => {
    const canvas = makeCanvas(host);
    let worker: Worker;
    try {
      const offscreen = canvas.transferControlToOffscreen();
      worker = new Worker(new URL("./lightfall.worker.ts", import.meta.url), { type: "module", name: "lightfall" });
      worker.postMessage({ type: "init", canvas: offscreen }, [offscreen]);
    } catch (e) {
      canvas.remove();
      reject(e);
      return;
    }
    const stats = { fps: 0, scale: 0, gpu: 0 };
    let settled = false;
    const fail = (reason: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      canvas.remove();
      reject(reason);
    };
    // A worker that never answers (its file missing, the script blocked) counts as no worker.
    const timer = setTimeout(() => fail(new Error("render worker did not start")), 8000);
    worker.onerror = (e) => {
      e.preventDefault();
      if (!settled) fail(new Error(e.message || "render worker failed"));
      else events.onError?.(new Error(e.message || "render worker failed"));
    };
    const call =
      (name: keyof Engine) =>
      (...args: unknown[]) =>
        worker.postMessage({ type: "call", name, args });
    worker.onmessage = ({ data }) => {
      if (data.type === "ready" && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve({
          thread: "worker",
          canvas,
          configure: call("configure"),
          setLook: call("setLook"),
          resize: call("resize"),
          pulse: call("pulse"),
          block: call("block"),
          pointer: call("pointer"),
          setMask: call("setMask"),
          setScroll: call("setScroll"),
          setVisible: call("setVisible"),
          pause: call("pause"),
          resume: call("resume"),
          start: call("start"),
          freeze: call("freeze"),
          fps: () => stats.fps,
          scale: () => stats.scale,
          gpuMs: () => stats.gpu,
          dispose: () => {
            worker.postMessage({ type: "dispose" });
            // Whatever happens in there, the thread ends.
            setTimeout(() => worker.terminate(), 1000);
            canvas.remove();
          },
        });
      } else if (data.type === "fail") fail(new Error(data.message));
      else if (data.type === "stats") Object.assign(stats, data);
      else if (data.type === "event") {
        const handler = events[data.name as keyof EngineEvents] as ((e?: unknown) => void) | undefined;
        handler?.(data.message);
      }
    };
  });
}

async function onMainThread(host: HTMLElement, events: EngineEvents): Promise<EngineHandle> {
  const { createEngine } = await import("./engine");
  const canvas = makeCanvas(host);
  try {
    const e = createEngine(canvas, events);
    const dispose = e.dispose;
    return Object.assign(e, {
      thread: "main" as const,
      canvas,
      dispose: () => {
        dispose();
        canvas.remove();
      },
    });
  } catch (error) {
    canvas.remove();
    throw error;
  }
}

export async function startEngine(host: HTMLElement, events: EngineEvents, { worker = true } = {}): Promise<EngineHandle> {
  if (worker && workersCanDraw()) {
    try {
      return await inWorker(host, events);
    } catch {
      /* fall through: the main thread can still draw */
    }
  }
  return onMainThread(host, events);
}
