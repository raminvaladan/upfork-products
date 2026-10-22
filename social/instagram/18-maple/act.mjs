// Maple: her intro (head down to the board, a scan), the pointer gliding slowly along the board while her head
// follows it, one cut picked (the strip: not the one already chosen, so the embers rise; she lifts her head, smiles and
// has her say), a doneness on the brass probe (the ticket prints), and the palette switched to Tribeca Night (her
// scarf turns orange). The page is opened with ?debug.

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
    // Slow glides, no clicks: her head turns with the pointer, from the far left plate across to the filet.
    { at: 4.1, to: { css: '.mh-plate[data-cut="porterhouse"] .mh-plate-dish' }, dur: 1.5 },
    { at: 6.0, to: { css: '.mh-plate[data-cut="filet"] .mh-plate-dish' }, dur: 2.0 },
    // The one click: the strip.
    { at: 8.4, to: { css: '.mh-plate[data-cut="strip"] .mh-plate-dish' }, click: true, dur: 0.8 },
    { at: 11.2, to: { css: ".mh-stops li:nth-child(2) button" }, click: true, dur: 0.8 },
    { at: 12.9, to: { css: '[data-swatch="tribeca"]' }, click: true, dur: 0.7 },
    { at: 14.1, to: [760, 300], dur: 0.6 },
  ],
};
