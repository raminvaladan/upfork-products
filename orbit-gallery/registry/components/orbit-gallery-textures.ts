
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { ClampToEdgeWrapping, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, SRGBColorSpace, Texture, VideoTexture, type WebGLRenderer } from "three";
import { parseColor, toHex } from "@/components/orbit-gallery-theme";

// ── from package/src/Cards/useTextureLoader.ts ───────────────────────────────────────────────────────────────────────

/** Textures load with at most this many requests in flight; the rest wait their turn by priority. */
const MAX_CONCURRENT = 3;
/** Uploading a big texture to the GPU takes a few milliseconds; never more than this many per frame. */
const UPLOADS_PER_FRAME = 1;
/** Anisotropic filtering, for cards seen at an angle on the arc. */
const ANISOTROPY = 8;
/** An unused texture lingers this long (ms) before it is freed, so a card that comes straight back is instant. */
const RELEASE_DELAY = 4000;

export type TextureEntry = {
  url: string;
  texture: Texture | null;
  /** Width / height of the picture. */
  aspect: number;
  /** The picture's most vivid colour (sRGB hex), measured from a 16 × 16 downsample. */
  accent: string | null;
  status: "idle" | "queued" | "loading" | "ready" | "error";
  refs: number;
  priority: number;
  releaseTimer: ReturnType<typeof setTimeout> | null;
  listeners: Set<() => void>;
};

/**
 * Every picture the gallery shows, loaded once however many cards (and copies) show it, decoded off the main thread
 * with createImageBitmap where the browser can, capped to `maxSize`, uploaded to the GPU one per frame, and freed
 * when no card has needed it for a while.
 */
export class TextureCache {
  private entries = new Map<string, TextureEntry>();
  private inFlight = 0;
  private uploads: Texture[] = [];
  private disposed = false;

  constructor(
    private renderer: WebGLRenderer,
    public maxSize: number,
  ) {}

  /** The entry for `url`, created on first use. */
  entry(url: string): TextureEntry {
    let entry = this.entries.get(url);
    if (!entry) {
      entry = { url, texture: null, aspect: 0, accent: null, status: "idle", refs: 0, priority: Infinity, releaseTimer: null, listeners: new Set() };
      this.entries.set(url, entry);
    }
    return entry;
  }

  /** Take a reference and ask for the picture with a priority (lower loads sooner). */
  request(url: string, priority: number) {
    const entry = this.entry(url);
    if (entry.releaseTimer) {
      clearTimeout(entry.releaseTimer);
      entry.releaseTimer = null;
    }
    entry.priority = Math.min(entry.priority, priority);
    if (entry.status === "idle" || entry.status === "error") {
      if (entry.status === "error") return entry;
      entry.status = "queued";
      this.pump();
    }
    return entry;
  }

  retain(url: string) {
    const entry = this.entry(url);
    entry.refs++;
    if (entry.releaseTimer) {
      clearTimeout(entry.releaseTimer);
      entry.releaseTimer = null;
    }
    return entry;
  }

  release(url: string) {
    const entry = this.entries.get(url);
    if (!entry) return;
    entry.refs = Math.max(0, entry.refs - 1);
    if (entry.refs === 0 && !entry.releaseTimer) {
      entry.releaseTimer = setTimeout(() => this.free(entry), RELEASE_DELAY);
    }
  }

  /** Raise a waiting request's priority (a card came closer to the front). */
  prioritize(url: string, priority: number) {
    const entry = this.entries.get(url);
    if (entry && entry.status === "queued" && priority < entry.priority) entry.priority = priority;
  }

  /** Called once per frame by the scene: hands at most one decoded texture to the GPU. */
  uploadPending() {
    for (let i = 0; i < UPLOADS_PER_FRAME && this.uploads.length > 0; i++) {
      const texture = this.uploads.shift()!;
      const t0 = typeof performance !== "undefined" ? performance.now() : 0;
      this.renderer.initTexture(texture);
      if (typeof window !== "undefined" && (window as Window & { __ORBIT_GALLERY_DEBUG__?: boolean }).__ORBIT_GALLERY_DEBUG__) {
        console.info("[orbit-gallery] upload", Math.round(performance.now() - t0), "ms");
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const entry of this.entries.values()) {
      if (entry.releaseTimer) clearTimeout(entry.releaseTimer);
      entry.texture?.dispose();
      closeImage(entry.texture);
    }
    this.entries.clear();
    this.uploads = [];
  }

  private free(entry: TextureEntry) {
    entry.releaseTimer = null;
    if (entry.refs > 0) return;
    entry.texture?.dispose();
    closeImage(entry.texture);
    this.entries.delete(entry.url);
  }

  private pump() {
    while (this.inFlight < MAX_CONCURRENT) {
      let next: TextureEntry | null = null;
      for (const entry of this.entries.values()) {
        if (entry.status === "queued" && (!next || entry.priority < next.priority)) next = entry;
      }
      if (!next) return;
      this.load(next);
    }
  }

  private async load(entry: TextureEntry) {
    entry.status = "loading";
    this.inFlight++;
    try {
      const { image, width, height, flipped } = await decode(entry.url, this.maxSize);
      if (this.disposed) {
        if ("close" in image && typeof image.close === "function") image.close();
        return;
      }
      const texture = new Texture(image as TexImageSource as HTMLImageElement);
      texture.flipY = !flipped;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(ANISOTROPY, this.renderer.capabilities.getMaxAnisotropy());
      texture.generateMipmaps = true;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.magFilter = LinearFilter;
      texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
      texture.needsUpdate = true;
      entry.texture = texture;
      entry.aspect = width / height;
      entry.accent = vividColor(image);
      entry.status = "ready";
      this.uploads.push(texture);
    } catch {
      entry.status = "error";
    } finally {
      this.inFlight--;
      for (const listener of entry.listeners) listener();
      this.pump();
    }
  }
}

function closeImage(texture: Texture | null) {
  const image = texture?.image as { close?: () => void } | undefined;
  if (image && typeof image.close === "function") image.close();
}

type Decoded = { image: ImageBitmap | HTMLImageElement; width: number; height: number; flipped: boolean };

/** Decode off the main thread when possible: fetch + createImageBitmap, flipped and resized there. */
async function decode(url: string, maxSize: number): Promise<Decoded> {
  if (typeof createImageBitmap === "function" && typeof fetch === "function") {
    try {
      const response = await fetch(url, { mode: "cors", credentials: "same-origin" });
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const probe = await createImageBitmap(blob);
      const scale = Math.min(1, maxSize / Math.max(probe.width, probe.height));
      const width = Math.max(1, Math.round(probe.width * scale));
      const height = Math.max(1, Math.round(probe.height * scale));
      probe.close();
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: "flipY",
        premultiplyAlpha: "none",
        resizeWidth: width,
        resizeHeight: height,
        resizeQuality: "high",
      });
      return { image: bitmap, width, height, flipped: true };
    } catch {
      // fall through to an <img>: older Safari, or a host without CORS
    }
  }
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
  return { image: img, width: img.naturalWidth, height: img.naturalHeight, flipped: false };
}

let sampler: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;

/**
 * The picture's accent: drawn into 16 × 16 pixels, each weighted by its saturation and brightness, so a dark photo
 * with one vivid area glows in that colour rather than in its muddy average. A colourless picture gives a soft white.
 */
export function vividColor(image: CanvasImageSource): string | null {
  try {
    if (sampler === undefined) {
      sampler =
        typeof OffscreenCanvas === "function"
          ? new OffscreenCanvas(16, 16).getContext("2d", { willReadFrequently: true })
          : typeof document !== "undefined"
            ? document.createElement("canvas").getContext("2d", { willReadFrequently: true })
            : null;
      if (sampler && "canvas" in sampler && !(typeof OffscreenCanvas === "function")) {
        (sampler.canvas as HTMLCanvasElement).width = 16;
        (sampler.canvas as HTMLCanvasElement).height = 16;
      }
    }
    if (!sampler) return null;
    sampler.clearRect(0, 0, 16, 16);
    sampler.drawImage(image, 0, 0, 16, 16);
    const data = sampler.getImageData(0, 0, 16, 16).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      const pr = data[i]! / 255;
      const pg = data[i + 1]! / 255;
      const pb = data[i + 2]! / 255;
      const max = Math.max(pr, pg, pb);
      const min = Math.min(pr, pg, pb);
      const saturation = max === 0 ? 0 : (max - min) / max;
      const weight = saturation * saturation * max + 0.002;
      r += pr * weight;
      g += pg * weight;
      b += pb * weight;
      total += weight;
    }
    if (total <= 0) return null;
    const color = new Color(r / total, g / total, b / total);
    // Lift it to a glow-worthy brightness, keeping its hue.
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl);
    color.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), Math.max(0.55, Math.min(0.72, hsl.l + 0.2)));
    return toHex({ r: color.r, g: color.g, b: color.b, a: 1 });
  } catch {
    return null; // a tainted canvas (no CORS): the theme's accent is used instead
  }
}

/** A texture for the blur-up: the item's tiny placeholder image, or one pixel of a colour. */
export function placeholderTexture(source: string | undefined, fallback: string): Promise<{ texture: Texture; aspect: number }> {
  if (source && (source.startsWith("data:") || source.startsWith("/") || source.startsWith("http"))) {
    return new Promise((resolve) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        const texture = new Texture(image);
        texture.colorSpace = SRGBColorSpace;
        texture.minFilter = LinearFilter;
        texture.magFilter = LinearFilter;
        texture.generateMipmaps = false;
        texture.needsUpdate = true;
        resolve({ texture, aspect: image.naturalWidth / Math.max(1, image.naturalHeight) });
      };
      image.onerror = () => resolve({ texture: colorTexture(fallback), aspect: 0 });
      image.src = source;
    });
  }
  return Promise.resolve({ texture: colorTexture(source ?? fallback), aspect: 0 });
}

export function colorTexture(css: string): DataTexture {
  const { r, g, b } = parseColor(css);
  const data = new Uint8Array([Math.round(r * 255), Math.round(g * 255), Math.round(b * 255), 255]);
  const texture = new DataTexture(data, 1, 1, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The muted loop of an item, played only while its card is active. Created on first need and kept (paused) for a
 * quick return; `dispose()` releases the decoder.
 */
export class CardVideo {
  readonly element: HTMLVideoElement;
  readonly texture: VideoTexture;
  ready = false;
  aspect = 16 / 10;
  private wanted = false;

  constructor(url: string) {
    const video = document.createElement("video");
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.preload = "auto";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.src = url;
    this.element = video;
    this.texture = new VideoTexture(video);
    this.texture.colorSpace = SRGBColorSpace;
    this.texture.minFilter = LinearFilter;
    this.texture.magFilter = LinearFilter;
    this.texture.generateMipmaps = false;
    const markReady = () => {
      this.aspect = video.videoWidth / Math.max(1, video.videoHeight) || this.aspect;
      this.ready = true;
    };
    // Only crossfade once a frame is really on screen, so the swap from the poster never shows a black frame.
    const frames = video as HTMLVideoElement & { requestVideoFrameCallback?: (callback: () => void) => number };
    if (typeof frames.requestVideoFrameCallback === "function") {
      video.addEventListener("playing", () => frames.requestVideoFrameCallback?.(markReady));
    } else {
      video.addEventListener("playing", markReady);
    }
  }

  play() {
    if (this.wanted) return;
    this.wanted = true;
    this.element.play().catch(() => {
      this.wanted = false;
    });
  }

  pause() {
    if (!this.wanted) return;
    this.wanted = false;
    this.element.pause();
  }

  dispose() {
    this.element.pause();
    this.element.removeAttribute("src");
    this.element.load();
    this.texture.dispose();
  }
}
