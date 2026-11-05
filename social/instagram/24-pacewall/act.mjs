// Pacewall, light: the wall at rest, a shuffle (every shoe lifts off and lands somewhere new), then one shoe clicked: it
// travels off its shelf into the detail view. A size, Add to bag (a small copy arcs to the bag), and back: the same
// shoe travels home and lands on its shelf. Targets are found by their words and the wall's own class names.

// The wall seeds its shuffle from Date.now() the first time it is pressed. Held for that moment, every take gets the
// same wall, on either laptop: the red high-top ends up top right, for the longest journey, with the sold-out grey pair
// off the first screen. (Seed 9161 was picked by running the wall's own shuffle over many seeds in Node.)
export function act(t) {
  if (t >= 3.0 && !window.__heldNow) {
    window.__heldNow = Date.now;
    Date.now = () => 9161;
  }
  if (t >= 3.5 && window.__heldNow) {
    Date.now = window.__heldNow;
    window.__heldNow = () => {};
  }
}

const SHOE = '.pw-slot[data-slug="korrel-court-high"] .pw-stage';

export const pointer = {
  start: [1230, 660],
  steps: [
    { at: 2.5, to: { role: "button", name: "^Shuffle$" }, click: true, dur: 0.75 },
    // over the shoe, a beat so the eye finds it, then the click: it travels from about 5.9 s to 6.5 s
    { at: 4.8, to: { css: SHOE }, dur: 0.7 },
    { at: 5.72, to: { css: SHOE }, click: true, dur: 0.08 },
    { at: 7.3, to: { role: "radio", name: "^EU 43$" }, click: true, dur: 0.6 },
    { at: 8.6, to: { css: '[data-testid="pw-add"]' }, click: true, dur: 0.55 },
    // off the button, so "In your bag" can be read
    { at: 9.4, to: { css: '[data-testid="pw-add"]' }, dx: 120, dy: 74, dur: 0.45 },
    { at: 10.6, to: { role: "button", name: "^Back to the wall$" }, click: true, dur: 0.75 },
    // off the shoe's way once it has landed
    { at: 12.2, to: [1000, 690], dur: 1.0 },
  ],
};
