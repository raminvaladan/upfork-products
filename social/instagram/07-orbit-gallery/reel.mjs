// OrbitGallery on the blue shelf desk: the wide shot, in to the screen, the arc dragged both ways, the layouts
// morphed, a card opened full screen, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4110 --size=1600x903 --seconds=13.6 --warmup=4
//                              --dark --script=instagram/07-orbit-gallery/act.mjs --out=instagram/07-orbit-gallery/product
export default {
  scene: "desk-blue-shelf",
  product: { dir: "product", fps: 30 },
  duration: 17.0,
  cover: 3.6,
  camera: [[0, "wide"], [1.0, "wide"], [2.2, "fit"], [2.5, "fit"], [3.1, { follow: 1.25 }], [10.0, { follow: 1.25 }], [10.7, "fit"], [13.1, "fit"], [14.0, "wide"], [17.0, "wide"]],
  fitZoom: 0.95,
  screenY: 1060,
  title: { kicker: "Pro · React + Three.js", name: "OrbitGallery", line: "3D WebGL carousel", from: 1.4, to: 13.1 },
  captions: [
    { text: "Drag the arc", from: 2.4, to: 5.9 },
    { text: "Three layouts: arc, grid, stack", from: 6.3, to: 10.1 },
    { text: "Open any card", from: 10.5, to: 13.0 },
  ],
  end: { from: 13.9, name: "OrbitGallery", line: "A 3D carousel for React & Three.js" },
};
