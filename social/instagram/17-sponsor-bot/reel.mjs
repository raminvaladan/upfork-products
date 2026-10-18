// Sponsor Bot's panel on the panelled evening desk, about 25 s (Ramin: up to 30 s is fine for this one): the wide
// shot, in to the whole monitor, the overview, statistics, campaigns, the ad shop's calendar and orders, the switch to
// Persian, back out, the end card.
// Product frames come from the local demo (sponsorbot-api-reel :5480 on a copy of the demo seed, sponsorbot-panel-check
// :4710 built with SPONSORBOT_API_URL=http://localhost:5480):
//   node capture.mjs --url=http://localhost:4710/ --size=1600x923 --seconds=21.6 --warmup=4 --dark
//        --script=instagram/17-sponsor-bot/act.mjs --out=instagram/17-sponsor-bot/product
export default {
  scene: "desk-panels",
  product: { dir: "product", fps: 30 },
  duration: 24.6,
  cover: 20.4,
  camera: [[0, "wide"], [1.0, "wide"], [2.3, "fit"], [20.8, "fit"], [21.7, "wide"], [24.6, "wide"]],
  screenY: 1060,
  title: { kicker: "Studio · Telegram bot + admin panel", name: "Sponsor Bot", line: "Uploader bot with forced channel join", from: 1.4, to: 20.8 },
  captions: [
    { text: "Every bot, person and sponsor at a glance", from: 1.6, to: 3.2 },
    { text: "Statistics for every day", from: 3.4, to: 7.7 },
    { text: "Sponsor campaigns that run themselves", from: 8.1, to: 9.9 },
    { text: "An ad shop with a booking calendar", from: 10.1, to: 11.9 },
    { text: "Ad orders paid in USDT", from: 12.1, to: 14.7 },
    { text: "In English and Persian, right to left", from: 15.0, to: 20.7 },
  ],
  end: { from: 21.6, name: "Sponsor Bot", line: "A Telegram bot business in one panel" },
};
