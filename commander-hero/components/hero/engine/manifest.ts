/** What `npm run hero:frames` writes to public/hero/manifest.json. */
export type HeroManifest = {
  version: 1;
  count: number;
  source: { file: string; bytes: number; width: number; height: number; fps: number; frames: number };
  selection?: { trimmed: [number, number]; indices: number[] };
  /** The sharp cut-out of the subject, as fractions of the full frame. */
  crop: CropBox & { feather: number; edges: { left: boolean; top: boolean; right: boolean; bottom: boolean } };
  /** Median colour of the frame's left edge: the hero's background wherever no frame is drawn. */
  bg: string;
  /** "up-to-down": index 0 looks up. The pipeline reorders frames so this always holds; nod() still respects it. */
  direction: "up-to-down" | "down-to-up";
  /** The subject's eyes on the neutral frame, as fractions of the full frame. */
  focal: { x: number; y: number };
  /** The head's horizontal extent over every frame, as fractions of the frame width: drives the layout. */
  head: { left: number; right: number };
  neutralFrame: number;
  posterFrame: number;
  sets: Record<FrameSetName, FrameSet>;
  plates: PlateSheet;
  posters: { intro: string; neutral: string; width: number; height: number };
  /** The frame's left column, top to bottom, for the CSS gradient that continues the background before the canvas runs. */
  edges: { intro: string[]; neutral: string[] };
  blurDataURL: string;
};

export type CropBox = { x: number; y: number; w: number; h: number };

export type FrameSetName = "desktop" | "mobile";

export type FrameSet = {
  path: string;
  width: number;
  quality: number;
  crop: { width: number; height: number };
  bytes: number;
};

/** Every frame's plate (the whole frame, tiny and blurred) in one sprite, each tile with a copied 1px gutter. */
export type PlateSheet = {
  path: string;
  cols: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  gutter: number;
  width: number;
  height: number;
  bytes: number;
};

/** The part of the manifest the browser needs: what the server hands the stage. */
export type StageManifest = Omit<HeroManifest, "selection" | "blurDataURL" | "edges" | "posters">;

export function toStageManifest(m: HeroManifest): StageManifest {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { selection, blurDataURL, edges, posters, ...rest } = m;
  return rest;
}

export function frameUrl(set: FrameSet, index: number): string {
  return `${set.path}${String(index + 1).padStart(4, "0")}.webp`;
}

export async function loadManifest(url: string, signal?: AbortSignal): Promise<HeroManifest> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Hero manifest: ${res.status} for ${url}`);
  const data = (await res.json()) as HeroManifest;
  if (data.version !== 1 || !data.count) throw new Error("Hero manifest: unsupported format");
  return data;
}
