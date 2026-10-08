import { frameUrl, type FrameSetName, type StageManifest } from "./manifest";

/** What the store keeps decoded: an ImageBitmap in the browser, anything closable in tests. */
export interface Closable {
  close(): void;
}

export type Drawable<B> = { bitmap: B; index: number };

export type ConnectionHints = {
  viewportWidth: number;
  devicePixelRatio: number;
  saveData?: boolean;
  effectiveType?: string;
};

const SLOW = new Set(["slow-2g", "2g", "3g"]);
const VERY_SLOW = new Set(["slow-2g", "2g"]);

/** Small screens, Save-Data and slow connections get the mobile set. */
export function chooseSet(h: ConnectionHints): FrameSetName {
  if (h.saveData || (h.effectiveType && SLOW.has(h.effectiveType))) return "mobile";
  return h.viewportWidth * Math.min(h.devicePixelRatio || 1, 2) < 1100 ? "mobile" : "desktop";
}

/** Save-Data or 2g: only every second frame is fetched at all. */
export function isSparse(h: ConnectionHints): boolean {
  return Boolean(h.saveData || (h.effectiveType && VERY_SLOW.has(h.effectiveType)));
}

/**
 * Coarse to fine: the frames in `first`, every 8th frame and the last one, then every 4th, every 2nd, the rest.
 * Scrubbing works from the end of the first pass on, with the nearest frame standing in for the missing ones.
 */
export function loadOrder(count: number, opts: { sparse?: boolean; first?: number[] } = {}): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  const push = (i: number) => {
    if (i < 0 || i >= count || seen.has(i)) return;
    if (opts.sparse && i % 2 === 1 && i !== count - 1) return;
    seen.add(i);
    out.push(i);
  };
  opts.first?.forEach(push);
  for (let i = 0; i < count; i += 8) push(i);
  push(count - 1);
  for (const step of [4, 2, 1]) for (let i = 0; i < count; i += step) push(i);
  return out;
}

/** How many frames the first (coarse) pass holds, for the same options. */
export function coarseCount(count: number, opts: { sparse?: boolean; first?: number[] } = {}): number {
  const s = new Set<number>(opts.first?.filter((i) => i >= 0 && i < count && !(opts.sparse && i % 2 && i !== count - 1)));
  for (let i = 0; i < count; i += 8) s.add(i);
  s.add(count - 1);
  return s.size;
}

/** The closest index for which `has` is true, preferring the side we are moving towards; -1 if none. */
export function nearestIndex(index: number, count: number, has: (i: number) => boolean, direction: 1 | -1 = 1): number {
  const i = Math.min(count - 1, Math.max(0, Math.round(index)));
  if (has(i)) return i;
  for (let d = 1; d < count; d++) {
    const a = i + d * direction;
    const b = i - d * direction;
    if (a >= 0 && a < count && has(a)) return a;
    if (b >= 0 && b < count && has(b)) return b;
  }
  return -1;
}

/** The indices worth keeping decoded round the focus, most urgent first, leaning towards the motion. */
export function windowIndices(focus: number, count: number, size: number, direction: 1 | -1): number[] {
  const out: number[] = [];
  const f = Math.min(count - 1, Math.max(0, Math.round(focus)));
  out.push(f);
  let ahead = 1;
  let behind = 1;
  while (out.length < Math.min(size, count)) {
    // Two ahead for every one behind.
    const takeAhead = ahead <= 2 * behind;
    const i = takeAhead ? f + ahead * direction : f - behind * direction;
    if (takeAhead) ahead++;
    else behind++;
    if (i >= 0 && i < count) out.push(i);
    else if (ahead > count && behind > count) break;
  }
  return out;
}

/** How fine a frame's position in the coarse-to-fine order is: 0 for every 8th (and the last), up to 3 for odd frames. */
export function frameLevel(i: number, count: number): number {
  if (i % 8 === 0 || i === count - 1) return 0;
  if (i % 4 === 0) return 1;
  if (i % 2 === 0) return 2;
  return 3;
}

/**
 * Which frames stay decoded for good. Every frame when the budget allows; otherwise every 2nd, 4th or 8th, the finest
 * spacing that still leaves a window of `minWindow` frames round the current position. With every 2nd frame pinned,
 * the frame drawn is never more than one away from the exact one.
 */
export function pinPlan(count: number, lruSize: number, minWindow = 12): { step: number; pinned: number[] } {
  const pick = (step: number) => {
    const out: number[] = [];
    for (let i = 0; i < count; i += step) out.push(i);
    if (out[out.length - 1] !== count - 1) out.push(count - 1);
    return out;
  };
  if (lruSize >= count) return { step: 1, pinned: pick(1) };
  for (const step of [2, 4, 8]) {
    const pinned = pick(step);
    if (pinned.length + minWindow <= lruSize) return { step, pinned };
  }
  return { step: 8, pinned: pick(8).slice(0, Math.max(2, Math.floor(lruSize / 2))) };
}

/** How many decoded frames fit the memory budget: a tier by the device's RAM (navigator.deviceMemory when known). */
export function frameBudget(o: {
  count: number;
  frameBytes: number;
  deviceMemory?: number;
  budgetsMB: { high: number; mid: number; low: number };
}): number {
  const ram = o.deviceMemory ?? 4;
  const mb = ram >= 8 ? o.budgetsMB.high : ram >= 4 ? o.budgetsMB.mid : o.budgetsMB.low;
  return Math.max(16, Math.min(o.count, Math.floor((mb * 1024 * 1024) / Math.max(1, o.frameBytes))));
}

export type FrameStoreOptions<B extends Closable> = {
  manifest: StageManifest;
  set: FrameSetName;
  /** Decoded bitmaps kept at most (see frameBudget). */
  lruSize: number;
  /** Decodes running at once (createImageBitmap decodes off the main thread). */
  decodeConcurrency?: number;
  sparse?: boolean;
  /** Frames to fetch before the coarse pass, such as the poster's. */
  first?: number[];
  concurrency?: number;
  fetchBlob?: (url: string, signal: AbortSignal) => Promise<Blob>;
  decode?: (blob: Blob) => Promise<B>;
};

type Listener = () => void;

export type StoreEvent = "progress" | "ready" | "change";

const defaultFetch = async (url: string, signal: AbortSignal): Promise<Blob> => {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.blob();
};

/**
 * Fetches every frame as a compressed Blob, coarse to fine, and keeps only a few of them decoded: anchors spread
 * over the whole range (so any position has a frame within reach) plus a window round the current one that leans
 * the way the head is moving. Least recently used bitmaps are closed when the budget is full.
 */
export class FrameStore<B extends Closable = ImageBitmap> {
  readonly count: number;
  /** 0–1, frames fetched (the plate sheet counts as one). */
  progress = 0;
  /** Bumped whenever a bitmap is added, so the renderer knows a better frame may be there. */
  version = 0;
  ready = false;
  plates: B | null = null;

  private readonly opts: Required<Omit<FrameStoreOptions<B>, "first" | "sparse">> & { sparse: boolean; first: number[] };
  private readonly order: number[];
  private readonly coarseTotal: number;
  private readonly blobs: (Blob | undefined)[];
  private readonly bitmaps = new Map<number, B>();
  private readonly used = new Map<number, number>();
  private readonly decoding = new Set<number>();
  private readonly pinned: Set<number>;
  private readonly pinnedList: number[];
  private readonly abort = new AbortController();
  private readonly listeners: Record<StoreEvent, Set<Listener>> = { progress: new Set(), ready: new Set(), change: new Set() };
  private readonly coarse: Set<number>;
  private fetched = 0;
  private coarseFetched = 0;
  private clock = 0;
  private focus = 0;
  private direction: 1 | -1 = 1;
  private disposed = false;
  private started = false;

  constructor(options: FrameStoreOptions<B>) {
    const decode =
      options.decode ?? ((blob: Blob) => createImageBitmap(blob) as unknown as Promise<B>);
    this.opts = {
      concurrency: 6,
      decodeConcurrency: 3,
      fetchBlob: defaultFetch,
      ...options,
      decode,
      sparse: Boolean(options.sparse),
      first: options.first ?? [],
    };
    this.count = options.manifest.count;
    this.blobs = new Array(this.count);
    this.order = loadOrder(this.count, { sparse: this.opts.sparse, first: this.opts.first });
    this.coarseTotal = coarseCount(this.count, { sparse: this.opts.sparse, first: this.opts.first });
    this.coarse = new Set(this.order.slice(0, this.coarseTotal));
    this.focus = this.opts.first[0] ?? 0;
    // Frames that stay decoded (sparse sets only hold even frames); the rest of the budget is the moving window.
    const plan = pinPlan(this.count, this.opts.lruSize);
    this.pinnedList = plan.pinned.filter((i) => !this.opts.sparse || i % 2 === 0 || i === this.count - 1);
    this.pinned = new Set(this.pinnedList);
  }

  on(event: StoreEvent, fn: Listener): () => void {
    this.listeners[event].add(fn);
    return () => this.listeners[event].delete(fn);
  }

  start(): void {
    if (this.started || this.disposed) return;
    this.started = true;
    void this.loadPlates();
    let next = 0;
    const worker = async () => {
      while (next < this.order.length && !this.disposed) {
        const index = this.order[next++];
        try {
          const blob = await this.opts.fetchBlob(frameUrl(this.opts.manifest.sets[this.opts.set], index), this.abort.signal);
          if (this.disposed) return;
          this.blobs[index] = blob;
          this.fetched++;
          if (this.coarse.has(index)) this.coarseFetched++;
          this.updateProgress();
          this.pump();
          this.checkReady();
        } catch (error) {
          if (this.disposed) return;
          // A missing frame is not fatal: its neighbours stand in for it.
          this.fetched++;
          if (this.coarse.has(index)) this.coarseFetched++;
          this.updateProgress();
          this.checkReady();
          if (process.env.NODE_ENV !== "production") console.warn("Hero frame failed", index, error);
        }
      }
    };
    for (let i = 0; i < this.opts.concurrency; i++) void worker();
  }

  /** The current position and which way it is moving: decides what gets decoded next. */
  setFocus(position: number, direction: 1 | -1): void {
    const f = Math.min(this.count - 1, Math.max(0, Math.round(position)));
    if (f === this.focus && direction === this.direction) return;
    this.focus = f;
    this.direction = direction;
    this.pump();
  }

  has(index: number): boolean {
    return this.bitmaps.has(index);
  }

  /** The exact frame when it is decoded, otherwise the nearest decoded one; null before anything is. */
  getDrawable(index: number): Drawable<B> | null {
    const i = nearestIndex(index, this.count, (k) => this.bitmaps.has(k), this.direction);
    if (i < 0) return null;
    this.used.set(i, ++this.clock);
    return { bitmap: this.bitmaps.get(i)!, index: i };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    for (const b of this.bitmaps.values()) b.close();
    this.bitmaps.clear();
    this.plates?.close();
    this.plates = null;
    for (const set of Object.values(this.listeners)) set.clear();
  }

  // -------------------------------------------------------------------------------------------------------------

  private async loadPlates() {
    try {
      const blob = await this.opts.fetchBlob(this.opts.manifest.plates.path, this.abort.signal);
      const bitmap = await this.opts.decode(blob);
      if (this.disposed) return bitmap.close();
      this.plates = bitmap;
      this.version++;
      this.updateProgress();
      this.checkReady();
    } catch (error) {
      if (!this.disposed && process.env.NODE_ENV !== "production") console.warn("Hero plates failed", error);
    }
  }

  private updateProgress() {
    const total = this.order.length + 1;
    this.progress = Math.min(1, (this.fetched + (this.plates ? 1 : 0)) / total);
    this.emit("progress");
  }

  private checkReady() {
    if (this.ready || !this.plates || this.coarseFetched < this.coarseTotal) return;
    if (!this.bitmaps.has(this.focus) && nearestIndex(this.focus, this.count, (k) => this.bitmaps.has(k)) < 0) return;
    this.ready = true;
    this.emit("ready");
  }

  private wanted(): number[] {
    const windowSize = Math.max(4, this.opts.lruSize - this.pinned.size);
    const near = windowIndices(this.focus, this.count, windowSize, this.direction);
    // Pinned frames coarse to fine (so the whole range gets usable early), nearest first within each level.
    const anchors = [...this.pinnedList].sort(
      (a, b) =>
        frameLevel(a, this.count) - frameLevel(b, this.count) || Math.abs(a - this.focus) - Math.abs(b - this.focus),
    );
    // The focus frame and its closest neighbours, then the anchors, then the rest of the window.
    return [...near.slice(0, 4), ...anchors, ...near.slice(4)];
  }

  private pump() {
    if (this.disposed) return;
    const keep = this.wanted();
    for (const i of keep) {
      if (this.decoding.size >= this.opts.decodeConcurrency) break;
      if (!this.blobs[i] || this.bitmaps.has(i) || this.decoding.has(i)) continue;
      this.decoding.add(i);
      this.opts
        .decode(this.blobs[i]!)
        .then((bitmap) => {
          this.decoding.delete(i);
          if (this.disposed) return bitmap.close();
          this.bitmaps.set(i, bitmap);
          this.used.set(i, ++this.clock);
          this.version++;
          this.evict(new Set(keep));
          this.checkReady();
          this.emit("change");
          this.pump();
        })
        .catch(() => {
          this.decoding.delete(i);
          this.blobs[i] = undefined;
          this.pump();
        });
    }
  }

  private evict(keep: Set<number>) {
    while (this.bitmaps.size > this.opts.lruSize) {
      let victim = -1;
      let oldest = Infinity;
      for (const i of this.bitmaps.keys()) {
        if (this.pinned.has(i) || i === this.focus) continue;
        // Frames outside the current window go first, least recently used among them.
        const score = (keep.has(i) ? 1e9 : 0) + (this.used.get(i) ?? 0);
        if (score < oldest) {
          oldest = score;
          victim = i;
        }
      }
      if (victim < 0) return;
      this.bitmaps.get(victim)!.close();
      this.bitmaps.delete(victim);
      this.used.delete(victim);
    }
  }

  private emit(event: StoreEvent) {
    for (const fn of this.listeners[event]) fn();
  }
}
