/**
 * Saving the demo between visits. The seed rebuilds the restaurant identically every time, so only what
 * changed since then is stored: the entities a commit touched (or null when deleted), the settings,
 * the demo state and the restaurant clock. Everything lives in this viewer's localStorage.
 */
import type { Patch } from "immer";
import { site } from "@/config/site";
import type { SeedOptions } from "@/mock/seed";
import type { Db } from "@/mock/types";

const KEY = "sofreh:data";

export type Overrides = Partial<Record<keyof Db, unknown>>;

export type Saved = {
  v: number;
  opts: SeedOptions;
  lastSimNow: number;
  overrides: Overrides;
};

/** Ids made at runtime contain "_" (see uid()); seed ids never do. */
export const isRuntimeId = (id: string) => id.includes("_");

let counter = 0;
export function uid(prefix: string): string {
  counter = (counter + 1) % 1296;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36).padStart(2, "0")}${Math.random().toString(36).slice(2, 5)}`;
}

const wholeObjects = new Set<keyof Db>(["settings", "demo"]);

/** Tracks which entities changed, from Immer patches. */
export class DirtySet {
  private map = new Map<keyof Db, Set<string> | true>();
  add(patches: Patch[]) {
    for (const p of patches) {
      const coll = p.path[0] as keyof Db | undefined;
      if (!coll) continue;
      if (wholeObjects.has(coll) || p.path.length < 2) {
        this.map.set(coll, true);
        continue;
      }
      const cur = this.map.get(coll);
      if (cur === true) continue;
      const set = cur ?? new Set<string>();
      set.add(String(p.path[1]));
      this.map.set(coll, set);
    }
  }
  get size() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  /** Folds the current values of everything dirty into `into` (previous overrides). */
  collect(db: Db, into: Overrides): Overrides {
    const out: Overrides = { ...into };
    for (const [coll, ids] of this.map) {
      if (ids === true) {
        if (wholeObjects.has(coll)) out[coll] = db[coll];
        else out[coll] = { ...(db[coll] as Record<string, unknown>) };
        continue;
      }
      const prev = (out[coll] as Record<string, unknown> | undefined) ?? {};
      const next: Record<string, unknown> = { ...prev };
      const table = db[coll] as Record<string, unknown>;
      for (const id of ids) next[id] = id in table ? table[id] : null;
      out[coll] = next;
    }
    return out;
  }
}

/**
 * Applies saved overrides to a freshly seeded db (mutating it). Returns the overrides that target
 * entities not in the db yet — the history worker's — to apply once the history arrives.
 */
export function applyOverrides(db: Db, overrides: Overrides): Overrides {
  const pending: Overrides = {};
  for (const [coll, value] of Object.entries(overrides) as [keyof Db, unknown][]) {
    if (!(coll in db)) continue;
    if (wholeObjects.has(coll)) {
      (db as unknown as Record<string, unknown>)[coll] = { ...(db[coll] as object), ...(value as object) };
      continue;
    }
    const table = db[coll] as Record<string, unknown>;
    for (const [id, entity] of Object.entries(value as Record<string, unknown>)) {
      if (entity === null) delete table[id];
      else if (id in table || isRuntimeId(id)) table[id] = entity;
      else ((pending[coll] ??= {}) as Record<string, unknown>)[id] = entity;
    }
  }
  return pending;
}

export function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    return saved.v === site.dataVersion ? saved : null;
  } catch {
    return null;
  }
}

export function writeSaved(saved: Saved): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function clearSaved() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
