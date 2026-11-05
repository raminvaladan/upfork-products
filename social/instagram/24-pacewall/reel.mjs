// Pacewall on the sunlit desk, light mode: the wide shot, in to the whole monitor, a shuffle, then the one idea: the
// shoe itself travels. Off its shelf into the detail view, a size, the bag, and back to the same shelf. Back out, the
// end card. The picture is 1680 wide rather than 1600 so that the second row's name tickets are on the screen.
// Product frames come from a `next start` of the product's own build, on NARSIS (see the README):
//   node capture.mjs --url=http://localhost:6710 --size=1680x985 --seconds=15.5 --warmup=4
//        --script=instagram/24-pacewall/act.mjs --out=instagram/24-pacewall/product
export default {
  scene: "desk-day",
  product: { dir: "product", fps: 30 },
  duration: 18.0,
  cover: 7.0,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [14.2, "fit"], [15.1, "wide"], [18.0, "wide"]],
  screenY: 1060,
  // the sunlit wall is bright behind the title: more of the top falls back, so its small lines read
  topShade: { strength: 0.8, to: 42 },
  title: { kicker: "Free · React + Tailwind", name: "Pacewall", line: "A wall of sports shoes", from: 1.4, to: 14.2 },
  captions: [
    { text: "Shuffle, and every shoe flies", from: 3.0, to: 4.7 },
    { text: "The shoe itself travels", from: 5.7, to: 7.4 },
    { text: "Pick a size, add to bag", from: 7.7, to: 10.5 },
    { text: "And it lands back on its shelf", from: 11.2, to: 13.9 },
  ],
  end: { from: 15.0, name: "Pacewall", line: "A free shoe wall for React" },
};
