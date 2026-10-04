import type { GeodesicTables } from "@/components/infall-geodesics";

/**
 * Fills `tables` in a worker when one can be started, else here. Resolves once they are filled.
 */
export function fillTablesOffThread(tables: GeodesicTables, cameraDistance: number): Promise<void> {
  return new Promise((resolve) => {
    let worker: Worker | null = null;
    const here = () => {
      worker?.terminate();
      tables.compute();
      resolve();
    };
    try {
      worker = new Worker(new URL("./infall-geodesics.worker.ts", import.meta.url), { type: "module" });
    } catch {
      here();
      return;
    }
    worker.onmessage = (e: MessageEvent<{ paths: Float32Array; ends: Float32Array }>) => {
      tables.adopt(e.data.paths, e.data.ends);
      worker?.terminate();
      resolve();
    };
    worker.onerror = here;
    worker.postMessage({ cameraDistance, bMax: tables.bMax });
  });
}
