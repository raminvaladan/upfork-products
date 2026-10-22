// Maple: her intro (head down to the board, a scan), the pointer sweeping the plates while she follows it, a cut
// picked (she lifts her head, smiles and has her say; embers rise), a doneness on the brass probe (the ticket
// prints), and the palette switched to Tribeca Night (her scarf turns orange). The page is opened with ?debug.

/** Holds the recording until Maple's frames are decoded, in real time: the capture's warm-up runs on virtual time and
 *  her intro would otherwise start on stand-in frames. */
export async function setup() {
  // Zero-delay timers stay on real time in the capture (delayed ones run on its clock).
  const real = () => new Promise((r) => setTimeout(r, 0));
  for (let i = 0; i < 40000; i++) {
    const s = window.__maple?.store;
    // Every atlas downloaded, and as many decoded as the device's budget holds.
    if (s && s.total && s.fetched === s.total && s.decoding === 0 && s.resident > 0) break;
    await real();
  }
  return window.__maple?.store ?? null;
}

export const pointer = {
  start: [700, 260],
  steps: [
    { at: 4.2, to: { css: '.mh-plate[data-cut="porterhouse"] .mh-plate-dish' }, dur: 0.85 },
    { at: 5.5, to: { css: '.mh-plate[data-cut="wagyu"] .mh-plate-dish' }, dur: 1.5 },
    { at: 7.2, to: { css: '.mh-plate[data-cut="ribeye"] .mh-plate-dish' }, click: true, dur: 0.8 },
    { at: 10.5, to: { css: ".mh-stops li:nth-child(2) button" }, click: true, dur: 0.75 },
    { at: 12.7, to: { css: '[data-swatch="tribeca"]' }, click: true, dur: 0.7 },
    { at: 14.0, to: [760, 300], dur: 0.7 },
  ],
};
