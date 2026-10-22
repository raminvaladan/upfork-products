// Duet Sidebar on the desk with the wall panels: the wide shot, in to the whole monitor, the dock's tooltips, the menu
// unfurling from the brand mark, a row chosen on the panel, Settings with the glass tint changed live and the light
// theme, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5910 --size=1600x923 --seconds=13.8 --warmup=3
//                              --dark --script=instagram/19-duet-sidebar/act.mjs --out=instagram/19-duet-sidebar/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 17.4,
  cover: 5.6,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [13.6, "fit"], [14.5, "wide"], [17.4, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + Next.js", name: "Duet Sidebar", line: "Glass icon dock & menu", from: 1.4, to: 13.6 },
  captions: [
    { text: "A glass dock with tooltips", from: 2.5, to: 4.0 },
    { text: "A menu unfurls beside it", from: 4.3, to: 7.6 },
    { text: "Glass tints and themes, live", from: 8.4, to: 13.6 },
  ],
  end: { from: 14.4, name: "Duet Sidebar", line: "Two slabs of glass, one sidebar" },
};
