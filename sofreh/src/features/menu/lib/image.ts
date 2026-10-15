/**
 * Photos added in the media tab are cropped square in the browser and kept in the dish as small JPEG data
 * URLs (512 px), so they survive reloads and sync to other tabs without a file server.
 */

export const OUT_SIZE = 512;

export type Crop = { zoom: number; x: number; y: number };

export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * The square a crop shows: zoom 1 = the largest centred square; x/y in −1…1 move it within the free space.
 * Returns the source rectangle in image pixels.
 */
export function cropRect(w: number, h: number, crop: Crop) {
  const side = Math.min(w, h) / Math.max(1, crop.zoom);
  const freeX = w - side;
  const freeY = h - side;
  return { sx: (freeX / 2) * (1 + clamp(crop.x)), sy: (freeY / 2) * (1 + clamp(crop.y)), side };
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

export async function renderCrop(src: string, crop: Crop, size = OUT_SIZE): Promise<string> {
  const img = await loadImage(src);
  const { sx, sy, side } = cropRect(img.naturalWidth, img.naturalHeight, crop);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return src;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.84);
}

/** The prompt the image pipeline (scripts/images) would send for this dish — Appendix C's master prompt. */
export function dishPrompt(subject: string, angle: number): string {
  return `Ultra-realistic professional studio food photograph of ${subject}. One generous, appetising, fresh portion. Camera at a ${angle}-degree angle, the whole dish centred and fully visible with about 10 % margin on every side. Warm soft key light from the top-left, gentle fill, crisp focus throughout, true-to-life colour with a subtle warm grade. Isolated on a fully transparent background with a soft natural contact shadow. Tableware: warm-white matte ceramic with a hairline saffron-gold rim (when a plate or bowl is used). No text, no logos, no hands, no cutlery, no props, no table surface. Square 1:1, 1024×1024.`;
}
