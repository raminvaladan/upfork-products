/// <reference lib="webworker" />
import { buildGeodesicTables } from "@/components/infall-geodesics";

// Works out the light-path tables off the main thread and hands the arrays back (transferred, not copied).
self.onmessage = (e: MessageEvent<{ cameraDistance: number; bMax: number }>) => {
  const t = buildGeodesicTables(e.data.cameraDistance, e.data.bMax);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ paths: t.paths, ends: t.ends }, [
    t.paths.buffer,
    t.ends.buffer,
  ]);
};
