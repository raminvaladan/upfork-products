// Parley on the sunlit desk: the wide shot, in to the whole monitor, the Product Team group, a message sent, the
// quick replies, a video call, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5210 --size=1600x938 --seconds=12 --warmup=3
//                              --script=instagram/15-parley/act.mjs --out=instagram/15-parley/product
export default {
  scene: "desk-day",
  product: { dir: "product", fps: 30 },
  duration: 15.2,
  cover: 7.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [11.4, "fit"], [12.3, "wide"], [15.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + shadcn/ui", name: "Parley", line: "Team chat & messenger UI", from: 1.4, to: 11.4 },
  captions: [
    { text: "Groups, threads and details", from: 3.2, to: 4.1 },
    { text: "A rich composer with smart replies", from: 4.3, to: 8.9 },
    { text: "Voice and video calls", from: 9.4, to: 11.4 },
  ],
  end: { from: 12.2, name: "Parley", line: "A complete team chat for React" },
};
