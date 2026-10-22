// Fetches Maple's frame atlases and keeps a budget of them decoded.
//
// The compressed blobs are all kept (a few MB). Decoded atlases (GPU textures, or ImageBitmaps for the 2D
// fallback) cost width × height × 4 bytes each, so only as many as the device's budget allows stay resident: those of
// the clips on Maple's current and next route first, coarse atlases before fine ones; the rest are released least
// recently used first and decoded again from their blobs when needed. Until a frame's atlas is resident, the nearest
// resident frame of the same clip stands in, so scrubbing works from the first coarse pass on.

import type { AtlasInfo, ClipName, ClipTier, TierInfo, TierName } from "./types";

export interface TierHints {
  viewportWidth: number;
  devicePixelRatio: number;
  saveData?: boolean;
  effectiveType?: string;
}

const SLOW = new Set(["slow-2g", "2g", "3g"]);

/** The mobile tier for narrow or low-density screens, Save-Data and slow connections. */
export function chooseTier(h: TierHints): TierName {
  if (h.saveData) return "mobile";
  if (h.effectiveType && SLOW.has(h.effectiveType)) return "mobile";
  return h.viewportWidth * Math.min(h.devicePixelRatio || 1, 2) < 1100 ? "mobile" : "desktop";
}

export type DeviceClass = "high" | "mid" | "low";

/** Budget for decoded frames, MB. */
export const DECODE_BUDGET_MB: Record<DeviceClass, number> = { high: 160, mid: 96, low: 48 };

/** By navigator.deviceMemory (GB, capped at 8 by browsers) and hardwareConcurrency, when the browser tells. */
export function deviceClass(o: { deviceMemory?: number; hardwareConcurrency?: number }): DeviceClass {
  const mem = o.deviceMemory ?? 4;
  const cores = o.hardwareConcurrency ?? 4;
  if (mem >= 8 && cores >= 8) return "high";
  if (mem >= 4 && cores >= 4) return "mid";
  return "low";
}

export interface AtlasRef {
  clip: ClipName;
  index: number;
}

const CLIP_ORDER: ClipName[] = ["axis", "rise", "lower"];

/**
 * The order atlases are fetched in: the first (coarse) atlas of `axis`, then of `rise`, then of `lower`; then the
 * rest pass by pass (coarse to fine), axis before rise before lower within a pass.
 */
export function loadOrder(tier: Pick<TierInfo, "clips">): AtlasRef[] {
  const out: AtlasRef[] = CLIP_ORDER.map((clip) => ({ clip, index: 0 }));
  const rest: (AtlasRef & { level: number })[] = [];
  for (const clip of CLIP_ORDER) {
    tier.clips[clip].atlases.forEach((a, index) => {
      if (index > 0) rest.push({ clip, index, level: a.level });
    });
  }
  rest.sort((a, b) => a.level - b.level || CLIP_ORDER.indexOf(a.clip) - CLIP_ORDER.indexOf(b.clip) || a.index - b.index);
  return [...out, ...rest.map(({ clip, index }) => ({ clip, index }))];
}

/**
 * The closest index to `index` for which `has` is true, preferring the side we move towards; -1 when none.
 */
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

export function atlasBytes(a: Pick<AtlasInfo, "width" | "height">): number {
  return a.width * a.height * 4;
}

/** Where the renderer keeps a decoded atlas: a texture (WebGL) or the bitmap itself (Canvas 2D). */
export interface AtlasSink<H> {
  upload(bitmap: ImageBitmap): H;
  release(handle: H): void;
}

export interface ResolvedFrame<H> {
  handle: H;
  /** Top-left of the frame in its atlas, px. */
  x: number;
  y: number;
  atlas: AtlasInfo;
  /** The frame actually found (the requested one, or the nearest resident). */
  index: number;
}

export interface FrameStoreOptions<H> {
  tier: TierInfo;
  budgetBytes: number;
  sink: AtlasSink<H>;
  fetchBlob?: (url: string, signal: AbortSignal) => Promise<Blob>;
  decode?: (blob: Blob) => Promise<ImageBitmap>;
  /** Fetches at once. */
  concurrency?: number;
  /** Decodes at once (createImageBitmap decodes off the main thread). */
  decodeConcurrency?: number;
  /** Rebases the manifest's "/maple/…" paths, e.g. for a CDN. */
  resolveUrl?: (url: string) => string;
}

type Slot<H> = {
  ref: AtlasRef;
  info: AtlasInfo;
  blob?: Blob;
  handle?: H;
  decoding: boolean;
  failed: boolean;
  used: number;
};

type Listener = () => void;
export type StoreEvent = "change" | "coarse";

// The only request the hero makes: Maple's own frame atlases, at the paths maple-manifest.ts lists (on the site
// itself, or where the site serves its assets from). Nothing is sent; the images are only downloaded.
const defaultFetch = async (url: string, signal: AbortSignal): Promise<Blob> => {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.blob();
};

const defaultDecode = (blob: Blob) =>
  createImageBitmap(blob, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" });

export class FrameStore<H> {
  /** Bumped whenever a frame becomes resident or goes, so the renderer knows a better frame may be there. */
  version = 0;
  private readonly o: Required<Omit<FrameStoreOptions<H>, "resolveUrl">> & { resolveUrl: (u: string) => string };
  private readonly slots: Record<ClipName, Slot<H>[]>;
  private readonly order: AtlasRef[];
  private readonly abort = new AbortController();
  private readonly listeners: Record<StoreEvent, Set<Listener>> = { change: new Set(), coarse: new Set() };
  private route: ClipName[] = ["lower", "axis", "rise"];
  private clock = 0;
  private resident = 0;
  private decoding = 0;
  private started = false;
  private disposed = false;
  private coarseSent = false;
  private readonly retired = new Set<ClipName>();
  private direction: Record<ClipName, 1 | -1> = { lower: 1, axis: 1, rise: 1 };

  constructor(options: FrameStoreOptions<H>) {
    this.o = {
      fetchBlob: defaultFetch,
      decode: defaultDecode,
      concurrency: 4,
      decodeConcurrency: 2,
      ...options,
      resolveUrl: options.resolveUrl ?? ((u) => u),
    };
    const make = (clip: ClipName): Slot<H>[] =>
      options.tier.clips[clip].atlases.map((info, index) => ({
        ref: { clip, index },
        info,
        decoding: false,
        failed: false,
        used: 0,
      }));
    this.slots = { lower: make("lower"), axis: make("axis"), rise: make("rise") };
    this.order = loadOrder(options.tier);
  }

  get tier(): TierInfo {
    return this.o.tier;
  }

  /** For the debug hook and tests: how many atlases are downloaded, decoded and still decoding, of how many. */
  get stats(): { total: number; fetched: number; resident: number; decoding: number } {
    let total = 0;
    let fetched = 0;
    let resident = 0;
    for (const clip of CLIP_ORDER) {
      if (this.retired.has(clip)) continue;
      for (const s of this.slots[clip]) {
        total++;
        if (s.blob || s.handle !== undefined || s.failed) fetched++;
        if (s.handle !== undefined) resident++;
      }
    }
    return { total, fetched, resident, decoding: this.decoding };
  }

  get residentBytes(): number {
    return this.resident;
  }

  on(event: StoreEvent, fn: Listener): () => void {
    this.listeners[event].add(fn);
    return () => this.listeners[event].delete(fn);
  }

  /** Starts fetching (call it after the page's first paint, in idle time). */
  start(): void {
    if (this.started || this.disposed) return;
    this.started = true;
    let next = 0;
    const worker = async () => {
      while (next < this.order.length && !this.disposed) {
        const ref = this.order[next++];
        if (this.retired.has(ref.clip)) continue;
        const slot = this.slots[ref.clip][ref.index];
        try {
          const blob = await this.o.fetchBlob(this.o.resolveUrl(slot.info.url), this.abort.signal);
          if (!this.retired.has(ref.clip)) slot.blob = blob;
        } catch (error) {
          if (this.disposed) return;
          // A missing atlas is not fatal: the frames around it stand in.
          slot.failed = true;
          if (process.env.NODE_ENV !== "production") console.warn("Maple atlas failed", slot.info.url, error);
        }
        this.pump();
      }
    };
    for (let i = 0; i < this.o.concurrency; i++) void worker();
  }

  /** The clips Maple is on and heading to, most urgent first: they are decoded first and released last. */
  setRoute(route: ClipName[]): void {
    if (route.join() === this.route.join()) return;
    this.route = route;
    this.pump();
  }

  /** Which way she is moving on a clip, so a missing frame is replaced by one on the side she is heading to. */
  setDirection(clip: ClipName, direction: 1 | -1): void {
    this.direction[clip] = direction;
  }

  /** True when this exact frame can be drawn. */
  has(clip: ClipName, index: number): boolean {
    const r = this.o.tier.clips[clip].rects[index];
    return Boolean(r && this.slots[clip][r[0]].handle !== undefined);
  }

  /** The first (coarse) atlas of every listed clip is resident. */
  coarseReady(clips: ClipName[]): boolean {
    return clips.every((c) => this.slots[c][0]?.handle !== undefined);
  }

  /** The exact frame when resident, else the nearest resident frame of the clip; null before any is. */
  frame(clip: ClipName, index: number): ResolvedFrame<H> | null {
    const tier: ClipTier = this.o.tier.clips[clip];
    const i = nearestIndex(index, tier.src.length, (k) => this.has(clip, k), this.direction[clip]);
    if (i < 0) return null;
    const [ai, x, y] = tier.rects[i];
    const slot = this.slots[clip][ai];
    slot.used = ++this.clock;
    return { handle: slot.handle as H, x, y, atlas: slot.info, index: i };
  }

  /** The renderer lost its context: every handle is gone. Decoding starts again from the kept blobs. */
  lost(): void {
    for (const clip of CLIP_ORDER) {
      for (const s of this.slots[clip]) {
        s.handle = undefined;
      }
    }
    this.resident = 0;
    this.version++;
  }

  /**
   * A clip she will not play again (the intro's lowering, once the intro is over): its atlases are released, their
   * downloads dropped, and it is never decoded again. Frees its share of the decode budget and of the GPU.
   */
  retire(clip: ClipName): void {
    if (this.retired.has(clip)) return;
    this.retired.add(clip);
    for (const s of this.slots[clip]) {
      if (s.handle !== undefined) {
        this.o.sink.release(s.handle);
        s.handle = undefined;
        this.resident -= atlasBytes(s.info);
      }
      s.blob = undefined;
    }
    this.version++;
  }

  /** Call after `lost()` once the renderer has a context again. */
  restored(): void {
    this.pump();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    for (const clip of CLIP_ORDER) {
      for (const s of this.slots[clip]) {
        if (s.handle !== undefined) this.o.sink.release(s.handle);
        s.handle = undefined;
        s.blob = undefined;
      }
    }
    this.resident = 0;
    for (const set of Object.values(this.listeners)) set.clear();
  }

  // -------------------------------------------------------------------------------------------------------------

  /** Lower is more urgent: clips on the route by their place in it, then coarse before fine, then load order. */
  private priority(s: Slot<H>): number {
    const r = this.route.indexOf(s.ref.clip);
    return (r < 0 ? 3 : r) * 100 + s.info.level * 10 + Math.min(9, s.ref.index);
  }

  private pump(): void {
    if (this.disposed) return;
    const candidates: Slot<H>[] = [];
    for (const clip of CLIP_ORDER) {
      if (this.retired.has(clip)) continue;
      for (const s of this.slots[clip]) if (s.blob && s.handle === undefined && !s.decoding && !s.failed) candidates.push(s);
    }
    candidates.sort((a, b) => this.priority(a) - this.priority(b));
    for (const s of candidates) {
      if (this.decoding >= this.o.decodeConcurrency) break;
      const bytes = atlasBytes(s.info);
      if (!this.makeRoom(bytes, this.priority(s))) continue;
      this.decoding++;
      s.decoding = true;
      // Counted from the start, so parallel decodes cannot overshoot the budget together.
      this.resident += bytes;
      this.o
        .decode(s.blob!)
        .then((bitmap) => {
          s.decoding = false;
          this.decoding--;
          if (this.disposed) {
            bitmap.close();
            return;
          }
          s.handle = this.o.sink.upload(bitmap);
          s.used = ++this.clock;
          this.version++;
          this.emit("change");
          if (!this.coarseSent && this.coarseReady(["lower", "axis"])) {
            this.coarseSent = true;
            this.emit("coarse");
          }
          this.pump();
        })
        .catch(() => {
          s.decoding = false;
          s.failed = true;
          this.decoding--;
          this.resident -= bytes;
          this.pump();
        });
    }
  }

  /** Frees resident atlases less urgent than `priority` until `bytes` fit; false when they cannot. */
  private makeRoom(bytes: number, priority: number): boolean {
    while (this.resident + bytes > this.o.budgetBytes) {
      let victim: Slot<H> | null = null;
      for (const clip of CLIP_ORDER) {
        for (const s of this.slots[clip]) {
          if (s.handle === undefined) continue;
          const p = this.priority(s);
          if (p <= priority) continue;
          if (!victim || p > this.priority(victim) || (p === this.priority(victim) && s.used < victim.used)) victim = s;
        }
      }
      if (!victim) return false;
      this.o.sink.release(victim.handle as H);
      victim.handle = undefined;
      this.resident -= atlasBytes(victim.info);
      this.version++;
    }
    return true;
  }

  private emit(event: StoreEvent) {
    for (const fn of this.listeners[event]) fn();
  }
}
