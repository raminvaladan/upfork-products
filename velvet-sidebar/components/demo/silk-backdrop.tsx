"use client";

import * as React from "react";

/**
 * "Silk": folded satin ribbons drawn by a small fragment shader (no images), the mood of the reference video.
 * Static by default: it draws once per size and theme. `drift` animates it very slowly at 30 fps.
 * Demo only — the sidebar never imports this.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uBg0;
uniform vec3 uBg1;
uniform vec3 uBase;
uniform vec3 uDeep;
uniform vec3 uHi;
uniform float uShadow;

const int N = 8;
const float PI = 3.14159265;

float hash(float n) { return fract(sin(n * 91.345) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  // Background: a soft vignette so the ribbons float in depth.
  float vig = smoothstep(1.25, 0.15, length(p * vec2(0.8, 1.1)));
  vec3 col = mix(uBg0, uBg1, vig);

  for (int i = 0; i < N; i++) {
    float fi = float(i);
    float r1 = hash(fi + 1.0);
    float r2 = hash(fi + 7.3);
    float r3 = hash(fi + 13.1);

    // Each ribbon runs roughly diagonally, rotated a little differently.
    float ang = -0.62 + (r1 - 0.5) * 0.7;
    float ca = cos(ang), sa = sin(ang);
    vec2 q = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
    q *= 1.15;

    float t = uTime * (0.04 + r2 * 0.03);
    float centre = (fi / float(N - 1) - 0.5) * 1.9
      + 0.22 * sin(q.x * (1.2 + r2 * 1.4) + r3 * 6.2831 + t)
      + 0.09 * sin(q.x * (3.1 + r1 * 2.0) + r2 * 6.2831 - t * 1.3);

    // A twist along the ribbon: where it turns edge-on it narrows and its shading flips.
    float tw = q.x * (1.4 + r3 * 1.6) + r1 * 6.2831 + t * 0.7;
    float c = cos(tw);
    float halfW = (0.15 + r2 * 0.12) * (0.3 + 0.7 * abs(c));
    float d = (q.y - centre) / halfW;
    float aa = 1.6 / (uRes.y * halfW);

    float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(d));

    // The ribbon below is shaded by this one: a soft contact shadow just outside its edges.
    float outside = clamp((abs(d) - 1.0) / 1.6, 0.0, 1.0);
    float contact = (1.0 - inside) * (1.0 - outside) * (1.0 - outside);
    col *= 1.0 - contact * uShadow;

    // Satin: light across the band, bent by the twist; a hot specular line and a thin rim on one edge.
    // Shading follows the twist continuously (no flip line where the ribbon turns over).
    float s = clamp(d, -1.0, 1.0) * clamp(c * 2.5, -1.0, 1.0);
    float lambert = 0.5 + 0.5 * cos((s + 0.45) * 1.25);
    float spec = pow(max(0.0, cos((s + 0.2) * 2.0)), 10.0) * (0.25 + 0.75 * abs(c));
    float rim = (1.0 - smoothstep(0.0, 0.08, abs(abs(d) - 0.96))) * inside * smoothstep(0.0, 0.6, abs(c)) * step(0.0, d * c);

    vec3 ribbon = mix(uDeep, uBase, lambert);
    ribbon += uHi * (spec * 0.38 + rim * 0.5);
    // Ribbons further back sit a touch darker.
    ribbon *= 0.78 + 0.22 * (fi / float(N - 1));

    col = mix(col, ribbon, inside);
  }

  // Fine dither so the big gradients never band.
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

type Palette = { bg0: number[]; bg1: number[]; base: number[]; deep: number[]; hi: number[]; shadow: number };

const PALETTES: Record<"dark" | "light", Palette> = {
  dark: {
    bg0: [0.02, 0.02, 0.025],
    bg1: [0.09, 0.09, 0.1],
    base: [0.34, 0.34, 0.37],
    deep: [0.035, 0.035, 0.04],
    hi: [0.9, 0.9, 0.95],
    shadow: 0.6,
  },
  light: {
    bg0: [0.84, 0.85, 0.88],
    bg1: [0.95, 0.955, 0.965],
    base: [0.99, 0.99, 1.0],
    deep: [0.72, 0.73, 0.77],
    hi: [1.0, 1.0, 1.0],
    shadow: 0.22,
  },
};

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

export function SilkBackdrop({ theme, drift = false, className }: { theme: "light" | "dark"; drift?: boolean; className?: string }) {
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
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    } catch (err) {
      console.warn("Silk backdrop: WebGL shader failed, using the CSS stand-in.", err instanceof Error ? err.message : err);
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
    const pal = PALETTES[theme];
    gl.uniform3fv(u("uBg0"), pal.bg0);
    gl.uniform3fv(u("uBg1"), pal.bg1);
    gl.uniform3fv(u("uBase"), pal.base);
    gl.uniform3fv(u("uDeep"), pal.deep);
    gl.uniform3fv(u("uHi"), pal.hi);
    gl.uniform1f(u("uShadow"), pal.shadow);
    const uRes = u("uRes");
    const uTime = u("uTime");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    const start = performance.now();
    const draw = (time: number) => {
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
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
      draw(drift && !reduce ? (performance.now() - start) / 1000 : 0);
    });
    ro.observe(canvas);

    if (drift && !reduce) {
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (document.hidden || now - last < 33) return;
        last = now;
        draw((now - start) / 1000);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      // Free what we made but keep the context: the same canvas can mount again (React's dev double effects).
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [theme, drift]);

  return (
    <div className={className} aria-hidden="true" data-theme-silk={theme}>
      {failed ? (
        <div className="silk-fallback" data-theme={theme} />
      ) : (
        <canvas ref={canvasRef} className="silk-canvas" />
      )}
    </div>
  );
}
