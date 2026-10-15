/**
 * The restaurant's clock. In demo mode the evening starts at a fixed time (site.demo.startTime) and runs
 * at 1×, 5× or 20×: sim time = simStart + (real now − realStart) × speed. Paused = frozen.
 */
import type { DemoState } from "@/mock/types";

export type Clock = DemoState["clock"];

export function simNowOf(clock: Clock, realNow = Date.now()): number {
  if (!clock.playing || !clock.realStart) return clock.simStart;
  return clock.simStart + (realNow - clock.realStart) * clock.speed;
}

/** A new clock that continues from `clock` with other settings, without a jump. */
export function rebase(clock: Clock, patch: Partial<Pick<Clock, "speed" | "playing">>, realNow = Date.now()): Clock {
  return { ...clock, ...patch, simStart: simNowOf(clock, realNow), realStart: realNow };
}

export function jump(clock: Clock, minutes: number, realNow = Date.now()): Clock {
  return { ...clock, simStart: simNowOf(clock, realNow) + minutes * 60_000, realStart: realNow };
}
