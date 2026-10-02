/**
 * GLSL for the data terrain. Every layer (dots, pin stems, pin heads, sparks) evaluates the same
 * height field, so pins stand exactly on the moving surface. Colours are written premultiplied and
 * added to the canvas without touching its alpha: the scene is pure light over the page.
 */

// Simplex noise 3D: Ian McEwan, Stefan Gustavson (Ashima Arts), MIT License, github.com/ashima/webgl-noise
const NOISE = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/** The height field: a peak with a rounded top and long slopes, a shoulder, and hills flowing toward the viewer. */
const TERRAIN = /* glsl */ `
uniform float uTime;
uniform float uRise;
uniform vec2 uPeak;
uniform float uPeakAmp;
uniform vec3 uMouse;
uniform float uPixelRatio;
uniform float uProj;
${NOISE}
float hash11(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

uniform vec4 uQuiet;
/** 1 outside the text area, ~0 inside it (soft edges), from a clip-space position. */
float quietFade(vec4 clip) {
  vec2 n = clip.xy / clip.w;
  float inX = smoothstep(uQuiet.x - 0.14, uQuiet.x + 0.02, n.x) * (1.0 - smoothstep(uQuiet.z - 0.02, uQuiet.z + 0.14, n.x));
  float inY = smoothstep(uQuiet.y - 0.14, uQuiet.y + 0.02, n.y) * (1.0 - smoothstep(uQuiet.w - 0.02, uQuiet.w + 0.14, n.y));
  float header = smoothstep(0.6, 0.78, n.y);   // stay out from under the header
  return (1.0 - 0.94 * inX * inY) * (1.0 - header);
}

float terrain(vec2 p) {
  vec2 d = p - uPeak;
  float top = exp(-(d.x * d.x) / 4.2 - (d.y * d.y) / 5.0);
  float base = exp(-(d.x * d.x) / 26.0 - (d.y * d.y) / 20.0);
  float sk = d.y + 0.3 * d.x;
  float shoulder = exp(-(sk * sk) / 3.4) * smoothstep(-1.0, 3.0, d.x) * exp(-max(d.x - 2.0, 0.0) * 0.2);
  float breathe = 1.0 + 0.045 * sin(uTime * 0.55);
  float h = uPeakAmp * breathe * (0.6 * top + 0.5 * base + 0.3 * shoulder);
  float n1 = snoise(vec3(p.x * 0.15, p.y * 0.15 - uTime * 0.09, uTime * 0.035));
  float n2 = snoise(vec3(p.x * 0.36 + 11.0, p.y * 0.36 - uTime * 0.15, uTime * 0.06));
  h += n1 * 0.7 + n2 * 0.2;
  h += 0.28 * sin(p.x * 0.2 + p.y * 0.12 + uTime * 0.22);
  vec2 m = p - uMouse.xy;
  float md = dot(m, m);
  h += uMouse.z * 0.75 * exp(-md / 2.2) * (0.8 + 0.2 * sin(sqrt(md) * 3.4 - uTime * 4.2));
  return h * uRise - 0.6 * (1.0 - uRise);
}
`;

const PIN_STATE = /* glsl */ `
uniform float uPinScale;
void pinState(float idx, out vec2 base, out float len, out float grow, out float alpha, out float kind, out float flash) {
  float cycle = 5.5 + hash11(idx + 0.37) * 4.5;
  float tt = uTime + hash11(idx + 4.1) * cycle;
  float ci = mod(floor(tt / cycle), 997.0);
  float local = fract(tt / cycle);
  float s = idx * 7.31 + ci * 19.17;
  float r1 = hash11(s + 0.11);
  float r2 = hash11(s + 1.23);
  float r3 = hash11(s + 2.37);
  float r4 = hash11(s + 3.41);
  float r5 = hash11(s + 4.53);
  float ang = r1 * 6.2831853;
  float rad = r5 < 0.3 ? 3.0 + r2 * 7.5 : sqrt(r2) * 2.8;
  base = uPeak + vec2(cos(ang) * rad * 1.35, sin(ang) * rad * 0.75);
  float nearPeak = exp(-rad * rad / 9.0);
  len = (0.6 + 1.9 * nearPeak) * (0.55 + 0.55 * r3) * uPinScale;
  grow = 1.0 - pow(1.0 - clamp(local / 0.16, 0.0, 1.0), 3.0);
  alpha = smoothstep(0.0, 0.03, local) * (1.0 - smoothstep(0.8, 0.93, local));
  kind = step(r4, 0.27);
  flash = smoothstep(0.14, 0.17, local) * (1.0 - smoothstep(0.17, 0.3, local));
}
`;

/* ------------------------------------------------------------------ dots */

export const dotVert = /* glsl */ `
${TERRAIN}
attribute vec3 aMeta; // x: position across the row (-1..1), y: depth (0 near .. 1 far), z: random
uniform float uSize;
uniform float uMinPx;
uniform vec3 cLow;
uniform vec3 cLowAlt;
uniform vec3 cMid;
uniform vec3 cHigh;
uniform vec3 cPeak;
uniform vec3 cHot;
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vHot;

void main() {
  vec2 p = position.xz;
  float h = terrain(p);
  vec4 mv = modelViewMatrix * vec4(p.x, h, p.y, 1.0);
  gl_Position = projectionMatrix * mv;

  float hn = clamp((h + 0.4) / (uPeakAmp + 1.0), 0.0, 1.0);
  vec3 low = mix(cLow, cLowAlt, smoothstep(0.1, -0.8, aMeta.x));
  vec3 c = mix(low, cMid, smoothstep(0.05, 0.38, hn));
  c = mix(c, cHigh, smoothstep(0.32, 0.62, hn));
  c = mix(c, cPeak, smoothstep(0.6, 0.86, hn));
  c = mix(c, cHot, smoothstep(0.86, 1.0, hn));

  vec2 dp = p - uPeak;
  float glow = exp(-dot(dp, dp) / 26.0);
  vec2 dm = p - uMouse.xy;
  float mouse = uMouse.z * exp(-dot(dm, dm) / 1.8);
  float bright = 0.32 + 0.95 * hn + 0.4 * glow + 0.8 * mouse + 0.3 * (1.0 - aMeta.y);

  float fade = smoothstep(1.0, 0.72, abs(aMeta.x));
  fade *= smoothstep(1.0, 0.68, aMeta.y);
  fade *= smoothstep(0.0, 0.035, aMeta.y);
  float appear = smoothstep(0.0, 0.3, uRise * 1.3 - aMeta.y * 0.3);

  float depth = max(-mv.z, 0.1);
  float px = uSize * (0.8 + 0.55 * hn + 0.2 * aMeta.z) * uProj / depth;
  float tiny = clamp(px / uMinPx, 0.0, 1.0);
  vAlpha = fade * appear * (0.6 + 0.4 * aMeta.z) * pow(tiny, 1.2);
  vSoft = 1.0 - smoothstep(1.5, 4.0, px);
  vColor = c * bright;
  vHot = smoothstep(0.72, 0.98, hn);
  gl_PointSize = max(px * (1.0 + 1.4 * vHot), uMinPx);
}
`;

export const dotFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
varying float vHot;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  // hot dots are drawn larger: a small core inside a soft halo
  float edge = mix(1.0, 0.42, vHot);
  float core = 1.0 - smoothstep(edge * (0.5 - 0.4 * vSoft), edge, r);
  float halo = vHot * exp(-r2 * 5.0) * 0.32 * (1.0 - r2);
  float a = (core + halo) * vAlpha;
  gl_FragColor = vec4(vColor * a, 0.0);
}
`;

/* ------------------------------------------------------------------ pins */

export const stemVert = /* glsl */ `
${TERRAIN}
${PIN_STATE}
attribute vec2 aPin; // x: pin index, y: 0 at the base, 1 at the top
uniform vec3 cPin;
uniform vec3 cPinAlt;
varying vec3 vColor;
varying float vAlpha;
varying float vEnd;
void main() {
  vec2 base; float len; float grow; float alpha; float kind; float flash;
  pinState(aPin.x, base, len, grow, alpha, kind, flash);
  float y = terrain(base) + 0.04 + len * grow * aPin.y;
  vec4 mv = modelViewMatrix * vec4(base.x, y, base.y, 1.0);
  gl_Position = projectionMatrix * mv;
  vEnd = aPin.y;
  vAlpha = alpha * smoothstep(0.65, 1.0, uRise) * quietFade(gl_Position);
  vColor = mix(cPin, cPinAlt, kind);
}
`;

export const stemFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vEnd;
void main() {
  float a = vAlpha * (0.06 + 0.6 * vEnd * vEnd);
  gl_FragColor = vec4(vColor * a, 0.0);
}
`;

export const headVert = /* glsl */ `
${TERRAIN}
${PIN_STATE}
attribute float aIndex;
uniform float uHeadSize;
uniform vec3 cPin;
uniform vec3 cPinAlt;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 base; float len; float grow; float alpha; float kind; float flash;
  pinState(aIndex, base, len, grow, alpha, kind, flash);
  float y = terrain(base) + 0.04 + len * grow;
  vec4 mv = modelViewMatrix * vec4(base.x, y, base.y, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = uHeadSize * uProj / max(-mv.z, 0.1) * (1.0 + 0.8 * flash);
  gl_PointSize = max(px, 6.0 * uPixelRatio);
  vAlpha = alpha * smoothstep(0.65, 1.0, uRise) * (0.86 + 0.14 * sin(uTime * 2.6 + aIndex * 1.7)) * quietFade(gl_Position);
  vColor = mix(cPin, cPinAlt, kind) * (1.0 + 1.1 * flash);
}
`;

export const headFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float core = 1.0 - smoothstep(0.2, 0.32, r);
  float halo = exp(-r2 * 6.0) * 0.5 * (1.0 - r2);
  gl_FragColor = vec4(vColor * (core + halo) * vAlpha, 0.0);
}
`;

/* ------------------------------------------------------------------ sparks */

export const sprayVert = /* glsl */ `
${TERRAIN}
attribute float aSeed;
uniform vec3 cSpray;
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
void main() {
  float cycle = 3.2 + hash11(aSeed + 0.7) * 3.4;
  float tt = uTime + hash11(aSeed + 2.9) * cycle;
  float ci = mod(floor(tt / cycle), 997.0);
  float local = fract(tt / cycle);
  float s = aSeed * 3.17 + ci * 11.3;
  float a = hash11(s) * 6.2831853;
  float rr = sqrt(hash11(s + 1.7)) * 2.3;
  vec2 base = uPeak + vec2(cos(a) * rr * 1.3, sin(a) * rr * 0.8);
  float rise = (0.5 + 2.6 * hash11(s + 3.3)) * (1.0 - pow(1.0 - local, 2.0));
  vec3 pos = vec3(base.x + sin(local * 3.0 + s) * 0.25, terrain(base) + 0.12 + rise, base.y + cos(local * 2.0 + s) * 0.15);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = 0.022 + 0.06 * pow(hash11(s + 5.1), 4.0);
  float px = size * uProj / max(-mv.z, 0.1);
  gl_PointSize = max(px, 1.5 * uPixelRatio);
  vAlpha = smoothstep(0.0, 0.12, local) * (1.0 - smoothstep(0.55, 1.0, local)) * smoothstep(0.7, 1.0, uRise) * quietFade(gl_Position);
  vSoft = smoothstep(5.0, 16.0, px);
  vColor = cSpray;
}
`;

export const sprayFrag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
varying float vSoft;
void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float a = (1.0 - smoothstep(0.45 - 0.4 * vSoft, 1.0, r)) * vAlpha * (1.0 - 0.55 * vSoft);
  gl_FragColor = vec4(vColor * a, 0.0);
}
`;
