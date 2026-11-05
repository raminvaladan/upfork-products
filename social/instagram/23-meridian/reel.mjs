// Meridian on the sunlit desk, light mode throughout: the wide shot, in to the whole monitor, the Finance overview
// with a look along its chart, Cash flow, Equities with live prices and the holdings, Ctrl K to Loans & EMIs and the
// prepayment simulator's slider, back out, the end card.
// Product frames come from (meridian-reel :6510, a `next start` of the template's own build):
//   node capture.mjs "--url=http://localhost:6510/dashboard/finance" --size=1440x844 --seconds=22.8 --warmup=4
//        --script=instagram/23-meridian/act.mjs --out=instagram/23-meridian/product
export default {
  scene: "desk-day",
  product: { dir: "product", fps: 30 },
  duration: 26.2,
  cover: 3.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [22.2, "fit"], [23.1, "wide"], [26.2, "wide"]],
  screenY: 1060,
  title: { kicker: "Free · Next.js template", name: "Meridian", line: "Enterprise finance dashboard", from: 1.4, to: 22.2 },
  captions: [
    { text: "Revenue, profit and runway at a glance", from: 2.5, to: 4.7 },
    { text: "Cash flow, runway and upcoming bills", from: 5.1, to: 8.4 },
    { text: "Live prices, every 3 seconds", from: 8.9, to: 13.9 },
    { text: "Ctrl K jumps anywhere", from: 14.3, to: 16.2 },
    { text: "See what paying a loan early saves", from: 16.7, to: 22.0 },
  ],
  end: { from: 23.0, name: "Meridian", line: "A free finance dashboard for Next.js" },
};
