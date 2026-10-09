#version 300 es
// Bloom, coming back up: a 3×3 tent of the smaller mip, added (blend ONE, ONE) onto the next larger one. Summed over
// the chain this approximates a wide, silky Gaussian halo at a fraction of the cost.
precision highp float;

uniform sampler2D uSrc;
uniform vec2 uTexel;        // one texel of the smaller mip
uniform float uRadius;      // tent radius in texels
uniform float uWeight;      // how much this level adds

in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 t = uTexel * uRadius;
  vec3 c = texture(uSrc, vUv).rgb * 4.0;
  c += (texture(uSrc, vUv + vec2(0.0, t.y)).rgb + texture(uSrc, vUv - vec2(0.0, t.y)).rgb
      + texture(uSrc, vUv + vec2(t.x, 0.0)).rgb + texture(uSrc, vUv - vec2(t.x, 0.0)).rgb) * 2.0;
  c += texture(uSrc, vUv + t).rgb + texture(uSrc, vUv - t).rgb
     + texture(uSrc, vUv + vec2(t.x, -t.y)).rgb + texture(uSrc, vUv + vec2(-t.x, t.y)).rgb;
  outColor = vec4(c * (uWeight / 16.0), 1.0);
}
