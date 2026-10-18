// Roofline on the night desk: the wide shot, in to the whole monitor, Paris with its price pills, previews, a home
// opened (the map flies to it), its photos, back out, the end card.
// Product frames come from:  node capture.mjs "--url=http://localhost:5310/?ll=48.866,2.335&z=12.4" --size=1600x925
//   --seconds=12.5 --warmup=6 --dark --script=instagram/14-roofline/act.mjs --out=instagram/14-roofline/product
// (the app's ll is lat,lng)
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 15.6,
  cover: 8.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [11.8, "fit"], [12.7, "wide"], [15.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + MapLibre", name: "Roofline", line: "Real estate map search", from: 1.4, to: 11.8 },
  captions: [
    { text: "Price pills on a live map", from: 2.4, to: 4.9 },
    { text: "Open a home, the map flies to it", from: 5.1, to: 7.3 },
    { text: "Every photo, one tap away", from: 7.5, to: 11.6 },
  ],
  end: { from: 12.6, name: "Roofline", line: "A map-first property explorer" },
};
