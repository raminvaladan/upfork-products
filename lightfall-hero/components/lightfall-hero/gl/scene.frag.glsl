#version 300 es
// Lightfall — the scene pass. Every pixel works out which lanes of light can reach it and adds them up (HDR, linear,
// additive). Nothing is clamped here: the composite pass tonemaps.
//
// The picture is one path bent in two:
//
//          top ─┬─────────── wall: lanes fall straight down, s = Y
//               │ │ │ │ │
//               │ │ │ │ │
//      horizon ─┴─╯ │ ╰─┴── the cove: a small rounded knee (KNEE)
//                 ╱ │ ╲      floor: each lane runs toward the viewer on a ray from the vanishing point,
//               ╱   │   ╲    spreading by rho = (Y - Yv) / (H - Yv) and widening with it
//
// "Lane space" is where a pixel's lane meets the wall: xl = cx + (x - cx) / rho. On the wall rho = 1, so lane space
// is the screen; on the floor it undoes the perspective, which lets each pixel look up only its 3–5 nearest lanes per
// depth layer instead of all of them. Each lane's parameters come from a small texture baked on the CPU (gl/lanes.ts),
// so the per-pixel work is a few multiply-adds and one exp per lane. Lengths are in height units (1 = the canvas
// height), Y from the top.

precision highp float;
precision highp int;

uniform vec2 uRes;          // target size, pixels
uniform float uCssPx;       // one CSS pixel in height units
uniform float uLaneTime;    // integrated lane clock (s): speed changes never make a streak jump
uniform float uClock;       // wall clock (s): pulses, flicker
uniform float uHorizon;     // where wall meets floor, from the top
uniform float uVanish;      // how far above the horizon the floor's vanishing point sits
uniform float uCx;          // column centre, fraction of the width
uniform float uColW;        // column width, fraction of the width
uniform vec3 uShift;        // parallax of the far, mid and near layers, fraction of the width
uniform vec3 uLanes;        // lane slots per layer
uniform highp sampler2D uLaneTex; // per-lane parameters (gl/lanes.ts)
uniform float uFloorLen;    // the floor's length along the path, in wall heights
uniform float uConverge;    // block settle: lanes drawn 10% toward the centre
uniform float uFlash;       // block settle: the bar of light at the horizon
uniform float uRing;        // block settle: the ring's front on the floor, 0..1 (< 0: none)
uniform vec3 uPal[4];       // palette stops, dark → bright (light theme: their inks' absorption)
uniform vec3 uAccent;
uniform vec3 uCore;         // a head's white-hot core
uniform float uAccentShare;
uniform float uGain;
uniform float uHaze;
uniform float uGrid;
uniform float uFinality;
uniform vec3 uPointer;      // lamp: x, y, strength
uniform vec4 uMask;         // the content block (x0, y0, x1, y1): the lamp never shines on the text
uniform vec4 uPulses[8];    // x, start (uClock), strength, seed
uniform int uPulseCount;
uniform float uEncode;      // 1 on float targets, < 1 on 8-bit ones so highlights fit

out vec4 outColor;

const float BASE_SPEED = 1.15;   // path length per second at speed 1 (gl/lanes.ts bakes it into each lane's speed)
const float CYCLE = 3.0;         // a streak's whole trip: wall + floor + its tail, with room to spare
const float KNEE = 0.006;        // the cove's radius
const float SPREAD = 0.55;       // lane spacing: v = s(SPREAD + (1 - SPREAD)|s|), the same curve as gl/lanes.ts
const float PULSE_SPEED = 1.8;   // pulses fall faster than any streak

// Lane-space x → lane slot (0..n). gl/lanes.ts spread the slots by v = s(SPREAD + (1 - SPREAD)|s|): about twice as
// dense in the middle as at the edges, and never infinitely dense anywhere. This solves that quadratic back for s.
float laneU(float x, float n, float cx, float halfW) {
  float v = abs(x - cx) / halfW;
  float s = (sqrt(SPREAD * SPREAD + 4.0 * (1.0 - SPREAD) * v) - SPREAD) / (2.0 * (1.0 - SPREAD));
  return (sign(x - cx) * s + 1.0) * 0.5 * n;
}

// A streak along its path: a soft leading edge, then a long falling tail, (1 - a)^1.6 as a cheap cubic.
// a = 0 at the head, 1 where the tail ends.
float streak(float a, float lead) {
  float x = 1.0 - a;
  return (a < 0.0 || a > 1.0) ? 0.0 : smoothstep(0.0, lead, a) * x * x * (1.6 - 0.6 * x);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 frag = gl_FragCoord.xy / uRes.y;
  float X = frag.x;
  float Y = 1.0 - frag.y;
  float H = uHorizon;
  float E = uVanish;
  float cx = uCx * aspect;
  float halfW = 0.5 * uColW * aspect * (1.0 - 0.1 * uConverge);

  // Wall → cove → floor. rho is the floor's perspective spread, smoothed (a quadratic soft max) through the cove.
  float k = KNEE / E;
  float d = (Y - H) / E;
  float sm = d > k ? d : (d < -k ? 0.0 : (d + k) * (d + k) / (4.0 * k));
  float rho = 1.0 + sm;
  float z = 1.0 - 1.0 / rho;                   // how far toward the viewer (0 at the wall)
  float zMax = 1.0 - E / (1.0 - H + E);        // ... at the bottom edge
  float f = clamp(z / zMax, 0.0, 1.0);         // floor depth: 0 at the horizon, 1 at the bottom edge
  float s = Y - E * sm + uFloorLen * z;        // path length from the top: what streaks travel along
  float xl = cx + (X - cx) / rho;              // lane space
  float onFloor = smoothstep(-KNEE, KNEE, Y - H);

  // Derivatives first: they are only defined outside branches.
  float fw = max(fwidth(xl), 1e-6);            // one pixel in lane space
  float sw = max(fwidth(s), 1e-6);             // one pixel along the path
  float gx = (xl - cx) / 0.045;                // floor grid: lines radiating from the vanishing point...
  float gz = f / 0.07;                         // ...and across it, every 7% of the floor's depth
  float gxw = fwidth(gx);
  float gzw = fwidth(gz);

  // Haze where the light hits the floor (everywhere, faintly).
  vec3 haze = uPal[1] * exp(-abs(Y - H) * 60.0) * exp(-(X - cx) * (X - cx) / (halfW * halfW * 2.9)) * uHaze;

  // The empty wall either side of the column (most of the top of the picture): nothing else can reach it.
  if (Y < H - 2.0 * KNEE && abs(X - cx) > halfW + 0.09 && uPointer.z <= 0.0) {
    outColor = vec4(haze * uGain * uEncode, 1.0);
    return;
  }

  // The pointer's lamp: brightens what is near it, never over the text.
  float lamp = 0.0;
  if (uPointer.z > 0.0) {
    vec2 dp = vec2(X, Y) - uPointer.xy;
    lamp = exp(-dot(dp, dp) / 0.0625) * uPointer.z;
    vec2 inside = smoothstep(uMask.xy - 0.05, uMask.xy + 0.02, vec2(X, Y)) * (1.0 - smoothstep(uMask.zw - 0.02, uMask.zw + 0.05, vec2(X, Y)));
    lamp *= 1.0 - inside.x * inside.y;
  }

  // Ripples from pulses that reached the floor ("a trade just filled"), on the floor plane (lateral, depth).
  float ripple = 0.0;
  for (int j = 0; j < 8; j++) {
    if (j >= uPulseCount) break;
    vec4 pu = uPulses[j];
    float ra = uClock - pu.y - H / (BASE_SPEED * PULSE_SPEED);
    if (ra > 0.0 && ra < 0.9) {
      float r = length(vec2(xl - pu.x, z * 1.2));
      ripple += sin(r * 40.0 - ra * 12.0) * exp(-r * 4.0) * pu.z * (1.0 - ra / 0.9);
    }
  }
  ripple *= onFloor;

  // The block's ring sweeping the floor toward the viewer.
  float ringBand = uRing >= 0.0 ? exp(-pow((f - uRing) / 0.035, 2.0)) * onFloor * (1.0 - 0.7 * uRing) : 0.0;

  float boost = (1.0 + 0.2 * lamp) * (1.0 + 0.8 * max(ripple, -0.6)) * (1.0 + 0.7 * ringBand);
  float floorBoost = 1.0 + 1.4 * f;            // the near lanes are the brightest thing on screen
  float wFloor = onFloor > 0.0 ? mix(1.0, inversesqrt(rho), onFloor) : 1.0; // screen width grows as sqrt(rho): 6–20 px near

  vec3 col = vec3(0.0);

  // Three depth layers: far (thin, slow, dim), mid, near (wide, fast, bright). Each moves with its own parallax.
  for (int L = 0; L < 3; L++) {
    // Picked, not indexed: dynamic indexing into a vector is emulated (slowly) on some drivers.
    float n = L == 0 ? uLanes.x : (L == 1 ? uLanes.y : uLanes.z);
    if (n < 1.0) continue;
    float lcx = cx + (L == 0 ? uShift.x : (L == 1 ? uShift.y : uShift.z)) * aspect;
    float u = laneU(xl, n, lcx, halfW);
    int R = L == 2 ? 2 : 1;
    if (u < -float(R) - 1.0 || u > n + float(R) + 1.0) continue;   // outside the column: black
    int base = int(floor(u));
    float lbr = L == 0 ? 0.45 : (L == 1 ? 0.75 : 1.0);

    for (int j = -2; j <= 2; j++) {
      if (j < -R || j > R) continue;
      int i = base + j;
      if (i < 0 || float(i) >= n) continue;
      vec4 A = texelFetch(uLaneTex, ivec2(i, L * 2), 0);      // position, width, speed, length
      if (A.y <= 0.0) continue;                                // an empty slot

      vec4 B = texelFetch(uLaneTex, ivec2(i, L * 2 + 1), 0);  // phase, hue, accent draw, finality
      float finK = B.w * onFloor * uFinality;                  // "confirmed": wider, steady, ruled twice
      float w = A.y * uCssPx * wFloor * (1.0 + 0.3 * finK);
      float we = max(w, fw * 0.85);            // never thinner than a pixel...
      float energy = w / we;                   // ...and never brighter for being widened
      float dx = xl - (lcx + A.x * halfW);
      float q = dx / we;
      if (abs(q) > 2.0 && finK == 0.0) continue;    // past the glow: exp(-3 * 4) is nothing

      // Lateral profile: a soft glow and a hard core, from a single exp (core = glow^8).
      float g = exp(-q * q * 3.0);
      float g2 = g * g;
      float g8 = g2 * g2;
      g8 *= g8;
      float lat = (0.5 * g + g8) * energy;
      if (finK > 0.0) {
        float q2 = (abs(dx) - 2.6 * uCssPx) / we;
        lat += exp(-q2 * q2 * 22.0) * 0.35 * energy * finK;
      }

      float len = A.w;
      float cyc = uLaneTime * A.z / CYCLE + B.x;
      float head = fract(cyc) * CYCLE;
      float a = (head - s) / len;
      float along = streak(a, max(0.05, 2.0 * sw / len));
      // A second, shorter streak half a cycle behind keeps the column full without more lanes.
      float len2 = len * 0.5;
      float head2 = fract(cyc + 0.47 + 0.2 * B.y) * CYCLE;
      along += streak((head2 - s) / len2, max(0.05, 2.0 * sw / len2)) * 0.5;
      along += 0.012 * (1.0 - onFloor);       // the lane itself, barely: the rails of the book

      // Colour: tail → head across two neighbouring stops; a rare lane in the accent.
      float ta = clamp(a, 0.0, 1.0);
      vec3 c = B.y < 0.25 ? mix(uPal[1], uPal[0], ta) : (B.y < 0.86 ? mix(uPal[2], uPal[1], ta) : mix(uPal[3], uPal[2], ta));
      if (B.z < uAccentShare) c = uAccent * mix(1.3, 0.75, ta);
      c *= 0.85 + 0.3 * fract(B.y * 7.31);
      float ph = fract(uClock * (0.3 + 0.6 * fract(B.x * 13.7)) + B.x);
      float flick = 1.0 + 0.12 * (1.0 - finK) * (ph * (1.0 - ph) * 8.0 - 1.0);   // a parabola wave: the shape of sin, none of its cost

      col += c * (lat * along * lbr * flick);
      // The head's white-hot core, so heads sparkle (a little less on the floor, where it would smear).
      float dh = (s - head) / max(sw * 3.0, len * 0.012);
      if (abs(dh) < 3.5) col += uCore * ((0.6 - 0.45 * onFloor) * lbr * energy * g2 * exp(-dh * dh));
    }
  }

  // Pulses: a wide, bright streak falling fast down its own lane.
  for (int j = 0; j < 8; j++) {
    if (j >= uPulseCount) break;
    vec4 pu = uPulses[j];
    float head = (uClock - pu.y) * BASE_SPEED * PULSE_SPEED;
    float a = (head - s) / 0.42;
    if (a < 0.0 || a > 1.0) continue;
    float w = 5.0 * uCssPx * wFloor * (1.0 - 0.35 * onFloor);
    float we = max(w, fw * 0.85);
    float q = (xl - pu.x) / we;
    float lat = (exp(-q * q * 2.5) * 0.6 + exp(-q * q * 18.0)) * (w / we);
    float along = streak(a, max(0.04, 2.0 * sw / 0.42));
    // White-hot on the wall, the palette's own colour once it reaches the floor (where the ripple takes over).
    vec3 pc = mix(mix(uCore, uPal[3], 0.5), uPal[2], clamp(a * 2.2 + onFloor * 0.6, 0.0, 1.0));
    col += pc * lat * along * pu.z * (1.7 - 0.9 * onFloor);
  }

  col *= floorBoost * boost;

  // Block settle: a white-hot bar across the column at the horizon, then a ring sweeping the floor.
  if (uFlash > 0.001) {
    float colMask = exp(-pow(abs(X - cx) / (halfW * 1.05), 6.0));
    float bar = exp(-pow((Y - H) / (0.8 * uCssPx), 2.0));
    col += (mix(uPal[3], uCore, 0.5) * 0.85 * bar + uPal[2] * 0.08 * exp(-abs(Y - H) / 0.012)) * colMask * uFlash;
  }
  col += uPal[2] * ringBand * exp(-pow(abs(xl - cx) / (halfW * 1.3), 4.0)) * 0.08;

  col += haze;

  // The floor's micro-grid: barely there, a ledger rather than a racetrack. Lines fade before they crowd.
  if (uGrid > 0.0 && onFloor > 0.0) {
    float lx = (1.0 - smoothstep(0.0, 1.0, abs(fract(gx - 0.5) - 0.5) / max(gxw, 1e-5))) * (1.0 - smoothstep(0.18, 0.45, gxw));
    float lz = (1.0 - smoothstep(0.0, 1.0, abs(fract(gz - 0.5) - 0.5) / max(gzw, 1e-5))) * (1.0 - smoothstep(0.18, 0.45, gzw));
    float fade = onFloor * exp(-pow((X - cx) / (aspect * 0.75), 2.0));
    col += uPal[2] * max(lx, lz) * uGrid * 0.35 * fade;
  }

  // The lamp's own faint light.
  col += uPal[2] * lamp * 0.08 * exp(-pow((X - cx) / (halfW * 2.2), 2.0));

  outColor = vec4(col * uGain * uEncode, 1.0);
}
