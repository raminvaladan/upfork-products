import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DataTexture,
  FloatType,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NearestFilter,
  NoBlending,
  OneFactor,
  OrthographicCamera,
  RawShaderMaterial,
  RepeatWrapping,
  RGBAFormat,
  RGFormat,
  Scene,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  UnsignedByteType,
  type IUniform,
} from "three";
import { buildGeodesicTables, ROWS, STEPS } from "@/components/infall-geodesics";
import { fillTablesOffThread } from "@/components/infall-tables";
import { DEFAULT_SETTINGS, type BlackHoleSettings } from "@/components/infall-settings";
import type { BlackHoleStats, BlackHoleView } from "@/components/infall-engine";
import { bakeFieldsFrag, bakeThreadsFrag, compositeFrag, downFrag, fullscreenVert, sceneFrag, upFrag } from "@/components/infall-shaders";
import { createSparkles } from "@/components/infall-sparkles";

export type CoreOptions = {
  settings?: Partial<BlackHoleSettings>;
  adaptive?: boolean;
  reduced?: boolean;
  intro?: boolean;
  /**
   * Earliest first frame as an absolute time (performance.timeOrigin + performance.now(), the same in a worker).
   * Infinity holds the first frame until configure() gives the time: a core prepared before its page knew it.
   */
  startAt?: number;
  /** Work the light-path tables out in a worker of their own (on the main thread); a render worker does it inline. */
  tablesInWorker?: boolean;
  onStats?: (stats: BlackHoleStats) => void;
  /** Called every few frames with where the camera is (for live readouts). */
  onView?: (view: BlackHoleView) => void;
  /** Called once, when the first frame is on the canvas. */
  onFirstFrame?: () => void;
  /** The GPU took the context away (a driver reset, the laptop waking, too many contexts on one page): stopped. */
  onLost?: () => void;
};

/** The renderer itself: no DOM, so it runs on the main thread or in a worker on an OffscreenCanvas. */
export type CoreApi = {
  setSize(cssWidth: number, cssHeight: number, dpr: number): void;
  setActive(active: boolean): void;
  setSettings(settings: Partial<BlackHoleSettings>): void;
  setPointer(x: number, y: number): void;
  setBoost(amount: number): void;
  /** How far the page has scrolled the hero through its dive: 0 at rest, 1 past the horizon. */
  setDive(progress: number): void;
  replayIntro(): void;
  /** The backdrop word, drawn by the page (where its fonts are), as an image already flipped for upload; null = none. */
  setWord(image: ImageBitmap | null): void;
  /** Settles what a prepared core was made without: its settings, the intro, and when the first frame may come. */
  configure(options: Pick<CoreOptions, "settings" | "adaptive" | "reduced" | "intro" | "startAt">): void;
  getView(): BlackHoleView;
  dispose(): void;
};

/** Traced pixels to start from: what an integrated laptop GPU (Intel Iris Plus) holds at 60 fps. */
const START_PIXELS = 1.3e6;
/** The governor never traces at less than this share of renderScale. */
const MIN_QUALITY = 0.45;

/** The scroll dive ends this close to the hole (Schwarzschild radii), where its shadow fills the frame. */
const DIVE_END = 3.4;
/** On the way in the camera rises over the disk to this inclination and turns this far round the hole (degrees). */
const DIVE_INCLINATION = 68;
const DIVE_TURN = -36;
/** The light reddens toward these on its way to the horizon (linear RGB). */
const RED_HOT = new Vector3(1, 0.3, 0.09);
const RED_WARM = new Vector3(0.7, 0.1, 0.025);
const RED_EMBER = new Vector3(0.3, 0.025, 0.008);

/** 0 below a, 1 above b, smooth between. */
function smooth(a: number, b: number, x: number) {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
}

const TARGET_OPTIONS = {
  type: HalfFloatType,
  format: RGBAFormat,
  minFilter: LinearFilter,
  magFilter: LinearFilter,
  depthBuffer: false,
  stencilBuffer: false,
  generateMipmaps: false,
} as const;

/** sRGB hex → linear RGB, which is what the shader mixes in. */
function linearColor(hex: string): Vector3 {
  const v = parseInt(hex.replace("#", ""), 16);
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return new Vector3(ch((v >> 16) & 255), ch((v >> 8) & 255), ch(v & 255));
}

/** sRGB hex → 0…1 display values, for colours mixed after tone mapping. */
function displayColor(hex: string): Vector3 {
  const v = parseInt(hex.replace("#", ""), 16);
  return new Vector3(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}

function material(fragmentShader: string, uniforms: Record<string, IUniform>, additive = false) {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: fullscreenVert,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: additive ? CustomBlending : NoBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });
}

// requestAnimationFrame exists on window and in dedicated workers drawing to an OffscreenCanvas; the timer is a
// fallback for engines that lack it in workers
const nextFrame: (cb: FrameRequestCallback) => number =
  typeof requestAnimationFrame === "function"
    ? (cb) => requestAnimationFrame(cb)
    : (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
const cancelFrame: (id: number) => void =
  typeof cancelAnimationFrame === "function" ? (id) => cancelAnimationFrame(id) : (id) => clearTimeout(id);

/** Draws the black hole into `canvas`. Throws when WebGL 2 is not available, so the caller can keep its fallback. */
export function createCore(canvas: HTMLCanvasElement | OffscreenCanvas, options: CoreOptions = {}): CoreApi {
  let settings: BlackHoleSettings = { ...DEFAULT_SETTINGS, ...options.settings };
  let adaptive = options.adaptive ?? true;
  let reduced = options.reduced ?? false;
  let startAt = options.startAt ?? 0;

  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  renderer.autoClear = false;
  renderer.setPixelRatio(1);

  // a lost context can't be drawn into again: stop, and say so, so the page can show its stand-in and start afresh
  const onContextLost = (e: Event) => {
    e.preventDefault();
    stop();
    options.onLost?.();
  };
  (canvas as EventTarget).addEventListener("webglcontextlost", onContextLost);

  // light paths: the tables are allocated now and filled once the shaders are compiling (see tables.compute below)
  const tables = buildGeodesicTables(settings.distance, 64, true);
  let tableDistance = settings.distance;
  const pathsTex = new DataTexture(tables.paths, STEPS, ROWS * 2, RGFormat, FloatType);
  const endsTex = new DataTexture(tables.ends, ROWS * 2, 1, RGFormat, FloatType);
  for (const t of [pathsTex, endsTex]) {
    t.minFilter = NearestFilter;
    t.magFilter = NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
  }

  // noise baked once into two small textures (threads, slow fields): the scene then reads instead of hashing
  const threadsTarget = new WebGLRenderTarget(256, 1024, {
    type: UnsignedByteType,
    format: RGBAFormat,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    wrapS: RepeatWrapping,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
  });
  const fieldsTarget = new WebGLRenderTarget(512, 1024, { ...TARGET_OPTIONS, wrapS: RepeatWrapping });

  // the backdrop word: an image drawn by the page, where its web fonts are
  let wordTex = new Texture();
  let wordAspect = 0.25;
  let hasWord = false;

  const sceneUniforms: Record<string, IUniform> = {
    uRes: { value: new Vector2(1, 1) },
    uCamPos: { value: new Vector3() },
    uCamRight: { value: new Vector3() },
    uCamUp: { value: new Vector3() },
    uCamFwd: { value: new Vector3() },
    uTanHalf: { value: new Vector2() },
    uShift: { value: new Vector2() },
    uTime: { value: 0 },
    uPixAngle: { value: 0.001 },
    uPaths: { value: pathsTex },
    uEnds: { value: endsTex },
    uThreads: { value: threadsTarget.texture },
    uFields: { value: fieldsTarget.texture },
    uLogSpanIn: { value: tables.logSpanIn },
    uLogSpanOut: { value: tables.logSpanOut },
    uRin: { value: 0 },
    uRhot: { value: 2.6 },
    uRout: { value: 0 },
    uFalloff: { value: 0 },
    uDiskGain: { value: 0 },
    uDensity: { value: 0 },
    uSpin: { value: 0 },
    uDoppler: { value: 0 },
    uStrands: { value: 0 },
    uFilamentScale: { value: 1 },
    uHot: { value: new Vector3() },
    uWarm: { value: new Vector3() },
    uEmber: { value: new Vector3() },
    uDust: { value: new Vector3() },
    uDustGain: { value: 0 },
    uDustInner: { value: 0 },
    uDustOuter: { value: 0 },
    uStarGain: { value: 1 },
    uStarDensity: { value: 1 },
    uStarLens: { value: 0.1 },
    uClump: { value: 0.4 },
    uSecondary: { value: 1 },
    uSecondaryWidth: { value: 1 },
    uCrescentBias: { value: 0 },
    uCrescentAngle: { value: 0 },
    uCrescentSpan: { value: 1 },
    uLimb: { value: 1 },
    uInnerSoft: { value: 0.8 },
    uTail: { value: 0 },
    uThreadWidth: { value: 1 },
    uShimmer: { value: 1 },
    uThreadLayers: { value: 4 },
    uReach: { value: 1 },
    uStarLayers: { value: 3 },
    uMaxCross: { value: 3 },
    uSpinDir: { value: 1 },
    uSecondaryInner: { value: 1 },
    uPhotonRing: { value: 0 },
    uRoll: { value: 0 },
    uIgniteR: { value: 1e4 },
    uStarFade: { value: 1 },
    uHazeFade: { value: 1 },
    uHaze: { value: 0 },
    uHazeColor: { value: new Vector3() },
    uHazeWidth: { value: 0.1 },
    uHazeCenter: { value: 0 },
    uHazeNormal: { value: new Vector3(0, 1, 0) },
    uWord: { value: wordTex },
    uWordGain: { value: 0 },
    uWordLens: { value: 0.5 },
    uWordHalf: { value: new Vector2(1, 0.25) },
    uWordTexels: { value: new Vector2(1024, 1024) },
    uWordColor: { value: new Vector3(1, 1, 1) },
    uDebug: { value: 0 },
  };
  const downUniforms: Record<string, IUniform> = {
    uSrc: { value: null },
    uTexel: { value: new Vector2() },
    uKaris: { value: 0 },
  };
  const upUniforms: Record<string, IUniform> = {
    uSrc: { value: null },
    uTexel: { value: new Vector2() },
    uWeight: { value: 1 },
  };
  const compositeUniforms: Record<string, IUniform> = {
    uScene: { value: null },
    uBloom: { value: null },
    uBloomStrength: { value: 0 },
    uBloomTint: { value: new Vector3(1, 1, 1) },
    uExposure: { value: 1 },
    uTone: { value: 0 },
    uSaturation: { value: 1 },
    uContrast: { value: 1 },
    uWhite: { value: new Vector3(1, 1, 1) },
    uTheme: { value: 0 },
    uPaper: { value: new Vector3() },
    uInkSoft: { value: new Vector3() },
    uInkDeep: { value: new Vector3() },
    uInkVoid: { value: new Vector3() },
    uVignette: { value: 0 },
    uGrain: { value: 0 },
    uFrame: { value: 0 },
  };
  const sparkles = createSparkles({
    uCamPos: sceneUniforms.uCamPos,
    uCamRight: sceneUniforms.uCamRight,
    uCamUp: sceneUniforms.uCamUp,
    uCamFwd: sceneUniforms.uCamFwd,
    uTanHalf: sceneUniforms.uTanHalf,
    uShift: sceneUniforms.uShift,
    uRes: sceneUniforms.uRes,
    uTime: sceneUniforms.uTime,
    uSpin: sceneUniforms.uSpin,
    uSpinDir: sceneUniforms.uSpinDir,
  });
  const sparkleStage = new Scene();
  sparkleStage.add(sparkles.points);
  let dealt = "";

  const sceneMat = material(sceneFrag, sceneUniforms);
  const downMat = material(downFrag, downUniforms);
  const upMat = material(upFrag, upUniforms, true);
  const compositeMat = material(compositeFrag, compositeUniforms);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new Mesh(geometry, sceneMat);
  quad.frustumCulled = false;
  const stage = new Scene();
  stage.add(quad);
  const quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const draw = (mat: RawShaderMaterial, target: WebGLRenderTarget | null) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(stage, quadCam);
  };

  const bakeThreadsMat = material(bakeThreadsFrag, {});
  const bakeFieldsMat = material(bakeFieldsFrag, {});

  // Compile every program off the main thread before the first frame (the scene shader is large and some drivers
  // take a few seconds over it); until then the box shows whatever is behind it, and the page stays responsive.
  let compiled = false;
  const warm = new Scene();
  for (const m of [sceneMat, downMat, upMat, compositeMat, bakeThreadsMat, bakeFieldsMat]) {
    const mesh = new Mesh(geometry, m);
    mesh.frustumCulled = false;
    warm.add(mesh);
  }
  const warmPoints = sparkles.points.clone();
  warm.add(warmPoints);
  let disposed = false;
  let programsReady = false;
  let tablesReady = false;
  // the first frame waits for both the compiled programs and the light-path tables
  const begin = () => {
    if (compiled || disposed || !programsReady || !tablesReady) return;
    if (!Number.isFinite(startAt)) return;
    const wait = startAt - (performance.timeOrigin + performance.now());
    if (wait > 0) {
      setTimeout(begin, wait);
      return;
    }
    compiled = true;
    // bake the noise now that its programs are ready
    draw(bakeThreadsMat, threadsTarget);
    draw(bakeFieldsMat, fieldsTarget);
    bakeThreadsMat.dispose();
    bakeFieldsMat.dispose();
    if (reduced || !active) redraw();
    else start();
  };
  renderer
    .compileAsync(warm, quadCam)
    .catch(() => {})
    .then(() => {
      programsReady = true;
      warm.clear();
      begin();
    });

  // the light paths, worked out while the GPU compiles (in a worker of their own when this runs on the main thread)
  const tablesFilled = () => {
    pathsTex.needsUpdate = true;
    endsTex.needsUpdate = true;
    tablesReady = true;
    begin();
  };
  if (options.tablesInWorker) fillTablesOffThread(tables, settings.distance).then(tablesFilled);
  else
    setTimeout(() => {
      tables.compute();
      tablesFilled();
    }, 0);

  const sceneTarget = new WebGLRenderTarget(1, 1, TARGET_OPTIONS);
  let mips: WebGLRenderTarget[] = [];


  // ---------------------------------------------------------------- sizes

  let canvasW = 1;
  let canvasH = 1;
  let cssW = 1;
  let cssH = 1;
  let pageDpr = 1;
  let sized = false;
  // Share of renderScale actually traced, set by the governor below. It starts from a pixel budget that a laptop's
  // integrated GPU holds at 60 fps, then follows the measured frame rate.
  let quality = 0;
  const resize = () => {
    const dpr = Math.min(pageDpr, settings.maxDpr);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (quality === 0) quality = Math.min(1, Math.sqrt(START_PIXELS / (w * h * settings.renderScale ** 2)));
    const sw = Math.max(1, Math.round(w * settings.renderScale * quality));
    const sh = Math.max(1, Math.round(h * settings.renderScale * quality));
    canvasW = w;
    canvasH = h;
    renderer.setSize(w, h, false);
    sceneTarget.setSize(sw, sh);
    (sceneUniforms.uRes.value as Vector2).set(sw, sh);

    const levels = Math.max(3, Math.min(8, Math.floor(Math.log2(Math.min(sw, sh))) - 3));
    for (const m of mips) m.dispose();
    mips = [];
    let mw = sw;
    let mh = sh;
    for (let i = 0; i < levels; i++) {
      mw = Math.max(1, Math.ceil(mw / 2));
      mh = Math.max(1, Math.ceil(mh / 2));
      mips.push(new WebGLRenderTarget(mw, mh, TARGET_OPTIONS));
    }
    applyCamera();
    if (!running) redraw();
  };

  // ---------------------------------------------------------------- settings → uniforms

  // pointer swing: the target follows the pointer, the camera eases toward it every frame
  const swingTarget = new Vector2();
  const swing = new Vector2();

  // Scroll dive: 0 at rest, 1 past the horizon. The page sets it as the hero scrolls by (already eased).
  let dive = 0;

  /** Where the camera is: where the settings put it, swung toward the pointer, and carried along the dive. */
  const camera = () => {
    const s = settings;
    const end = Math.min(DIVE_END, s.distance);
    // in log(distance), gently at first and faster as the pull grows, like a fall; the shadow fills the frame at
    // about 0.85
    const fall = Math.pow(dive, 1.9);
    // rising over the disk and turning round the hole, as matter does on its way in
    const turn = smooth(0.06, 0.95, dive);
    // the pointer swing settles as the fall begins
    const steady = 1 - smooth(0, 0.2, dive);
    return {
      distance: s.distance * Math.pow(end / s.distance, fall),
      inclination: Math.min(
        Math.max(s.inclination + (DIVE_INCLINATION - s.inclination) * turn - swing.y * s.parallaxY * steady, 30),
        89.5,
      ),
      azimuth: s.azimuth + DIVE_TURN * turn + swing.x * s.parallaxX * steady,
      roll: s.roll * (1 - turn),
      // the hole comes to the middle of the frame, so the dark closes in evenly
      shiftX: s.shiftX * (1 - smooth(0, 0.75, dive)),
      shiftY: s.shiftY * (1 - smooth(0, 0.75, dive)),
    };
  };

  const applyCamera = () => {
    const s = settings;
    const cam = camera();
    const inc = (cam.inclination * Math.PI) / 180;
    const az = (cam.azimuth * Math.PI) / 180;
    const roll = (cam.roll * Math.PI) / 180;
    const pos = new Vector3(Math.sin(inc) * Math.cos(az), Math.cos(inc), Math.sin(inc) * Math.sin(az)).multiplyScalar(
      cam.distance,
    );
    const fwd = pos.clone().multiplyScalar(-1).normalize();
    const right = new Vector3().crossVectors(fwd, new Vector3(0, 1, 0)).normalize();
    const up = new Vector3().crossVectors(right, fwd).normalize();
    // turn the picture: rotate right/up round the line of sight
    const r2 = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
    const u2 = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));
    (sceneUniforms.uCamPos.value as Vector3).copy(pos);
    (sceneUniforms.uCamFwd.value as Vector3).copy(fwd);
    (sceneUniforms.uCamRight.value as Vector3).copy(r2);
    (sceneUniforms.uCamUp.value as Vector3).copy(u2);
    const res = sceneUniforms.uRes.value as Vector2;
    const ty = Math.tan((s.fov * Math.PI) / 360);
    (sceneUniforms.uTanHalf.value as Vector2).set(ty * (res.x / res.y), ty);
    (sceneUniforms.uShift.value as Vector2).set(cam.shiftX, cam.shiftY);
    sceneUniforms.uRoll.value = roll;
    // the dust lane's plane: the disk's, turned by hazeTilt about the line of sight, centred on the hole's elevation
    const tilt = (s.hazeTilt * Math.PI) / 180;
    const hazeNormal = new Vector3(0, 1, 0).applyAxisAngle(fwd, tilt);
    (sceneUniforms.uHazeNormal.value as Vector3).copy(hazeNormal);
    sceneUniforms.uHazeCenter.value = Math.asin(fwd.dot(hazeNormal)) + (s.hazeOffset * Math.PI) / 180;
    sceneUniforms.uPixAngle.value = (2 * ty) / res.y;
    const halfW = s.wordWidth * ty * (res.x / res.y);
    (sceneUniforms.uWordHalf.value as Vector2).set(halfW, halfW * wordAspect);
    const texels = (wordTex.image as { width?: number } | null)?.width ?? 2048;
    (sceneUniforms.uWordTexels.value as Vector2).set(texels / (2 * halfW), texels / (2 * halfW));
    // only the camera's starting angle on each light path depends on its distance (about a millisecond to redo)
    if (cam.distance !== tableDistance) {
      tables.setCameraDistance(cam.distance);
      tableDistance = cam.distance;
      endsTex.needsUpdate = true;
    }
  };

  const applySettings = () => {
    const s = settings;
    const u = sceneUniforms;
    u.uRin.value = s.innerRadius;
    u.uRhot.value = s.hotRadius;
    u.uRout.value = s.outerRadius;
    u.uFalloff.value = s.falloff;
    u.uDiskGain.value = s.diskGain;
    u.uDensity.value = s.density;
    u.uSpin.value = s.spin;
    u.uDoppler.value = s.doppler;
    u.uStrands.value = s.strands;
    u.uFilamentScale.value = s.filamentScale;
    hotColor.copy(linearColor(s.hot));
    warmColor.copy(linearColor(s.warm));
    emberColor.copy(linearColor(s.ember));
    (u.uDust.value as Vector3).copy(linearColor(s.dust));
    u.uDustGain.value = s.dustGain;
    u.uDustInner.value = s.dustInner;
    u.uDustOuter.value = s.dustOuter;
    u.uStarDensity.value = s.starDensity;
    u.uStarLens.value = s.starLens;
    u.uClump.value = s.clump;
    u.uSecondary.value = s.secondary;
    u.uSecondaryWidth.value = s.secondaryWidth;
    u.uCrescentBias.value = s.crescentBias;
    u.uCrescentAngle.value = (s.crescentAngle * Math.PI) / 180;
    u.uCrescentSpan.value = (s.crescentSpan * Math.PI) / 180;
    u.uLimb.value = s.limb;
    u.uInnerSoft.value = s.innerSoftness;
    u.uTail.value = s.tail;
    u.uThreadWidth.value = s.threadWidth;
    u.uShimmer.value = s.shimmer;
    u.uSpinDir.value = s.spinDirection < 0 ? -1 : 1;
    u.uDebug.value = s.debug;
    u.uSecondaryInner.value = s.secondaryInner;
    u.uPhotonRing.value = s.photonRing;
    u.uHaze.value = s.haze;
    (u.uHazeColor.value as Vector3).copy(linearColor(s.hazeColor));
    u.uHazeWidth.value = (s.hazeWidth * Math.PI) / 180;
    u.uWordLens.value = s.wordLens;
    const c = compositeUniforms;
    c.uBloomStrength.value = s.bloom;
    bloomTint.copy(linearColor(s.bloomTint));
    wordColor.copy(linearColor(s.wordColor));
    wordColorLight.copy(linearColor(s.wordColorLight));
    c.uExposure.value = s.exposure;
    c.uTone.value = s.toneMapping === "agx" ? 1 : 0;
    c.uSaturation.value = s.saturation;
    c.uContrast.value = s.contrast;
    (c.uWhite.value as Vector3).set(1 + 0.12 * s.warmth, 1, 1 - 0.12 * s.warmth);
    c.uVignette.value = s.vignette;
    (c.uPaper.value as Vector3).copy(displayColor(s.paper));
    (c.uInkSoft.value as Vector3).copy(displayColor(s.inkSoft));
    (c.uInkDeep.value as Vector3).copy(displayColor(s.inkDeep));
    (c.uInkVoid.value as Vector3).copy(displayColor(s.inkVoid));
    themeTarget = s.theme === "light" ? 1 : 0;
    if (!running) theme = themeTarget;
    applyMood();
    c.uGrain.value = s.grain;
    upUniforms.uWeight.value = 0.35 + 0.75 * s.bloomRadius;
    const p = sparkles.uniforms;
    p.uSize.value = s.sparkleSize;
    p.uAperture.value = s.bokeh;
    p.uMaxBokeh.value = s.bokehMax;
    p.uFar.value = s.sparkleFarSide;
    p.uFrontBack.value = s.sparkleFrontBack;
    goldColor.copy(linearColor(s.sparkleGold));
    (p.uPale.value as Vector3).copy(linearColor(s.sparklePale));
    (p.uWhite.value as Vector3).copy(linearColor(s.sparkleWhite));
    const deal = [s.sparkleCount, s.sparkleInner, s.sparkleOuter, s.sparkleThickness].join();
    if (deal !== dealt) {
      sparkles.rebuild(Math.round(s.sparkleCount), s.sparkleInner, s.sparkleOuter, s.sparkleThickness);
      dealt = deal;
    }
    applyCamera();
  };

  // ---------------------------------------------------------------- frames

  // Intro: stars fade in, then the gas lights from the inner edge outward and the dust after it (-1 = done).
  let introT = options.intro === false || reduced ? -1 : 0;
  let introHaze = 1;
  const setIgnite = (radius: number, stars: number) => {
    sceneUniforms.uIgniteR.value = radius;
    sparkles.uniforms.uIgniteR.value = radius;
    sceneUniforms.uStarFade.value = stars;
    // the dust lane arrives with the outer dust, after the gas
    introHaze = Math.min(Math.max((radius - 14) / 22, 0), 1);
  };
  const advanceIntro = (dt: number) => {
    if (introT < 0) return;
    introT += dt;
    const lead = 0.6;
    const p = Math.min(Math.max((introT - lead) / settings.introDuration, 0), 1);
    // the front moves evenly in log(r): the inner gas takes its time, then the light runs out through the dust
    const ease = p * p * (3 - 2 * p);
    const from = Math.log(Math.max(settings.innerRadius - 0.8, 1));
    const to = Math.log(settings.sparkleOuter + 6);
    setIgnite(Math.exp(from + (to - from) * ease), Math.min(introT / 0.8, 1));
    if (p >= 1) {
      introT = -1;
      setIgnite(1e4, 1);
    }
  };

  // Boost (a hovered call to action) and theme ease in and out. The disk keeps its own clock, which runs faster
  // while boosted, so speeding up never makes the pattern jump.
  let boost = 0;
  let boostTarget = 0;
  let theme = 0;
  let themeTarget = 0;
  const hotColor = new Vector3();
  const warmColor = new Vector3();
  const emberColor = new Vector3();
  const goldColor = new Vector3();
  const bloomTint = new Vector3();
  const wordColor = new Vector3();
  const wordColorLight = new Vector3();
  const applyMood = () => {
    const s = settings;
    // On the dive the word and the dust lane go first; then the light reddens and dies away at the horizon.
    const fade = 1 - smooth(0.68, 0.92, dive);
    const red = smooth(0.45, 0.88, dive);
    // and the eye adapts as the disk fills the frame, so it never burns out to white
    const adapt = 1 - 0.4 * smooth(0.2, 0.7, dive);
    sceneUniforms.uDiskGain.value = s.diskGain * (1 + 0.55 * boost) * fade;
    sceneUniforms.uStarGain.value = s.starGain * fade;
    sparkles.uniforms.uGain.value = s.sparkles * fade;
    sceneUniforms.uHazeFade.value = introHaze * (1 - smooth(0.05, 0.45, dive));
    sceneUniforms.uWordGain.value = s.word && hasWord ? s.wordGain * (1 - smooth(0, 0.3, dive)) : 0;
    (sceneUniforms.uHot.value as Vector3).copy(hotColor).lerp(RED_HOT, red);
    (sceneUniforms.uWarm.value as Vector3).copy(warmColor).lerp(RED_WARM, red);
    (sceneUniforms.uEmber.value as Vector3).copy(emberColor).lerp(RED_EMBER, red);
    (sparkles.uniforms.uGold.value as Vector3).copy(goldColor).lerp(RED_WARM, red);
    (compositeUniforms.uBloomTint.value as Vector3).copy(bloomTint).lerp(RED_WARM, red);
    compositeUniforms.uBloomStrength.value = s.bloom * (1 + 0.7 * boost);
    compositeUniforms.uExposure.value = s.exposure * (1 + 0.12 * boost) * adapt;
    compositeUniforms.uTheme.value = theme;
    (sceneUniforms.uWordColor.value as Vector3).copy(wordColor).lerp(wordColorLight, theme);
  };

  let diskTime = 0;
  let frame = 0;
  const renderFrame = (dt: number) => {
    if (!compiled) return;
    frame++;
    if (Math.abs(boostTarget - boost) > 1e-4) {
      boost += (boostTarget - boost) * (1 - Math.exp(-dt * (boostTarget > boost ? 5 : 1.6)));
    }
    if (Math.abs(themeTarget - theme) > 1e-4) theme += (themeTarget - theme) * (1 - Math.exp(-dt * 4));
    applyMood();
    diskTime += dt * (1 + 1.4 * boost);
    sceneUniforms.uTime.value = diskTime + settings.timeOffset;
    compositeUniforms.uFrame.value = frame % 4096;
    advanceIntro(dt);
    if (swing.distanceToSquared(swingTarget) > 1e-8) {
      swing.lerp(swingTarget, 1 - Math.exp(-dt * 2.4));
      applyCamera();
    }

    draw(sceneMat, sceneTarget);
    if ((sparkles.uniforms.uGain.value as number) > 0) {
      renderer.setRenderTarget(sceneTarget);
      renderer.render(sparkleStage, quadCam);
    }

    // bloom pyramid: down to the smallest level, then back up adding each level's glow
    let src = sceneTarget;
    for (let i = 0; i < mips.length; i++) {
      downUniforms.uSrc.value = src.texture;
      (downUniforms.uTexel.value as Vector2).set(1 / src.width, 1 / src.height);
      downUniforms.uKaris.value = i === 0 ? 1 : 0;
      draw(downMat, mips[i]);
      src = mips[i];
    }
    for (let i = mips.length - 1; i > 0; i--) {
      upUniforms.uSrc.value = mips[i].texture;
      (upUniforms.uTexel.value as Vector2).set(1 / mips[i].width, 1 / mips[i].height);
      draw(upMat, mips[i - 1]);
    }

    compositeUniforms.uScene.value = sceneTarget.texture;
    compositeUniforms.uBloom.value = mips[0]?.texture ?? sceneTarget.texture;
    renderer.setViewport(0, 0, canvasW, canvasH);
    draw(compositeMat, null);
    if (frame === 1) options.onFirstFrame?.();
  };

  // Governor: once a second, a frame rate under 50 trims the traced resolution by 15%; three good seconds in a row
  // raise it by 10%, never above the last level that proved too slow (that ceiling is retried after 20 s). The
  // composite and grain always run at the canvas's full resolution.
  let windowStart = 0;
  let windowFrames = 0;
  let warmup = 2;
  let good = 0;
  let ceiling = 1;
  let ceilingSince = 0;
  const govern = (now: number, fps: number) => {
    if (warmup > 0) {
      warmup--;
      return;
    }
    if (ceiling < 1 && now - ceilingSince > 20000) ceiling = Math.min(1, ceiling * 1.05);
    if (fps < 50 && quality > MIN_QUALITY) {
      ceiling = quality * 0.98;
      ceilingSince = now;
      quality = Math.max(MIN_QUALITY, quality * 0.85);
      good = 0;
      warmup = 1;
      resize();
    } else if (fps >= 57) {
      good++;
      if (good >= 3 && quality < ceiling) {
        quality = Math.min(ceiling, quality * 1.1);
        good = 0;
        warmup = 1;
        resize();
      }
    } else good = 0;
  };

  let running = false;
  let active = true;
  let unlitDrawn = false;
  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = nextFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    // past the horizon nothing is lit: one dark frame, then nothing to draw until the dive comes back
    const unlit = dive >= 0.93 && introT < 0;
    if (!unlit || !unlitDrawn) renderFrame(dt);
    unlitDrawn = unlit;
    if (options.onView && frame % 4 === 0) options.onView(view());
    windowFrames++;
    if (!windowStart) windowStart = now;
    else if (now - windowStart >= 1000) {
      const fps = (windowFrames * 1000) / (now - windowStart);
      options.onStats?.({ fps, width: sceneTarget.width, height: sceneTarget.height });
      if (adaptive) govern(now, fps);
      windowStart = now;
      windowFrames = 0;
    }
  };
  // A still frame (stopped, or reduced motion) is drawn in an animation frame: in a worker that is what shows it on
  // the page, and several changes in one go cost one frame.
  let still = 0;
  const redraw = () => {
    if (still || !compiled) return;
    still = nextFrame(() => {
      still = 0;
      if (!running) renderFrame(0);
    });
  };
  const start = () => {
    if (running || reduced || !compiled) return;
    running = true;
    last = 0;
    windowStart = 0;
    windowFrames = 0;
    warmup = 2;
    raf = nextFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelFrame(raf);
  };


  const view = (): BlackHoleView => {
    const cam = camera();
    return { inclination: cam.inclination, azimuth: cam.azimuth, distance: cam.distance, boost };
  };

  if (introT === 0) setIgnite(settings.innerRadius - 0.8, 0);
  applySettings();
  resize();

  const api: CoreApi = {
    setSize(width, height, dpr) {
      cssW = Math.max(1, width);
      cssH = Math.max(1, height);
      pageDpr = dpr || 1;
      // the starting quality comes from the first real size, not the 1 × 1 the core was made with
      if (!sized) {
        sized = true;
        quality = 0;
      }
      resize();
    },
    setWord(image) {
      const old = wordTex;
      hasWord = !!image;
      if (image) {
        wordTex = new Texture(image);
        wordTex.flipY = false;
        wordTex.minFilter = LinearMipmapLinearFilter;
        wordTex.magFilter = LinearFilter;
        wordTex.generateMipmaps = true;
        wordTex.needsUpdate = true;
        wordAspect = image.height / image.width;
      } else wordTex = new Texture();
      sceneUniforms.uWord.value = wordTex;
      old.dispose();
      applyMood();
      applyCamera();
      if (!running) redraw();
    },
    setActive(next) {
      active = next;
      if (active) start();
      else stop();
    },
    setSettings(next) {
      const sizeChanged = (next.renderScale !== undefined && next.renderScale !== settings.renderScale) ||
        (next.maxDpr !== undefined && next.maxDpr !== settings.maxDpr);
      settings = { ...settings, ...next };
      applySettings();
      if (sizeChanged) {
        quality = 0;
        ceiling = 1;
        resize();
      }
      else if (!running) redraw();
    },
    setPointer(x, y) {
      if (reduced) return;
      swingTarget.set(Math.min(Math.max(x, -1), 1), Math.min(Math.max(y, -1), 1));
    },
    setBoost(amount) {
      boostTarget = reduced ? 0 : Math.min(Math.max(amount, 0), 1);
    },
    setDive(progress) {
      const next = Math.min(Math.max(progress, 0), 1);
      if (next === dive) return;
      dive = next;
      applyCamera();
      applyMood();
      if (!running) redraw();
    },
    configure(next) {
      if (next.adaptive !== undefined) adaptive = next.adaptive;
      if (next.reduced !== undefined) reduced = next.reduced;
      if (next.settings) api.setSettings(next.settings);
      // the opening is set up again unless it has already started
      if (!compiled && (next.intro !== undefined || next.reduced !== undefined)) {
        introT = next.intro === false || reduced ? -1 : 0;
        if (introT === 0) setIgnite(settings.innerRadius - 0.8, 0);
        else setIgnite(1e4, 1);
      }
      if (next.startAt !== undefined) {
        startAt = next.startAt;
        begin();
      }
    },
    getView: view,
    replayIntro() {
      if (reduced) return;
      introT = 0;
      setIgnite(settings.innerRadius - 0.8, 0);
      if (!running) start();
    },
    dispose() {
      disposed = true;
      stop();
      if (still) cancelFrame(still);
      (canvas as EventTarget).removeEventListener("webglcontextlost", onContextLost);
      for (const m of mips) m.dispose();
      sceneTarget.dispose();
      threadsTarget.dispose();
      fieldsTarget.dispose();
      pathsTex.dispose();
      endsTex.dispose();
      for (const m of [sceneMat, downMat, upMat, compositeMat]) m.dispose();
      sparkles.dispose();
      wordTex.dispose();
      geometry.dispose();
      renderer.dispose();
    },
  };
  return api;
}
