// Media Folder: the folder bursts into its windows, one is dragged to the middle, a video window opens to its
// expanded view and closes again. The page is held scrolled so the demo desktop fills the screen.
export function setup() {
  scrollTo(0, 240);
}

export function act() {
  if (scrollY !== 240) scrollTo(0, 240);
}

export const pointer = {
  start: [1250, 760],
  steps: [
    { at: 2.4, to: { role: "button", name: "^My World folder" }, click: 2, dur: 0.7 },
    { at: 4.5, to: { css: '.md-win[aria-label="MOOD ✨"] .md-bar' }, dx: 30, dur: 0.6 },
    { at: 5.15, down: true },
    { at: 5.3, to: [820, 330], dur: 0.9 },
    { at: 6.3, up: true },
    { at: 6.7, to: { role: "button", name: "^Expand Beach.mp4" }, click: true, dur: 0.6 },
    { at: 9.0, press: "Escape" },
    { at: 9.6, to: [1300, 800], dur: 0.8 },
  ],
};
