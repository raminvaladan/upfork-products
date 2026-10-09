#version 300 es
// Bloom, going down: each mip is half the size of the one before, filtered with the 13-tap pattern (four 2×2 boxes
// round a centre box), which stays stable as thin moving lines cross pixels. The first step also applies the soft
// threshold and weighs each tap by 1 / (1 + brightness) so a single sparkling head can't flicker the whole halo.
precision highp float;

uniform sampler2D uSrc;
uniform vec2 uTexel;        // one source texel
uniform vec2 uThreshold;    // soft knee (from, to) on the brightest channel; y = 0: no threshold (later steps)
uniform float uDecode;      // undoes the 8-bit encoding when thresholding

in vec2 vUv;
out vec4 outColor;

vec3 tap(vec2 o, float karis, inout float wsum) {
  vec3 c = texture(uSrc, vUv + uTexel * o).rgb;
  float w = mix(1.0, 1.0 / (1.0 + max(c.r, max(c.g, c.b)) * uDecode), karis);
  wsum += w;
  return c * w;
}

void main() {
  float karis = uThreshold.y > 0.0 ? 1.0 : 0.0;
  float wa = 0.0, wb = 0.0, wc = 0.0;
  vec3 outer = tap(vec2(-2.0, 2.0), karis, wa) + tap(vec2(2.0, 2.0), karis, wa) + tap(vec2(-2.0, -2.0), karis, wa) + tap(vec2(2.0, -2.0), karis, wa);
  vec3 cross = tap(vec2(0.0, 2.0), karis, wb) + tap(vec2(-2.0, 0.0), karis, wb) + tap(vec2(2.0, 0.0), karis, wb) + tap(vec2(0.0, -2.0), karis, wb);
  vec3 inner = tap(vec2(-1.0, 1.0), karis, wc) + tap(vec2(1.0, 1.0), karis, wc) + tap(vec2(-1.0, -1.0), karis, wc) + tap(vec2(1.0, -1.0), karis, wc);
  float we = 0.0;
  vec3 centre = tap(vec2(0.0), karis, we);
  // Weights 0.125 centre, 0.03125 × 4 outer corners, 0.0625 × 4 cross, 0.125 × 4 inner (sum 1).
  vec3 c = centre / we * 0.125 + outer / wa * 0.125 + cross / wb * 0.25 + inner / wc * 0.5;

  if (uThreshold.y > 0.0) {
    float m = max(c.r, max(c.g, c.b)) * uDecode;
    c *= smoothstep(uThreshold.x, uThreshold.y, m);
  }
  outColor = vec4(c, 1.0);
}
