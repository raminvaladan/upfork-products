import { buildGeodesicTables } from "@/components/infall-geodesics";

// Works out the light-path tables off the main thread and hands the arrays back (transferred, not copied).
// The worker's scope, typed by what it uses here: not lib "webworker", whose /// <reference> line the shadcn CLI
// leaves out when it installs this file.
self.onmessage = (e: MessageEvent<{ cameraDistance: number; bMax: number }>) => {
  const t = buildGeodesicTables(e.data.cameraDistance, e.data.bMax);
  (self as unknown as { postMessage(message: unknown, transfer: Transferable[]): void }).postMessage({ paths: t.paths, ends: t.ends }, [
    t.paths.buffer,
    t.ends.buffer,
  ]);
};
