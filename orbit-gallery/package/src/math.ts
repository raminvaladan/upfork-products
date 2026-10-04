// Small pure helpers shared by the store, the layouts and the scene. No three.js here, so the headless core and its
// tests stay free of WebGL.

export const clamp = (x: number, min: number, max: number) => (x < min ? min : x > max ? max : x);

/** Exact at both ends: lerp(a, b, 0) is a and lerp(a, b, 1) is b, with no rounding left over. */
export const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** i modulo n, always in [0, n). */
export const wrapIndex = (i: number, n: number) => ((i % n) + n) % n;

/** x modulo n, centred on zero: always in [-n/2, n/2). The relative position of a card on an endless ring. */
export const wrapSigned = (x: number, n: number) => x - n * Math.floor(x / n + 0.5);

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Frame-rate independent exponential approach: the same curve at 30, 60 or 144 fps. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/** cubic-bezier(0.76, 0, 0.24, 1), the ease of the open transition (also GSAP's "power3.inOut"). */
export const easeInOutQuart = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};
