/**
 * The WebGL2 pipeline, by hand: one fullscreen triangle and three kinds of pass.
 *
 *   scene (HDR, renderScale × the canvas) → bloom down (mip chain, 13 taps) → bloom up (tent, additive)
 *     → composite to the canvas (exposure, tonemap, grain, vignette, dither, sRGB)
 *
 * Targets are R11F_G11F_B10F (or RGBA16F) where the GPU can render to floats (nearly everywhere); otherwise 8-bit
 * with the scene scaled down by ENCODE_8BIT so highlights still fit. Programs compile in parallel when KHR_parallel_shader_compile
 * is there: `ready()` turns true when they have, and nothing blocks the main thread waiting for the driver.
 */
import { LANE_TEX_W } from "./lanes";
import { bloomDownFrag, bloomUpFrag, compositeFrag, fullscreenVert, sceneFrag } from "./shaders";
import type { Uniforms } from "./uniforms";

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
type Program = { p: WebGLProgram; loc: (name: string) => WebGLUniformLocation | null };

const ENCODE_8BIT = 0.125;
const COMPLETION_STATUS_KHR = 0x91b1;

export type Renderer = {
  readonly gl: WebGL2RenderingContext;
  /** Half-float targets (true) or the 8-bit fallback. */
  readonly float: boolean;
  /** Programs compiled and linked (checking never blocks). Throws if one failed. */
  ready(): boolean;
  /** Canvas backing size in pixels, and its CSS height (lane widths are given in CSS pixels). */
  resize(width: number, height: number, cssHeight: number): void;
  setQuality(renderScale: number, mips: number): void;
  /** Per-lane parameters (gl/lanes.ts), LANE_TEX_W × 6 RGBA floats. */
  setLanes(data: Float32Array): void;
  render(u: Uniforms): void;
  /** GPU milliseconds per frame (scene + bloom + composite), sampled every few frames; 0 when the GPU can't say. */
  gpuMs(): number;
  /** Frees every GPU object; `loseContext` also releases the context itself (unmount). */
  dispose(loseContext?: boolean): void;
};

/** A page canvas, or one handed to a worker. */
export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

export function createRenderer(canvas: AnyCanvas): Renderer {
  const ctx = (canvas as HTMLCanvasElement).getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  });
  if (!ctx) throw new Error("WebGL2 is not available");
  const gl: WebGL2RenderingContext = ctx;

  const parallel = !!gl.getExtension("KHR_parallel_shader_compile");
  // GPU timing (where the browser allows it): one query in flight, read back when it's ready.
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  let query: WebGLQuery | null = null;
  let gpu = 0;
  let frames = 0;
  // EXT_color_buffer_float makes R11F_G11F_B10F renderable too; the half-float extension alone gives RGBA16F only.
  let small = !!gl.getExtension("EXT_color_buffer_float");
  let float = small || !!gl.getExtension("EXT_color_buffer_half_float");

  const vao = gl.createVertexArray();
  const shaders: WebGLShader[] = [];
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) throw new Error("createShader failed");
    gl.shaderSource(s, src);
    gl.compileShader(s);
    shaders.push(s);
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, fullscreenVert);
  const programs: Program[] = [];
  const pending: { p: WebGLProgram; fs: WebGLShader; name: string }[] = [];
  const program = (src: string, name: string): Program => {
    const fs = compile(gl.FRAGMENT_SHADER, src);
    const p = gl.createProgram();
    if (!p) throw new Error("createProgram failed");
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    pending.push({ p, fs, name });
    const locs = new Map<string, WebGLUniformLocation | null>();
    const prog = {
      p,
      loc: (n: string) => {
        let l = locs.get(n);
        if (l === undefined) locs.set(n, (l = gl.getUniformLocation(p, n)));
        return l;
      },
    };
    programs.push(prog);
    return prog;
  };
  const scene = program(sceneFrag, "scene");
  const down = program(bloomDownFrag, "bloom-down");
  const up = program(bloomUpFrag, "bloom-up");
  const comp = program(compositeFrag, "composite");
  let linked = false;

  function ready() {
    if (linked) return true;
    if (parallel && pending.some(({ p }) => !gl.getProgramParameter(p, COMPLETION_STATUS_KHR))) return false;
    for (const { p, fs, name } of pending) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(p) || "unknown error";
        throw new Error(`Lightfall: the ${name} shader failed to compile: ${log}`);
      }
    }
    linked = true;
    return true;
  }

  /* ------------------------------------------------------------- targets */

  const laneTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, laneTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, LANE_TEX_W, 6, 0, gl.RGBA, gl.FLOAT, null);

  const black = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, black);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  function makeTarget(w: number, h: number): Target {
    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) throw new Error("out of GPU memory");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // R11F_G11F_B10F: HDR at half the bandwidth of RGBA16F (the composite is bandwidth-bound on integrated GPUs).
    if (float && small) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null);
    else if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    // Asking the driver is a round trip to the GPU: once per format is enough.
    if (float && !verified && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      // Advertised but not renderable after all: try half floats, then 8-bit, for good.
      gl.deleteTexture(tex);
      gl.deleteFramebuffer(fbo);
      if (small) small = false;
      else float = false;
      return makeTarget(w, h);
    }
    verified = true;
    return { tex, fbo, w, h };
  }
  const freeTarget = (t: Target) => {
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  };

  let width = 1;
  let height = 1;
  let cssHeight = 1;
  let scale = 0.85;
  let mipCount = 4;
  let sceneT: Target | null = null;
  let mips: Target[] = [];

  let verified = false;
  // Targets are rebuilt lazily, once, before the next frame: a resize and a quality change in the same tick (or
  // the first configure at 1×1) never allocate twice.
  let dirty = true;
  function rebuild() {
    dirty = false;
    if (sceneT) freeTarget(sceneT);
    mips.forEach(freeTarget);
    const sw = Math.max(1, Math.round(width * scale));
    const sh = Math.max(1, Math.round(height * scale));
    sceneT = makeTarget(sw, sh);
    mips = [];
    let w = sw;
    let h = sh;
    for (let i = 0; i < mipCount; i++) {
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
      mips.push(makeTarget(w, h));
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* ------------------------------------------------------------- passes */

  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const bindTex = (unit: number, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };
  const into = (t: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : width, t ? t.h : height);
  };

  function render(u: Uniforms) {
    if (!ready()) return;
    if (dirty || !sceneT) rebuild();
    if (!sceneT) return;
    const encode = float ? 1 : ENCODE_8BIT;
    if (timer && query && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(query);
      query = null;
    }
    const timing = !!timer && !query && ++frames % 10 === 0;
    if (timing) {
      query = gl.createQuery();
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    }
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);

    // 1. Scene
    into(sceneT);
    gl.useProgram(scene.p);
    const L = scene.loc;
    bindTex(2, laneTex);
    gl.uniform1i(L("uLaneTex"), 2);
    gl.uniform2f(L("uRes"), sceneT.w, sceneT.h);
    gl.uniform1f(L("uCssPx"), 1 / Math.max(1, cssHeight));
    gl.uniform1f(L("uLaneTime"), u.laneTime);
    gl.uniform1f(L("uClock"), u.clock);
    gl.uniform1f(L("uHorizon"), u.horizon);
    gl.uniform1f(L("uVanish"), u.vanish);
    gl.uniform1f(L("uCx"), u.cx);
    gl.uniform1f(L("uColW"), u.colW);
    gl.uniform3fv(L("uShift"), u.shift);
    gl.uniform3fv(L("uLanes"), u.lanes);
    gl.uniform1f(L("uFloorLen"), u.floorLen);
    gl.uniform1f(L("uConverge"), u.converge);
    gl.uniform1f(L("uFlash"), u.flash);
    gl.uniform1f(L("uRing"), u.ring);
    gl.uniform3fv(L("uPal"), u.pal);
    gl.uniform3fv(L("uAccent"), u.accent);
    gl.uniform3fv(L("uCore"), u.core);
    gl.uniform1f(L("uAccentShare"), u.accentShare);
    gl.uniform1f(L("uGain"), u.gain);
    gl.uniform1f(L("uHaze"), u.haze);
    gl.uniform1f(L("uGrid"), u.grid);
    gl.uniform1f(L("uFinality"), u.finality);
    gl.uniform3fv(L("uPointer"), u.pointer);
    gl.uniform4fv(L("uMask"), u.mask);
    gl.uniform4fv(L("uPulses"), u.pulses);
    gl.uniform1i(L("uPulseCount"), u.pulseCount);
    gl.uniform1f(L("uEncode"), encode);
    draw();

    // 2. Bloom
    const bloom = u.bloomOn && mips.length > 0;
    if (bloom) {
      gl.useProgram(down.p);
      gl.uniform1i(down.loc("uSrc"), 0);
      gl.uniform1f(down.loc("uDecode"), 1 / encode);
      let src: Target = sceneT;
      mips.forEach((m, i) => {
        into(m);
        bindTex(0, src.tex);
        gl.uniform2f(down.loc("uTexel"), 1 / src.w, 1 / src.h);
        if (i === 0) gl.uniform2f(down.loc("uThreshold"), 0.06, 0.9);
        else gl.uniform2f(down.loc("uThreshold"), 0, 0);
        draw();
        src = m;
      });
      gl.useProgram(up.p);
      gl.uniform1i(up.loc("uSrc"), 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = mips.length - 1; i > 0; i--) {
        into(mips[i - 1]);
        bindTex(0, mips[i].tex);
        gl.uniform2f(up.loc("uTexel"), 1 / mips[i].w, 1 / mips[i].h);
        gl.uniform1f(up.loc("uRadius"), 1);
        gl.uniform1f(up.loc("uWeight"), 1);
        draw();
      }
      gl.disable(gl.BLEND);
    }

    // 3. Composite
    into(null);
    gl.useProgram(comp.p);
    const C = comp.loc;
    bindTex(0, sceneT.tex);
    bindTex(1, bloom ? mips[0].tex : black);
    gl.uniform1i(C("uScene"), 0);
    gl.uniform1i(C("uBloom"), 1);
    gl.uniform2f(C("uRes"), width, height);
    gl.uniform1f(C("uDecode"), 1 / encode);
    gl.uniform1f(C("uExposure"), u.exposure);
    gl.uniform1f(C("uBloomStrength"), bloom ? u.bloom : 0);
    gl.uniform1f(C("uReflect"), bloom ? u.reflect : 0);
    gl.uniform1f(C("uHorizonUv"), 1 - u.horizon);
    gl.uniform1f(C("uGrain"), u.grain);
    gl.uniform1f(C("uVignette"), u.vignette);
    gl.uniform1f(C("uLight"), u.light);
    gl.uniform1f(C("uSeed"), u.seed);
    gl.uniform3fv(C("uBg"), u.bg);
    gl.uniform3fv(C("uPaper"), u.paper);
    draw();
    if (timing && query && timer) gl.endQuery(timer.TIME_ELAPSED_EXT);
  }

  return {
    gl,
    get float() {
      return float;
    },
    ready,
    resize(w, h, ch) {
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      if (w === width && h === height && ch === cssHeight) return;
      width = w;
      height = h;
      cssHeight = ch;
      canvas.width = w;
      canvas.height = h;
      dirty = true;
    },
    setQuality(s, m) {
      const nextScale = Math.min(1, Math.max(0.25, s));
      const nextMips = Math.max(0, Math.min(6, Math.round(m)));
      if (nextScale === scale && nextMips === mipCount) return;
      scale = nextScale;
      mipCount = nextMips;
      dirty = true;
    },
    setLanes(data) {
      gl.bindTexture(gl.TEXTURE_2D, laneTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LANE_TEX_W, 6, gl.RGBA, gl.FLOAT, data);
    },
    render,
    gpuMs: () => gpu,
    dispose(loseContext = false) {
      if (query) gl.deleteQuery(query);
      if (sceneT) freeTarget(sceneT);
      mips.forEach(freeTarget);
      sceneT = null;
      mips = [];
      programs.forEach(({ p }) => gl.deleteProgram(p));
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteTexture(black);
      gl.deleteTexture(laneTex);
      gl.deleteVertexArray(vao);
      if (loseContext) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
