// The steak photography prompts (Appendix B of the build prompt). Used by generate.mjs; print them with
// `node scripts/photos/prompts.mjs` to make the pictures by hand (for example in the Gemini app).

import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLATE_STYLE =
  "Professional overhead food photography for a luxury New York steakhouse menu. Camera exactly 90 degrees above, looking straight down. One plate, perfectly centred, with generous empty space around it. A warm-white fine porcelain plate with a thin gold rim. Seamless, perfectly flat, solid warm-gray background (#D0C9BD), no texture, no gradient, no vignette. A large soft overhead light from the upper left, a gentle natural shadow under the plate. Glistening, appetising, realistic textures; deep mahogany seared crust; true-to-life colour. Sharp focus across the whole plate. No cutlery, no hands, no napkins, no glasses, no props outside the plate, no text, no logo, no watermark.";

export const PLATES = {
  porterhouse:
    "A thick dry-aged porterhouse, carved off the bone into thick slices and laid back against the T-shaped bone: the strip on one side, the filet on the other, the slices showing a rosy medium-rare inside. Brown butter glistening, flaky sea salt, a roasted half head of garlic and a sprig of thyme. A large 12-inch plate.",
  ribeye:
    "A whole thick bone-in ribeye with a deep mahogany crust, its fat cap and marbling clearly visible, a pat of herb butter melting on top, flaky sea salt and a few cracked peppercorns.",
  strip:
    "A thick New York strip steak sliced into five thick slices fanned out to show a warm red medium-rare inside and a dark crust edge, flaky sea salt, a small bunch of fresh watercress.",
  filet:
    "A tall centre-cut filet mignon, whole, with a dark seared crust and straight sides, a small glossy pool of béarnaise sauce beside it, a few snipped chives.",
  tomahawk:
    "A tomahawk ribeye on a large 14-inch plate, its long cleaned bone running out past the rim of the plate, a dark crust, a sprig of rosemary and flaky sea salt.",
  wagyu:
    "Four small thick slices of seared Japanese A5 wagyu striploin with intense white marbling and a pink inside, on a small 8-inch plate, a tiny mound of fresh grated wasabi and a pinch of flaky salt.",
};

export const SLICE_BASE =
  "Close-up macro food photograph, side view at the steak's height, of a thick New York strip steak cut in half, the cut face turned to the camera to show the cross-section: a dark seared crust all around the edge, and inside a warm red centre with a rosy pink band near the crust, juicy and glistening. Resting on a dark charcoal slate, deep black background, warm low side light from the left, the cut face perfectly sharp, the background softly out of focus. No text, no logo, no props.";

export const SLICE_EDIT =
  "Keep everything identical: the same steak, crust, shape, slate, light, framing and image size. Change ONLY the colour of the inside of the steak to {X}.";

export const SLICES = {
  blue: "a cool, deep purple-red, almost raw, with only a very thin cooked band just under the crust",
  rare: "a cool, bright red centre with a narrow pink band under the crust",
  medium: "a warm pink centre with a wider tan-gray band under the crust",
  "medium-well": "mostly tan-gray, with only a thin blush of pink in the very centre",
  "well-done": "evenly cooked brownish-gray all the way through, no pink at all",
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [id, subject] of Object.entries(PLATES)) console.log(`\n## plate-${id}.png\n${subject} ${PLATE_STYLE}`);
  console.log(`\n## slice-medium-rare.png (the base)\n${SLICE_BASE}`);
  for (const [k, x] of Object.entries(SLICES)) console.log(`\n## slice-${k}.png (edit of the base)\n${SLICE_EDIT.replace("{X}", x)}`);
}
