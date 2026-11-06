// Floodlit on the night desk, dark mode, the room it was made for: the wide shot, in to the whole monitor, the
// pointer along the top shelves (each strip lights in its shoe's colour), a click and the camera walks up to the red
// high-top with the panel coming in, a size, the bag, on along the wall to the next pair, and back to the wall. Back
// out, the end card.
// Product frames come from a `next start` of the product's own build, on NARSIS (see the README):
//   node capture.mjs --url=http://localhost:6810 --size=1600x925 --seconds=15.5 --warmup=4 --dark
//        --script=instagram/25-floodlit/act.mjs --out=instagram/25-floodlit/product
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 18.0,
  cover: 9.0,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [14.2, "fit"], [15.1, "wide"], [18.0, "wide"]],
  screenY: 1060,
  title: { kicker: "Free · React + WebGL2", name: "Floodlit", line: "A night showroom for shoes", from: 1.4, to: 14.2 },
  captions: [
    { text: "Each shelf lights in its shoe's colour", from: 2.5, to: 4.8 },
    { text: "Click, and the camera walks up", from: 5.0, to: 6.7 },
    { text: "Pick a size, add to bag", from: 6.9, to: 9.1 },
    { text: "On along the wall to the next pair", from: 9.3, to: 11.1 },
    { text: "And back to the wall", from: 11.4, to: 13.9 },
  ],
  end: { from: 15.0, name: "Floodlit", line: "A free 3D shoe showroom for React" },
};
