
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { MeshReflectorMaterial } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, ShaderMaterial, Vector2, type Mesh } from "three";
import type { OrbitStore } from "@/components/orbit-gallery-store";
import { arcPitch, smoothstep, FLOOR_Y } from "@/components/orbit-gallery-layouts";
import { parseColor } from "@/components/orbit-gallery-theme";
import type { ThemeTokens } from "@/components/orbit-gallery-types";

// ── from package/src/Floor/ReflectiveGrid.tsx ────────────────────────────────────────────────────────────────────────

export { FLOOR_Y };
/** Big enough to reach the fog's horizon in every direction. */
const FLOOR_SIZE = 160;
/** Grid cell size (world units). */
const GRID_CELL = 0.55;
/** The grid fades out radially between these distances from the stage centre. */
const GRID_FADE_START = 3;
const GRID_FADE_END = 26;
/** The grid turns with the arc, a little: this share of the arc's own rotation. */
const GRID_COUPLING = 0.35;
/** The grid draws in from the horizon to the viewer during the intro, over this share of it. */
const GRID_INTRO_SPAN = 0.85;
/**
 * Reflection strength. drei's reflector multiplies the floor's own colour by the reflection, so on a near-black floor
 * the brief's 1.2 shows nothing at all; these give a reflection of roughly a third of the cards' brightness.
 */
const REFLECTION_DARK = 60;
const REFLECTION_LIGHT = 1.4;
/** The grid lives on this layer: the reflection's camera only sees layer 0, so the grid never reflects itself. */
export const GRID_LAYER = 1;

export type FloorProps = {
  mode: "reflective" | "grid";
  store: OrbitStore;
  tokens: ThemeTokens;
  dark: boolean;
  radius: number;
  cardWidth: number;
  gap: number;
  /** Reflection texture size (1024 on the high tier, 512 below). */
  resolution: number;
  reducedMotion: boolean;
};

const gridVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const gridFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
uniform float uCell;
uniform float uAngle;
uniform vec2 uAxis;
uniform float uShift;
uniform float uFadeStart;
uniform float uFadeEnd;
uniform float uReveal;
uniform float uOpen;
uniform float uPerceptual;
varying vec3 vWorld;
void main() {
  // Turn the grid about the arc's axis (and slide it in the other layouts), in sync with the carousel.
  vec2 p = vWorld.xz - uAxis;
  float c = cos(uAngle), s = sin(uAngle);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + uAxis + vec2(uShift, 0.0);
  vec2 coord = p / uCell;
  vec2 w = fwidth(coord);
  // 1 px lines, anti-aliased; where cells shrink below a few pixels the lines fade before they can shimmer.
  vec2 g = abs(fract(coord - 0.5) - 0.5) / max(w, 1e-4);
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  float detail = 1.0 - smoothstep(0.18, 0.45, max(w.x, w.y));
  float dist = length(vWorld.xz - vec2(0.0, -1.2));
  float radial = 1.0 - smoothstep(uFadeStart, uFadeEnd, dist);
  // Intro: drawn in from the far edge toward the viewer.
  float reveal = smoothstep(uFadeEnd * (1.0 - uReveal) - 2.0, uFadeEnd * (1.0 - uReveal) + 2.0, dist);
  float alpha = line * detail * radial * reveal * uAlpha * (1.0 - uOpen);
  // Blending happens in linear light, where 8 % white over black would read as about 30 % on screen. Light lines on
  // a dark floor get their alpha in perceptual terms instead, so the token's 8 % looks like 8 %.
  alpha = mix(alpha, pow(alpha, 2.2) * 3.0, uPerceptual);
  if (alpha < 0.0005) discard;
  gl_FragColor = vec4(uColor, alpha);
  #include <colorspace_fragment>
}
`;

/** The floor: a blurred reflection (or a plain plane) with a shader grid that draws in, fades out and turns. */
export function ReflectiveGrid({ mode, store, tokens, dark, radius, cardWidth, gap, resolution, reducedMotion }: FloorProps) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.layers.enable(GRID_LAYER);
  }, [camera]);

  const grid = useMemo(() => {
    const { r, g, b, a } = parseColor(tokens.gridLine);
    return new ShaderMaterial({
      uniforms: {
        uColor: { value: new Color().setRGB(r, g, b, "srgb") },
        uAlpha: { value: a },
        uCell: { value: GRID_CELL },
        uAngle: { value: 0 },
        uAxis: { value: new Vector2(0, -radius) },
        uShift: { value: 0 },
        uFadeStart: { value: GRID_FADE_START },
        uFadeEnd: { value: GRID_FADE_END },
        uReveal: { value: reducedMotion ? 1 : 0 },
        uOpen: { value: 0 },
        uPerceptual: { value: dark ? 1 : 0 },
      },
      vertexShader: gridVertex,
      fragmentShader: gridFragment,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  }, [tokens.gridLine, radius, reducedMotion, dark]);
  useEffect(() => () => grid.dispose(), [grid]);

  // The reflector multiplies its own colour by the reflection, so its colour sets how strong the reflection is (a
  // linear 2 % toward white on the dark stage). The plain floor is just the stage, 3 % lighter in sRGB terms.
  const floorColor = useMemo(() => {
    const base = new Color(tokens.background);
    return dark ? base.clone().lerp(new Color("#ffffff"), 0.02) : base.clone();
  }, [tokens.background, dark]);
  const plainColor = useMemo(() => {
    const { r, g, b } = parseColor(tokens.background);
    const k = dark ? 0.03 : -0.03;
    const mix = (c: number) => (k > 0 ? c + (1 - c) * k : c * (1 + k));
    return new Color().setRGB(mix(r), mix(g), mix(b), "srgb");
  }, [tokens.background, dark]);

  useFrame(() => {
    const m = store.motion;
    const s = store.getState();
    const u = grid.uniforms;
    const pitch = arcPitch(radius, cardWidth, gap);
    if (s.layout === "arc") {
      u.uAngle!.value = -m.position * pitch * GRID_COUPLING;
      u.uShift!.value = 0;
    } else {
      u.uAngle!.value = 0;
      u.uShift!.value = m.position * GRID_CELL * 0.8;
    }
    u.uReveal!.value = reducedMotion ? 1 : smoothstep(0, GRID_INTRO_SPAN, m.intro);
    u.uOpen!.value = m.open;
  });

  return (
    <group position={[0, FLOOR_Y, 0]}>
      {mode === "reflective" ? (
        <mesh rotation-x={-Math.PI / 2} renderOrder={-2}>
          <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
          <MeshReflectorMaterial
            resolution={resolution}
            blur={[400, 100]}
            mixBlur={1}
            mixStrength={dark ? REFLECTION_DARK : REFLECTION_LIGHT}
            mixContrast={1}
            roughness={0.9}
            metalness={dark ? 0.5 : 0}
            mirror={0.4}
            // Depth-based blur sharpens the reflection where a card meets the floor, but it leaves a fringe where a
            // card meets the background: invisible on black, a bright jagged outline on paper.
            depthScale={dark ? 1.1 : 0}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.25}
            color={floorColor}
          />
        </mesh>
      ) : (
        <mesh rotation-x={-Math.PI / 2} renderOrder={-2}>
          <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
          <meshBasicMaterial color={plainColor} toneMapped={false} />
        </mesh>
      )}
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={0.002}
        renderOrder={-1}
        material={grid}
        ref={(mesh: Mesh | null) => {
          mesh?.layers.set(GRID_LAYER);
        }}
      >
        <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
      </mesh>
    </group>
  );
}
