/// <reference lib="webworker" />
/**
 * Builds the 120 days of sample history off the main thread. Pure: the same options give the same data.
 */
import { createHistory, type SeedOptions } from "@/mock/seed";

self.onmessage = (e: MessageEvent<SeedOptions>) => {
  try {
    const chunk = createHistory(e.data);
    (self as unknown as Worker).postMessage({ ok: true, chunk });
  } catch (err) {
    (self as unknown as Worker).postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
