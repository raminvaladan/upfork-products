
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import type { PerspectiveCamera } from "three";
import type { SceneShared } from "@/components/orbit-gallery-cards";
import type { OrbitStore } from "@/components/orbit-gallery-store";
import { damp } from "@/components/orbit-gallery-layouts";

// ── from package/src/Rig/CameraRig.tsx ───────────────────────────────────────────────────────────────────────────────

/** Field of view (degrees), the brief's 35. */
export const FOV = 35;
/** A fast drag widens the view to this many degrees (a subtle dolly-out), easing back on release. */
const FOV_FAST = 38;
/** Distance from the camera to the active card on a landscape screen: the card fills about a third of the width. */
const BASE_DISTANCE = 5.2;
/** On portrait screens the camera backs off until the active card takes this share of the width. */
const PORTRAIT_SHARE = 0.76;
/** The camera sits this far above the cards' centre line… */
const HEIGHT = 0.42;
/** …looking at a point this far below it, so the floor shows and the arc sits in the upper half, clear of the title. */
const LOOK_Y = -0.12;
/** Pointer parallax: up to this much camera movement (world units)… */
const PARALLAX_MOVE = 0.08;
/** …and this much turn (radians, 1.5°). */
const PARALLAX_TURN = (1.5 * Math.PI) / 180;
const PARALLAX_LAMBDA = 3.2;
/** After this long without input (seconds), the camera starts to breathe… */
const IDLE_AFTER = 3;
/** …a slow sway with this period (seconds)… */
const BREATH_PERIOD = 9;
/** …of this size (world units). */
const BREATH_X = 0.05;
const BREATH_Y = 0.025;
/** Opening a card moves the camera this share of the way toward the arc. */
const DOLLY = 0.22;

/**
 * Frames the stage for any aspect ratio and keeps it alive: pointer parallax, an idle sway, a slight widening of
 * the view on fast drags, and a dolly toward the arc while a card opens. Reads the store; never writes to it.
 */
export function CameraRig({ store, shared, cardWidth, reducedMotion }: { store: OrbitStore; shared: SceneShared; cardWidth: number; reducedMotion: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const rig = useRef({ x: 0, y: 0, breath: 0, fov: FOV });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const m = store.motion;
    const r = rig.current;
    const aspect = size.width / Math.max(1, size.height);
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    const distance = Math.max(BASE_DISTANCE, cardWidth / (PORTRAIT_SHARE * 2 * tanHalf * aspect));

    const follow = m.pointerInside && !reducedMotion ? 1 - m.open : 0;
    r.x = damp(r.x, m.pointerX * follow, PARALLAX_LAMBDA, dt);
    r.y = damp(r.y, m.pointerY * follow, PARALLAX_LAMBDA, dt);
    const idle = !reducedMotion && m.clock - m.lastInput > IDLE_AFTER && m.open === 0;
    r.breath = damp(r.breath, idle ? 1 : 0, 0.8, dt);
    const phase = (m.clock / BREATH_PERIOD) * Math.PI * 2;
    const bx = Math.sin(phase) * BREATH_X * r.breath;
    const by = Math.sin(phase * 2 + 1) * BREATH_Y * r.breath;
    r.fov = damp(r.fov, reducedMotion ? FOV : FOV + (FOV_FAST - FOV) * shared.speedNorm, 4, dt);

    const z = distance * (1 - DOLLY * m.open);
    camera.position.set(r.x * PARALLAX_MOVE + bx, HEIGHT + r.y * PARALLAX_MOVE * 0.6 + by, z);
    const turnX = Math.tan(r.x * PARALLAX_TURN) * distance;
    const turnY = Math.tan(r.y * PARALLAX_TURN) * distance * 0.6;
    camera.lookAt(turnX + bx * 0.5, LOOK_Y * (1 - m.open) + turnY, 0);
    if (Math.abs(camera.fov - r.fov) > 1e-4) {
      camera.fov = r.fov;
      camera.updateProjectionMatrix();
    }
  }, -1);

  return null;
}
