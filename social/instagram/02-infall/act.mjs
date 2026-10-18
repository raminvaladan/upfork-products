// What happens on Infall's screen: the hero holds while the camera comes in, a slow scroll falls toward the black
// hole (the spectacular part of the dive), quicker through the dark past the horizon, and on into the section the
// dive opens onto. Both functions run inside the page, so they keep everything they need inside them.

export function setup() {
  // the demo's own theme switch is not part of the product
  const s = document.createElement("style");
  s.textContent = "main > div.fixed { display: none !important; }";
  document.head.append(s);
}

export function act(t) {
  const track = document.querySelector(".ifh");
  const span = track.offsetHeight - innerHeight;
  const total = document.documentElement.scrollHeight - innerHeight;
  // scroll position keys (seconds, px), joined by a monotone cubic so the speed changes smoothly and never backs up
  const keys = [[0, 0], [3.0, 0], [6.4, 0.6 * span], [7.2, span], [8.5, total], [11, total]];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const slope = (j) => {
    if (j <= 0 || j >= keys.length - 1) return 0;
    const a = (keys[j][1] - keys[j - 1][1]) / (keys[j][0] - keys[j - 1][0]);
    const b = (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0;
  const s = Math.min(1, Math.max(0, (t - x0) / h));
  const m0 = slope(i) * h, m1 = slope(i + 1) * h;
  const y = (2 * s ** 3 - 3 * s ** 2 + 1) * y0 + (s ** 3 - 2 * s ** 2 + s) * m0 + (-2 * s ** 3 + 3 * s ** 2) * y1 + (s ** 3 - s ** 2) * m1;
  window.scrollTo(0, Math.round(y));
}
