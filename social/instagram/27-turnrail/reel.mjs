// Turnrail on the walnut desk, the first phone reel: the wide shot, in to the phone with the title above it while
// the first drag runs, then closer once the title has gone: the second drag, a finger resting on a waiting piece
// (its swing tag), a tap that flies the piece into its sheet, a size, and the bag. Back out, the end card.
//
// A phone is tall: at the width rule (0.98 of the frame) its screen would run off the top and the bottom. The whole
// phone stays in the frame instead, at two sizes: `screen` (0.373 of the width, under the title) and `fit` (0.54,
// the closest, its body from about y 337 to 1713). Its lower edge is then in Instagram's bottom band, so the
// captions sit at a fixed height above the phone (`captionY`) rather than on its lower edge.
// Product frames come from Turnrail's web export served on NARSIS (see the README):
//   node capture.mjs --url="http://localhost:4830/?demo=swivel-rail%2Fstore&chrome=0&theme=light&embed=1"
//        --size=390x870 --scale=2 --seconds=15.6 --warmup=4
//        --script=instagram/27-turnrail/act.mjs --out=instagram/27-turnrail/product
export default {
  scene: "phone-flatlay",
  product: { dir: "product", fps: 30 },
  duration: 17.9,
  cover: 13.2,
  fitZoom: 0.54,
  screenZoom: 0.373,
  screenY: 1025,
  captionY: 256,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "screen"], [4.3, "screen"], [5.1, "fit"], [14.4, "fit"], [15.3, "wide"], [17.9, "wide"]],
  title: { kicker: "Free · React Native + Expo", name: "Turnrail", line: "A garment rail for shop apps", from: 1.4, to: 4.3 },
  captions: [
    { text: "Drag: every piece turns to face you", from: 4.9, to: 7.0 },
    { text: "Rest a finger on one: its price tag", from: 7.5, to: 9.0 },
    { text: "Tap, and it flies into its sheet", from: 9.3, to: 10.7 },
    { text: "Pick a size, add to bag", from: 10.9, to: 12.7 },
    { text: "And into the bag it goes", from: 12.9, to: 14.3 },
  ],
  end: { from: 15.2, name: "Turnrail", line: "A free garment rail for React Native" },
};
