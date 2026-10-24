// Daybook on the blue studio desk: the wide shot, in to the whole monitor, Month to Week, drag to create an event,
// drag another to a new day and time, a meeting's people, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:6310/?view=month --size=1600x856 --seconds=16 --warmup=3
//                              --dark --script=instagram/21-daybook/act.mjs --out=instagram/21-daybook/product
export default {
  scene: "desk-blue-studio",
  product: { dir: "product", fps: 30 },
  duration: 19.0,
  cover: 13.0,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [15.2, "fit"], [16.1, "wide"], [19.0, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + shadcn/ui", name: "Daybook", line: "Event calendar & scheduler", from: 1.4, to: 15.2 },
  captions: [
    { text: "Drag across time to create", from: 3.4, to: 8.9 },
    { text: "Drag to move, with Undo", from: 9.1, to: 11.8 },
    { text: "Everyone on it, with photos", from: 12.1, to: 14.8 },
  ],
  end: { from: 16.0, name: "Daybook", line: "A full calendar app for React" },
};
