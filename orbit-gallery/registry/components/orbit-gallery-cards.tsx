
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Color, Euler, Matrix4, Mesh, PlaneGeometry, Quaternion, Ray, Vector2, Vector3, type PerspectiveCamera, type Texture } from "three";
import type { OrbitStore } from "@/components/orbit-gallery-store";
import { arcOffset, copyTransform, createTransform, layouts, lerpTransform, clamp, damp, easeOutExpo, smoothstep, wrapSigned, FLOOR_Y } from "@/components/orbit-gallery-layouts";
import { parseColor } from "@/components/orbit-gallery-theme";
import type { CardTransform, LayoutName, LayoutParams, OrbitItem, ThemeTokens } from "@/components/orbit-gallery-types";
import { CARD, coverScale, createCardMaterial, createGlowMaterial, GLOW_MARGIN } from "@/components/orbit-gallery-card-material";
import { CardVideo, placeholderTexture, type TextureCache, type TextureEntry } from "@/components/orbit-gallery-textures";

// ── from package/src/Cards/Card.tsx ──────────────────────────────────────────────────────────────────────────────────

/** Scene-wide values the cards, the camera rig, the floor and the effects share; written by the cards each frame. */
export type SceneShared = {
  /** Carousel speed in cards per second, measured from the position (signed, smoothed): drags count too. */
  speed: number;
  /** |speed| mapped to 0..1. */
  speedNorm: number;
  /** World position of the active card (for the key light and the depth of field). */
  activePosition: Vector3;
  /** Accent colour of the active card. */
  activeAccent: Color;
  /** Distance from the camera to the active card. */
  focusDistance: number;
  /** The stage has keyboard focus (focus-visible): draw the focus ring on the active card. */
  focusVisible: boolean;
  /** The card (item and copy) under the pointer, set by the scene's hover test. */
  hoveredKey: string | null;
};

export type CardsConfig = {
  items: OrbitItem[];
  radius: number;
  curvature: number;
  gap: number;
  cardWidth: number;
  cardHeight: number;
  /** Copies per item an endless ring may need (decided once for both filter states). */
  maxCopies: number;
  /** Slots an endless ring needs so its wrap point stays out of view. */
  ringMin: number;
  tokens: ThemeTokens;
  dark: boolean;
  reducedMotion: boolean;
  /** Load every picture right away (otherwise only the cards near the front, the rest after the intro). */
  eager: boolean;
  /** Bloom picks up glows above 1: how bright the active card's rim glow is. */
  glow: number;
  /** The cinematic preset's depth of field: cards away from the active one go out of focus. */
  defocus: boolean;
};

/** Speed (cards per second) at which the speed effects are at full strength. */
const FAST_SPEED = 7;
/** How quickly a card glides to a new place after a filter change (per second). */
const SLOT_LAMBDA = 6.5;
/** How quickly a card folds away or unfolds (per second): about 0.5 s. */
const FOLD_LAMBDA = 9;
/** A layout morph: each card takes this long… */
const MORPH_SECONDS = 0.75;
/** …starting this much later per card away from the front, so the change sweeps outward (about 1 s in all). */
const MORPH_STAGGER = 0.035;
/** Hover tilt toward the pointer, in radians: 6° about x, 8° about y. */
const TILT_X = (6 * Math.PI) / 180;
const TILT_Y = (8 * Math.PI) / 180;
/** Direct neighbours of the hovered card get this share of its tilt. */
const NEIGHBOUR_TILT = 0.25;
const TILT_LAMBDA = 8;
/** The active card: scaled up this much… */
const ACTIVE_SCALE = 0.06;
/** …and lifted this much. */
const ACTIVE_LIFT = 0.05;
/** Brightness of the active card, its direct neighbours and the rest. */
const BRIGHT_ACTIVE = 1;
const BRIGHT_NEIGHBOUR = 0.75;
const BRIGHT_OTHER = 0.55;
/** Share of the dimming the light theme applies (see the brightness levels above). */
const LIGHT_DIM_SHARE = 0.45;
/** In the intro, cards come from this far back… */
const INTRO_DEPTH = 7;
/** …each taking this long… */
const INTRO_CARD_SECONDS = 0.95;
/** …the front one first, then outward by this much per card. */
const INTRO_STAGGER = 0.085;
/** Total intro length (seconds), the brief's 1.6 s. */
export const INTRO_SECONDS = 1.6;
/** Opened, the card sits this far in front of the camera, scaled to cover the viewport. */
const OPEN_DISTANCE = 2;
/** The other cards drift this far back while a card opens, as they fade. */
const OPEN_RECEDE = 0.8;
/** A card's video element is created (and starts buffering) this close to the front. */
const VIDEO_PRELOAD_RANGE = 1.6;
/** Depth of field in the cards (cinematic): mip bias reached two cards from the front, and where it starts. */
const DEFOCUS_MAX = 2.6;
const DEFOCUS_FROM = 0.35;
/** Cards this close to the front load first; the rest wait until the intro has played. */
const EAGER_RANGE = 1.5;

type Runtime = {
  key: string;
  item: number;
  copy: number;
  mesh: Mesh | null;
  glow: Mesh | null;
  material: ReturnType<typeof createCardMaterial>;
  glowMaterial: ReturnType<typeof createGlowMaterial>;
  slot: number;
  initialized: boolean;
  shiftSeen: number;
  presence: number;
  offset: number;
  tiltX: number;
  tiltY: number;
  parallaxX: number;
  parallaxY: number;
  sweepStart: number;
  wasHovered: boolean;
  glowColor: string;
  morphFrom: CardTransform;
  morphing: boolean;
  morphDelay: number;
  brightness: number;
  focus: number;
  videoMix: number;
  video: CardVideo | null;
  poster: TextureEntry | null;
  posterApplied: boolean;
  posterRequested: boolean;
  placeholder: Texture | null;
  placeholderAspect: number;
  visible: boolean;
};

export type CardsHandle = {
  /** The card under a point given in normalized device coordinates, with the point within it (-1..1). */
  pick: (ndcX: number, ndcY: number) => { item: number; key: string; u: number; v: number } | null;
  /** A card's centre in normalized device coordinates. */
  screenOf: (key: string) => { x: number; y: number } | null;
};

const scratch = {
  a: createTransform(),
  b: createTransform(),
  t: createTransform(),
  q: new Quaternion(),
  q2: new Quaternion(),
  e: new Euler(),
  v: new Vector3(),
  v2: new Vector3(),
  s: new Vector3(),
  m: new Matrix4(),
  ray: new Ray(),
  dir: new Vector3(),
  scale: new Vector2(),
};

export function Cards({
  store,
  config,
  cache,
  shared,
  handle,
}: {
  store: OrbitStore;
  config: CardsConfig;
  cache: TextureCache;
  shared: SceneShared;
  handle: { current: CardsHandle | null };
}) {
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const runtimes = useRef(new Map<string, Runtime>());
  const frame = useRef({ lastPosition: NaN, layout: state.layout as LayoutName, morphStart: -1, lazy: false, introStarted: -1 });

  const geometry = useMemo(() => new PlaneGeometry(config.cardWidth, config.cardHeight, CARD.SEGMENTS_X, CARD.SEGMENTS_Y), [config.cardWidth, config.cardHeight]);
  const glowGeometry = useMemo(
    () => new PlaneGeometry(config.cardWidth + GLOW_MARGIN * 2, config.cardHeight + GLOW_MARGIN * 2, 24, 1),
    [config.cardWidth, config.cardHeight],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => glowGeometry.dispose(), [glowGeometry]);

  const keys = useMemo(() => {
    const list: { key: string; item: number; copy: number }[] = [];
    config.items.forEach((item, index) => {
      for (let copy = 0; copy < config.maxCopies; copy++) list.push({ key: `${item.id}:${copy}`, item: index, copy });
    });
    return list;
  }, [config.items, config.maxCopies]);

  // Picking: the scene asks which card is under the pointer. Each card is tested as its flat rectangle in its own
  // space (the bend moves the edges by a few hundredths at most).
  useEffect(() => {
    handle.current = {
      pick(ndcX, ndcY) {
        scratch.ray.origin.setFromMatrixPosition(camera.matrixWorld);
        scratch.ray.direction.set(ndcX, ndcY, 0.5).unproject(camera).sub(scratch.ray.origin).normalize();
        let best: { item: number; key: string; u: number; v: number; distance: number } | null = null;
        for (const rt of runtimes.current.values()) {
          if (!rt.mesh || !rt.visible || rt.presence < 0.5 || rt.material.uniforms.uOpacity.value < 0.3) continue;
          scratch.m.copy(rt.mesh.matrixWorld).invert();
          const origin = scratch.v.copy(scratch.ray.origin).applyMatrix4(scratch.m);
          const direction = scratch.v2.copy(scratch.ray.direction).transformDirection(scratch.m);
          // transformDirection normalizes; a scaled matrix changes length, so recompute t in local units
          const end = scratch.dir.copy(scratch.ray.origin).add(scratch.ray.direction).applyMatrix4(scratch.m);
          direction.copy(end).sub(origin);
          if (Math.abs(direction.z) < 1e-6) continue;
          const t = -origin.z / direction.z;
          if (t <= 0) continue;
          const x = origin.x + direction.x * t;
          const y = origin.y + direction.y * t;
          if (Math.abs(x) > config.cardWidth / 2 || Math.abs(y) > config.cardHeight / 2) continue;
          if (!best || t < best.distance) {
            best = { item: rt.item, key: rt.key, u: (x / config.cardWidth) * 2, v: (y / config.cardHeight) * 2, distance: t };
          }
        }
        return best ? { item: best.item, key: best.key, u: best.u, v: best.v } : null;
      },
      screenOf(key) {
        const rt = runtimes.current.get(key);
        if (!rt?.mesh) return null;
        const p = scratch.v.setFromMatrixPosition(rt.mesh.matrixWorld).project(camera);
        return { x: p.x, y: p.y };
      },
    };
    return () => {
      handle.current = null;
    };
  }, [camera, config.cardWidth, config.cardHeight, handle]);

  useFrame((three, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const m = store.motion;
    const s = store.getState();
    const f = frame.current;
    const clock = three.clock.elapsedTime;

    // Speed from the position itself, so drags (which set the position directly) drive the effects too.
    if (Number.isNaN(f.lastPosition)) f.lastPosition = m.position;
    const instant = dt > 0 ? (m.position - f.lastPosition) / dt : 0;
    f.lastPosition = m.position;
    shared.speed = damp(shared.speed, clamp(instant, -30, 30), 10, dt);
    shared.speedNorm = config.reducedMotion ? 0 : clamp(Math.abs(shared.speed) / FAST_SPEED, 0, 1);

    if (s.layout !== f.layout) {
      // Morph from wherever each card is now, so a change mid-morph never jumps.
      for (const rt of runtimes.current.values()) {
        rt.morphing = rt.visible;
        rt.morphDelay = Math.min(Math.abs(rt.offset), 10) * MORPH_STAGGER;
      }
      f.morphStart = clock;
      f.layout = s.layout;
    }
    if (!f.lazy && (m.intro >= 1 || config.eager)) f.lazy = true;

    const visibleSlot = new Map<number, number>();
    s.visible.forEach((item, slot) => visibleSlot.set(item, slot));
    const count = s.visible.length;
    const endless = store.isEndless();
    const copies = endless ? Math.min(config.maxCopies, Math.max(1, Math.ceil(config.ringMin / Math.max(1, count)))) : 1;
    const ring = count * copies;
    const layoutFn = layouts[s.layout];
    const view = viewSize(camera, size.width / Math.max(1, size.height));
    const band = viewBand(camera);
    const params: LayoutParams = {
      position: m.position,
      infinite: endless,
      ring,
      radius: config.radius,
      gap: config.gap,
      cardWidth: config.cardWidth,
      cardHeight: config.cardHeight,
      viewWidth: view.width,
      viewHeight: view.height,
      viewTop: band.top,
      viewBottom: band.bottom,
      floorY: FLOOR_Y,
    };

    // Where the open card goes: in front of the camera, flat, covering the viewport.
    const openPose = openTransform(camera, size.width / Math.max(1, size.height), config);
    const open = m.open;
    const selected = s.selected;
    const hoveredKey = s.hovered >= 0 && !s.dragging && s.mode === "browse" ? shared.hoveredKey : null;
    const hoveredRuntime = hoveredKey ? runtimes.current.get(hoveredKey) : undefined;
    const hoveredSlot = hoveredRuntime ? hoveredRuntime.offset : Number.NaN;
    const introClock = m.intro * INTRO_SECONDS;

    for (const rt of runtimes.current.values()) {
      if (!rt.mesh || !rt.glow) continue;
      const vi = visibleSlot.get(rt.item);
      const present = vi !== undefined && rt.copy < copies;
      const target = present ? vi + rt.copy * count : rt.slot;

      // Follow position remaps (filter changes) so nothing jumps, then glide to the new slot.
      if (rt.shiftSeen !== m.slotShift) {
        rt.slot += m.slotShift - rt.shiftSeen;
        rt.shiftSeen = m.slotShift;
      }
      if (!rt.initialized || (present && rt.presence < 0.02)) {
        rt.slot = target;
        rt.initialized = true;
      } else if (present) {
        const diff = endless ? wrapSigned(target - rt.slot, ring) : target - rt.slot;
        rt.slot += diff * (1 - Math.exp(-SLOT_LAMBDA * dt));
      }
      rt.presence = damp(rt.presence, present ? 1 : 0, FOLD_LAMBDA, dt);
      if (config.reducedMotion) rt.presence = present ? 1 : 0;
      if (rt.presence < 0.002 && !present) {
        rt.visible = rt.mesh.visible = false;
        continue;
      }

      const offset = s.layout === "arc" ? arcOffset(rt.slot, ring, params) : rt.slot - m.position;
      rt.offset = offset;

      // Layout: the live target, morphed from the pose the card had when the layout changed.
      const live = layoutAt(layoutFn, rt.slot, s.layout === "arc" ? ring : count, params, scratch.a);
      let pose = live;
      if (rt.morphing) {
        const t = clamp((clock - f.morphStart - rt.morphDelay) / MORPH_SECONDS, 0, 1);
        const eased = t * t * (3 - 2 * t);
        pose = lerpTransform(rt.morphFrom, live, config.reducedMotion ? 1 : eased, scratch.b);
        if (t >= 1) rt.morphing = false;
      } else {
        // Remember the latest pose: the next layout change morphs from here.
        copyTransform(live, rt.morphFrom);
      }
      const tr = copyTransform(pose, scratch.t);

      // Emphasis on the active card: a little bigger, a little higher.
      const activeness = clamp(1 - Math.abs(offset), 0, 1);
      const emphasis = activeness * activeness * (3 - 2 * activeness);
      tr.scale[0] *= 1 + ACTIVE_SCALE * emphasis;
      tr.scale[1] *= 1 + ACTIVE_SCALE * emphasis;
      tr.position[1] += ACTIVE_LIFT * emphasis;

      // Intro: from deep in the fog, the front card first.
      let intro = 1;
      if (m.intro < 1 && !config.reducedMotion) {
        intro = easeOutExpo(clamp((introClock - 0.08 - Math.abs(offset) * INTRO_STAGGER) / INTRO_CARD_SECONDS, 0, 1));
        tr.position[2] -= (1 - intro) * INTRO_DEPTH;
        tr.position[1] -= (1 - intro) * 0.35;
        const k = 0.82 + 0.18 * intro;
        tr.scale[0] *= k;
        tr.scale[1] *= k;
      }

      // Hover: tilt toward the pointer, a quarter of it for the direct neighbours.
      const isHovered = rt.key === hoveredKey;
      let tiltShare = 0;
      if (isHovered) tiltShare = 1;
      else if (hoveredKey && Math.abs(Math.abs(offset - hoveredSlot) - 1) < 0.35) tiltShare = NEIGHBOUR_TILT;
      const reduce = config.reducedMotion ? 0 : 1;
      rt.tiltX = damp(rt.tiltX, -m.hoverV * TILT_X * tiltShare * reduce, TILT_LAMBDA, dt);
      rt.tiltY = damp(rt.tiltY, m.hoverU * TILT_Y * tiltShare * reduce, TILT_LAMBDA, dt);
      rt.parallaxX = damp(rt.parallaxX, isHovered ? -m.hoverU * CARD.PARALLAX * reduce : 0, TILT_LAMBDA, dt);
      rt.parallaxY = damp(rt.parallaxY, isHovered ? -m.hoverV * CARD.PARALLAX * reduce : 0, TILT_LAMBDA, dt);
      if (isHovered && !rt.wasHovered) rt.sweepStart = clock;
      rt.wasHovered = isHovered;

      // Compose: layout rotation, then the tilt in the card's own frame.
      scratch.e.set(tr.rotation[0], tr.rotation[1], tr.rotation[2]);
      scratch.q.setFromEuler(scratch.e);
      scratch.e.set(rt.tiltX, rt.tiltY, 0);
      scratch.q2.setFromEuler(scratch.e);
      scratch.q.multiply(scratch.q2);

      // Fold (filter): scaleX → 0 while turning 90° about y.
      const fold = rt.presence * rt.presence * (3 - 2 * rt.presence);
      if (fold < 0.999) {
        scratch.e.set(0, (1 - fold) * (Math.PI / 2) * (offset >= 0 ? 1 : -1), 0);
        scratch.q2.setFromEuler(scratch.e);
        scratch.q.multiply(scratch.q2);
      }

      // The copy at the front is the one that opens (on a ring with repeats, that need not be copy 0).
      const isSelected = rt.item === selected && Math.abs(offset) < 0.6;
      const mesh = rt.mesh;
      mesh.position.set(tr.position[0], tr.position[1], tr.position[2]);
      mesh.quaternion.copy(scratch.q);
      mesh.scale.set(tr.scale[0] * Math.max(fold, 0.0001), tr.scale[1], tr.scale[2]);
      let opacity = tr.opacity * intro;
      let bend = (config.curvature / config.radius) * tr.bend;
      let radius = CARD.CORNER * config.cardHeight;

      if (open > 0) {
        if (isSelected) {
          // The shared-element transition: fly to the camera, un-bend, square the corners, fill the viewport.
          mesh.position.lerp(openPose.position, open);
          mesh.quaternion.slerp(openPose.quaternion, open);
          mesh.scale.lerp(openPose.scale, open);
          bend *= 1 - open;
          radius *= 1 - open;
        } else {
          opacity *= 1 - smoothstep(0, 0.6, open);
          mesh.position.z -= OPEN_RECEDE * open;
        }
      }

      rt.visible = opacity > 0.002;
      mesh.visible = rt.visible;
      if (!rt.visible) continue;

      // Brightness: by distance from the front on the arc; the active card stays full in other layouts.
      let bright: number;
      if (s.layout === "arc") {
        const d = Math.abs(offset);
        bright = BRIGHT_ACTIVE - (BRIGHT_ACTIVE - BRIGHT_NEIGHBOUR) * smoothstep(0, 1, d) - (BRIGHT_NEIGHBOUR - BRIGHT_OTHER) * smoothstep(1, 2, d);
      } else {
        bright = BRIGHT_ACTIVE - (BRIGHT_ACTIVE - 0.72) * smoothstep(0, 0.6, Math.abs(offset));
      }
      // On paper, dimming means fading toward the paper: half as much keeps the pictures from looking washed out.
      if (!config.dark) bright = 1 - (1 - bright) * LIGHT_DIM_SHARE;
      if (isSelected) bright = bright + (1 - bright) * open;
      rt.brightness = bright;

      // Picture: placeholder until the poster arrives, then a crossfade to the video while active.
      const u = rt.material.uniforms;
      const item = config.items[rt.item]!;
      if (!rt.posterRequested && (f.lazy || Math.abs(offset) <= EAGER_RANGE)) {
        rt.posterRequested = true;
        rt.poster = cache.request(item.image, Math.abs(offset));
      } else if (rt.poster && rt.poster.status === "queued") {
        cache.prioritize(item.image, Math.abs(offset));
      }
      if (rt.poster && rt.poster.status === "ready" && rt.poster.texture && !rt.posterApplied) {
        rt.posterApplied = true;
        u.uMap2.value = rt.poster.texture;
        u.uMap2Video.value = 0;
        coverScale(rt.poster.aspect, config.cardWidth / config.cardHeight, u.uMap2Scale.value);
        rt.videoMix = 0;
        u.uMix.value = 0.0001;
      }
      if (rt.posterApplied && rt.poster?.texture) {
        // Blur-up: placeholder (uMap) → poster (uMap2); once complete, the poster becomes the base for the video.
        if (u.uMap.value !== rt.poster.texture) {
          u.uMix.value = config.reducedMotion ? 1 : Math.min(1, u.uMix.value + dt / 0.6);
          if (u.uMix.value >= 1) {
            u.uMap.value = rt.poster.texture;
            u.uMapScale.value.copy(u.uMap2Scale.value);
            u.uMix.value = 0;
          }
        } else if (item.video) {
          const wantVideo = activeness > 0.5 && rt.presence > 0.9 && m.intro >= 1;
          // Made a card early (it starts buffering), so the swap is quick once the card arrives at the front.
          const nearFront = Math.abs(offset) < VIDEO_PRELOAD_RANGE && m.intro >= 1;
          if ((wantVideo || nearFront) && !rt.video && typeof document !== "undefined") rt.video = new CardVideo(item.video);
          if (rt.video) {
            if (wantVideo) rt.video.play();
            const ready = rt.video.ready && wantVideo;
            rt.videoMix = config.reducedMotion ? (ready ? 1 : 0) : damp(rt.videoMix, ready ? 1 : 0, 6, dt);
            if (rt.videoMix > 0.001) {
              u.uMap2.value = rt.video.texture;
              u.uMap2Video.value = 1;
              coverScale(rt.video.aspect, config.cardWidth / config.cardHeight, u.uMap2Scale.value);
            }
            u.uMix.value = rt.videoMix;
            if (!wantVideo && rt.videoMix < 0.01) rt.video.pause();
          }
        }
      } else if (rt.placeholder && u.uMap.value !== rt.placeholder) {
        u.uMap.value = rt.placeholder;
        coverScale(rt.placeholderAspect || config.cardWidth / config.cardHeight, config.cardWidth / config.cardHeight, u.uMapScale.value);
      }

      u.uOpacity.value = opacity;
      u.uBrightness.value = rt.brightness;
      u.uBend.value = bend;
      u.uRadius.value = radius;
      u.uParallax.value.set(rt.parallaxX, rt.parallaxY);
      const sign = Math.sign(shared.speed);
      u.uSplit.value = isSelected && open > 0 ? 0 : sign * shared.speedNorm * CARD.SPLIT_MAX;
      u.uWind.value = shared.speedNorm * CARD.WIND_MAX * (1 - open);
      u.uWindPhase.value = clock * 7 * (sign || 1);
      const sweepT = (clock - rt.sweepStart) / CARD.SWEEP_SECONDS;
      u.uSweep.value = easeOutExpo(clamp(sweepT, 0, 1));
      u.uSweepStrength.value = sweepT >= 0 && sweepT < 1 && !config.reducedMotion ? CARD.SWEEP_STRENGTH * (1 - sweepT * 0.4) : 0;
      rt.focus = damp(rt.focus, shared.focusVisible && activeness > 0.5 && s.mode === "browse" ? 1 : 0, 12, dt);
      u.uFocus.value = rt.focus;
      u.uDefocus.value = config.defocus && !isSelected ? DEFOCUS_MAX * smoothstep(DEFOCUS_FROM, 1.8, Math.abs(offset)) : 0;

      // Rim glow of the active card, in its accent colour.
      const glowU = rt.glowMaterial.uniforms;
      const accent = item.accent ?? rt.poster?.accent ?? config.tokens.accent;
      if (accent !== rt.glowColor) {
        glowU.uColor.value.set(accent);
        rt.glowColor = accent;
      }
      glowU.uBend.value = bend;
      glowU.uRadius.value = radius;
      const glowStrength = emphasis * intro * (1 - open) * fold * config.glow;
      glowU.uIntensity.value = glowStrength;
      rt.glow.visible = glowStrength > 0.002;

      if (activeness > 0.5) {
        shared.activePosition.copy(mesh.position);
        shared.activeAccent.copy(glowU.uColor.value);
        shared.focusDistance = camera.position.distanceTo(mesh.position);
      }
    }

    // Pixels between two neighbouring cards at the front: the drag distance that moves one card.
    const ppc = pixelsPerCard(camera, size, layoutFn, params, s.layout === "arc" ? ring : count, m.position);
    if (ppc) store.setPixelsPerCard(ppc);
  });

  return (
    <group>
      {keys.map(({ key, item, copy }) => (
        <CardMesh
          key={key}
          id={key}
          item={item}
          copy={copy}
          data={config.items[item]!}
          geometry={geometry}
          glowGeometry={glowGeometry}
          runtimes={runtimes.current}
          config={config}
          cache={cache}
        />
      ))}
    </group>
  );
}

/** A layout evaluated at a fractional slot: grid cells are discrete, so blend the two cells either side. */
function layoutAt(fn: (typeof layouts)[LayoutName], slot: number, n: number, params: LayoutParams, out: CardTransform) {
  if (fn === layouts.arc || fn === layouts.stack) return fn(slot, n, params, out);
  const lo = Math.floor(slot);
  const t = slot - lo;
  if (t < 1e-4) return fn(lo, n, params, out);
  const a = fn(lo, n, params, createTransform());
  const b = fn(lo + 1, n, params, createTransform());
  return lerpTransform(a, b, t, out);
}

/** World size of the view at the stage plane (z = 0). */
function viewSize(camera: PerspectiveCamera, aspect: number) {
  const distance = Math.max(0.1, camera.position.z);
  const height = 2 * distance * Math.tan((camera.fov * Math.PI) / 360);
  return { width: height * aspect, height };
}

const bandScratch = { origin: new Vector3(), dir: new Vector3() };

/** Highest and lowest visible y where the view meets the stage plane (z = 0). */
function viewBand(camera: PerspectiveCamera) {
  const at = (ndcY: number) => {
    bandScratch.origin.setFromMatrixPosition(camera.matrixWorld);
    bandScratch.dir.set(0, ndcY, 0.5).unproject(camera).sub(bandScratch.origin);
    const t = -bandScratch.origin.z / (bandScratch.dir.z || -1e-6);
    return bandScratch.origin.y + bandScratch.dir.y * t;
  };
  return { top: at(1), bottom: at(-1) };
}

const openPoseScratch = { position: new Vector3(), quaternion: new Quaternion(), scale: new Vector3(), forward: new Vector3() };

function openTransform(camera: PerspectiveCamera, aspect: number, config: CardsConfig) {
  const pose = openPoseScratch;
  camera.getWorldDirection(pose.forward);
  pose.position.copy(camera.position).addScaledVector(pose.forward, OPEN_DISTANCE);
  pose.quaternion.copy(camera.quaternion);
  const height = 2 * OPEN_DISTANCE * Math.tan((camera.fov * Math.PI) / 360);
  const width = height * aspect;
  // Cover the viewport (a hair over, so no edge ever shows).
  const s = Math.max(width / config.cardWidth, height / config.cardHeight) * 1.004;
  pose.scale.set(s, s, 1);
  return pose;
}

const ppcScratch = { a: new Vector3(), b: new Vector3(), ta: createTransform(), tb: createTransform() };

function pixelsPerCard(
  camera: PerspectiveCamera,
  size: { width: number; height: number },
  fn: (typeof layouts)[LayoutName],
  params: LayoutParams,
  n: number,
  position: number,
) {
  const base = Math.round(position);
  const a = fn(base, n, { ...params, position: base }, ppcScratch.ta);
  const b = fn(base + 1, n, { ...params, position: base }, ppcScratch.tb);
  ppcScratch.a.set(a.position[0], a.position[1], a.position[2]).project(camera);
  ppcScratch.b.set(b.position[0], b.position[1], b.position[2]).project(camera);
  const dx = ((ppcScratch.b.x - ppcScratch.a.x) / 2) * size.width;
  const dy = ((ppcScratch.b.y - ppcScratch.a.y) / 2) * size.height;
  const px = Math.hypot(dx, dy);
  return px > 20 ? px : 0;
}

function CardMesh({
  id,
  item,
  copy,
  data,
  geometry,
  glowGeometry,
  runtimes,
  config,
  cache,
}: {
  id: string;
  item: number;
  copy: number;
  data: OrbitItem;
  geometry: PlaneGeometry;
  glowGeometry: PlaneGeometry;
  runtimes: Map<string, Runtime>;
  config: CardsConfig;
  cache: TextureCache;
}) {
  const runtime = useMemo<Runtime>(
    () => ({
      key: id,
      item,
      copy,
      mesh: null,
      glow: null,
      material: createCardMaterial(),
      glowMaterial: createGlowMaterial(),
      slot: 0,
      initialized: false,
      shiftSeen: 0,
      presence: 0,
      offset: 0,
      tiltX: 0,
      tiltY: 0,
      parallaxX: 0,
      parallaxY: 0,
      sweepStart: -10,
      wasHovered: false,
      glowColor: "",
      morphFrom: createTransform(),
      morphing: false,
      morphDelay: 0,
      brightness: 1,
      focus: 0,
      videoMix: 0,
      video: null,
      poster: null,
      posterApplied: false,
      posterRequested: false,
      placeholder: null,
      placeholderAspect: 0,
      visible: false,
    }),
    // A card's GPU resources live as long as the card itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );

  // Theme-dependent uniforms.
  useEffect(() => {
    const u = runtime.material.uniforms;
    const border = parseColor(config.tokens.cardBorder);
    u.uBorderColor.value.setRGB(border.r, border.g, border.b, "srgb");
    u.uBorderAlpha.value = border.a;
    u.uDim.value.set(config.dark ? "#000000" : config.tokens.background);
    u.uFocusColor.value.set(config.tokens.foreground);
    u.uSize.value.set(config.cardWidth, config.cardHeight);
    const g = runtime.glowMaterial.uniforms;
    g.uCard.value.set(config.cardWidth, config.cardHeight);
    g.uSize.value.set(config.cardWidth + GLOW_MARGIN * 2, config.cardHeight + GLOW_MARGIN * 2);
  }, [runtime, config.tokens, config.dark, config.cardWidth, config.cardHeight]);

  // Placeholder for the blur-up, then the poster through the shared cache (released on unmount).
  useEffect(() => {
    let cancelled = false;
    cache.retain(data.image);
    placeholderTexture(data.placeholder, data.accent ?? config.tokens.muted).then(({ texture, aspect }) => {
      if (cancelled) {
        texture.dispose();
        return;
      }
      runtime.placeholder = texture;
      runtime.placeholderAspect = aspect;
    });
    return () => {
      cancelled = true;
      cache.release(data.image);
      runtime.placeholder?.dispose();
      runtime.placeholder = null;
      runtime.poster = null;
      runtime.posterApplied = runtime.posterRequested = false;
      runtime.material.uniforms.uMap.value = null;
      runtime.material.uniforms.uMap2.value = null;
    };
    // config.tokens.muted only matters before the first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, data.image, data.placeholder, data.accent, runtime]);

  useEffect(() => {
    runtimes.set(id, runtime);
    return () => {
      runtimes.delete(id);
    };
  }, [id, runtime, runtimes]);

  useEffect(
    () => () => {
      runtime.video?.dispose();
      runtime.video = null;
      runtime.material.dispose();
      runtime.glowMaterial.dispose();
    },
    [runtime],
  );

  return (
    <mesh
      ref={(mesh) => {
        runtime.mesh = mesh;
      }}
      geometry={geometry}
      material={runtime.material}
      frustumCulled={false}
    >
      <mesh
        ref={(mesh) => {
          runtime.glow = mesh;
        }}
        geometry={glowGeometry}
        material={runtime.glowMaterial}
        position={[0, 0, -0.02]}
        renderOrder={-1}
        frustumCulled={false}
      />
    </mesh>
  );
}
