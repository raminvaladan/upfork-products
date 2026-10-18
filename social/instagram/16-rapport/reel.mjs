// Rapport on the night desk: the wide shot, in to the whole monitor, the grid and table views, a highlighted search,
// a contact's details and activity, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:5510 --size=1600x925 --seconds=12 --warmup=3
//                              --dark --script=instagram/16-rapport/act.mjs --out=instagram/16-rapport/product
export default {
  scene: "desk-night",
  product: { dir: "product", fps: 30 },
  duration: 15.2,
  cover: 3.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [11.4, "fit"], [12.3, "wide"], [15.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + shadcn/ui", name: "Rapport", line: "Contacts app & CRM", from: 1.4, to: 11.4 },
  captions: [
    { text: "List, grid and table views", from: 2.5, to: 6.1 },
    { text: "Search highlights as you type", from: 6.3, to: 8.1 },
    { text: "Details, activity and notes", from: 8.4, to: 11.4 },
  ],
  end: { from: 12.2, name: "Rapport", line: "A contacts app & CRM for React" },
};
