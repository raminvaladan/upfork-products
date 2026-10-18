// Aptwork: the data-terrain hero holds, a scroll through its pinned stretch (the hero folds into the app), a hold,
// then on into "Watch it work." where the workflows run. act runs inside the page, so it keeps what it needs inside.
export function act(t) {
  const keys = [[0, 0], [2.8, 0], [5.8, 1847], [6.8, 1847], [9.0, 3350], [13, 3350]];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1];
  const s = Math.min(1, Math.max(0, (t - x0) / (x1 - x0)));
  const e = s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2;
  window.scrollTo(0, Math.round(y0 + (y1 - y0) * e));
}

// and, once the first workflow has run, the pointer opens the next one in the list
export const pointer = {
  start: [1460, 830],
  steps: [
    { at: 10.4, to: { text: "Onboard a new hire in nine minutes" }, click: true, dur: 0.8 },
    { at: 12.0, to: [1300, 780], dur: 0.7 },
  ],
};
