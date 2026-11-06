// Where a piece hangs for any rail position. One number, u = (the piece's index) - (the rail's position),
// says where every piece is; the rail moves by changing the position, never by swapping pieces.
//
//   u >= 1         queued: slot u - 1 on the rail, turned on its hook
//   0.5 <= u < 1   sliding along the rail from the first slot to the arm's root
//   0 <= u < 0.5   out along the face-out arm, turning to face you (u = 0 is the front)
//   -0.25 <= u < 0 back along the arm to its root, turning back
//   -0.5 <= u < -0.25  along the rail to the front left, out of the frame
//   u < -0.5       gone (off the frame at the left)
//
// The incoming piece reaches the arm only after the outgoing one has left it (they are one unit of u apart,
// and the arm is used for u in [-0.25, 0.5)), so two hangers never share the arm. Every hook's curl rests on
// the rail or on the arm for every u, by construction.

import { QUEUE_TURN, railPoint, type RoomGeometry, type Vec3 } from "./layout";

export type Pose = { at: Vec3; turn: number; visible: boolean; onArm: boolean };

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });

/** The rail parameter of the front-left end, where an outgoing piece leaves the frame. */
export function exitT(g: RoomGeometry): number {
  const a = (30 * Math.PI) / 180;
  return (g.railStart.x - g.armRoot.x) / Math.cos(a);
}

/** shift: extra room along the rail in front of this piece (a hovered piece ahead of it parts the line).
 * aside 0..1: while a piece is open, the rest of the rail slides along the rail to the front left, behind the
 * front piece and out through the frame's left edge, as one train, fully opaque (V10). It goes left, not
 * right: the panel takes the right of the room, and nothing may cross it. */
export function pose(g: RoomGeometry, u: number, shift = 0, aside = 0): Pose {
  if (u >= 0.5) {
    let t = u >= 1 ? g.firstGap + g.gap * (u - 1) + shift : g.firstGap * ((u - 0.5) / 0.5) + shift;
    let visible = u <= g.visible + 0.25;
    if (aside > 0) {
      const far = g.firstGap + g.gap * (g.visible + 0.25);
      const end = exitT(g) * 1.08;
      t -= aside * (far - end);
      if (t <= end + 0.5) visible = false;
    }
    return { at: railPoint(g, t), turn: QUEUE_TURN, visible, onArm: false };
  }
  if (u >= 0) {
    const a = u / 0.5; // 1 at the root, 0 at the front
    return { at: lerp3(g.front, g.armRoot, a), turn: QUEUE_TURN * smooth(a), visible: true, onArm: true };
  }
  if (u >= -0.25) {
    const a = -u / 0.25;
    return { at: lerp3(g.front, g.armRoot, a), turn: QUEUE_TURN * smooth(a), visible: true, onArm: true };
  }
  const b = Math.min(1, (-u - 0.25) / 0.25);
  return { at: railPoint(g, exitT(g) * b), turn: QUEUE_TURN, visible: u >= -0.5, onArm: false };
}

/** How far into the depth a piece is: 0 at the front, 1 at the last slot drawn in full (u = visible - 0.6),
 * then on to 2 where it has taken the wall's tone completely (u = visible + 0.4) and is hidden. */
export function depthOf(g: RoomGeometry, u: number): number {
  if (u <= 0.5) return Math.max(0, u) * 0.2;
  const full = g.visible - 0.6;
  if (u <= full) return (u - 0.5) / (full - 0.5);
  return 1 + Math.min(1, (u - full) / 1.0);
}
