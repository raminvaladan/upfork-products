// Velvet Sidebar on the blue shelf desk: the wide shot, in to the whole monitor, the hover glow down the rows, the red
// bar travelling to Series, the bell's notifications, the fold into the monogram rail, the profile switcher, back
// out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5610 --size=1600x903 --seconds=13.8 --warmup=3
//                              --dark --script=instagram/20-velvet-sidebar/act.mjs --out=instagram/20-velvet-sidebar/product
export default {
  scene: "desk-blue-shelf",
  product: { dir: "product", fps: 30 },
  duration: 17.4,
  cover: 6.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [13.6, "fit"], [14.5, "wide"], [17.4, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + Next.js", name: "Velvet Sidebar", line: "Glass collapsible sidebar", from: 1.4, to: 13.6 },
  captions: [
    { text: "A red bar that travels", from: 2.5, to: 5.2 },
    { text: "Notifications that ring", from: 5.5, to: 7.4 },
    { text: "Folds into a monogram rail", from: 7.8, to: 10.3 },
    { text: "Profiles with PIN locks", from: 10.6, to: 13.6 },
  ],
  end: { from: 14.4, name: "Velvet Sidebar", line: "A cinema-grade sidebar for React" },
};
