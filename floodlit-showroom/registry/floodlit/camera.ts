// One camera for the whole room. Every shelf's view comes from this one pose, which is what makes it one place.
import type { Slot, WallLayout } from "./layout";
import { SHOE_Z } from "./layout";

export type Pose = {
  x: number;
  y: number;
  z: number;
  /** Radians. Kept small: a photograph is a flat card. */
  pitch: number;
  yaw: number;
  /** Lens shift in clip units: moves the picture without turning the camera, so the shoe stays head-on. */
  shiftX: number;
  shiftY: number;
};

export function focalLength(width: number): number {
  return Math.min(1700, Math.max(900, width * 0.9));
}

export function restPose(layout: WallLayout, width: number, height: number): Pose {
  const f = focalLength(width);
  // A short window steps back: the layout never changes by height.
  const stepBack = Math.max(1, layout.contentHeight / height);
  // The camera's eye sits level with the middle of the shelves, so the rows above it are seen from below
  // and the rows below it from above. A lens shift keeps the page itself where it belongs.
  const first = layout.slots[0]?.slab.y ?? 0;
  const last = layout.slots[layout.slots.length - 1]?.slab.y ?? 0;
  const eye = (first + last) / 2;
  const pageCentre = layout.contentHeight / 2;
  const shiftY = -((eye - pageCentre) / stepBack / height) * 2;
  return { x: width / 2, y: eye, z: f * stepBack, pitch: 0, yaw: 0, shiftX: 0, shiftY };
}

/** The share of the view the panel keeps for itself, on the side the shoe is not. */
export const PANEL_SHARE = 0.34;

export type FocusFrame = {
  pose: Pose;
  /** Screen x (0..1) where the panel's calm zone begins. */
  panelLeft: number;
  /** Screen shares where a neighbour on the panel's side starts to fade and where it is gone. */
  panelFade: [number, number];
};

/**
 * Framing from the shoe's real size, not a fixed zoom. Large enough to fill the view, never cut off,
 * somewhat left of centre with room for the panel. The camera stays directly in front of the shoe and a
 * lens shift moves it left, so the shoe is seen head-on, whatever the window's shape.
 */
export function focusFrame(slot: Slot, width: number, height: number, rtl = false): FocusFrame {
  const f = focalLength(width);
  const { card } = slot;
  const panel = Math.min(Math.max(340, width * PANEL_SHARE), width * 0.5);
  const roomW = width - panel;
  const visibleH = card.h * 0.9;
  // Not so large that the neighbours leave: you never leave the room.
  const scale = Math.min((roomW * 0.8) / card.w, (height * 0.78) / visibleH);
  const z = SHOE_Z + f / scale;
  const centreX = card.x + card.w / 2;
  const baseY = slot.slab.y;
  const shoeH = visibleH * scale;
  // Baseline a little below the middle: the slab and the wall under it stay in view.
  const screenY = height * 0.5 + shoeH * 0.46;
  const screenX = (rtl ? panel + roomW / 2 : roomW / 2) + (rtl ? 1 : -1) * Math.max(0, roomW * 0.02);
  // The camera's height stays just above the shoe's middle, so its angle to the shoe is near zero.
  const y = baseY - shoeH * 0.46 / scale - 6;
  const shiftX = (screenX / width) * 2 - 1;
  const screenYofCamera = screenY - (baseY - y) * scale;
  const shiftY = -((screenYofCamera / height) * 2 - 1);
  return {
    pose: { x: centreX, y, z, pitch: 0, yaw: 0, shiftX, shiftY },
    panelLeft: rtl ? panel / width : roomW / width,
    // Right after this shoe's own slab: a neighbour half faded further out reads as a smudge, not a shoe.
    panelFade: [(screenX + (card.w / 2) * scale) / width + 0.012, (screenX + (card.w / 2) * scale) / width + 0.05],
  };
}

export type Mat4 = Float32Array;

export function viewProjection(pose: Pose, width: number, height: number, jitterX = 0, jitterY = 0): Mat4 {
  const f = focalLength(width);
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  // Rotation: yaw about y, then pitch about x. Columns of the view rotation.
  const r00 = cy, r01 = 0, r02 = sy;
  const r10 = sp * sy, r11 = cp, r12 = -sp * cy;
  const r20 = -cp * sy, r21 = sp, r22 = cp * cy;
  const tx = -(r00 * pose.x + r01 * pose.y + r02 * pose.z);
  const ty = -(r10 * pose.x + r11 * pose.y + r12 * pose.z);
  const tz = -(r20 * pose.x + r21 * pose.y + r22 * pose.z);
  const fx = (2 * f) / width;
  const fy = (2 * f) / height;
  const sx = pose.shiftX + jitterX;
  const syy = pose.shiftY + jitterY;
  // clip.x = fx * vx + sx * (-vz); clip.y = -fy * vy + sy * (-vz); clip.w = -vz. World y points down.
  const m = new Float32Array(16);
  m[0] = fx * r00 - sx * r20;
  m[4] = fx * r01 - sx * r21;
  m[8] = fx * r02 - sx * r22;
  m[12] = fx * tx - sx * tz;
  m[1] = -fy * r10 - syy * r20;
  m[5] = -fy * r11 - syy * r21;
  m[9] = -fy * r12 - syy * r22;
  m[13] = -fy * ty - syy * tz;
  m[2] = 0;
  m[6] = 0;
  m[10] = 0;
  m[14] = 0;
  m[3] = -r20;
  m[7] = -r21;
  m[11] = -r22;
  m[15] = -tz;
  return m;
}
