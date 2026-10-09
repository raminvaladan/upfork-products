/**
 * The render worker: the whole engine (WebGL2 context, shader compiles, every frame) on its own thread, drawing into
 * the page's canvas through an OffscreenCanvas. The page's main thread never waits on the GPU, so the hero costs
 * nothing to scrolling, typing or hydration. Started by gl/proxy.ts; messages:
 *
 *   in:  { type: "init", canvas }                        → out: { type: "ready" } | { type: "fail", message }
 *        { type: "call", name, args }                    (a method of the engine: configure, resize, pulse…)
 *        { type: "dispose" }
 *   out: { type: "event", name }                         (onBlock, onFirstFrame, onLost, onRestored, onError)
 *        { type: "stats", fps, scale, gpu }              (twice a second)
 *
 * Typed without the "webworker" lib on purpose, so a project's own TypeScript setup never has to include it.
 */
import { createEngine, type Engine } from "./engine";

type Scope = {
  postMessage(message: unknown): void;
  onmessage: ((e: { data: Message }) => void) | null;
  close(): void;
};
type Message =
  | { type: "init"; canvas: OffscreenCanvas }
  | { type: "call"; name: keyof Engine; args: unknown[] }
  | { type: "dispose" };

const scope = self as unknown as Scope;
let engine: Engine | null = null;
let stats = 0;

scope.onmessage = ({ data }) => {
  if (data.type === "init") {
    try {
      if (typeof requestAnimationFrame !== "function") throw new Error("no requestAnimationFrame in workers here");
      engine = createEngine(data.canvas, {
        onBlock: () => scope.postMessage({ type: "event", name: "onBlock" }),
        onFirstFrame: () => scope.postMessage({ type: "event", name: "onFirstFrame" }),
        onLost: () => scope.postMessage({ type: "event", name: "onLost" }),
        onRestored: () => scope.postMessage({ type: "event", name: "onRestored" }),
        onError: (e) => scope.postMessage({ type: "event", name: "onError", message: String(e) }),
      });
      const e = engine;
      stats = setInterval(() => scope.postMessage({ type: "stats", fps: e.fps(), scale: e.scale(), gpu: e.gpuMs() }), 500) as unknown as number;
      scope.postMessage({ type: "ready" });
    } catch (e) {
      scope.postMessage({ type: "fail", message: String(e) });
    }
    return;
  }
  if (data.type === "dispose") {
    clearInterval(stats);
    engine?.dispose();
    engine = null;
    scope.close();
    return;
  }
  if (data.type === "call" && engine) {
    const fn = engine[data.name];
    if (typeof fn === "function") (fn as (...a: unknown[]) => unknown).apply(engine, data.args);
  }
};
