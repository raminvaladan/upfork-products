// Floodlit, the night room: the wall at rest, then a pointer along the top shelves (each strip lights in its shoe's
// colour, the torch follows), a click on the red high-top and the camera walks up to it while the panel comes in. A
// size, Add to bag, Next pair (the camera walks along the wall to the black runner), and Back to the wall.
//
// The room draws with raw WebGL2, in a Worker when it can. capture.mjs takes the Worker hand-over away, so it draws
// on the main thread and its springs, paths and timers run on the capture's clock.

const SLOT = (n) => ({ css: `.fl-wall > .fl-slot:nth-child(${n}) .fl-card` });

export const pointer = {
  // on the bare wall between the rows, so its first move enters the yellow racer and nothing else
  start: [430, 560],
  steps: [
    // along the top row: the yellow racer, the court trainer, then the red high-top
    { at: 2.4, to: SLOT(1), dur: 0.7 },
    { at: 3.35, to: SLOT(2), dur: 0.5 },
    { at: 4.05, to: SLOT(3), dur: 0.5 },
    // a beat on it, then the click: the walk-up runs about 1.3 s, the panel comes in half way
    { at: 4.95, to: SLOT(3), click: true, dur: 0.08 },
    { at: 6.6, to: { role: "radio", name: "^42$" }, click: true, dur: 0.6 },
    { at: 7.6, to: { css: ".fl-panel .fl-pill" }, click: true, dur: 0.5 },
    // off the button, so "In your bag" can be read (Adding runs half a second)
    { at: 8.35, to: { css: ".fl-panel .fl-pill" }, dx: 60, dy: 70, dur: 0.4 },
    { at: 9.1, to: { role: "button", name: "^Next pair$" }, click: true, dur: 0.6 },
    { at: 11.0, to: { role: "button", name: "^Back to the wall$" }, click: true, dur: 0.7 },
    // off the shoes once the wall is back, onto the bare wall between the rows: the torch on the plaster
    { at: 12.6, to: [1010, 556], dur: 1.0 },
  ],
};
