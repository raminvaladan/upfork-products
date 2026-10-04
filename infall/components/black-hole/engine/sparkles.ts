import {
  BufferGeometry,
  CustomBlending,
  Float32BufferAttribute,
  GLSL3,
  OneFactor,
  Points,
  RawShaderMaterial,
  Vector3,
  type IUniform,
} from "three";

/**
 * Gold dust round the disk: a few tens of thousands of sparks on Kepler orbits in a thin, flared band beyond the
 * bright gas. Each is projected with the same camera as the ray tracer and bent by the thin-lens equation, so the
 * far side of the band rises over the hole like the disk does, and nothing behind the hole shows through its
 * shadow. Sparks far from the focus plane (the hole) open into soft bokeh discs. They are drawn additively into the
 * HDR frame before bloom, so the brightest ones glow.
 */

const vert = /* glsl */ `
precision highp float;
#define TAU 6.28318530717959
#define B_CRIT 2.59807621135332

// r, angle at t = 0, height above the disk plane
in vec3 position;
// size (pixels in a 1080-row frame), brightness, colour 0…1, twinkle phase
in vec4 look;

uniform vec3 uCamPos;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamFwd;
uniform vec2 uTanHalf;
uniform vec2 uShift;
uniform vec2 uRes;
uniform float uTime;
uniform float uSpin;
uniform float uSpinDir;
uniform float uGain;
uniform float uSize;
uniform float uAperture;
uniform float uMaxBokeh;
uniform float uFar;
uniform float uFrontBack;
uniform float uIgniteR;
uniform vec3 uGold;
uniform vec3 uPale;
uniform vec3 uWhite;

out vec3 vColor;
out float vRadius;
out float vBokeh;

void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
  vColor = vec3(0.0);
  vRadius = 0.0;
  vBokeh = 0.0;
}

void main() {
  float r = position.x;
  float th = position.y + uSpinDir * mod(uSpin * pow(r, -1.5) * uTime, TAU);
  vec3 P = vec3(r * cos(th), position.z, r * sin(th));
  vec3 d = P - uCamPos;
  float z = dot(d, uCamFwd);
  if (z < 1.0) {
    hide();
    return;
  }
  float Dl = length(uCamPos);
  vec2 ang = vec2(dot(d, uCamRight), dot(d, uCamUp)) / z;
  float Dls = z - Dl;
  float mag = 1.0;
  float far = 1.0;
  if (Dls > 0.0) {
    // the far side of the band is lifted over the hole like the disk; keep it quieter so it reads as depth
    far = mix(1.0, uFar, smoothstep(0.0, 6.0, Dls));
    // behind the hole: the brighter image of a point lens, pushed out past the Einstein ring
    float te2 = 2.0 * Dls / (Dl * z);
    float beta = max(length(ang), 1e-5);
    float tp = 0.5 * (beta + sqrt(beta * beta + 4.0 * te2));
    ang *= tp / beta;
    float u = beta / sqrt(te2);
    mag = min((u * u + 2.0) / (2.0 * u * sqrt(u * u + 4.0)) + 0.5, 3.0);
    // what still lands on the shadow is behind it
    if (length(ang) < 1.06 * B_CRIT / Dl) {
      hide();
      return;
    }
  }

  float px = uRes.y / 1080.0;
  float base = look.x * uSize * px;
  // circle of confusion with the focus on the hole: near and far sparks open into discs
  float coc = min(0.5 * uAperture * abs(1.0 / z - 1.0 / Dl) * uRes.y, uMaxBokeh * px);
  float rad = max(base, coc);
  vBokeh = smoothstep(1.5 * base, 4.0 * base, coc);
  float energy = max((base * base) / (rad * rad), 0.05);

  vec3 col = look.z < 0.6 ? mix(uGold, uPale, look.z / 0.6) : mix(uPale, uWhite, (look.z - 0.6) / 0.4);
  float tw = 0.78 + 0.22 * sin(uTime * (0.6 + 1.8 * fract(look.w * 7.31)) + look.w);
  float lit = smoothstep(uIgniteR, uIgniteR * 0.8, r);
  float near = smoothstep(2.0, 9.0, z);
  // the dust shows mainly to the sides of the hole, as a band: sparks well in front of it or behind it are quieter
  float side = mix(uFrontBack, 1.0, exp(-Dls * Dls / 120.0));
  vColor = col * (uGain * look.y * mag * energy * tw * lit * near * far * side);
  vRadius = rad;
  gl_PointSize = 2.0 * rad + 3.0;
  gl_Position = vec4(ang / uTanHalf + uShift, 0.0, 1.0);
}
`;

const frag = /* glsl */ `
precision highp float;
in vec3 vColor;
in float vRadius;
in float vBokeh;
out vec4 fragColor;

void main() {
  // pixels from the spark's centre
  float d = length(gl_PointCoord * 2.0 - 1.0) * (vRadius + 1.5);
  // in focus: a soft point; out of focus: a flat disc with a faintly brighter rim, like lens bokeh
  float core = exp(-2.0 * d * d / max(vRadius * vRadius, 0.36));
  float disc = smoothstep(vRadius + 0.8, vRadius - 0.8, d) * (0.8 + 0.2 * smoothstep(0.5 * vRadius, vRadius, d));
  float a = mix(core, disc, vBokeh);
  if (a < 0.003) discard;
  // alpha 0: the frame's alpha holds the shadow mask, which the additive dust must not touch
  fragColor = vec4(vColor * a, 0.0);
}
`;

/** Small seeded PRNG, so the dust is the same on every load. */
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

export type SparkleField = {
  points: Points;
  uniforms: Record<string, IUniform>;
  /** Re-deal the dust (count or band changed). */
  rebuild(count: number, inner: number, outer: number, thickness: number): void;
  dispose(): void;
};

/** `camera` holds the ray tracer's own uniform objects (camera, time, spin), shared so both always agree. */
export function createSparkles(camera: Record<string, IUniform>): SparkleField {
  const uniforms: Record<string, IUniform> = {
    ...camera,
    uGain: { value: 1 },
    uSize: { value: 1 },
    uAperture: { value: 0.3 },
    uMaxBokeh: { value: 7 },
    uFar: { value: 0.3 },
    uFrontBack: { value: 0.25 },
    uIgniteR: { value: 1e4 },
    uGold: { value: new Vector3(1, 0.6, 0.25) },
    uPale: { value: new Vector3(1, 0.8, 0.55) },
    uWhite: { value: new Vector3(1, 0.95, 0.88) },
  };
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });
  const geometry = new BufferGeometry();
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  const rebuild = (count: number, inner: number, outer: number, thickness: number) => {
    const rand = mulberry32(0x1f2e3d);
    const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand());
    const pos = new Float32Array(count * 3);
    const look = new Float32Array(count * 4);
    // How thickly the dust lies, round the orbit and across it: a few broad swells multiplied together, each drifting
    // round as the radius grows, so some stretches of the band are crowded with sparks and others nearly bare, as
    // dust is in the sky. 1 is the thickest; the thinnest stretches keep 0.4 of it, so none is ever bare.
    const swells = Array.from({ length: 4 }, () => ({
      k: 1 + Math.floor(rand() * 4),
      phase: rand() * Math.PI * 2,
      twist: (rand() - 0.5) * 8,
    }));
    const density = (r: number, th: number) => {
      const x = (r - inner) / (outer - inner);
      let d = 1;
      for (const w of swells) d *= 0.55 + 0.45 * Math.sin(w.k * th + w.phase + w.twist * x);
      return Math.min(1, Math.max(0.4, Math.pow(d / 0.22, 0.7)));
    };
    // somewhere in the annulus, more often where the dust is thick
    const place = (): [number, number] => {
      for (;;) {
        const r = inner + (outer - inner) * Math.pow(rand(), 0.85);
        const th = rand() * Math.PI * 2;
        if (rand() < density(r, th)) return [r, th];
      }
    };
    // Most sparks gather in clusters strung along the band (glitter): a few rich ones and many poor ones, each drawn
    // out along its orbit into a streak. The rest are scattered between them.
    const clusters = Array.from({ length: Math.max(8, Math.round(count / 110)) }, () => {
      const [r, th] = place();
      return { r, th, spread: 0.2 + rand() * 0.8, streak: 2 + rand() * 3.5, weight: 0.3 + Math.pow(rand(), 2.5) * 2 };
    });
    const totals: number[] = [];
    clusters.reduce((sum, c) => (totals.push(sum + c.weight), sum + c.weight), 0);
    const pick = () => {
      const v = rand() * totals[totals.length - 1];
      let lo = 0;
      let hi = totals.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (totals[mid] < v) lo = mid + 1;
        else hi = mid;
      }
      return clusters[lo];
    };
    for (let i = 0; i < count; i++) {
      let r: number;
      let th: number;
      if (rand() < 0.66) {
        const c = pick();
        r = Math.max(inner, c.r + gauss() * c.spread);
        th = c.th + (gauss() * c.spread * c.streak) / c.r;
      } else [r, th] = place();
      const y = gauss() * (thickness * r + 0.04);
      const bright = rand();
      pos[i * 3] = r;
      pos[i * 3 + 1] = th;
      pos[i * 3 + 2] = y;
      look[i * 4] = 0.7 + 2.4 * Math.pow(bright, 4);
      look[i * 4 + 1] = 0.3 + 3.2 * Math.pow(bright, 6);
      look[i * 4 + 2] = rand() < 0.08 ? 0.95 : rand() * 0.75;
      look[i * 4 + 3] = rand() * Math.PI * 2;
    }
    geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
    geometry.setAttribute("look", new Float32BufferAttribute(look, 4));
    geometry.setDrawRange(0, count);
  };

  return {
    points,
    uniforms,
    rebuild,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
