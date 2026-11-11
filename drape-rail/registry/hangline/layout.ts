// The room's geometry: one camera, one rail, one face-out arm, the wall behind. Pure numbers, no DOM.
//
// Units are CSS pixels of the scene box, with z towards the viewer: z = 0 is the scene's own plane, where
// the front piece hangs at scale 1, so its layout size is its largest on-screen size and it is only ever
// scaled down (queue pieces are further back). The camera is CSS `perspective` with its origin at (ox, oy).
//
// The rail is a straight steel bar running from off-frame at the front left to a wall bracket at the back
// right, `RAIL_ANGLE` from the wall plane. A short face-out arm leaves it towards the viewer; the front piece
// hangs at its end, facing you squarely. Every hook's top is on the rail or the arm by construction.

export const RAIL_ANGLE = 30; // degrees from the wall plane
export const QUEUE_TURN = -70; // a queued piece turned on its hook, its front towards the front left
export const REF_CANVAS = 900; // source px of a typical garment canvas: the size that maps to frontHeight

export type Vec3 = { x: number; y: number; z: number };

export type RoomGeometry = {
  W: number; // the room's own box: where the rail and the pieces are placed
  H: number;
  stageW: number; // the whole stage the wall covers (the panel sits on the same wall)
  stageH: number;
  P: number; // perspective distance
  ox: number;
  oy: number;
  railY: number; // y of the rail's top edge (where hooks sit)
  hookH: number; // drawn hook height at scale 1
  pxPerSource: number; // CSS px per source px of a garment canvas
  frontHeight: number; // drawn height of a typical garment (photo size 1)
  front: Vec3; // where the front piece's hook rests on the arm (the curl's inner top)
  armRoot: Vec3; // where the arm meets the rail
  railStart: Vec3; // front-left end, just past the frame's left edge
  railEnd: Vec3; // the wall bracket
  wallZ: number;
  gap: number; // spacing of queued pieces along the rail
  firstGap: number; // from the arm root to the first queued piece
  light: Vec3; // direction the light travels: right, down, into the wall
  visible: number; // queue pieces drawn before the line fades into depth
};

export function project(g: RoomGeometry, p: Vec3): { x: number; y: number; s: number } {
  const s = g.P / (g.P - p.z);
  return { x: g.ox + (p.x - g.ox) * s, y: g.oy + (p.y - g.oy) * s, s };
}

const rad = (d: number) => (d * Math.PI) / 180;

export function railPoint(g: RoomGeometry, t: number): Vec3 {
  // t along the rail from the arm root, positive towards the back right
  const a = rad(RAIL_ANGLE);
  return { x: g.armRoot.x + t * Math.cos(a), y: g.railY, z: g.armRoot.z - t * Math.sin(a) };
}

export type Mode = "wide" | "stacked" | "phone";

export function modeFor(width: number): Mode {
  if (width >= 1100) return "wide";
  if (width >= 700) return "stacked";
  return "phone";
}

/** The room for a scene box of W x H. `maxVisible` caps the places drawn: an endless rail of few pieces draws
 * two fewer than it has, so the piece that rejoins at the far end is still in the wall's tone (polish). */
export function roomGeometry(W: number, H: number, mode: Mode, stageW = W, stageH = H, maxVisible = Infinity): RoomGeometry {
  const phone = mode === "phone";
  const P = (phone ? 1.7 : 1.55) * H;
  const frontHeight = (phone ? 0.7 : 0.7) * H; // a typical canvas, from the hook point to the hem
  const pxPerSource = frontHeight / REF_CANVAS;
  const hookH = 0.088 * frontHeight;
  const railY = (phone ? 0.075 : 0.085) * H;
  const frontX = (phone ? 0.38 : 0.36) * W;
  const arm = (phone ? 0.5 : 0.56) * H;
  const front = { x: frontX, y: railY, z: 0 };
  const armRoot = { x: frontX, y: railY, z: -arm };
  const g: RoomGeometry = {
    W, H, stageW, stageH, P,
    ox: (phone ? 0.46 : 0.44) * W,
    oy: (phone ? 0.34 : 0.36) * H,
    railY, hookH, pxPerSource, frontHeight, front, armRoot,
    railStart: armRoot, railEnd: armRoot,
    wallZ: 0,
    gap: (phone ? 0.085 : 0.078) * H,
    firstGap: (phone ? 0.2 : 0.17) * H,
    light: { x: 0.3, y: 0.2, z: -1 },
    visible: Math.min(phone ? 6 : 11, maxVisible),
  };
  // the wall bracket, a little past the last visible piece
  const endT = g.firstGap + g.gap * (g.visible + 0.9); // just past the last piece, which takes the wall's tone
  g.railEnd = railPoint(g, endT);
  g.wallZ = g.railEnd.z - 0.05 * H;
  // the front-left end: walk forwards until the rail is past the frame's left edge (or close to the camera)
  let t = 0;
  while (t > -4 * H) {
    const p = railPoint(g, t);
    if (project(g, p).x < -0.05 * W || p.z > 0.5 * P) break;
    t -= 0.01 * H;
  }
  g.railStart = railPoint(g, t);
  return g;
}

/** Where queue piece k (0 = first behind the front) rests on the rail: the curl's inner top. */
export function queueHook(g: RoomGeometry, k: number): Vec3 {
  return railPoint(g, g.firstGap + g.gap * k);
}

/** A point's shadow on the wall, along the light. */
export function onWall(g: RoomGeometry, p: Vec3): Vec3 {
  const t = (g.wallZ - p.z) / g.light.z;
  return { x: p.x + g.light.x * t, y: p.y + g.light.y * t, z: g.wallZ };
}

/** The scale a plane at depth z is drawn at. */
export function scaleAt(g: RoomGeometry, z: number): number {
  return g.P / (g.P - z);
}
