/**
 * GLSL for the black hole. Every pass draws one triangle that covers the screen.
 *
 *  bake       once at start: the thread table and the slow fields (meander, patches, dust), so the per-frame
 *             shader reads textures instead of hashing noise
 *  scene      light paths from the geodesic tables → the disk (with its threads, Doppler colour and glow) and the
 *             star field behind it, in linear HDR
 *  down / up  a bloom pyramid (13-tap downsample with a Karis average on the first level, tent upsample)
 *  composite  bloom, exposure, filmic tone mapping, grade, vignette, grain and dither → the canvas
 */

export const fullscreenVert = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Hashes and noises shared by the scene and the bake passes. */
const noiseGlsl = /* glsl */ `
// ---------------------------------------------------------------- hashing and noise

uvec2 pcg2d(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}

uvec3 pcg3d(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}

vec2 grad2(float x, float y) {
  uvec2 h = pcg2d(uvec2(uint(x), uint(y + 65536.0)));
  return vec2(h >> 8u) * (2.0 / 16777215.0) - 1.0;
}

// Gradient noise that wraps in x every per cells, so it can run round the disk without a seam. About -1…1.
float gnoise(vec2 p, float per) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float x0 = mod(i.x, per);
  float x1 = mod(i.x + 1.0, per);
  float a = dot(grad2(x0, i.y), f);
  float b = dot(grad2(x1, i.y), f - vec2(1.0, 0.0));
  float c = dot(grad2(x0, i.y + 1.0), f - vec2(0.0, 1.0));
  float d = dot(grad2(x1, i.y + 1.0), f - vec2(1.0, 1.0));
  return mix(mix(a, b, w.x), mix(c, d, w.x), w.y) * 1.6;
}

// Value noise in [0, 1] that wraps every per cells along x: how bright a thread is along its length.
float vnoise(float x, float per, float row) {
  float i = floor(x);
  float f = x - i;
  uvec2 h0 = pcg2d(uvec2(uint(mod(i, per)), uint(row)));
  uvec2 h1 = pcg2d(uvec2(uint(mod(i + 1.0, per)), uint(row)));
  float v0 = float(h0.x >> 8u) / 16777215.0;
  float v1 = float(h1.x >> 8u) / 16777215.0;
  return mix(v0, v1, f * f * (3.0 - 2.0 * f));
}
`;

export const sceneFrag = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;

#define PI 3.14159265358979
#define TAU 6.28318530717959
#define B_CRIT 2.59807621135332
#define ROWS 512
#define STEPS 512
#define DELTA_MIN 1e-6
// the direct image, the crescent and the first photon-ring image; more windings are thinner than a pixel
#define MAX_CROSS 3

uniform vec2 uRes;
uniform vec3 uCamPos;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform vec3 uCamFwd;
uniform vec2 uTanHalf;
uniform vec2 uShift;
uniform float uTime;
uniform float uPixAngle;

uniform sampler2D uPaths;
uniform sampler2D uEnds;
uniform sampler2D uThreads;
uniform sampler2D uFields;
uniform float uLogSpanIn;
uniform float uLogSpanOut;

uniform float uRin;
uniform float uRhot;
uniform float uRout;
uniform float uFalloff;
uniform float uDiskGain;
uniform float uDensity;
uniform float uSpin;
uniform float uDoppler;
uniform float uStrands;
uniform float uFilamentScale;
uniform vec3 uHot;
uniform vec3 uWarm;
uniform vec3 uEmber;
uniform vec3 uDust;
uniform float uDustGain;
uniform float uDustInner;
uniform float uDustOuter;
uniform float uStarGain;
uniform float uStarDensity;
uniform float uStarLens;
uniform float uClump;
uniform float uSecondary;
uniform float uSecondaryWidth;
uniform float uCrescentBias;
uniform float uCrescentAngle;
uniform float uCrescentSpan;
uniform float uLimb;
uniform float uInnerSoft;
uniform float uTail;
uniform float uThreadWidth;
uniform float uShimmer;
uniform int uThreadLayers;
uniform int uReach;
uniform int uStarLayers;
uniform int uMaxCross;
uniform float uSpinDir;
uniform float uSecondaryInner;
uniform float uPhotonRing;
uniform float uRoll;
uniform float uIgniteR;
uniform float uStarFade;
uniform float uHazeFade;
uniform float uHaze;
uniform vec3 uHazeColor;
uniform float uHazeWidth;
uniform float uHazeCenter;
uniform vec3 uHazeNormal;
uniform sampler2D uWord;
uniform float uWordGain;
uniform float uWordLens;
uniform vec2 uWordHalf;
uniform vec2 uWordTexels;
uniform vec3 uWordColor;
uniform int uDebug;

out vec4 fragColor;

${noiseGlsl}
// ---------------------------------------------------------------- the geodesic tables

// Continuous row (0 … ROWS-1) inside the fall-in (esc false) or escape half for impact parameter b.
float rowFor(float b, bool esc) {
  float delta = esc ? b - B_CRIT : B_CRIT - b;
  float span = esc ? uLogSpanOut : uLogSpanIn;
  float q = log(max(delta, DELTA_MIN) / DELTA_MIN) / span;
  return clamp(q, 0.0, 1.0) * float(ROWS - 1);
}

// (Φ_end, φ_start) for a row, blended between neighbouring paths of the same half.
vec2 endsAt(float row, bool esc) {
  int base = esc ? ROWS : 0;
  int i0 = int(floor(row));
  int i1 = min(i0 + 1, ROWS - 1);
  float f = row - float(i0);
  vec2 a = texelFetch(uEnds, ivec2(base + i0, 0), 0).rg;
  vec2 b = texelFetch(uEnds, ivec2(base + i1, 0), 0).rg;
  return mix(a, b, f);
}

// (u, du/dφ) at fraction t of the way along the path.
vec2 pathAt(float row, bool esc, float t) {
  int base = esc ? ROWS : 0;
  float x = clamp(t, 0.0, 1.0) * float(STEPS - 1);
  int x0 = int(floor(x));
  int x1 = min(x0 + 1, STEPS - 1);
  float fx = x - float(x0);
  int i0 = int(floor(row));
  int i1 = min(i0 + 1, ROWS - 1);
  float fy = row - float(i0);
  vec2 a = texelFetch(uPaths, ivec2(x0, base + i0), 0).rg;
  vec2 b = texelFetch(uPaths, ivec2(x1, base + i0), 0).rg;
  vec2 c = texelFetch(uPaths, ivec2(x0, base + i1), 0).rg;
  vec2 d = texelFetch(uPaths, ivec2(x1, base + i1), 0).rg;
  return mix(mix(a, b, fx), mix(c, d, fx), fy);
}

// Where this pixel's path pierces the disk plane: radius, angle from the camera and du/dφ at each crossing, in the
// order the light meets them. Written without early exits so screen-space derivatives of the radii stay valid.
int crossings(float row, bool esc, float first, out float rr[MAX_CROSS], out float pk[MAX_CROSS],
              out float dk[MAX_CROSS], out float phiOut) {
  vec2 en = endsAt(row, esc);
  int n = 0;
  for (int k = 0; k < MAX_CROSS; k++) {
    float phiK = first + float(k) * PI;
    float along = en.y + phiK;
    bool ok = along < en.x;
    vec2 uv = pathAt(row, esc, along / en.x);
    rr[k] = ok ? 1.0 / max(uv.x, 1e-5) : 1e5;
    pk[k] = phiK;
    dk[k] = uv.y;
    n += ok ? 1 : 0;
  }
  phiOut = en.x - en.y;
  return n;
}

// ---------------------------------------------------------------- the disk

// One layer of threads: one thread per cell of the radial coordinate t = y·freq, jittered, each with its own width and
// a brightness that swells and fades along its length (all three come from the baked thread table, one row per
// thread). Each thread is a Gaussian across; it is widened by the pixel footprint (energy kept) so threads thinner than
// a pixel blur into an even glow instead of shimmering. Every thread orbits rigidly at the Kepler speed of its own
// radius, so inner threads slide past outer ones but no pattern is ever sheared: the disk looks the same after an hour
// as after a second.
float threadLayer(float turns, float y, float freq, float layer, float pix) {
  float t = y * freq;
  float cell = floor(t);
  float acc = 0.0;
  float spread = 0.0;
  for (int j = -uReach; j <= uReach; j++) {
    float c = cell + float(j);
    float rc = max((c + 0.5) / (freq * uFilamentScale), 1.5);
    float a = turns - uSpinDir * mod(uSpin * inversesqrt(rc) / rc * uTime, TAU) / TAU;
    vec3 th = textureLod(uThreads, vec2(a, (layer * 256.0 + mod(c, 256.0) + 0.5) / 1024.0), 0.0).rgb;
    float center = c + 0.5 + 0.6 * (th.g - 0.5);
    float w = mix(0.05, 0.15, th.b) * uThreadWidth;
    float sw = sqrt(w * w + 0.25 * pix * pix);
    spread = max(spread, sw);
    float d = (t - center) / sw;
    // light runs along each thread too, a little faster than its gas, so the lines flow as they turn: a few soft
    // pulses per turn, each thread at its own pace
    float h = fract(sin(c * 12.9898 + layer * 78.233) * 43758.5453);
    float run = 1.0 + 0.3 * uShimmer * sin(TAU * (a * (2.0 + floor(h * 4.0)) + h) - uTime * (1.1 + 1.3 * h));
    acc += th.r * run * (w / sw) * exp(-d * d);
  }
  // past half a cell the three nearest threads no longer cover the blur: settle on the layer's average
  return mix(acc, 0.0886 * uThreadWidth, smoothstep(0.3, 0.55, spread));
}

// The disk's fine structure as bright threads with dark gaps between them, ~1 on average. turns = position round the
// disk, warp = the threads' meander here, r = radius, rw = change of r across one pixel. The layers (each 2.2× finer
// and a little fainter) run in a loop whose length is a uniform, so compilers keep it a loop instead of copying the
// whole body four times: that alone makes the shader several times quicker to compile on Direct3D.
float filaments(float turns, float warp, float r, float rw) {
  float y = (r + warp) * uFilamentScale;
  float ys = rw * uFilamentScale;
  float f = 0.0;
  float wsum = 0.0;
  float freq = 2.2;
  float w = 1.0;
  for (int L = 0; L < uThreadLayers; L++) {
    f += w * threadLayer(turns, y, freq, float(L), freq * ys);
    wsum += w;
    freq *= 2.2;
    w *= 0.7;
  }
  return f / (0.0886 * max(wsum, 1e-3) * uThreadWidth);
}

// Light from one crossing of the disk: rgb already weighted, a = how much it hides what lies behind.
// threads: false keeps the gas smooth (the crescent under the shadow) and lets the compiler drop the thread code
vec4 diskSample(vec3 P, float r, vec3 tang, float rw, bool threads, float soft, float rin) {
  float turns = atan(P.z, P.x) / TAU;
  // large features (the threads' meander, bright patches, dust) turn rigidly at the speed of r = 6, so they never
  // wind up into noise; the threads themselves keep their own Kepler speeds (see threadLayer)
  float slow = turns - uSpinDir * mod(uSpin * 0.068 * uTime, TAU) / TAU;
  // meander, patches and dust wisps, baked once (x = turns, y = r / 64)
  vec3 field = textureLod(uFields, vec2(slow, r / 64.0), 0.0).rgb;

  float cosI = max(abs(tang.y), 0.02);
  // the intro lights the gas from the inner edge outward (uIgniteR sweeps out; far beyond the disk once lit)
  float lit = smoothstep(uIgniteR, uIgniteR * 0.72, r);
  if (lit <= 0.0) return vec4(0.0);
  float inner = smoothstep(rin - 0.1, rin + soft, r);
  float outer = 1.0 - smoothstep(uRout * 0.55, uRout, r);
  float clump = max(1.0 + uClump * field.g, 0.05);
  // threads bright, gaps dark
  float strand = threads && uStrands > 0.0 ? mix(1.0, filaments(turns, field.r, r, rw), uStrands) : 1.0;

  // colour from temperature (~ r^-3/4), shifted by the Doppler factor of the orbiting gas
  vec3 vdir = uSpinDir * vec3(-P.z, 0.0, P.x) / r;
  float beta = min(sqrt(0.5 / max(r - 1.0, 0.1)), 0.75);
  float gam = inversesqrt(1.0 - beta * beta);
  float g = sqrt(max(1.0 - 1.0 / r, 0.0)) / (gam * (1.0 - beta * dot(vdir, -tang)));
  float gd = mix(1.0, g, uDoppler);
  // brightness and colour are measured from where the gas is hottest (uRhot), not from where the disk is cut off
  // (uRin), and stay as they are there further in
  float q = min(uRhot / r, 1.15);
  float temp = pow(q, 0.75) * gd;
  vec3 col = mix(uEmber, uWarm, smoothstep(0.22, 0.62, temp));
  col = mix(col, uHot, smoothstep(0.62, 1.08, temp));

  // thin glowing gas: brighter where the line of sight runs through more of it (edge on), threads brighter still
  // a bright inner disk plus a faint, slowly fading tail that carries the threads out across the frame
  float fall = pow(q, uFalloff) + uTail * pow(q, 1.1);
  float limb = pow(min(1.0 / cosI, 14.0), uLimb);
  vec3 rgb = col * (uDiskGain * gd * gd * gd * fall * strand * clump * limb * inner * outer);
  // the gaps between threads still hold gas: the band in front of the hole stays solid instead of showing what
  // lies behind it through every gap
  float tau = uDensity * inner * outer * clump * mix(1.0, strand, 0.4) * pow(q, 0.5 * uFalloff) / cosI;
  float alpha = 1.0 - exp(-tau);

  // cold dust far out: faint blue-grey veils that also dim what lies behind
  float dAlpha = 0.0;
  if (uDustGain > 0.0 && r > uDustInner) {
    float dustEnv = smoothstep(uDustInner, uDustInner * 2.0, r) * (1.0 - smoothstep(uDustOuter * 0.4, uDustOuter, r));
    float wisp = field.b;
    float dLimb = min(1.0 / cosI, 6.0);
    rgb += uDust * (uDustGain * dustEnv * wisp * dLimb * 0.3);
    dAlpha = 1.0 - exp(-0.25 * uDustGain * dustEnv * wisp * dLimb);
  }

  return vec4(rgb, 1.0 - (1.0 - alpha) * (1.0 - dAlpha)) * lit;
}

// ---------------------------------------------------------------- stars

// One layer of stars on a cube-face grid: at most one star per cell, kept away from the cell walls so a star never
// gets cut off. foot = how many pixels one pixel's worth of sky spans here (≫1 where lensing squeezes the sky).
vec3 starLayer(vec2 uv, float face, float n, float density, float seed, float foot, float sizeBoost) {
  vec2 g = (uv * 0.5 + 0.5) * n;
  vec2 cell = floor(g);
  vec2 f = g - cell;
  uvec3 h = pcg3d(uvec3(uvec2(cell + 4096.0), uint(face * 977.0 + seed)));
  vec3 rnd = vec3(h >> 8u) * (1.0 / 16777215.0);
  if (rnd.x > density * uStarDensity) return vec3(0.0);
  vec2 sp = 0.25 + 0.5 * rnd.yz;
  // offset from the star in pixels (gnomonic faces: one unit of uv spans less sky near the face edges)
  float perUv = pow(1.0 + dot(uv, uv), -0.75);
  vec2 off = (f - sp) * (2.0 / n) * perUv / uPixAngle;
  uvec3 h2 = pcg3d(h);
  vec3 r2 = vec3(h2 >> 8u) * (1.0 / 16777215.0);
  float mag = pow(r2.x, 7.0);
  float sigma = (0.55 + 1.1 * mag) * sizeBoost * foot;
  float peak = (0.05 + 2.4 * mag) / (foot * foot);
  float tw = 0.86 + 0.14 * sin(uTime * (0.6 + 2.0 * r2.y) + TAU * r2.z);
  vec3 tint = mix(vec3(1.0, 0.83, 0.64), vec3(0.64, 0.78, 1.0), smoothstep(0.25, 0.85, r2.y));
  return tint * peak * tw * exp(-0.5 * dot(off, off) / (sigma * sigma));
}

vec3 stars(vec3 d, float foot) {
  vec3 ad = abs(d);
  vec2 uv;
  float face;
  if (ad.x >= ad.y && ad.x >= ad.z) {
    face = d.x > 0.0 ? 0.0 : 1.0;
    uv = d.yz / ad.x;
  } else if (ad.y >= ad.z) {
    face = d.y > 0.0 ? 2.0 : 3.0;
    uv = d.xz / ad.y;
  } else {
    face = d.z > 0.0 ? 4.0 : 5.0;
    uv = d.xy / ad.z;
  }
  // three layers, each finer, sparser and fainter (a loop with a uniform count, so it compiles small)
  vec3 s = vec3(0.0);
  float n = 70.0;
  float density = 0.10;
  float boost = 1.5;
  for (int L = 0; L < uStarLayers; L++) {
    s += starLayer(uv, face, n, density, 11.0 + 12.0 * float(L), foot, boost);
    n *= 2.4;
    density *= 0.82;
    boost *= 0.73;
  }
  return s * uStarGain;
}

// ---------------------------------------------------------------- the backdrop word

// A word painted on the sky far behind the hole, centred on it. d = where the light came from (bent), foot = how
// many pixels of sky one pixel covers here, so letters squeezed into the ring round the shadow fade instead of
// shimmering.
vec3 backdropWord(vec3 d, float foot) {
  float fz = dot(d, uCamFwd);
  if (fz <= 0.0) return vec3(0.0);
  vec2 t = vec2(dot(d, uCamRight), dot(d, uCamUp)) / fz;
  vec2 uv = t / uWordHalf * 0.5 + 0.5;
  if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec3(0.0);
  // texels of the word per screen pixel, raised by the squeeze, sets the mip level
  float lod = log2(max(uWordTexels.x * uPixAngle * foot, 1.0));
  float a = textureLod(uWord, uv, lod).a;
  return uWordColor * (a * uWordGain / (foot * foot));
}

// ---------------------------------------------------------------- one path, shaded

// Where the path pierces the disk plane at radius r, angle phiK from the camera: the point, and the direction the
// traced ray moves there (du = du/dφ).
vec3 crossingAt(vec3 c, vec3 e, float r, float phiK, float du, out vec3 tang) {
  float cp = cos(phiK);
  float sp = sin(phiK);
  vec3 rh = cp * c + sp * e;
  vec3 ph = -sp * c + cp * e;
  tang = normalize(-du * rh + ph / r);
  return r * rh;
}

// rgb = light along this path; a = 1 where the path ends in the hole (the shadow, whatever gas lies in front)
vec4 shade(vec3 c, vec3 e, bool esc, int n, float rr[MAX_CROSS], float pk[MAX_CROSS], float dk[MAX_CROSS],
           float rw[MAX_CROSS], vec3 dStar, float foot, vec3 dWord, float wordFoot, float crescent) {
  vec3 col = vec3(0.0);
  float T = 1.0;
  float rMax = max(uRout, uDustOuter);
  // the disk seen directly, with its threads: the only crossing that carries them, which keeps the shader small
  if (n > 0 && rr[0] >= uRin - 0.15 && rr[0] <= rMax) {
    vec3 tang;
    vec3 P = crossingAt(c, e, rr[0], pk[0], dk[0], tang);
    vec4 s = diskSample(P, rr[0], tang, rw[0], true, uInnerSoft, uRin);
    col += s.rgb;
    T *= 1.0 - s.a;
  }
  // Light that went round the hole before reaching us. k = 1 is the ring under the shadow: physics gives it the
  // disk's full brightness and texture; the look keeps a smooth, warm crescent hugging the shadow. k ≥ 2 is the
  // photon ring, thinner than a pixel at this size, so it is off unless asked for.
  vec3 warmTint = mix(vec3(1.0), uEmber / max(max(uEmber.r, uEmber.g), 1e-3), 0.75);
  for (int k = 1; k < uMaxCross; k++) {
    if (k >= n || T < 0.003) break;
    float r = rr[k];
    float rin = k == 1 ? uRin * uSecondaryInner : uRin;
    if (r < rin - 0.15 || r > rMax) continue;
    vec3 tang;
    vec3 P = crossingAt(c, e, r, pk[k], dk[k], tang);
    vec4 s = diskSample(P, r, tang, rw[k], false, 0.08, rin);
    float w = k == 1 ? uSecondary * crescent * exp(-max(r - rin, 0.0) / uSecondaryWidth) : uPhotonRing;
    col += T * s.rgb * warmTint * w;
    T *= 1.0 - s.a;
  }
  if (esc && T > 0.003 && uStarGain > 0.0) col += T * uStarFade * stars(dStar, foot);
  if (esc && T > 0.003 && uWordGain > 0.0) col += T * uStarFade * backdropWord(dWord, wordFoot);
  return vec4(col, esc ? 0.0 : 1.0);
}

void main() {
  vec2 ndc = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec3 dir = normalize(uCamFwd + (ndc.x - uShift.x) * uTanHalf.x * uCamRight + (ndc.y - uShift.y) * uTanHalf.y * uCamUp);
  float D = length(uCamPos);
  vec3 c = uCamPos / D;
  float dc = dot(dir, c);
  vec3 eRaw = dir - dc * c;
  float sn = length(eRaw);
  vec3 e = eRaw / max(sn, 1e-9);
  float b = D * sn;
  float bw = fwidth(b);

  bool esc = b >= B_CRIT;
  float row = rowFor(b, esc);
  // the disk is the plane y = 0; along the path the height goes like cos(φ − φ0), so it is crossed every π
  float phi0 = atan(e.y, c.y);
  float first = mod(phi0 + 0.5 * PI, PI);
  first = first < 1e-5 ? first + PI : first;

  float rr[MAX_CROSS];
  float pk[MAX_CROSS];
  float dk[MAX_CROSS];
  float rw[MAX_CROSS];
  float phiOut;
  int n = crossings(row, esc, first, rr, pk, dk, phiOut);
  for (int k = 0; k < MAX_CROSS; k++) rw[k] = fwidth(rr[k]);

  // Where the escaping light came from. Seen this close, the whole frame lies inside the Einstein radius, so every
  // star would be smeared into an arc; uStarLens keeps the full bend near the rim and eases it off further out.
  vec3 dOut = esc ? cos(phiOut) * c + sin(phiOut) * e : dir;
  float lensW = mix(uStarLens, 1.0, exp(-max(b - B_CRIT, 0.0) / 1.2));
  vec3 dStar = normalize(mix(dir, dOut, lensW));
  // how much sky one pixel covers after the bend, so squeezed stars near the rim stay smooth (and dim)
  float foot = max(length(fwidth(dStar)) / uPixAngle, 1.0);
  // the backdrop word bends the same way, with its own amount: full at the rim (its letters ring the shadow),
  // gentler further out so it stays readable
  float wordW = mix(uWordLens, 1.0, exp(-max(b - B_CRIT, 0.0) / 2.0));
  vec3 dWord = normalize(mix(dir, dOut, wordW));
  float wordFoot = max(length(fwidth(dWord)) / uPixAngle, 1.0);

  if (uDebug == 1) {
    // first radius hit (grey) and how many times the disk plane is crossed (hue)
    float r0 = rr[0] < 1e4 ? rr[0] : 0.0;
    fragColor = vec4(vec3(fract(r0)) * 0.6 + vec3(float(n) / 6.0, esc ? 0.3 : 0.0, 0.0), 1.0);
    return;
  }
  if (uDebug == 2) {
    // pixel footprint of the first two crossings' radii (log scale): red k=0, green k=1
    fragColor = vec4(clamp(log2(rw[0] * 50.0 + 1.0) / 8.0, 0.0, 1.0), clamp(log2(rw[1] * 50.0 + 1.0) / 8.0, 0.0, 1.0), 0.0, 1.0);
    return;
  }

  // the ring under the shadow can be weighted toward one side of the screen, so it reads as a crescent
  vec2 fromHole = (ndc - uShift) * uTanHalf;
  // a window of directions round the hole (centre uCrescentAngle, half-width uCrescentSpan), brightest in the middle
  float dAng = abs(mod(atan(fromHole.y, fromHole.x) - uCrescentAngle + PI, TAU) - PI);
  float window = smoothstep(uCrescentSpan + 0.45, uCrescentSpan - 0.45, dAng) * (0.55 + 0.45 * cos(dAng));
  // and only below the disk's own horizon (the screen tilt is the camera roll): above it, the ring would poke into
  // the dark inside the arch
  float below = smoothstep(0.03, 0.22, -sin(atan(fromHole.y, fromHole.x) + uRoll));
  float crescent = mix(1.0, window * below * 1.6, uCrescentBias);

  vec4 col = shade(c, e, esc, n, rr, pk, dk, rw, dStar, foot, dWord, wordFoot, crescent);

  // the shadow's rim: the pixels it cuts are shared with the black over one pixel, not stair-stepped
  float outside = clamp(0.5 + 0.5 * (b - B_CRIT) / max(bw, 1e-7), 0.0, 1.0);
  if (esc) col.rgb *= outside;
  // Alpha is the hole's "window" for the light theme: the shadow, and the dark gap between it and the disk's lensed
  // inner edge, fading out by b_c + 1. There the light theme keeps this (night) picture instead of inking it on paper.
  col.a = max(1.0 - outside, 1.0 - smoothstep(B_CRIT + 0.3, B_CRIT + 0.95, b));

  // The dust lane: a broad blue-grey band along the disk's plane, far beyond the gas, the way the Milky Way is a band
  // seen from inside the galaxy. It follows the elevation of each ray above its plane (so it stays straight and swings
  // with the camera), streaked along its length, and clears away round the hole. Its plane may be tilted a little
  // against the disk's (hazeTilt), so it crosses the band at the hole as in the reference.
  if (uHaze > 0.0) {
    float elev = asin(clamp(dot(dir, uHazeNormal), -1.0, 1.0)) - uHazeCenter;
    float band = exp(-elev * elev / (uHazeWidth * uHazeWidth));
    float az = atan(dir.z, dir.x) / TAU;
    vec3 f = textureLod(uFields, vec2(az * 3.0, 0.3 + elev * 2.2), 0.0).rgb;
    float streak = clamp(0.35 + 0.9 * f.b * (0.75 + 0.5 * f.g), 0.0, 1.6);
    float clear = smoothstep(1.6 * B_CRIT, 4.5 * B_CRIT, b);
    col.rgb += uHazeColor * (uHaze * band * streak * clear * uHazeFade);
  }

  fragColor = col;
}
`;

/**
 * Thread table, baked once: 256 columns round the disk × 1024 rows (4 layers × 256 threads).
 * r = brightness along the thread, g = where it sits in its cell, b = its width.
 */
export const bakeThreadsFrag = /* glsl */ `
precision highp float;
precision highp int;
out vec4 fragColor;
${noiseGlsl}
void main() {
  float turns = gl_FragCoord.x / 256.0;
  float row = floor(gl_FragCoord.y);
  float layer = floor(row / 256.0);
  float c = mod(row, 256.0);
  float per = layer < 0.5 ? 3.0 : layer < 1.5 ? 5.0 : layer < 2.5 ? 8.0 : 12.0;
  float seed = layer < 0.5 ? 11.0 : layer < 1.5 ? 23.0 : layer < 2.5 ? 37.0 : 53.0;
  uvec2 h = pcg2d(uvec2(uint(c + 8192.0), uint(seed)));
  vec2 rnd = vec2(h >> 8u) * (1.0 / 16777215.0);
  float along = smoothstep(0.22, 0.78, vnoise(turns * per + rnd.x * 7.0, per, c + 8192.0 + seed * 3.0));
  fragColor = vec4(along, rnd.x, rnd.y, 1.0);
}
`;

/**
 * Slow fields, baked once: 512 columns round the disk × 1024 rows over r = 0…64.
 * r = the threads' meander (in units of r), g = bright and dim patches (about -1…1), b = dust wisps (0…1).
 */
export const bakeFieldsFrag = /* glsl */ `
precision highp float;
precision highp int;
out vec4 fragColor;
${noiseGlsl}
void main() {
  float turns = gl_FragCoord.x / 512.0;
  float r = gl_FragCoord.y / 1024.0 * 64.0;
  float warp = 0.30 * gnoise(vec2(turns * 3.0, r * 0.32), 3.0) + 0.10 * gnoise(vec2(turns * 7.0, r * 1.1 + 11.0), 7.0);
  float patches = gnoise(vec2(turns * 3.0, r * 0.5 + 3.0), 3.0);
  float wisp = (0.55 + 0.45 * gnoise(vec2(turns * 5.0, r * 0.18), 5.0)) * (0.75 + 0.25 * gnoise(vec2(turns * 11.0, r * 0.6 + 5.0), 11.0));
  fragColor = vec4(warp, patches, wisp, 1.0);
}
`;

/** 13-tap downsample (Jimenez 2014). The first level weighs its taps by 1/(1+luma) so lone hot pixels don't flicker. */
export const downFrag = /* glsl */ `
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform int uKaris;
in vec2 vUv;
out vec4 fragColor;

float kw(vec3 c) {
  return 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722)));
}

void main() {
  vec2 t = uTexel;
  vec3 a = texture(uSrc, vUv + t * vec2(-2.0, 2.0)).rgb;
  vec3 b = texture(uSrc, vUv + t * vec2(0.0, 2.0)).rgb;
  vec3 c = texture(uSrc, vUv + t * vec2(2.0, 2.0)).rgb;
  vec3 d = texture(uSrc, vUv + t * vec2(-2.0, 0.0)).rgb;
  vec3 e = texture(uSrc, vUv).rgb;
  vec3 f = texture(uSrc, vUv + t * vec2(2.0, 0.0)).rgb;
  vec3 g = texture(uSrc, vUv + t * vec2(-2.0, -2.0)).rgb;
  vec3 h = texture(uSrc, vUv + t * vec2(0.0, -2.0)).rgb;
  vec3 i = texture(uSrc, vUv + t * vec2(2.0, -2.0)).rgb;
  vec3 j = texture(uSrc, vUv + t * vec2(-1.0, 1.0)).rgb;
  vec3 k = texture(uSrc, vUv + t * vec2(1.0, 1.0)).rgb;
  vec3 l = texture(uSrc, vUv + t * vec2(-1.0, -1.0)).rgb;
  vec3 m = texture(uSrc, vUv + t * vec2(1.0, -1.0)).rgb;
  vec3 res;
  if (uKaris == 1) {
    vec3 g0 = (a + b + d + e) * 0.25;
    vec3 g1 = (b + c + e + f) * 0.25;
    vec3 g2 = (d + e + g + h) * 0.25;
    vec3 g3 = (e + f + h + i) * 0.25;
    vec3 g4 = (j + k + l + m) * 0.25;
    float w0 = kw(g0) * 0.125;
    float w1 = kw(g1) * 0.125;
    float w2 = kw(g2) * 0.125;
    float w3 = kw(g3) * 0.125;
    float w4 = kw(g4) * 0.5;
    res = (g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4);
  } else {
    res = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  }
  fragColor = vec4(max(res, 0.0), 1.0);
}
`;

/** 3×3 tent upsample; drawn with additive blending onto the next larger level. */
export const upFrag = /* glsl */ `
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uWeight;
in vec2 vUv;
out vec4 fragColor;

void main() {
  vec2 t = uTexel;
  vec3 s = texture(uSrc, vUv + t * vec2(-1.0, 1.0)).rgb
         + texture(uSrc, vUv + t * vec2(0.0, 1.0)).rgb * 2.0
         + texture(uSrc, vUv + t * vec2(1.0, 1.0)).rgb
         + texture(uSrc, vUv + t * vec2(-1.0, 0.0)).rgb * 2.0
         + texture(uSrc, vUv).rgb * 4.0
         + texture(uSrc, vUv + t * vec2(1.0, 0.0)).rgb * 2.0
         + texture(uSrc, vUv + t * vec2(-1.0, -1.0)).rgb
         + texture(uSrc, vUv + t * vec2(0.0, -1.0)).rgb * 2.0
         + texture(uSrc, vUv + t * vec2(1.0, -1.0)).rgb;
  fragColor = vec4(s * (uWeight / 16.0), 1.0);
}
`;

export const compositeFrag = /* glsl */ `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform vec3 uBloomTint;
uniform float uExposure;
uniform int uTone;
uniform float uSaturation;
uniform float uContrast;
uniform vec3 uWhite;
uniform float uTheme;
uniform vec3 uPaper;
uniform vec3 uInkSoft;
uniform vec3 uInkDeep;
uniform vec3 uInkVoid;
uniform float uVignette;
uniform float uGrain;
uniform float uFrame;
in vec2 vUv;
out vec4 fragColor;

vec3 aces(vec3 x) {
  // Narkowicz's fit of the ACES filmic curve: rich, and bright oranges roll to yellow-white like film
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 agxContrast(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}

vec3 agx(vec3 v) {
  const mat3 inMat = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051,
                          0.0784335999999992, 0.878468636469772, 0.0784336,
                          0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 outMat = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438,
                           -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
                           -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  const float minEv = -12.47393;
  const float maxEv = 4.026069;
  v = inMat * v;
  v = clamp(log2(max(v, 1e-10)), minEv, maxEv);
  v = (v - minEv) / (maxEv - minEv);
  v = agxContrast(v);
  return clamp(outMat * v, 0.0, 1.0); // already display encoded
}

vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

void main() {
  // the halo is tinted (warm by default): light scattered round a hot disk reads as amber, not grey
  // in the light theme the halo is ink bleeding into paper: keep it short
  vec3 hdr = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomTint * (uBloomStrength * (1.0 - 0.55 * uTheme));
  hdr *= uExposure * uWhite;
  vec3 c = uTone == 1 ? agx(hdr) : toSrgb(aces(hdr));

  // grade in display space
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSaturation);
  c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);

  vec2 q = vUv - 0.5;
  c *= 1.0 - uVignette * smoothstep(0.25, 0.95, dot(q, q) * 2.2);

  // Light theme, "daylight eclipse": the picture drawn in ink on paper. The more light there is in the dark look, the
  // more ink; the ink keeps a trace of the light's own hue (the blue dust lane, the gold dust). The hole and the gap
  // round it (the scene's alpha) stay a window onto the night: black, with the band and the crescent glowing in it.
  if (uTheme > 0.001) {
    float night = texture(uScene, vUv).a;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 hue = c / max(max(c.r, max(c.g, c.b)), 1e-3);
    float amount = clamp(pow(l, 0.8) * 1.15, 0.0, 1.0);
    vec3 ink = mix(uInkSoft, uInkDeep, smoothstep(0.25, 0.95, l));
    ink = mix(ink, ink * hue * 1.15, 0.35);
    vec3 paper = uPaper * (1.0 - 0.08 * smoothstep(0.3, 1.0, dot(q, q) * 2.2));
    vec3 drawn = mix(mix(paper, ink, amount), max(c, uInkVoid), night);
    c = mix(c, drawn, uTheme);
  }

  // film grain (stronger in the shadows) and a one-level dither so dark gradients never band
  vec2 px = gl_FragCoord.xy;
  float n1 = ign(px + vec2(37.0, 17.0) * mod(uFrame, 64.0));
  float n2 = ign(px.yx + vec2(11.0, 53.0) * mod(uFrame + 7.0, 64.0));
  c += (n1 - 0.5) * uGrain * (1.0 - 0.6 * l);
  c += (n2 + n1 - 1.0) / 255.0;

  fragColor = vec4(c, 1.0);
}
`;
