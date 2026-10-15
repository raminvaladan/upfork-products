import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  LineSegments,
  OneFactor,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  ZeroFactor,
  type IUniform,
} from "three";
import type { TerrainPalette } from "./palettes";
import { dotFrag, dotVert, headFrag, headVert, sprayFrag, sprayVert, stemFrag, stemVert } from "./shaders";

/** Where the CSS light behind the peak goes: centre as fractions of the box, size as a fraction of its width. */
export type TerrainGlow = { x: number; y: number; size: number };

export type TerrainOptions = {
  palette: TerrainPalette;
  /** Draw one still frame instead of animating. */
  reduced: boolean;
  onGlow?: (glow: TerrainGlow) => void;
};

export type TerrainApi = {
  /** Start the intro (the field rises, then the pins start firing). */
  setPlay(play: boolean): void;
  /** Pause rendering while the hero is off screen. */
  setActive(active: boolean): void;
  /** Pointer in normalized device coordinates of the box; `inside` false lets the ripple die down. */
  setPointer(x: number, y: number, inside: boolean): void;
  /** Scroll progress through the hero (0..1): the camera glides in a little. */
  setScroll(progress: number): void;
  dispose(): void;
};

type Layout = {
  key: string;
  fov: number;
  cam: Vector3;
  look: Vector3;
  peak: Vector2;
  peakAmp: number;
  spacing: number;
  rowGap: number;
  size: number;
  pins: number;
  spray: number;
  pinScale: number;
  glowSize: number;
  /** Where the text is, in normalized device coordinates (x0, y0, x1, y1): pins and sparks fade out there. */
  quiet: [number, number, number, number];
};

const Z_NEAR = 5;
const Z_FAR = -22;

function layoutFor(width: number, height: number): Layout {
  const aspect = width / Math.max(height, 1);
  if (aspect >= 1.15) {
    return {
      key: "wide",
      fov: 36,
      cam: new Vector3(0, 2.6, 12),
      look: new Vector3(1.4, 1.5, -4),
      peak: new Vector2(3.9, -4.6),
      peakAmp: 2.9,
      spacing: 0.055,
      rowGap: 0.3,
      size: 0.032,
      pins: 38,
      spray: 520,
      pinScale: 1,
      glowSize: 0.62,
      quiet: [-1.2, -1.2, -0.14, 1.2],
    };
  }
  if (width >= 700) {
    // tablets in portrait: the text takes the top half, the field rises under it
    return {
      key: "tall",
      fov: 46,
      cam: new Vector3(0, 3.6, 14.5),
      look: new Vector3(0.3, 5.1, -4),
      peak: new Vector2(0.9, -4.2),
      peakAmp: 3.0,
      spacing: 0.065,
      rowGap: 0.32,
      size: 0.036,
      pins: 30,
      spray: 380,
      pinScale: 0.8,
      glowSize: 1.1,
      quiet: [-1.2, -0.08, 1.2, 1.2],
    };
  }
  // phones: the field sits below the logo row
  return {
    key: "phone",
    fov: 52,
    cam: new Vector3(0, 3.6, 14.5),
    look: new Vector3(0.3, 6.6, -4),
    peak: new Vector2(0.6, -4.2),
    peakAmp: 2.6,
    spacing: 0.075,
    rowGap: 0.36,
    size: 0.042,
    pins: 22,
    spray: 260,
    pinScale: 0.7,
    glowSize: 1.3,
    quiet: [-1.2, -0.36, 1.2, 1.2],
  };
}

/** Small seeded PRNG, so the field looks the same on every load. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgb(hex: string): Vector3 {
  const v = parseInt(hex.replace("#", ""), 16);
  return new Vector3(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/** Rows of dots across the field, each a little wider than the view at its depth. */
function buildDots(l: Layout, aspect: number) {
  const rand = mulberry32(7);
  const tanHalf = Math.tan((l.fov * Math.PI) / 360);
  const lookDepth = l.cam.z - l.look.z;
  const pos: number[] = [];
  const meta: number[] = [];
  for (let z = Z_NEAR; z >= Z_FAR; z -= l.rowGap) {
    const depth = l.cam.z - z;
    const hw = Math.min(depth * tanHalf * aspect * 1.18 + 2.0, 28);
    const cx = l.cam.x + (l.look.x - l.cam.x) * (depth / lookDepth);
    const n = Math.max(2, Math.round((2 * hw) / l.spacing));
    const row = (Z_NEAR - z) / (Z_NEAR - Z_FAR);
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      pos.push(cx + u * hw, 0, z);
      meta.push(u, row, rand());
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aMeta", new BufferAttribute(new Float32Array(meta), 3));
  return g;
}

function buildPins(count: number) {
  const stems = new BufferGeometry();
  const stemPin = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    stemPin.set([i, 0, i, 1], i * 4);
  }
  stems.setAttribute("position", new BufferAttribute(new Float32Array(count * 6), 3));
  stems.setAttribute("aPin", new BufferAttribute(stemPin, 2));

  const heads = new BufferGeometry();
  heads.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  heads.setAttribute("aIndex", new BufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1));
  return { stems, heads };
}

function buildSpray(count: number) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: count }, (_, i) => i + 1), 1));
  return g;
}

/** Pure light: colours are added to the canvas, its alpha stays 0, so nothing ever darkens the page. */
const LIGHT = {
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendEquationAlpha: AddEquation,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;

export function createTerrain(container: HTMLElement, options: TerrainOptions): TerrainApi {
  const { palette, reduced, onGlow } = options;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none";
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 120);
  const raycaster = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), -1);
  const hit = new Vector3();

  const U: Record<string, IUniform> = {
    uTime: { value: reduced ? 16 : 0 },
    uRise: { value: reduced ? 1 : 0 },
    uPeak: { value: new Vector2() },
    uPeakAmp: { value: 3.4 },
    uMouse: { value: new Vector3(0, 0, 0) },
    uPixelRatio: { value: 1 },
    uProj: { value: 1 },
    uSize: { value: 0.032 },
    uMinPx: { value: 1.2 },
    uPinScale: { value: 1 },
    uHeadSize: { value: 0.17 },
    uQuiet: { value: new Vector4(-2, -2, -2, -2) },
    cLow: { value: rgb(palette.low) },
    cLowAlt: { value: rgb(palette.lowAlt) },
    cMid: { value: rgb(palette.mid) },
    cHigh: { value: rgb(palette.high) },
    cPeak: { value: rgb(palette.peak) },
    cHot: { value: rgb(palette.hot) },
    cPin: { value: rgb(palette.pin) },
    cPinAlt: { value: rgb(palette.pinAlt) },
    cSpray: { value: rgb(palette.spray) },
  };

  const materials = [
    new ShaderMaterial({ uniforms: U, vertexShader: dotVert, fragmentShader: dotFrag, ...LIGHT }),
    new ShaderMaterial({ uniforms: U, vertexShader: stemVert, fragmentShader: stemFrag, ...LIGHT }),
    new ShaderMaterial({ uniforms: U, vertexShader: headVert, fragmentShader: headFrag, ...LIGHT }),
    new ShaderMaterial({ uniforms: U, vertexShader: sprayVert, fragmentShader: sprayFrag, ...LIGHT }),
  ];

  let layout: Layout | null = null;
  let objects: (Points | LineSegments)[] = [];
  let width = 1;
  let height = 1;

  const place = () => {
    if (!layout) return;
    camera.fov = layout.fov;
    camera.aspect = width / height;
    camera.position.copy(layout.cam);
    camera.lookAt(layout.look);
    camera.updateProjectionMatrix();
    // the CSS light sits behind the peak's upper slopes
    const p = new Vector3(layout.peak.x, layout.peakAmp * 0.9, layout.peak.y).project(camera);
    onGlow?.({ x: (p.x + 1) / 2, y: (1 - p.y) / 2, size: layout.glowSize });
  };

  const rebuild = () => {
    objects.forEach((o) => {
      scene.remove(o);
      o.geometry.dispose();
    });
    const l = layoutFor(width, height);
    layout = l;
    (U.uPeak.value as Vector2).copy(l.peak);
    U.uPeakAmp.value = l.peakAmp;
    U.uSize.value = l.size;
    U.uPinScale.value = l.pinScale;
    (U.uQuiet.value as Vector4).set(...l.quiet);
    const pins = buildPins(l.pins);
    objects = [
      new Points(buildDots(l, width / height), materials[0]),
      new LineSegments(pins.stems, materials[1]),
      new Points(pins.heads, materials[2]),
      new Points(buildSpray(l.spray), materials[3]),
    ];
    objects.forEach((o) => {
      o.frustumCulled = false;
      scene.add(o);
    });
  };

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 1.75);
    const before = layout?.key;
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    U.uPixelRatio.value = dpr;
    U.uMinPx.value = 1.2 * dpr;
    if (!layout || layoutFor(w, h).key !== before) rebuild();
    place();
    U.uProj.value = (h * dpr) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    if (reduced) render();
  };

  // animation state
  let raf = 0;
  let last = 0;
  let active = true;
  let playing = reduced;
  let rise = reduced ? 1 : 0;
  let scroll = 0;
  const pointer = { x: 0, y: 0, inside: false };
  const look = { x: 0, y: 0 };
  const mouse = new Vector3(0, 0, 0);

  const render = () => renderer.render(scene, camera);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    if (!layout) return;
    U.uTime.value += dt;
    if (playing && rise < 1) rise = Math.min(1, rise + dt / 2.6);
    U.uRise.value = easeOutCubic(rise);

    // the camera drifts with the pointer and glides in with the scroll
    look.x += (pointer.x - look.x) * 0.04;
    look.y += (pointer.y - look.y) * 0.04;
    camera.position.set(
      layout.cam.x + look.x * 0.7,
      layout.cam.y + look.y * 0.32 - scroll * 0.35,
      layout.cam.z - scroll * 1.8,
    );
    camera.lookAt(layout.look);

    // the field bulges under the pointer
    let targetStrength = 0;
    if (pointer.inside) {
      raycaster.setFromCamera(new Vector2(pointer.x, pointer.y), camera);
      if (raycaster.ray.intersectPlane(ground, hit) && hit.z > Z_FAR + 3 && hit.z < Z_NEAR) {
        mouse.x += (hit.x - mouse.x) * 0.18;
        mouse.y += (hit.z - mouse.y) * 0.18;
        targetStrength = 1;
      }
    }
    mouse.z += (targetStrength - mouse.z) * 0.05;
    (U.uMouse.value as Vector3).copy(mouse);
    render();
  };

  const start = () => {
    if (reduced || raf || !active) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const onLost = (e: Event) => {
    e.preventDefault();
    stop();
  };
  const onRestored = () => (reduced ? render() : start());
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  if (reduced) render();
  else start();

  return {
    setPlay(v) {
      playing = playing || v;
    },
    setActive(v) {
      active = v;
      if (v) start();
      else stop();
    },
    setPointer(x, y, inside) {
      pointer.x = x;
      pointer.y = y;
      pointer.inside = inside;
    },
    setScroll(p) {
      scroll = Math.min(1, Math.max(0, p));
    },
    dispose() {
      stop();
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      objects.forEach((o) => o.geometry.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
