/**
 * The rail's geometry, as worklets: one function of the rail's position places every piece.
 *
 * Rail position `p` is a float index: 2 means piece 2 hangs in front, 2.5 halfway to piece 3.
 * Each piece's turn angle comes from its distance to the front, its visible extents from that
 * angle, and its place on the rail from the extents of the pieces between it and the front, so
 * the neighbours make room in the same motion as the turn (V11, V12). Towards the brackets the
 * places compress, so pieces bunch up instead of running off the rail (V6).
 *
 * Worklet helpers come before the worklets that call them (kit README, L-RK0B).
 */

export const DEG = Math.PI / 180;

/** The turn angle of a piece at rest, in degrees: 90 with a side photo, 70 for the front-only turn. */
export const SIDE_ANGLE = 90;
export const FRONT_ONLY_ANGLE = 70;

export type PieceSize = {
  /** Front picture's width and height at the rail's scale, in points. */
  wf: number;
  hf: number;
  /** Side picture's width at the same scale (the piece's depth); for front-only, the drawn edge. */
  ws: number;
  /** The hook's x in the front picture, and in the side picture (or 0.5 for the drawn edge), 0..1. */
  hx: number;
  hs: number;
  /** 90 with a side photo, 70 without. */
  rest: number;
  /** How the turn is drawn: 0 turns the front in perspective and wipes to the side photo near
   *  side-on (the default); 1 is the box composite of both photos, kept for comparison. */
  draw: number;
};

export type RailFrame = {
  /** The hook's x and the rail's y there, in points. */
  x: number;
  y: number;
  /** The turn angle in degrees: 0 faces you, `rest` is side-on. */
  theta: number;
  /** Stack order: the front piece highest. */
  z: number;
  /** 0..1: how deep in an end's bunch (takes a little of the surface's tone). */
  bunch: number;
  /** Signed distance to the front, in steps. */
  d: number;
};

export type RailShape = {
  /** Rail ends (the brackets' inner faces) and its middle, in points. */
  left: number;
  right: number;
  centre: number;
  /** The rail's y at its ends, and how far it sags at the middle. */
  y: number;
  sag: number;
  /** Space between neighbours' outlines, and how deep an end's bunch is. */
  gap: number;
  bunchDepth: number;
};

export function clamp01(t: number): number {
  'worklet';
  return Math.min(1, Math.max(0, t));
}

/** Smooth start and end; clamped, so a frame at a slightly negative time cannot overshoot (L-78XY). */
export function smooth(t: number): number {
  'worklet';
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/** The rail's height at x: a shallow parabola, lowest at the middle. */
export function sagAt(shape: RailShape, x: number): number {
  'worklet';
  const half = (shape.right - shape.left) / 2;
  const u = (x - shape.centre) / half;
  return shape.y + shape.sag * (1 - Math.min(1, u * u));
}

export type Faces = {
  /** How far each face's picture moves from its rest place (the hook), in points. */
  frontShift: number;
  sideShift: number;
  /** Their spans left and right of the hook. */
  frontLeft: number;
  frontRight: number;
  sideLeft: number;
  sideRight: number;
  /** Which face is drawn over the other. */
  frontOnTop: boolean;
};

/**
 * The two faces of a piece at angle theta. A box turned on its hook: the front face (width
 * wf cos θ) on the leading side, the side face (ws sin θ) on the trailing side, the hook between
 * them where each picture's own hook point says. At 90° the side picture's hook sits on the drawn
 * hook; at 0° the front's does.
 *
 * Near either end of the turn one face is a sliver, and the two outlines do not meet along a
 * straight fold, so the sliver floated beside the other face as a stray line (first strip,
 * LESSONS 20). So the thinner face slides under the other, by an overlap that is largest at
 * 0° and 90° and nothing at 45°, where the two swap which is drawn on top: the swap happens with
 * no overlap, so it cannot pop.
 * The front-only turn (rest 70°) has no second picture: its edge is drawn beside the front.
 */
export function turnFaces(s: PieceSize, theta: number): Faces {
  'worklet';
  const c = Math.cos(theta * DEG);
  const sn = Math.sin(theta * DEG);
  const fw = s.wf * c;
  const sw = s.ws * sn;
  if (s.rest < SIDE_ANGLE) {
    const right = (1 - s.hx) * fw;
    return { frontShift: 0, sideShift: right, frontLeft: -s.hx * fw, frontRight: right, sideLeft: right, sideRight: right + sw, frontOnTop: true };
  }
  const frontOnTop = theta < 45;
  // The face under the other slides in under it, as far as the other can cover it (its own width
  // and how far an outline sits inside its picture's box, `inset`), fully by 25° from the swap.
  // Where the top face is too narrow to cover it, the lower face comes out on its own true edge:
  // the front at the leading edge, the side at the trailing one. A first rule that tucked only a
  // share of the thinner face left the varsity's side as a strip with the surface showing
  // between it and the sleeve (LESSONS 20).
  const insetF = 0.06 * fw;
  const insetS = 0.06 * sw;
  const o = frontOnTop
    ? Math.min((sw + insetF) * smooth((45 - theta) / 25), Math.max(0, fw - insetF))
    : Math.min((fw + insetS) * smooth((theta - 45) / 25), Math.max(0, sw - insetS));
  const hook = -s.hs * s.ws * sn;
  const fold = hook + (1 - s.hx) * fw;
  const frontShift = hook + (frontOnTop ? 0 : o);
  const sideShift = fold - (frontOnTop ? o : 0);
  return {
    frontShift,
    sideShift,
    frontLeft: frontShift - s.hx * fw,
    frontRight: frontShift + (1 - s.hx) * fw,
    sideLeft: sideShift,
    sideRight: sideShift + sw,
    frontOnTop,
  };
}

/**
 * The drawn edge's depth for the perspective turn, as a share of the front's width. The edge is
 * the front's own outline pushed back by this much (an extrusion), not a squeezed copy of the
 * picture: a squeezed copy read as a second, thin jacket beside the first (LESSONS 20).
 */
export const EDGE = 0.045;
/** The wipe from the turned front to the side photo, in degrees of turn. */
export const WIPE_FROM = 81;
export const WIPE_TO = 89;

export type Turn = {
  /** The front picture's perspective angle, in degrees. */
  phi: number;
  /** 0: all front; 1: all side photo. Between: a wipe whose line runs from the trailing edge. */
  wipe: number;
  /** The piece's reach left and right of its hook. */
  left: number;
  right: number;
};

/**
 * The perspective turn (draw 0). Two photos of a whole garment cannot be joined as the faces of
 * a box: each is a full view, so between 35° and 55° the composite drew two jackets side by side
 * (LESSONS 20). Instead the front picture turns in perspective with a drawn edge, narrowing until
 * front and edge are exactly as wide as the side photo (angle phiSide), and near side-on a short
 * wipe hands over to the side photo at that width. One silhouette at a time, both opaque, and
 * never narrower than the side photo, which is a third or more of the front (V9).
 * Without a side photo it is the front-only turn: perspective and edge all the way to 70°.
 */
export function perspectiveTurn(s: PieceSize, theta: number): Turn {
  'worklet';
  const e = EDGE * s.wf;
  if (s.rest < SIDE_ANGLE) {
    const c = Math.cos(theta * DEG);
    const sn = Math.sin(theta * DEG);
    return { phi: theta, wipe: 0, left: s.hx * s.wf * c, right: (1 - s.hx) * s.wf * c + e * sn };
  }
  // The front hands over a little narrower than the side photo (88%), so its outline sits inside
  // the side's while the wipe line crosses: at full width its leading edge stood a hair outside
  // and showed as a line (LESSONS 20). Never under a third of the front's width (V9).
  // wf cos φ + e sin φ = target, as R cos(φ − α) = target.
  const target = Math.max(0.88 * s.ws, 0.34 * s.wf);
  const R = Math.hypot(s.wf, e);
  const alpha = Math.atan2(e, s.wf);
  const phiSide = (alpha + Math.acos(Math.min(1, target / R))) / DEG;
  const phi = phiSide * Math.min(theta, WIPE_FROM) / WIPE_FROM;
  const wipe = smooth((theta - WIPE_FROM) / (WIPE_TO - WIPE_FROM));
  const c = Math.cos(phi * DEG);
  const sn = Math.sin(phi * DEG);
  const lf = s.hx * s.wf * c;
  const rf = (1 - s.hx) * s.wf * c + e * sn;
  const ls = s.hs * s.ws;
  const rs = (1 - s.hs) * s.ws;
  return { phi, wipe, left: lf + (ls - lf) * wipe, right: rf + (rs - rf) * wipe };
}

/** How far a piece reaches left and right of its hook at angle theta (orthographic). */
export function extents(s: PieceSize, theta: number): [number, number] {
  'worklet';
  if (s.draw === 0) {
    const t = perspectiveTurn(s, theta);
    return [t.left, t.right];
  }
  const f = turnFaces(s, theta);
  const left = Math.min(f.frontLeft, f.sideLeft);
  const right = Math.max(f.frontRight, f.sideRight);
  return [-left, right];
}

/** Model A, the turn at the middle (Ramin's choice at P1): the angle follows the distance to the front. */
export function middleAngle(s: PieceSize, d: number): number {
  'worklet';
  return s.rest * smooth(Math.abs(d));
}

/**
 * Pieces near a bracket pile up: identity inside, an easing towards the bracket outside. The
 * limit is the piece's own outline, not its hook: with the hook as the limit, a side-on piece's
 * body hung past the bracket and off the screen (first stills).
 */
export function bunchPlace(shape: RailShape, x: number, reachL = 0, reachR = 0): [number, number] {
  'worklet';
  const B = shape.bunchDepth;
  const hi = shape.right - reachR - B;
  const lo = shape.left + reachL + B;
  if (x > hi) {
    const over = x - hi;
    return [hi + B * (1 - Math.exp(-over / B)), clamp01(over / (2 * B))];
  }
  if (x < lo) {
    const over = lo - x;
    return [lo - B * (1 - Math.exp(-over / B)), clamp01(over / (2 * B))];
  }
  return [x, 0];
}

/**
 * Every piece's frame for rail position p. `settle` (model B only) is 0 while the rail moves and
 * runs to 1 as the piece in front turns to face you; model A ignores it. `dir` is 1, or -1 for
 * right-to-left (the order runs the other way).
 */
export function railFrames(sizes: PieceSize[], shape: RailShape, p: number, model: number, settle: number, dir: number): RailFrame[] {
  'worklet';
  const n = sizes.length;
  const out: RailFrame[] = [];
  if (n === 0) return out;
  const pc = Math.min(n - 1, Math.max(0, p));
  const angle = (i: number): number => {
    const d = i - pc;
    if (model === 0) return middleAngle(sizes[i], d);
    // Model B: side-on while moving; the piece nearest the front turns as the rail settles.
    const nearest = Math.round(pc);
    return i === nearest ? sizes[i].rest * (1 - smooth(settle)) : sizes[i].rest;
  };
  const thetas: number[] = [];
  for (let i = 0; i < n; i++) thetas.push(angle(i));
  const xs: number[] = new Array(n).fill(0);
  const f = Math.min(n - 1, Math.floor(pc));
  const t = pc - f;
  const pair = (a: number, b: number): number => {
    // From hook a to hook b (the next piece): a's reach towards b, the gap, b's reach towards a.
    // The pictures are never mirrored, so right to left the next piece hangs to the left and the
    // reaches that meet are a's left and b's right (the first RTL screens put a tag off the edge).
    const ea = extents(sizes[a], thetas[a]);
    const eb = extents(sizes[b], thetas[b]);
    return dir > 0 ? ea[1] + shape.gap + eb[0] : ea[0] + shape.gap + eb[1];
  };
  if (f + 1 < n) {
    const D = pair(f, f + 1);
    xs[f] = -t * D;
    xs[f + 1] = xs[f] + D;
  } else {
    xs[f] = 0;
  }
  for (let i = f + 2; i < n; i++) xs[i] = xs[i - 1] + pair(i - 1, i);
  for (let i = f - 1; i >= 0; i--) xs[i] = xs[i + 1] - pair(i, i + 1);
  // Past an end (the rubber band) the whole rail slides on, at the end pair's spacing, and the far
  // bunch takes it up: the rail follows the finger a little instead of stopping dead.
  const over = p - pc;
  if (over !== 0 && n > 1) {
    const D = over > 0 ? pair(n - 2, n - 1) : pair(0, 1);
    for (let i = 0; i < n; i++) xs[i] -= over * D;
  }
  // Stacking by rank: the piece nearest the front on top. A z from the distance itself changed on
  // nearly every frame for every piece, and each change made Chrome repaint and re-layer the rail
  // (LESSONS 46); a rank changes only when two pieces swap order, at the half-way points.
  const order: number[] = [];
  for (let i = 0; i < n; i++) order.push(i);
  order.sort((a, b) => Math.abs(a - pc) - Math.abs(b - pc) || a - b);
  const rank: number[] = new Array(n).fill(0);
  for (let k = 0; k < n; k++) rank[order[k]] = k;
  for (let i = 0; i < n; i++) {
    const e = extents(sizes[i], thetas[i]);
    const [x, bunch] = bunchPlace(shape, shape.centre + dir * xs[i], e[0], e[1]);
    const d = i - pc;
    out.push({ x, y: sagAt(shape, x), theta: thetas[i], z: 1000 - rank[i], bunch, d });
  }
  return out;
}

/**
 * How many points one step of the rail is at position p: the distance between the two hooks the
 * front lies between, at their present angles. A drag moves p by its pixels over this, so the
 * piece under the finger follows it 1:1.
 */
export function stepWidth(sizes: PieceSize[], shape: RailShape, p: number, model: number, settle: number, dir = 1): number {
  'worklet';
  const n = sizes.length;
  if (n < 2) return 1;
  const pc = Math.min(n - 1, Math.max(0, p));
  const a = Math.min(n - 2, Math.floor(pc));
  const angleOf = (i: number): number => {
    if (model === 0) return middleAngle(sizes[i], i - pc);
    return i === Math.round(pc) ? sizes[i].rest * (1 - smooth(settle)) : sizes[i].rest;
  };
  const ea = extents(sizes[a], angleOf(a));
  const eb = extents(sizes[a + 1], angleOf(a + 1));
  return Math.max(1, dir > 0 ? ea[1] + shape.gap + eb[0] : ea[0] + shape.gap + eb[1]);
}
