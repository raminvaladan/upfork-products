/**
 * The mock API's transport. Every write is applied optimistically (the screen updates at once), then
 * "travels" for 150–450 ms; with failure injection on (demo panel) it may fail, in which case the change is
 * rolled back everywhere and the caller gets an ApiError. Swap this file for real fetch calls: see docs/BACKEND.md.
 */
import { commit, getDb, revert } from "@/store/db";
import type { D } from "@/store/actions/util";

export class ApiError extends Error {
  constructor(message = "Request failed") {
    super(message);
    this.name = "ApiError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function latency(): number {
  const [min, max] = getDb().demo?.latency ?? [150, 450];
  return min + Math.random() * Math.max(0, max - min);
}

/** Simulates a read: resolves after the demo latency with the value. */
export async function read<T>(get: () => T): Promise<T> {
  await sleep(latency());
  return get();
}

/** Applies `recipe` now, then confirms or rolls back like a server would. */
export async function mutate<T>(label: string, recipe: (d: D) => T): Promise<T> {
  let result!: T;
  const { inverse } = commit((d) => {
    result = recipe(d);
  }, { label });
  const { failureRate, offline } = getDb().demo;
  if (offline) {
    commit((d) => void (d.demo.queuedOffline += 1), { label: "offline.queue" });
    return result;
  }
  await sleep(latency());
  if (failureRate > 0 && Math.random() < failureRate) {
    revert(inverse, `${label}.rollback`);
    throw new ApiError(label);
  }
  return result;
}
