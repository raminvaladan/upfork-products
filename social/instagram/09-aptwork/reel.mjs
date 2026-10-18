// Aptwork on the panelled evening desk: the wide shot, in to the whole monitor, the terrain hero folding into the
// app, the workflows running in "Watch it work.", back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:3310 --size=1600x923 --seconds=13 --warmup=4
//                              --dark --script=instagram/09-aptwork/act.mjs --out=instagram/09-aptwork/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 16.2,
  cover: 1.8,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [12.4, "fit"], [13.3, "wide"], [16.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · Next.js landing page", name: "Aptwork", line: "AI automation SaaS landing", from: 1.4, to: 12.4 },
  captions: [
    { text: "A live 3D terrain hero", from: 2.3, to: 3.4 },
    { text: "It folds into the app as you scroll", from: 3.7, to: 6.6 },
    { text: "Workflows that actually run", from: 7.1, to: 12.3 },
  ],
  end: { from: 13.2, name: "Aptwork", line: "An automation landing that runs" },
};
