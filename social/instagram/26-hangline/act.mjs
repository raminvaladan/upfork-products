// Hangline, the Ellund store in daylight: the rail at rest on the cropped bomber (12 / 14), three Next steps across
// the end of the rail (13, 14, then 1 again: the rail is endless and the queue behind the front stays full), the
// pointer along the waiting pieces, each one's tag showing its name and price, a size, Add to bag and the bag's
// count, then the room pans to the accessory tray and one piece is lifted.
//
// Night through the pull cord was tried after the tray (a click on "Lights off"): the cord is a few pixels at the
// whole-monitor framing and the change lands on the tray alone just as the camera pulls back, so it is left out.

// Before the take, the rail is stepped back three pieces from the first, so the take starts at 12 / 14.
export function setup() {
  const prev = document.querySelector('button[aria-label="Previous piece"]');
  for (let i = 0; i < 3; i++) prev?.click();
}

const NEXT = { role: "button", name: "^Next piece$" };
const PILL = { css: ".hl-buy .hl-pill, .hl-pill" };

export const pointer = {
  // on the bare wall under the rail, clear of the sizes
  start: [980, 800],
  steps: [
    { at: 2.4, to: NEXT, click: true, dur: 0.7 },
    { at: 4.0, to: NEXT, click: true, dur: 0.08 },
    { at: 4.9, to: NEXT, click: true, dur: 0.08 },
    // along the waiting pieces at their middle: the tag under them names each one in turn, and the pointer rests on
    // the mohair cardigan, whose tag stays clear of the size tiles
    { at: 6.0, to: [640, 450], dur: 0.75 },
    { at: 6.85, to: [815, 450], dur: 1.1 },
    { at: 8.7, to: { css: '.hl-sizes [role="radio"]:nth-child(2)' }, click: true, dur: 0.6 },
    // on the pill's left half, so "· €149" stays readable as it arrives
    { at: 9.9, to: PILL, dx: -70, click: true, dur: 0.5 },
    // off the pill, so "In your bag" can be read
    { at: 10.9, to: PILL, dx: 150, dy: 64, dur: 0.45 },
    { at: 11.8, to: { role: "button", name: "^Accessories$" }, click: true, dur: 0.7 },
    // the bucket hat, first on the tray: it lifts and its view opens beside the tray
    { at: 13.5, to: { css: ".hl-tray-link" }, click: true, dur: 0.6 },
  ],
};
