
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { AdditiveBlending, Color, ShaderMaterial, Texture, UniformsLib, UniformsUtils, Vector2 } from "three";

// ── from package/src/Cards/CardMaterial.ts ───────────────────────────────────────────────────────────────────────────
/** Tuned values for the cards. Each one is a starting point from the brief, adjusted by eye where noted. */
export const CARD = {
  /** Plane segments: enough for a smooth bend and the wind ripple. */
  SEGMENTS_X: 48,
  SEGMENTS_Y: 32,
  /** Corner radius as a share of the card height (brief: 0.04; 0.05 reads softer at small sizes). */
  CORNER: 0.05,
  /** How far the picture slides toward the pointer while hovered, in UV. */
  PARALLAX: 0.015,
  /** The picture is drawn this much larger than the card, so parallax and RGB split never show an edge. */
  OVERSCAN: 1.045,
  /** Largest RGB split, in UV, reached at full speed. */
  SPLIT_MAX: 0.004,
  /** Largest wind ripple, in world units, reached at full speed. */
  WIND_MAX: 0.02,
  /** One hover light sweep takes this long (seconds), eased out. */
  SWEEP_SECONDS: 0.9,
  /** Strength of the sweep's band of light. */
  SWEEP_STRENGTH: 0.22,
} as const;

const vertexShader = /* glsl */ `
uniform float uBend;
uniform float uWind;
uniform float uWindPhase;
varying vec2 vUv;
#include <common>
#include <fog_pars_vertex>

void main() {
  vUv = uv;
  vec3 p = position;
  // Bend round a vertical cylinder of radius 1 / uBend whose axis is behind the card: the edges curve away from the
  // camera, like a page of the arc itself. Arc length along x is kept, so the card doesn't shrink as it bends.
  if (abs(uBend) > 1e-5) {
    float r = 1.0 / uBend;
    float a = p.x * uBend;
    p.x = r * sin(a);
    p.z = r * (cos(a) - 1.0);
  }
  // Wind: a travelling ripple across the card, its amplitude set by the carousel's speed.
  p.z += sin(position.x * 3.4 - uWindPhase) * uWind * (0.55 + 0.45 * uv.y);
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uMapScale;
uniform sampler2D uMap2;
uniform vec2 uMap2Scale;
uniform float uMix;
uniform float uMap2Video;
uniform vec2 uSize;
uniform float uRadius;
uniform vec3 uBorderColor;
uniform float uBorderAlpha;
uniform float uOpacity;
uniform float uBrightness;
uniform vec3 uDim;
uniform vec2 uParallax;
uniform float uSplit;
uniform float uSweep;
uniform float uSweepStrength;
uniform float uFocus;
uniform vec3 uFocusColor;
uniform float uDefocus;
varying vec2 vUv;
#include <common>
#include <fog_pars_fragment>

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// The picture, cover-fitted and overscanned, with an optional RGB split along the motion.
// uDefocus is a mip bias: the cinematic preset's depth of field, done in the card itself (no extra passes).
vec3 picture(sampler2D map, vec2 uv, vec2 scale) {
  vec2 st = (uv - 0.5) * scale + 0.5;
  vec3 c = texture2D(map, st, uDefocus).rgb;
  if (uSplit != 0.0) {
    vec2 o = vec2(uSplit, 0.0);
    c.r = texture2D(map, st + o, uDefocus).r;
    c.b = texture2D(map, st - o, uDefocus).b;
  }
  return c;
}

void main() {
  vec2 local = (vUv - 0.5) * uSize;
  vec2 pixel = fwidth(local);
  float px = max(max(pixel.x, pixel.y), 1e-6);
  // Rounded rectangle, inset half a pixel so its anti-aliased edge sits inside the geometry.
  // Out of focus, the edge softens along with the picture.
  float edge = px * (1.0 + uDefocus * 3.0);
  float d = roundBox(local, uSize * 0.5 - edge * 0.5, uRadius);
  float alpha = clamp(0.5 - d / edge, 0.0, 1.0);
  if (alpha <= 0.0) discard;

  vec2 uv = vUv + uParallax;
  vec3 color = picture(uMap, uv, uMapScale);
  if (uMix > 0.001) {
    vec3 next = picture(uMap2, uv, uMap2Scale);
    // three.js uploads video frames without sRGB decoding (its own materials decode them in the shader), so a video
    // in uMap2 is decoded here; pictures arrive already linear.
    if (uMap2Video > 0.5) next = sRGBTransferEOTF(vec4(next, 1.0)).rgb;
    color = mix(color, next, uMix);
  }

  // Hover sweep: a soft diagonal band of light crossing once.
  if (uSweepStrength > 0.0) {
    float s = vUv.x + (1.0 - vUv.y) * 0.4;
    float band = exp(-pow((s - mix(-0.35, 1.75, uSweep)) / 0.13, 2.0));
    color += band * uSweepStrength;
  }

  color = mix(uDim, color, uBrightness);

  // 1 px hairline just inside the edge, then the focus ring (2 px, a pixel further in). The hairline is mixed in
  // perceptual (gamma) space, like CSS would, so its 12 % reads as 12 % and not as a bright line.
  float inside = -d / px;
  float hairline = 1.0 - smoothstep(1.0, 1.8, inside);
  vec3 g = pow(max(color, 0.0), vec3(1.0 / 2.2));
  g = mix(g, pow(uBorderColor, vec3(1.0 / 2.2)), hairline * uBorderAlpha);
  color = pow(g, vec3(2.2));
  if (uFocus > 0.0) {
    float ring = smoothstep(1.2, 2.0, inside) * (1.0 - smoothstep(3.6, 4.4, inside));
    color = mix(color, uFocusColor, ring * uFocus);
  }

  gl_FragColor = vec4(color, alpha * uOpacity);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

export type CardUniforms = {
  uMap: { value: Texture | null };
  uMapScale: { value: Vector2 };
  uMap2: { value: Texture | null };
  uMap2Scale: { value: Vector2 };
  uMix: { value: number };
  uMap2Video: { value: number };
  uSize: { value: Vector2 };
  uRadius: { value: number };
  uBorderColor: { value: Color };
  uBorderAlpha: { value: number };
  uOpacity: { value: number };
  uBrightness: { value: number };
  uDim: { value: Color };
  uParallax: { value: Vector2 };
  uSplit: { value: number };
  uSweep: { value: number };
  uSweepStrength: { value: number };
  uFocus: { value: number };
  uFocusColor: { value: Color };
  uDefocus: { value: number };
  uBend: { value: number };
  uWind: { value: number };
  uWindPhase: { value: number };
};

/**
 * One card's material. Every card gets its own instance with its own uniforms, but they all share one GPU program:
 * three.js caches programs by their source, so a clone costs a uniform object, not a compile. That is cheaper than
 * one shared material re-filled in onBeforeRender: three uploads a material's uniforms whenever it switches
 * materials anyway, and a shared one would also need `uniformsNeedUpdate` (a full re-upload) for every card.
 */
export function createCardMaterial(): ShaderMaterial & { uniforms: CardUniforms } {
  const uniforms = UniformsUtils.merge([
    UniformsLib.fog,
    {
      uMap: { value: null },
      uMapScale: { value: new Vector2(1, 1) },
      uMap2: { value: null },
      uMap2Scale: { value: new Vector2(1, 1) },
      uMix: { value: 0 },
      uMap2Video: { value: 0 },
      uSize: { value: new Vector2(1.6, 1) },
      uRadius: { value: CARD.CORNER },
      uBorderColor: { value: new Color(1, 1, 1) },
      uBorderAlpha: { value: 0.12 },
      uOpacity: { value: 1 },
      uBrightness: { value: 1 },
      uDim: { value: new Color(0, 0, 0) },
      uParallax: { value: new Vector2() },
      uSplit: { value: 0 },
      uSweep: { value: 0 },
      uSweepStrength: { value: 0 },
      uFocus: { value: 0 },
      uFocusColor: { value: new Color(1, 1, 1) },
      uDefocus: { value: 0 },
      uBend: { value: 0 },
      uWind: { value: 0 },
      uWindPhase: { value: 0 },
    },
  ]);
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: true,
    fog: true,
    toneMapped: false,
  });
  return material as ShaderMaterial & { uniforms: CardUniforms };
}

/**
 * Cover-fit: the UV scale that makes a picture of `imageAspect` cover a card of `cardAspect` without stretching,
 * overscanned a little so parallax never reaches its edge.
 */
export function coverScale(imageAspect: number, cardAspect: number, out: Vector2, overscan: number = CARD.OVERSCAN) {
  if (!(imageAspect > 0)) return out.set(1 / overscan, 1 / overscan);
  if (imageAspect > cardAspect) out.set(cardAspect / imageAspect, 1);
  else out.set(1, imageAspect / cardAspect);
  return out.multiplyScalar(1 / overscan);
}

const glowVertexShader = /* glsl */ `
uniform float uBend;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  if (abs(uBend) > 1e-5) {
    float r = 1.0 / uBend;
    float a = p.x * uBend;
    p.x = r * sin(a);
    p.z = r * (cos(a) - 1.0);
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const glowFragmentShader = /* glsl */ `
uniform vec2 uSize;
uniform vec2 uCard;
uniform float uRadius;
uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vUv;
float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 local = (vUv - 0.5) * uSize;
  float d = roundBox(local, uCard * 0.5, uRadius);
  // A faint, wide halo and a soft rim close to the edge, both reaching zero before the plane's own edge, so no box
  // ever shows. Only the rim's peak goes above 1 (the bloom threshold) at full intensity.
  float outside = max(d, 0.0);
  float halo = exp(-outside * 10.0) * 0.1 + exp(-outside * 42.0) * 0.32;
  float edgeFade = 1.0 - smoothstep(0.55, 1.0, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) * 2.0);
  float inner = smoothstep(-0.05, 0.0, d);
  gl_FragColor = vec4(uColor * halo * edgeFade * inner * uIntensity, 1.0);
}
`;

export type GlowUniforms = {
  uSize: { value: Vector2 };
  uCard: { value: Vector2 };
  uRadius: { value: number };
  uColor: { value: Color };
  uIntensity: { value: number };
  uBend: { value: number };
};

/** How far the glow plane reaches past the card on each side (world units). */
export const GLOW_MARGIN = 0.5;

/**
 * The active card's rim glow: additive, drawn behind the card in HDR (intensity above 1), so the bloom pass, whose
 * threshold is 1, picks up the glow and nothing else. Photos never exceed 1, which is what makes the bloom selective
 * without rendering the selection twice.
 */
export function createGlowMaterial(): ShaderMaterial & { uniforms: GlowUniforms } {
  const material = new ShaderMaterial({
    uniforms: {
      uSize: { value: new Vector2(1.6 + GLOW_MARGIN * 2, 1 + GLOW_MARGIN * 2) },
      uCard: { value: new Vector2(1.6, 1) },
      uRadius: { value: CARD.CORNER },
      uColor: { value: new Color(1, 1, 1) },
      uIntensity: { value: 0 },
      uBend: { value: 0 },
    },
    vertexShader: glowVertexShader,
    fragmentShader: glowFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  return material as ShaderMaterial & { uniforms: GlowUniforms };
}
