import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DataTexture,
  FloatType,
  GLSL3,
  HalfFloatType,
  LinearFilter,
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
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  UnsignedByteType,
  type IUniform,
} from "three";
import { buildGeodesicTables, ROWS, STEPS } from "./geodesics";
import { DEFAULT_SETTINGS, type BlackHoleSettings } from "./settings";
import { bakeFieldsFrag, bakeThreadsFrag, compositeFrag, downFrag, fullscreenVert, sceneFrag, upFrag } from "./shaders";
import { createSparkles } from "./sparkles";

export type BlackHoleStats = {
  /** Frames per second over the last second or so. */
  fps: number;
  /** Size the light paths are traced at, in pixels. */
  width: number;
  height: number;
};

export type BlackHoleOptions = {
  settings?: Partial<BlackHoleSettings>;
  /** Lower the traced resolution when the frame rate drops, raise it again when there is room (default true). */
  adaptive?: boolean;
  /** Draw still frames only (prefers-reduced-motion): no intro, no pointer swing. */
  reduced?: boolean;
  /** Open with the intro: stars, then the disk lighting up from the inside out (default true). */
  intro?: boolean;
  /** Called once a second with the measured frame rate. */
  onStats?: (stats: BlackHoleStats) => void;
};

export type BlackHoleApi = {
  /** Pause while off screen or in a hidden tab; resumes where the disk left off. */
  setActive(active: boolean): void;
  setSettings(settings: Partial<BlackHoleSettings>): void;
  getSettings(): BlackHoleSettings;
  /** Pointer position over the hero, -1 to 1 on each axis (0, 0 = centre or gone): the camera swings toward it. */
  setPointer(x: number, y: number): void;
  /** Play the opening again. */
  replayIntro(): void;
  dispose(): void;
};

/** Traced pixels to start from: what an integrated laptop GPU (Intel Iris Plus) holds at 60 fps. */
const START_PIXELS = 1.3e6;
/** The governor never traces at less than this share of renderScale. */
const MIN_QUALITY = 0.45;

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

/**
 * Mounts a canvas in `container` (which should be positioned) and draws the black hole into it. Throws when WebGL 2
 * is not available, so the caller can keep its fallback.
 */
export function createBlackHole(container: HTMLElement, options: BlackHoleOptions = {}): BlackHoleApi {
  let settings: BlackHoleSettings = { ...DEFAULT_SETTINGS, ...options.settings };
  const adaptive = options.adaptive ?? true;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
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
  container.appendChild(canvas);

  // light paths, worked out once on the CPU (about a fifth of a second)
  const tables = buildGeodesicTables(settings.distance);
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
  draw(bakeThreadsMat, threadsTarget);
  draw(bakeFieldsMat, fieldsTarget);
  bakeThreadsMat.dispose();
  bakeFieldsMat.dispose();

  const sceneTarget = new WebGLRenderTarget(1, 1, TARGET_OPTIONS);
  let mips: WebGLRenderTarget[] = [];


  // ---------------------------------------------------------------- sizes

  let canvasW = 1;
  let canvasH = 1;
  // Share of renderScale actually traced, set by the governor below. It starts from a pixel budget that a laptop's
  // integrated GPU holds at 60 fps, then follows the measured frame rate.
  let quality = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, settings.maxDpr);
    const w = Math.max(1, Math.round(container.clientWidth * dpr));
    const h = Math.max(1, Math.round(container.clientHeight * dpr));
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
    if (!running) renderFrame(0);
  };

  // ---------------------------------------------------------------- settings → uniforms

  // pointer swing: the target follows the pointer, the camera eases toward it every frame
  const swingTarget = new Vector2();
  const swing = new Vector2();

  const applyCamera = () => {
    const s = settings;
    const inc = (Math.min(Math.max(s.inclination - swing.y * s.parallaxY, 30), 89.5) * Math.PI) / 180;
    const az = ((s.azimuth + swing.x * s.parallaxX) * Math.PI) / 180;
    const roll = (s.roll * Math.PI) / 180;
    const pos = new Vector3(Math.sin(inc) * Math.cos(az), Math.cos(inc), Math.sin(inc) * Math.sin(az)).multiplyScalar(
      s.distance,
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
    (sceneUniforms.uShift.value as Vector2).set(s.shiftX, s.shiftY);
    sceneUniforms.uRoll.value = roll;
    // the dust lane's plane: the disk's, turned by hazeTilt about the line of sight, centred on the hole's elevation
    const tilt = (s.hazeTilt * Math.PI) / 180;
    const hazeNormal = new Vector3(0, 1, 0).applyAxisAngle(fwd, tilt);
    (sceneUniforms.uHazeNormal.value as Vector3).copy(hazeNormal);
    sceneUniforms.uHazeCenter.value = Math.asin(fwd.dot(hazeNormal)) + (s.hazeOffset * Math.PI) / 180;
    sceneUniforms.uPixAngle.value = (2 * ty) / res.y;
    if (s.distance !== tableDistance) {
      tables.setCameraDistance(s.distance);
      tableDistance = s.distance;
      endsTex.needsUpdate = true;
    }
  };

  const applySettings = () => {
    const s = settings;
    const u = sceneUniforms;
    u.uRin.value = s.innerRadius;
    u.uRout.value = s.outerRadius;
    u.uFalloff.value = s.falloff;
    u.uDiskGain.value = s.diskGain;
    u.uDensity.value = s.density;
    u.uSpin.value = s.spin;
    u.uDoppler.value = s.doppler;
    u.uStrands.value = s.strands;
    u.uFilamentScale.value = s.filamentScale;
    (u.uHot.value as Vector3).copy(linearColor(s.hot));
    (u.uWarm.value as Vector3).copy(linearColor(s.warm));
    (u.uEmber.value as Vector3).copy(linearColor(s.ember));
    (u.uDust.value as Vector3).copy(linearColor(s.dust));
    u.uDustGain.value = s.dustGain;
    u.uDustInner.value = s.dustInner;
    u.uDustOuter.value = s.dustOuter;
    u.uStarGain.value = s.starGain;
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
    u.uSpinDir.value = s.spinDirection < 0 ? -1 : 1;
    u.uDebug.value = s.debug;
    u.uSecondaryInner.value = s.secondaryInner;
    u.uPhotonRing.value = s.photonRing;
    u.uHaze.value = s.haze;
    (u.uHazeColor.value as Vector3).copy(linearColor(s.hazeColor));
    u.uHazeWidth.value = (s.hazeWidth * Math.PI) / 180;
    const c = compositeUniforms;
    c.uBloomStrength.value = s.bloom;
    (c.uBloomTint.value as Vector3).copy(linearColor(s.bloomTint));
    c.uExposure.value = s.exposure;
    c.uTone.value = s.toneMapping === "agx" ? 1 : 0;
    c.uSaturation.value = s.saturation;
    c.uContrast.value = s.contrast;
    (c.uWhite.value as Vector3).set(1 + 0.12 * s.warmth, 1, 1 - 0.12 * s.warmth);
    c.uVignette.value = s.vignette;
    c.uGrain.value = s.grain;
    upUniforms.uWeight.value = 0.35 + 0.75 * s.bloomRadius;
    const p = sparkles.uniforms;
    p.uGain.value = s.sparkles;
    p.uSize.value = s.sparkleSize;
    p.uAperture.value = s.bokeh;
    p.uMaxBokeh.value = s.bokehMax;
    p.uFar.value = s.sparkleFarSide;
    p.uFrontBack.value = s.sparkleFrontBack;
    (p.uGold.value as Vector3).copy(linearColor(s.sparkleGold));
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
  let introT = options.intro === false || options.reduced ? -1 : 0;
  const setIgnite = (radius: number, stars: number) => {
    sceneUniforms.uIgniteR.value = radius;
    sparkles.uniforms.uIgniteR.value = radius;
    sceneUniforms.uStarFade.value = stars;
    // the dust lane arrives with the outer dust, after the gas
    sceneUniforms.uHazeFade.value = Math.min(Math.max((radius - 14) / 22, 0), 1);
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

  let time = 0;
  let frame = 0;
  const renderFrame = (dt: number) => {
    time += dt;
    frame++;
    sceneUniforms.uTime.value = time + settings.timeOffset;
    compositeUniforms.uFrame.value = frame % 4096;
    advanceIntro(dt);
    if (swing.distanceToSquared(swingTarget) > 1e-8) {
      swing.lerp(swingTarget, 1 - Math.exp(-dt * 2.4));
      applyCamera();
    }

    draw(sceneMat, sceneTarget);
    if (settings.sparkles > 0) {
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
  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    renderFrame(dt);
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
  const start = () => {
    if (running || options.reduced) return;
    running = true;
    last = 0;
    windowStart = 0;
    windowFrames = 0;
    warmup = 2;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  const ro = new ResizeObserver(() => resize());
  ro.observe(container);
  if (introT === 0) setIgnite(settings.innerRadius - 0.8, 0);
  applySettings();
  resize();
  if (options.reduced) renderFrame(0);
  else start();

  return {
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
      else if (!running) renderFrame(0);
    },
    getSettings: () => ({ ...settings }),
    setPointer(x, y) {
      if (options.reduced) return;
      swingTarget.set(Math.min(Math.max(x, -1), 1), Math.min(Math.max(y, -1), 1));
    },
    replayIntro() {
      if (options.reduced) return;
      introT = 0;
      setIgnite(settings.innerRadius - 0.8, 0);
      if (!running) start();
    },
    dispose() {
      stop();
      ro.disconnect();
      for (const m of mips) m.dispose();
      sceneTarget.dispose();
      threadsTarget.dispose();
      fieldsTarget.dispose();
      pathsTex.dispose();
      endsTex.dispose();
      for (const m of [sceneMat, downMat, upMat, compositeMat]) m.dispose();
      sparkles.dispose();
      geometry.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
