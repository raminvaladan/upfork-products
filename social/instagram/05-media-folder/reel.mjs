// Media Folder on the sunlit desk: the wide shot, in to the screen, the folder opened, a window dragged, a video
// expanded, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4610 --size=1600x938 --seconds=11 --warmup=3
//                              --script=instagram/05-media-folder/act.mjs --out=instagram/05-media-folder/product
export default {
  scene: "desk-day",
  product: { dir: "product", fps: 30 },
  duration: 14.0,
  cover: 5.6,
  camera: [[0, "wide"], [1.0, "wide"], [2.2, "fit"], [2.5, "fit"], [3.2, { follow: 1.35 }], [6.5, { follow: 1.35 }], [7.2, "fit"], [9.9, "fit"], [10.8, "wide"], [14.0, "wide"]],
  fitZoom: 0.95,
  screenY: 1060,
  title: { kicker: "Pro · React + Framer Motion", name: "Media Folder", line: "A macOS-style desktop for your media", from: 1.4, to: 10.0 },
  captions: [
    { text: "Double-click: it bursts open", from: 2.5, to: 4.3 },
    { text: "Drag any window", from: 4.6, to: 6.5 },
    { text: "Expand photos and videos", from: 6.9, to: 9.4 },
  ],
  end: { from: 10.7, name: "Media Folder", line: "A folder that opens like a real desktop" },
};
