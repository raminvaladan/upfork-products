// Dynamic Carousel on the panelled evening desk: the wide shot, in to the whole monitor, a long flick through the
// arc, a slow drag back, a card opened into its detail view and closed, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4410 --size=1600x923 --seconds=12.5 --warmup=4
//                              --script=instagram/12-dynamic-carousel/act.mjs --out=instagram/12-dynamic-carousel/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 15.6,
  cover: 9.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [11.8, "fit"], [12.7, "wide"], [15.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + Motion", name: "Dynamic Carousel", line: "Draggable 3D image & video slider", from: 1.4, to: 11.8 },
  captions: [
    { text: "Flick it: it carries on its momentum", from: 2.5, to: 5.2 },
    { text: "Cards lean into the motion", from: 5.5, to: 7.6 },
    { text: "Click to open the story", from: 8.0, to: 11.6 },
  ],
  end: { from: 12.6, name: "Dynamic Carousel", line: "A carousel with its own physics" },
};
