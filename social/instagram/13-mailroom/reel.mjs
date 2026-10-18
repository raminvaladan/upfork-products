// Mailroom on the blue studio desk: the wide shot, in to the whole monitor, a thread opened, a reply typed and sent,
// the compose window with a contact chip and a subject, back out, the end card.
// Product frames come from:  node capture.mjs --url=http://localhost:4910 --size=1600x856 --seconds=14 --warmup=3
//                              --dark --script=instagram/13-mailroom/act.mjs --out=instagram/13-mailroom/product
export default {
  scene: "desk-blue-studio",
  product: { dir: "product", fps: 30 },
  duration: 17.6,
  cover: 6.8,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [13.8, "fit"], [14.7, "wide"], [17.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Pro · React + shadcn/ui", name: "Mailroom", line: "Email client & inbox UI", from: 1.4, to: 13.8 },
  captions: [
    { text: "Threads that read like a conversation", from: 2.5, to: 3.8 },
    { text: "Reply inline, with an undo", from: 4.0, to: 8.6 },
    { text: "Compose with contact chips", from: 9.0, to: 13.7 },
  ],
  end: { from: 14.6, name: "Mailroom", line: "A complete email client for React" },
};
