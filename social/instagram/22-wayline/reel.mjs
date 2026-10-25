// Wayline on the night desk: the wide shot, in to the whole monitor, the live map with trucks moving, a delayed truck
// opened, an exception fixed in one click, the dispatch board, back out, the end card.
// Product frames come from:  node capture.mjs "--url=http://localhost:6400/live-map?speed=20" --size=1600x925
//   --seconds=15.5 --warmup=8 --dark --script=instagram/22-wayline/act.mjs --out=instagram/22-wayline/product
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 18.6,
  cover: 5.2,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [14.8, "fit"], [15.7, "wide"], [18.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · Next.js template", name: "Wayline", line: "Logistics command center", from: 1.4, to: 14.8 },
  captions: [
    { text: "Every truck, live on real roads", from: 2.4, to: 6.6 },
    { text: "Problems ranked, with the fix", from: 6.9, to: 11.6 },
    { text: "The whole day at a glance", from: 11.9, to: 14.6 },
  ],
  end: { from: 15.6, name: "Wayline", line: "A logistics admin for Next.js" },
};
