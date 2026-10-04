import { createCore, type CoreApi } from "@/components/infall-core";

// The renderer, running in a worker on an OffscreenCanvas: the page posts sizes, settings and pointer moves, and
// hears back the frame rate and the camera's position.
let core: CoreApi | null = null;
// The worker's scope, typed by what it uses here: not lib "webworker", whose /// <reference> line the shadcn CLI
// leaves out when it installs this file.
const post = (message: unknown) => (self as unknown as { postMessage(message: unknown): void }).postMessage(message);

self.onmessage = (e: MessageEvent) => {
  const d = e.data;
  if (d.type === "init") {
    try {
      core = createCore(d.canvas as OffscreenCanvas, {
        ...d.options,
        tablesInWorker: false,
        onStats: (stats) => post({ type: "stats", stats }),
        onView: (view) => post({ type: "view", view }),
        onFirstFrame: () => post({ type: "first" }),
        onLost: () => post({ type: "lost" }),
      });
    } catch (err) {
      post({ type: "error", message: String(err) });
    }
    return;
  }
  if (!core) return;
  if (d.type === "call") (core[d.method as keyof CoreApi] as (...args: unknown[]) => void)(...d.args);
  else if (d.type === "word") core.setWord(d.image);
};
