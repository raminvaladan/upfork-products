#version 300 es
// The composite: scene + bloom + a faint floor reflection → exposure → tonemap → vignette → grain → dither → sRGB.
// Dark theme: ACES filmic over the background (light added to a near-black room).
// Light theme: the same values read as ink absorbed by paper, paper × exp(-ink), so strokes deepen where they overlap.
precision highp float;

uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform vec2 uRes;          // canvas, pixels
uniform float uDecode;      // undoes the 8-bit encoding (1 on float targets)
uniform float uExposure;    // linear; 0 while fading in from the background
uniform float uBloomStrength;
uniform float uReflect;     // the floor's reflection
uniform float uHorizonUv;   // the horizon in uv (from the bottom)
uniform float uGrain;
uniform float uVignette;
uniform float uLight;       // 0 dark … 1 light
uniform float uSeed;        // a new grain pattern every frame
uniform vec3 uBg;           // dark background, linear
uniform vec3 uPaper;        // light background, linear

in vec2 vUv;
out vec4 outColor;

// ACES filmic (Narkowicz fit): soft shoulder, highlights roll to white instead of clipping.
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Interleaved gradient noise, offset every frame: an even spread that serves as both dither and grain.
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

// Linear → sRGB from three square roots (within 0.5% of the exact curve, far cheaper than pow).
vec3 toSrgb(vec3 c) {
  vec3 s1 = sqrt(c);
  vec3 s2 = sqrt(s1);
  vec3 s3 = sqrt(s2);
  return max(0.585122381 * s1 + 0.783140355 * s2 - 0.368262736 * s3, 0.0);
}

void main() {
  vec3 hdr = texture(uScene, vUv).rgb;
  vec3 glow = texture(uBloom, vUv).rgb;
  // The floor reflects a blurred, faint copy of its lanes, slightly lower (fetched only below the horizon).
  vec3 refl = vec3(0.0);
  if (vUv.y < uHorizonUv && uReflect > 0.0) {
    float floorK = 1.0 - smoothstep(uHorizonUv - 0.015, uHorizonUv, vUv.y);
    refl = texture(uBloom, vUv + vec2(0.0, 0.01)).rgb * floorK * uReflect;
  }
  hdr = (hdr + glow * uBloomStrength + refl) * uDecode * uExposure;

  vec2 vc = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float vig = smoothstep(0.35, 1.1, length(vc));

  vec3 dark = aces(hdr);
  dark = (uBg + dark * (1.0 - uBg)) * (1.0 - uVignette * vig);
  // Ink saturates the way good ink does: overlaps deepen, then level off. The cap scales all three channels together
  // (by the strongest), so a stroke keeps its hue instead of flattening to grey.
  float m = max(hdr.r, max(hdr.g, hdr.b));
  vec3 lite = uPaper * exp(-hdr / (1.0 + m * 0.4)) * (1.0 - uVignette * 0.2 * vig);
  vec3 c = toSrgb(clamp(mix(dark, lite, uLight), 0.0, 1.0));

  // Film grain, overlay-like (it lives in the mid-tones and leaves the black and the paper clean), plus a ±0.5 LSB
  // dither that kills banding in the dark gradients. One noise sample serves both.
  float n = ign(gl_FragCoord.xy + vec2(uSeed, uSeed * 1.618)) - 0.5;
  c += n * (uGrain * 2.0 * min(c, 1.0 - c) + 1.0 / 255.0);
  outColor = vec4(c, 1.0);
}
