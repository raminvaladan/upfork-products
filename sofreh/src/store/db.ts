/**
 * The domain store. One immutable `Db` per tab, changed only through `commit()` (Immer drafts).
 * Every commit's patches are broadcast to the other tabs, so the POS in one window, the kitchen screen
 * in another and the order board in a third stay identical without a backend. The leader tab saves the
 * changes and runs the live simulation.
 */
import { applyPatches, enablePatches, produceWithPatches, setAutoFreeze, type Draft, type Patch } from "immer";
import { createStore } from "zustand/vanilla";
import { site } from "@/config/site";
import { createCore, historyCollections, type HistoryChunk, type SeedOptions } from "@/mock/seed";
import type { Db } from "@/mock/types";
import { dateKey, hhmmToMinutes, minutesOfDay } from "@/lib/time";
import { simNowOf } from "./clock";
import { applyOverrides, clearSaved, DirtySet, isRuntimeId, loadSaved, writeSaved, type Overrides } from "./persist";
import { electLeader, heartbeat, openChannel, othersAlive, type SyncMessage } from "./sync";

enablePatches();
setAutoFreeze(false);

export type HistoryStatus = "idle" | "loading" | "ready" | "error";

export type DbState = {
  db: Db;
  ready: boolean;
  history: HistoryStatus;
  leader: boolean;
  /** Increments on every change (cheap "something changed" signal). */
  rev: number;
};

export const dbStore = createStore<DbState>(() => ({ db: {} as Db, ready: false, history: "idle", leader: false, rev: 0 }));

let booted = false;
let opts: SeedOptions;
let channel: ReturnType<typeof openChannel> | null = null;
const dirty = new DirtySet();
let saved: Overrides = {};
let pendingHistory: Overrides = {};
let persistTimer: ReturnType<typeof setTimeout> | null = null;
const leaderHooks: (() => void)[] = [];
const historySet = new Set<string>(historyCollections);

export const getDb = () => dbStore.getState().db;
export const simNow = () => simNowOf(dbStore.getState().db.demo.clock);
export const seedOptions = () => opts;

export type CommitMeta = { label?: string; /** Do not broadcast (derived, per-tab state). */ local?: boolean };
export type CommitResult = { patches: Patch[]; inverse: Patch[] };

/** Changes the db through an Immer recipe, broadcasts the patches and schedules a save. */
export function commit(recipe: (d: Draft<Db>) => void, meta: CommitMeta = {}): CommitResult {
  const { db, rev } = dbStore.getState();
  const [next, patches, inverse] = produceWithPatches(db, recipe);
  if (!patches.length) return { patches, inverse };
  dbStore.setState({ db: next, rev: rev + 1 });
  dirty.add(patches);
  if (!meta.local) channel?.post({ kind: "patches", patches, label: meta.label });
  schedulePersist();
  return { patches, inverse };
}

/** Undoes a commit (its inverse patches), everywhere. */
export function revert(inverse: Patch[], label = "revert") {
  const { db, rev } = dbStore.getState();
  const next = applyPatches(db, inverse);
  dbStore.setState({ db: next, rev: rev + 1 });
  dirty.add(inverse);
  channel?.post({ kind: "patches", patches: inverse, label });
  schedulePersist();
}

/** Patches from another tab. Changes to history this tab hasn't built yet are skipped (the save has them). */
function applyRemote(patches: Patch[]) {
  const { db, rev } = dbStore.getState();
  const usable = patches.filter((p) => {
    const coll = p.path[0] as keyof Db;
    if (!historySet.has(coll) || p.path.length < 3) return true;
    const table = db[coll] as Record<string, unknown> | undefined;
    return !!table && String(p.path[1]) in table;
  });
  if (!usable.length) return;
  try {
    dbStore.setState({ db: applyPatches(db, usable), rev: rev + 1 });
    dirty.add(usable);
    schedulePersist();
  } catch (err) {
    console.error("[sofreh] could not apply changes from another tab", err);
  }
}

function onMessage(msg: SyncMessage) {
  if (msg.kind === "patches") applyRemote(msg.patches);
  else if (msg.kind === "reset") window.location.reload();
}

function schedulePersist() {
  if (!dbStore.getState().leader || persistTimer) return;
  persistTimer = setTimeout(persistNow, 500);
}

export function persistNow() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = null;
  const { db, ready, leader } = dbStore.getState();
  if (!ready || !leader) return;
  if (dirty.size) {
    saved = dirty.collect(db, saved);
    dirty.clear();
  }
  writeSaved({ v: site.dataVersion, opts, lastSimNow: simNow(), overrides: saved });
}

/** Called by the simulation (and anything else that must run in one tab only) once this tab leads. */
export function onLeader(fn: () => void) {
  if (dbStore.getState().leader) fn();
  else leaderHooks.push(fn);
}

function seedOptsFor(currency: SeedOptions["currency"]): SeedOptions {
  const now = new Date();
  return {
    seed: site.demo.seed,
    anchorDate: dateKey(now),
    currency,
    startMinutes: site.demo.startTime ? hhmmToMinutes(site.demo.startTime) : Math.floor(minutesOfDay(now)),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

/** Builds the restaurant for this tab: seed, saved changes, sync and leadership. Idempotent. */
export function bootData() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  const prev = loadSaved();
  const fresh = seedOptsFor(prev?.opts.currency ?? "USD");
  const sameDay = !!prev && prev.opts.anchorDate === fresh.anchorDate && prev.opts.seed === fresh.seed && prev.opts.startMinutes === fresh.startMinutes;
  opts = sameDay ? prev!.opts : fresh;
  const db = createCore(opts);
  // A new day starts a new evening; only the store settings carry over.
  saved = sameDay ? prev!.overrides : prev?.overrides.settings ? { settings: prev.overrides.settings } : {};
  pendingHistory = applyOverrides(db, saved);

  const alive = sameDay && othersAlive() && !!(prev!.overrides.demo as Db["demo"] | undefined)?.clock?.realStart;
  dbStore.setState({ db, ready: true });
  document.documentElement.dataset.ready = "true";
  channel = openChannel(onMessage);
  if (!alive) {
    // No other tab is open: the restaurant clock continues from where it was left (time stands still while closed).
    commit((d) => {
      d.demo.clock.simStart = sameDay && prev!.lastSimNow ? prev!.lastSimNow : d.demo.clock.simStart;
      d.demo.clock.realStart = Date.now();
    }, { label: "clock" });
  }
  electLeader(() => {
    dbStore.setState({ leader: true });
    persistNow();
    heartbeat();
    setInterval(() => {
      heartbeat();
      persistNow();
    }, 3000);
    for (const fn of leaderHooks.splice(0)) fn();
  });
  window.addEventListener("pagehide", persistNow);
}

/* ───────────── History (120 days, built in a worker) ───────────── */

export function ensureHistory() {
  const { history, ready } = dbStore.getState();
  if (!ready || history !== "idle") return;
  dbStore.setState({ history: "loading" });
  const done = (chunk: HistoryChunk) => mergeHistory(chunk);
  const fail = (err: unknown) => {
    console.error("[sofreh] history could not be built", err);
    dbStore.setState({ history: "error" });
  };
  try {
    const worker = new Worker(new URL("./history.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ ok: true; chunk: HistoryChunk } | { ok: false; error: string }>) => {
      worker.terminate();
      if (e.data.ok) done(e.data.chunk);
      else fail(e.data.error);
    };
    worker.onerror = (e) => {
      worker.terminate();
      // Fall back to the main thread.
      void import("@/mock/seed").then((m) => done(m.createHistory(opts))).catch(() => fail(e.message));
    };
    worker.postMessage(opts);
  } catch {
    void import("@/mock/seed").then((m) => setTimeout(() => done(m.createHistory(opts)), 0)).catch(fail);
  }
}

function mergeHistory(chunk: HistoryChunk) {
  const { db, rev } = dbStore.getState();
  const next = { ...db } as Db;
  const merge = <K extends (typeof historyCollections)[number]>(key: K, list: HistoryChunk[K]) => {
    const table: Record<string, unknown> = {};
    for (const x of list as { id: string }[]) table[x.id] = x;
    (next as unknown as Record<string, unknown>)[key] = Object.assign(table, db[key]);
  };
  for (const key of historyCollections) merge(key, chunk[key]);
  // Ledgers: only that field, so a guest edited before the history arrived keeps the edits.
  const customers = { ...db.customers };
  for (const [id, ledger] of Object.entries(chunk.ledgers)) if (customers[id]) customers[id] = { ...customers[id], pointsLedger: ledger };
  next.customers = customers;
  // Rewards count the redemptions the ledgers now show.
  const used = new Map<string, number>();
  for (const c of Object.values(customers)) for (const e of c.pointsLedger) if (e.delta < 0 && e.reason.en.startsWith("Redeemed: ")) used.set(e.reason.en.slice(10), (used.get(e.reason.en.slice(10)) ?? 0) + 1);
  next.settings = { ...db.settings, loyalty: { ...db.settings.loyalty, rewards: db.settings.loyalty.rewards.map((r) => ({ ...r, redeemed: Math.max(r.redeemed, used.get(r.name.en) ?? 0) })) } };
  // Saved changes to history entities: the ones from boot, plus whatever other tabs saved since.
  const latest = loadSaved()?.overrides ?? {};
  const historyOnly: Overrides = {};
  for (const key of historyCollections) {
    const a = (pendingHistory[key] ?? {}) as Record<string, unknown>;
    const b = Object.fromEntries(Object.entries((latest[key] ?? {}) as Record<string, unknown>).filter(([id]) => !isRuntimeId(id)));
    if (Object.keys(a).length || Object.keys(b).length) historyOnly[key] = { ...a, ...b };
  }
  applyOverrides(next, historyOnly);
  pendingHistory = {};
  dbStore.setState({ db: next, history: "ready", rev: rev + 1 });
  document.documentElement.dataset.history = "ready";
}

/* ───────────── Demo controls ───────────── */

/** Drops every saved change and rebuilds the sample restaurant in every open tab. */
export function resetDemo(currency?: SeedOptions["currency"]) {
  clearSaved();
  if (currency) writeSaved({ v: site.dataVersion, opts: seedOptsFor(currency), lastSimNow: 0, overrides: {} });
  channel?.post({ kind: "reset", reason: currency ? "currency" : "reset" });
  window.location.reload();
}
