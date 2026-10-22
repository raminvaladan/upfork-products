// Maple on the night desk: the wide shot while she lowers her head, in to the whole monitor, the pointer gliding
// along the board with her head following it, one cut picked and approved (the embers rise), a doneness and the
// ticket, the scarf recoloured with the palette, back out, the end card.
// Product frames come from:  node capture.mjs --url="http://localhost:6100/?debug" --size=1600x925 --seconds=14.8
//                              --warmup=2 --dark --script=instagram/18-maple/act.mjs --out=instagram/18-maple/product
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 18.4,
  cover: 10.0,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [14.8, "fit"], [15.6, "wide"], [18.4, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + Next.js", name: "Maple", line: "Steakhouse hero section", from: 1.4, to: 14.8 },
  captions: [
    { text: "She watches what you point at", from: 4.3, to: 8.3 },
    { text: "Pick a cut and she approves", from: 8.9, to: 11.1 },
    { text: "Doneness on a brass probe", from: 11.4, to: 12.8 },
    { text: "Five palettes, scarf included", from: 13.1, to: 14.8 },
  ],
  end: { from: 15.5, name: "Maple", line: "A steakhouse hero with opinions" },
};
