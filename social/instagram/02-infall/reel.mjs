// Infall on the night desk: the wide shot, in to the screen, the scroll dive, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4810 --size=1600x925 --seconds=10.5 --warmup=4
//                              --script=instagram/02-infall/act.mjs --out=instagram/02-infall/product --dark
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 13.6,
  cover: 4.9,
  // [time, shot]: the camera eases between consecutive keys
  // (the section after the dive is laid out to the screen's sides, so the camera backs off to "fit" in the dark)
  camera: [[0, "wide"], [1.0, "wide"], [2.5, "screen"], [7.7, "screen"], [8.5, "fit"], [9.2, "fit"], [10.3, "wide"], [13.6, "wide"]],
  screenZoom: 1.42, // the screen's width at the screen shot, in frame widths (over 1 crops its sides)
  screenY: 1050, // the screen's centre in the frame at the screen shot
  title: { kicker: "Free · React + WebGL", name: "Infall", line: "Black hole hero section", from: 1.5, to: 9.0 },
  hint: { text: "Scroll to fall in", from: 2.9, to: 6.5 },
  end: { from: 10.3, name: "Infall", line: "A live black hole for your hero" },
};
