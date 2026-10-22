// The steak photography prompts (Appendix B of the build prompt). Used by generate.mjs; print them with
// `node scripts/photos/prompts.mjs` to make the pictures by hand (for example in the Gemini app).

import path from "node:path";
import { fileURLToPath } from "node:url";

export const PLATE_STYLE =
  "Professional overhead food photography for a luxury New York steakhouse menu. Camera exactly 90 degrees above, looking straight down. A square picture: one plate, perfectly centred, the whole plate and its rim in the frame with an even empty margin of about a tenth of the picture all round. A warm-white fine porcelain plate with a thin gold rim. Seamless, perfectly flat, solid warm-gray background (#D0C9BD), no texture, no gradient, no vignette. A large soft overhead light from the upper left, a gentle natural shadow under the plate. Glistening, appetising, realistic textures; deep mahogany seared crust; true-to-life colour. Sharp focus across the whole plate. Only the steak and the garnish named: no vegetables, no potatoes, no salad, no side dishes. Everything stays inside the gold rim, bones included. No cutlery, no hands, no napkins, no glasses, no props outside the plate, no text, no logo, no watermark.";

// The plates as edits of one template photo (assets/photos/plate-template.jpg: the plate, background, light and
// framing the hero keys best), so the six match. Image models given a text prompt alone drift to a three-quarter
// view, a dark table or a plate cut off by the frame, and add side dishes; an edit of the template keeps all of it.
export const PLATE_EDIT =
  "Edit the attached photo. Keep the camera exactly where it is: directly above the plate, looking straight down (a flat lay, a bird's-eye view), so the plate stays a perfect circle, not an oval, and the food is seen from the top. Keep the square picture, the same plate (warm-white porcelain with a thin gold rim), the same flat, plain warm-gray background, the same soft light from the upper left and its gentle shadow, and the same framing: the plate centred, the whole plate and its gold rim in the frame with the same empty margin all round. Take everything off the plate: the asparagus, the tomatoes, the thyme, the sauce and the steak. Then put on the plate only this: {SUBJECT} Nothing else on the plate: no vegetables, no potatoes, no salad, no side dishes, no other sauce. The food stays inside the gold rim; nothing crosses it. Realistic, appetising food photography with a deep mahogany seared crust and true-to-life colour. No cutlery, no hands, no napkin, no text, no logo.";

export const PLATES = {
  porterhouse:
    "a thick dry-aged porterhouse steak, carved off its T-shaped bone into seven thick slices laid back in place against the bone, the strip on one side and the smaller filet on the other, every cut face showing a rosy medium-rare inside, glistening with brown butter, with flaky sea salt, half a roasted head of garlic and one sprig of thyme. The steak fills about two thirds of the plate.",
  ribeye:
    "one whole thick bone-in ribeye with a single short rib bone along its edge, a deep mahogany crust, its fat cap and marbling clearly visible, a round pat of green herb butter melting on top, flaky sea salt and a few cracked peppercorns. The steak fills about half of the plate.",
  strip:
    "a thick New York strip steak cut into five thick slices fanned out in a gentle arc, every cut face showing a warm red medium-rare centre and a dark crust edge, flaky sea salt, and a small bunch of fresh watercress beside the slices.",
  filet:
    "one tall, round, centre-cut filet mignon, whole, with a dark seared crust and straight sides, its round top in the middle of the plate, a small glossy pool of béarnaise sauce beside it and a few snipped chives on the sauce.",
  tomahawk:
    "one tomahawk ribeye with its long, cleaned, French-trimmed bone, laid diagonally across the plate, the tip of the bone stopping well inside the gold rim, the bone never touching or crossing the rim, a dark crust, one sprig of rosemary and flaky sea salt. The steak and its bone fill most of the plate.",
  wagyu:
    "four small thick slices of seared Japanese A5 wagyu striploin in a neat row in the middle of the plate, each lying on its side with its cut face up, every cut face covered in dense, lace-like white fat marbling over a pink inside (true A5: almost as much white as pink), a thin dark sear on the outside, a small mound of fresh grated wasabi and a pinch of flaky salt beside them. The meat and the wasabi cover about the middle half of the plate.",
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
  console.log("Plates: attach assets/photos/plate-template.jpg to each prompt, a new chat for each plate.");
  for (const [id, subject] of Object.entries(PLATES)) console.log(`\n## plate-${id}.png\n${PLATE_EDIT.replace("{SUBJECT}", subject)}`);
  console.log(`\n## slice-medium-rare.png (the base)\n${SLICE_BASE}`);
  for (const [k, x] of Object.entries(SLICES)) console.log(`\n## slice-${k}.png (edit of the base)\n${SLICE_EDIT.replace("{X}", x)}`);
}
