// WebGL2 renderer: draws one frame, or two crossfaded, from the atlases; recolours the scarf and adds a rim light.
// Textures hold premultiplied colour. The canvas is transparent; the palette's background is CSS behind it.

import { SCARF_EDGE as E, SCARF_GAMMA, SCARF_MASK as M } from "./scarf";
import type { DrawLayer, PaletteUniforms, Renderer } from "./renderer";

/** A number as a GLSL float literal. */
const f = (v: number) => (Number.isInteger(v) ? `${v}.0` : `${+v.toFixed(4)}`);

const VERT = `#version 300 es
in vec2 aPos;
uniform vec4 uDest;   // x, y, w, h in clip space units (0..1 of the canvas, y down)
out vec2 vUv;         // 0..1 inside the frame
void main() {
  vUv = aPos;
  vec2 p = uDest.xy + aPos * uDest.zw;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform vec4 uRect0;   // frame rect in texture units: x, y, w, h
uniform vec4 uRect1;
uniform float uMix;    // weight of frame 1
uniform vec3 uScarf;   // target colour (sRGB 0..1)
uniform float uScarfAmount;
uniform float uMeanLuma;
uniform vec3 uRim;
uniform float uRimStrength;
uniform vec2 uRimOffset; // towards the light, in frame uv
uniform vec2 uTexel;     // the scarf edge's neighbour distance, in frame uv
uniform vec2 uPx;        // one source pixel, in frame uv
uniform float uSharp;    // contrast-adaptive sharpening, 0 = off
uniform float uMaskView; // 1 = show the scarf mask (debug)
out vec4 outColor;

vec4 frameAt(vec2 uv) {
  vec4 a = texture(uTex0, uRect0.xy + uv * uRect0.zw);
  if (uMix <= 0.0) return a;
  vec4 b = texture(uTex1, uRect1.xy + uv * uRect1.zw);
  return mix(a, b, uMix);
}

float alphaAt(vec2 uv) {
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  return frameAt(uv).a;
}

vec3 rgb2hsv(vec3 c) {
  float mx = max(c.r, max(c.g, c.b));
  float mn = min(c.r, min(c.g, c.b));
  float d = mx - mn;
  float h = 0.0;
  if (d > 1e-6) {
    if (mx == c.r) h = mod((c.g - c.b) / d, 6.0);
    else if (mx == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
    h *= 60.0;
    if (h < 0.0) h += 360.0;
  }
  return vec3(h, mx > 1e-6 ? d / mx : 0.0, mx);
}

float scarfMask(vec3 c) {
  vec3 hsv = rgb2hsv(c);
  float hue = smoothstep(${f(M.hueFrom - M.hueFromFeather)}, ${f(M.hueFrom)}, hsv.x)
            * (1.0 - smoothstep(${f(M.hueTo)}, ${f(M.hueTo + M.hueToFeather)}, hsv.x));
  float low = 1.0 - smoothstep(${f(M.lowBand[0])}, ${f(M.lowBand[1])}, hsv.x);
  float satFloor = ${f(M.satMin)} + ${f(M.satMinLow - M.satMin)} * low;
  float valFloor = ${f(M.valMin)} + ${f(M.valMinLow - M.valMin)} * low;
  return hue
    * smoothstep(satFloor - ${f(M.soft)}, satFloor, hsv.y)
    * smoothstep(valFloor - ${f(M.soft)}, valFloor, hsv.z);
}

float edgeGate(vec3 c) {
  vec3 hsv = rgb2hsv(c);
  return smoothstep(${f(E.hueFrom - E.feather)}, ${f(E.hueFrom)}, hsv.x)
    * (1.0 - smoothstep(${f(E.hueTo)}, ${f(E.hueTo + E.feather)}, hsv.x))
    * smoothstep(${f(E.satMin - E.soft)}, ${f(E.satMin)}, hsv.y)
    * smoothstep(${f(E.valMin - E.soft)}, ${f(E.valMin)}, hsv.z);
}

// Contrast-adaptive sharpening (after AMD's CAS): the frame's own detail lifted against its four neighbours, less
// where the local contrast is already high (no ringing) and not at all on the silhouette (no halo on the background).
vec3 sharpen(vec3 rgb) {
  vec4 n = frameAt(vUv - vec2(0.0, uPx.y));
  vec4 s = frameAt(vUv + vec2(0.0, uPx.y));
  vec4 w = frameAt(vUv - vec2(uPx.x, 0.0));
  vec4 e = frameAt(vUv + vec2(uPx.x, 0.0));
  if (min(min(n.a, s.a), min(w.a, e.a)) < 0.99) return rgb;
  vec3 cn = n.rgb / n.a, cs = s.rgb / s.a, cw = w.rgb / w.a, ce = e.rgb / e.a;
  vec3 mn = min(rgb, min(min(cn, cs), min(cw, ce)));
  vec3 mx = max(rgb, max(max(cn, cs), max(cw, ce)));
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0));
  vec3 avg = (cn + cs + cw + ce) * 0.25;
  return clamp(rgb + (rgb - avg) * amp * uSharp, 0.0, 1.0);
}

float maskAt(vec2 uv) {
  vec4 c = frameAt(uv);
  return c.a < 0.002 ? 0.0 : scarfMask(c.rgb / c.a);
}

void main() {
  vec4 c = frameAt(vUv);
  float a = c.a;
  if (a < 0.002) { outColor = vec4(0.0); return; }
  vec3 rgb = c.rgb / a;
  // The mask reads the frame as it is; the colour is sharpened first, so the recolour keeps the sharpened knit.
  float m = scarfMask(rgb);
  if (uSharp > 0.0 && a > 0.99) rgb = sharpen(rgb);
  if (uScarfAmount > 0.0 || uMaskView > 0.5) {
    // A roughly yellow pixel next to scarf is scarf: its blended edge would otherwise stay mustard.
    float n = max(max(maskAt(vUv + vec2(uTexel.x, 0.0)), maskAt(vUv - vec2(uTexel.x, 0.0))),
                  max(maskAt(vUv + vec2(0.0, uTexel.y)), maskAt(vUv - vec2(0.0, uTexel.y))));
    if (n > m) m = max(m, n * edgeGate(rgb));
  }
  if (uMaskView > 0.5) { outColor = vec4(vec3(m) * a, a); return; }
  if (uScarfAmount > 0.0 && m > 0.0) {
    float l = max(1e-4, dot(rgb, vec3(0.2126, 0.7152, 0.0722)));
    vec3 target = clamp(uScarf * pow(l / uMeanLuma, ${f(SCARF_GAMMA)}), 0.0, 1.0);
    rgb = mix(rgb, target, m * uScarfAmount);
  }
  if (uRimStrength > 0.0) {
    // Where the silhouette falls off towards the light, the edge catches it.
    float lit = alphaAt(vUv + uRimOffset);
    float lit2 = alphaAt(vUv + uRimOffset * 0.5);
    float rim = clamp((1.0 - lit) * 0.65 + (1.0 - lit2) * 0.35, 0.0, 1.0) * uRimStrength;
    rgb = mix(rgb, uRim, rim);
  }
  outColor = vec4(rgb * a, a);
}`;

type Tex = { tex: WebGLTexture; width: number; height: number };

export function supportsWebGL2(canvas?: HTMLCanvasElement): boolean {
  try {
    const c = canvas ?? document.createElement("canvas");
    const gl = c.getContext("webgl2");
    if (!gl) return false;
    if (!canvas) gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export class GLRenderer implements Renderer<Tex> {
  readonly kind = "gl" as const;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private palette: PaletteUniforms = { scarf: [0, 0, 0], scarfAmount: 0, rim: [1, 1, 1], rimStrength: 0, meanLuma: 0.68 };
  private maskView = false;
  private sharpness = 0;
  private lostFlag = false;
  private onLostCb: (() => void) | null = null;
  private onRestoredCb: (() => void) | null = null;
  private readonly onLost = (e: Event) => {
    e.preventDefault();
    this.lostFlag = true;
    this.onLostCb?.();
  };
  private readonly onRestored = () => {
    this.lostFlag = false;
    this.init();
    this.onRestoredCb?.();
  };

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "default",
    });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.init();
  }

  get lost(): boolean {
    return this.lostFlag || this.gl.isContextLost();
  }

  onContext(lost: () => void, restored: () => void): void {
    this.onLostCb = lost;
    this.onRestoredCb = restored;
  }

  setMaskView(on: boolean): void {
    this.maskView = on;
  }

  /** Contrast-adaptive sharpening of Maple's frames, 0 (off) to about 0.8. */
  setSharpness(v: number): void {
    this.sharpness = v;
  }

  setPalette(p: PaletteUniforms): void {
    this.palette = p;
  }

  upload(bitmap: ImageBitmap): Tex {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    const out = { tex, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return out;
  }

  release(t: Tex): void {
    if (!this.gl.isContextLost()) this.gl.deleteTexture(t.tex);
  }

  resize(width: number, height: number): void {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  draw(layers: DrawLayer<Tex>[], mix: number, dest: { x: number; y: number; w: number; h: number }): void {
    const gl = this.gl;
    if (this.lost || !this.program) return;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!layers.length) return;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    const W = this.canvas.width;
    const H = this.canvas.height;
    gl.uniform4f(this.u.uDest, dest.x / W, dest.y / H, dest.w / W, dest.h / H);
    const l0 = layers[0];
    const l1 = layers[1] ?? layers[0];
    const rect = (l: DrawLayer<Tex>) => [l.x / l.handle.width, l.y / l.handle.height, l.w / l.handle.width, l.h / l.handle.height] as const;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, l0.handle.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, l1.handle.tex);
    gl.uniform1i(this.u.uTex0, 0);
    gl.uniform1i(this.u.uTex1, 1);
    gl.uniform4f(this.u.uRect0, ...rect(l0));
    gl.uniform4f(this.u.uRect1, ...rect(l1));
    gl.uniform1f(this.u.uMix, layers.length > 1 ? mix : 0);
    const p = this.palette;
    gl.uniform3f(this.u.uScarf, p.scarf[0], p.scarf[1], p.scarf[2]);
    gl.uniform1f(this.u.uScarfAmount, p.scarfAmount);
    gl.uniform1f(this.u.uMeanLuma, p.meanLuma);
    gl.uniform3f(this.u.uRim, p.rim[0], p.rim[1], p.rim[2]);
    gl.uniform1f(this.u.uRimStrength, p.rimStrength);
    // About 3 source pixels up and to the left, whatever the frame's size on screen.
    gl.uniform2f(this.u.uRimOffset, -3 / l0.w, -3 / l0.h);
    gl.uniform2f(this.u.uTexel, E.reach / l0.w, E.reach / l0.h);
    gl.uniform2f(this.u.uPx, 1 / l0.w, 1 / l0.h);
    gl.uniform1f(this.u.uSharp, this.sharpness);
    gl.uniform1f(this.u.uMaskView, this.maskView ? 1 : 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose(): void {
    const gl = this.gl;
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    // Delete what we made; losing the context here would break a remount on the same canvas (React dev).
    if (!gl.isContextLost()) {
      if (this.program) gl.deleteProgram(this.program);
      if (this.buffer) gl.deleteBuffer(this.buffer);
      if (this.vao) gl.deleteVertexArray(this.vao);
    }
    this.program = null;
  }

  private init(): void {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error(`Maple shader: ${gl.getShaderInfoLog(s)}`);
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "aPos");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`Maple program: ${gl.getProgramInfoLog(program)}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.program = program;
    for (const name of [
      "uDest",
      "uTex0",
      "uTex1",
      "uRect0",
      "uRect1",
      "uMix",
      "uScarf",
      "uScarfAmount",
      "uMeanLuma",
      "uRim",
      "uRimStrength",
      "uRimOffset",
      "uTexel",
      "uPx",
      "uSharp",
      "uMaskView",
    ]) {
      this.u[name] = gl.getUniformLocation(program, name);
    }
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }
}
