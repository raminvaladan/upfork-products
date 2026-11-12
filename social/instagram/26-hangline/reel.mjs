// Hangline on the warm desk with the white relief panels and the two lamps, whose light suits the store's ivory
// plaster: the wide shot, in to the whole monitor, three steps across the end of the endless rail, the pointer along
// the waiting pieces with their tags, a size and the bag, then the pan to the accessory tray and one piece lifted.
// Back out, the end card.
// Product frames come from a `next start` of the product's own build, on NARSIS (see the README):
//   node capture.mjs --url=http://localhost:6960 --size=1600x925 --seconds=16.8 --warmup=4
//        --script=instagram/26-hangline/act.mjs --out=instagram/26-hangline/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 19.0,
  cover: 7.9,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [15.4, "fit"], [16.3, "wide"], [19.0, "wide"]],
  screenY: 1060,
  title: { kicker: "Free · React + CSS 3D", name: "Hangline", line: "A clothing rail for fashion stores", from: 1.4, to: 15.4 },
  captions: [
    { text: "An endless rail: after 14 comes 1", from: 3.0, to: 5.7 },
    { text: "Point at a piece: its name and price", from: 6.2, to: 8.5 },
    { text: "Pick a size, add to bag", from: 8.9, to: 11.4 },
    { text: "The room pans to the accessory tray", from: 11.9, to: 13.6 },
    { text: "Pick one up to see it close", from: 13.9, to: 15.3 },
  ],
  end: { from: 16.2, name: "Hangline", line: "A free clothing rail for React" },
};
