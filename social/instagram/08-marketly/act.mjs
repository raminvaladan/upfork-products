// Marketly: the night Earth hero holds (it turns, the price line draws), a scroll through the pinned hero into
// "One screen. Every signal.", a hold, on down to the market summary, and the pointer run along its chart.
// act runs inside the page, so it keeps everything it needs inside it.
export function act(t) {
  const keys = [[0, 0], [3.6, 0], [6.0, 954], [7.6, 954], [9.6, 1840], [13, 1840]];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1];
  const s = Math.min(1, Math.max(0, (t - x0) / (x1 - x0)));
  const e = s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2;
  window.scrollTo(0, Math.round(y0 + (y1 - y0) * e));
}

export const pointer = {
  start: [1420, 840],
  steps: [
    { at: 9.8, to: [330, 430], dur: 0.8 },
    { at: 10.7, to: [1150, 390], dur: 1.5 },
    { at: 12.3, to: [1300, 760], dur: 0.6 },
  ],
};
