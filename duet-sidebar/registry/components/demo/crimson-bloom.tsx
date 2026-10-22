"use client";

import * as React from "react";

/**
 * "Crimson Bloom": glossy folded ribbons on black with bright rims and a near-black top, drawn by a small fragment
 * shader (no images, no box edges). A light version (blush-pearl folds on warm white) and a palette per glass tint.
 * Static by default: it draws once per size, theme and tint. `drift` moves it very slowly at 30 fps.
 * Demo only: the sidebar never imports this.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBg0;
uniform vec3 uBg1;
uniform vec3 uBase;
uniform vec3 uDeep;
uniform vec3 uHi;
uniform float uShadow;
uniform float uTop;

// A fanned stack of silk sheets: every sheet follows one shared flowing curve, offset a little from the last and
// painted over it, so what shows is a stack of edges, each with a thin bright rim and a soft shadow on the sheet below.
const int N = 20;

float hash(float n) { return fract(sin(n * 91.345) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float t = uTime * 0.04;
  float px = 1.0 / uRes.y;

  // Broad light from the upper left over the whole stage.
  float light = clamp(0.95 - 0.42 * uv.x + 0.35 * (uv.y - 0.45), 0.35, 1.0);
  vec3 col = mix(uBg0, uBg1, smoothstep(1.2, 0.0, length(p - vec2(0.2, -0.1))));

  for (int i = 0; i < N; i++) {
    float fi = float(i) / float(N - 1);
    float r1 = hash(float(i) + 2.1);
    // The fan: each sheet turns a little further and its curve shifts phase, so the stack opens like petals.
    float ang = -0.75 + fi * 0.55;
    float ca = cos(ang), sa = sin(ang);
    vec2 q = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
    float centre = (fi - 0.55) * 1.35
      + 0.32 * sin(q.x * 1.55 + fi * 2.2 + t)
      + 0.1 * sin(q.x * 3.4 - fi * 3.1 - t * 1.4);
    // Folding: where the sheet turns edge-on it narrows.
    float tw = q.x * 1.35 + fi * 2.6 + r1 * 0.8 + t * 0.6;
    float c = cos(tw);
    // |c| without the cusp, so an edge never kinks where the sheet turns.
    float ac = sqrt(c * c + 0.02);
    float halfW = 0.2 * (0.42 + 0.58 * ac);
    float d = (q.y - centre) / halfW;
    float aa = 1.4 * px / halfW;
    float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(d));

    // The sheet below darkens just outside this one's edges.
    float out1 = clamp((abs(d) - 1.0) * halfW / 0.07, 0.0, 1.0);
    col *= 1.0 - (1.0 - inside) * (1.0 - out1) * uShadow;

    // Shading follows the twist continuously (a smooth turn, never a crease where the sheet flips).
    float tc = clamp(c * 2.5, -1.0, 1.0);
    float s = clamp(d, -1.0, 1.0) * tc;
    float face = 0.5 + 0.5 * cos((s + 0.3) * 1.35);
    face *= mix(0.62, 1.0, ac) * light;
    vec3 sheet = mix(uDeep, uBase, clamp(face * 1.3, 0.0, 1.0));
    float gloss = pow(max(0.0, cos((s + 0.05) * 2.2)), 12.0) * (0.3 + 0.7 * ac) * light;
    float rim = (1.0 - smoothstep(0.0, aa * 2.2, abs(abs(d) - 1.0 + aa * 1.2))) * smoothstep(0.1, 0.5, ac);
    float litEdge = smoothstep(-0.3, 0.3, d * tc);
    sheet += uHi * (gloss * 0.42 + rim * mix(0.35, 0.95, light) * mix(0.35, 1.0, litEdge));
    col = mix(col, sheet, inside);
  }

  // The top of the stage falls into shadow (the reference's near-black top quarter).
  col = mix(col, uBg0, smoothstep(0.62, 0.98, uv.y) * uTop);

  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

type Palette = { bg0: number[]; bg1: number[]; base: number[]; deep: number[]; hi: number[]; shadow: number; top: number };

const hexToRgb = (hex: string) => {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
};
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * t);

/** A palette from the glass tint, so the stage always matches the glass. */
export function bloomPalette(theme: "light" | "dark", tint: string): Palette {
  const graphite = tint === "#6b6f78";
  const base = graphite ? [0.4, 0.41, 0.45] : hexToRgb(tint);
  if (theme === "dark") {
    return {
      bg0: [0.008, 0.004, 0.006],
      bg1: mix([0.03, 0.02, 0.025], base, 0.05),
      base: mix(base, [1, 1, 1], graphite ? 0 : 0.08).map((x) => Math.min(1, x * 1.12)),
      deep: base.map((x) => x * 0.16),
      hi: mix(base, [1, 1, 1], 0.78),
      shadow: 0.55,
      top: 0.9,
    };
  }
  return {
    bg0: mix([0.98, 0.96, 0.95], base, 0.05),
    bg1: mix([1, 0.99, 0.985], base, 0.02),
    base: mix([1, 0.99, 0.985], base, 0.1),
    deep: mix([0.94, 0.9, 0.9], base, 0.36),
    hi: [1, 1, 1],
    shadow: 0.2,
    top: 0,
  };
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

export function CrimsonBloom({
  theme,
  tint = "#d3122f",
  drift = false,
  className,
}: {
  theme: "light" | "dark";
  tint?: string;
  drift?: boolean;
  className?: string;
}) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
    if (!gl) {
      setFailed(true);
      return;
    }
    gl.getExtension("OES_standard_derivatives");
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    } catch (err) {
      console.warn("Crimson Bloom: WebGL failed, using the CSS stand-in.", err instanceof Error ? err.message : err);
      setFailed(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const pal = bloomPalette(theme, tint);
    gl.uniform3fv(u("uBg0"), pal.bg0);
    gl.uniform3fv(u("uBg1"), pal.bg1);
    gl.uniform3fv(u("uBase"), pal.base);
    gl.uniform3fv(u("uDeep"), pal.deep);
    gl.uniform3fv(u("uHi"), pal.hi);
    gl.uniform1f(u("uShadow"), pal.shadow);
    gl.uniform1f(u("uTop"), pal.top);
    const uRes = u("uRes");
    const uTime = u("uTime");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const moving = drift && !reduce;
    let raf = 0;
    let last = 0;
    let visible = true;
    const start = performance.now();
    const draw = (time: number) => {
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      // Static: one draw at full CSS resolution. Drifting: half resolution keeps it cheap.
      const scale = moving ? 0.5 : Math.min(window.devicePixelRatio || 1, 1.25);
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };
    size();
    draw(0);
    const ro = new ResizeObserver(() => {
      size();
      draw(moving ? (performance.now() - start) / 1000 : 0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    if (moving) {
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden || now - last < 33) return;
        last = now;
        draw((now - start) / 1000);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      // Free what we made but keep the context: the same canvas can mount again (React's dev double effects).
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [theme, tint, drift]);

  return (
    <div className={className} aria-hidden="true">
      {failed ? <div className="bloom-fallback" data-theme={theme} /> : <canvas ref={canvasRef} className="bloom-canvas" />}
    </div>
  );
}
