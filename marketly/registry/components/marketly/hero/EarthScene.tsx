"use client";

import { Suspense, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { usePrefersReducedMotion } from "@/lib/marketly/hooks";
import { EarthFallbackVideo } from "./EarthFallbackVideo";
import { Starfield } from "./Starfield";

/* ---- Scene geometry (world units; the planet has radius 1) ---------------------------------------------------- */
/*
 * The camera floats a quarter radius above the night side and looks down at the horizon, so the limb runs as a wide,
 * gently curved line across the lower part of the frame. The sun sits behind the planet, just under the horizon at
 * the center: the upper part of the visible planet is still in the evening light, the rest is night.
 */
const PLANET = new THREE.Vector3(0, -1.25, 0);
const CAMERA_REST = new THREE.Vector3(0, 0, 0);
const CAMERA_INTRO = new THREE.Vector3(0, 0.45, 1.3);
const LOOK_AT = new THREE.Vector3(0, -0.675, -1);
const FOV = 38;
/** Direction from the planet's center to the sun: straight ahead, high enough to light the ground near the horizon. */
const SUN_DIR = new THREE.Vector3(0, -0.34, -0.94).normalize();
const INTRO_SECONDS = 2.2;

/*
 * The spin. The planet turns about its own axis, which lies across the frame with north to the right: the camera
 * hangs over 37°N looking west, the way an evening is seen from orbit. The ground comes over the horizon in daylight,
 * runs down the frame, crosses the terminator, and its towns light up as it passes into the night. Along 37°N the
 * frame sweeps the Mediterranean, Europe, the United States, Japan, China, India and the Middle East.
 */
const LATITUDE = THREE.MathUtils.degToRad(37);
const POLE = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(LATITUDE), Math.sin(LATITUDE), 0));
/** Radians a second about the axis: a town crosses the frame from the horizon to the bottom edge in about 12 s. */
const SPIN_SPEED = 0.024;
/** Where the spin starts: the Middle East under the camera, the Mediterranean ahead in the evening light. */
const SPIN_START = THREE.MathUtils.degToRad(120);

/* The price lines: each rises off one town's lights, runs like a chart and comes down on another's. */
const ARC_SLOTS = 2;
const ARC_DRAW = 2.8;
const ARC_HOLD = 2.6;
const ARC_FADE = 0.9;
const ARC_LIFE = ARC_DRAW + ARC_HOLD + ARC_FADE;
const ARC_COLORS = ["#ff3fa4", "#5b8bff"];
const ARC_LAYERS = [
  { width: 1.6, opacity: 1 },
  { width: 4.5, opacity: 0.24 },
  { width: 9, opacity: 0.06 },
];

const TEXTURES = ["/textures/earth_day.jpg", "/textures/earth_night.jpg", "/textures/earth_clouds.webp"];

type LineHandle = React.ComponentRef<typeof Line>;

type Props = {
  /** False while the hero is off screen: the loop pauses. */
  active?: boolean;
  className?: string;
};

/**
 * The turning Earth: the ground comes over the horizon in the evening light, its land and clouds still visible
 * through the blue air, and runs down into the night, where the towns light up one by one as they cross the
 * terminator. The sun rises behind the horizon with rays all round, a thin atmosphere glows brightest toward it,
 * and "price lines" arc from one town's lights to another's. Falls back to a still without WebGL or on low-memory
 * devices.
 */
export function EarthScene({ active = true, className }: Props) {
  const reduced = usePrefersReducedMotion();
  // null on the server and during hydration, then whether this device can run the 3D scene.
  const capable = useSyncExternalStore(subscribeNever, getCapability, () => null);

  if (capable === false) return <EarthFallbackVideo className={className} />;
  if (capable === null) return <div className={className} aria-hidden />;

  // The bloom pass makes the city lights, the price lines and the sun glow; it is skipped on phones and very dense
  // screens, where it costs more than it shows.
  const bloom = !reduced && window.innerWidth >= 768 && window.devicePixelRatio <= 2;

  return (
    <div className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        camera={{ fov: FOV, near: 0.01, far: 100, position: CAMERA_INTRO.toArray() }}
        frameloop={active && !reduced ? "always" : "demand"}
        style={{ pointerEvents: "none" }}
      >
        {/* An opaque black canvas: the additive glows (stars, flare, lines) need a solid backdrop to add onto. */}
        <color attach="background" args={["#000000"]} />
        <Suspense fallback={null}>
          <Scene reduced={reduced} />
          {bloom && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={0.65} luminanceSmoothing={0.25} intensity={0.7} radius={0.55} />
            </EffectComposer>
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}

let capability: boolean | null = null;
function getCapability(): boolean {
  if (capability === null) capability = webglAvailable() && !lowMemory();
  return capability;
}
function subscribeNever() {
  return () => {};
}

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function lowMemory(): boolean {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof memory === "number" && memory < 4;
}

/* ---- The scene ----------------------------------------------------------------------------------------------- */

type Arc = { id: number; color: string; points: THREE.Vector3[]; length: number; from: THREE.Vector3; to: THREE.Vector3; born: number };

function Scene({ reduced }: { reduced: boolean }) {
  const [day, night, clouds] = useTexture(TEXTURES, (textures) => {
    const [d, n] = textures as THREE.Texture[];
    d.colorSpace = THREE.SRGBColorSpace;
    n.colorSpace = THREE.SRGBColorSpace;
    // The ground near the horizon is seen almost edge on: keep its detail.
    for (const t of textures as THREE.Texture[]) t.anisotropy = 16;
  });
  const spinRef = useRef<THREE.Group>(null);
  const planetRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const flareRef = useRef<THREE.Group>(null);
  const raysRef = useRef<(THREE.Sprite | null)[]>([]);
  const lineRefs = useRef<(LineHandle | null)[]>([]);
  const glowRefs = useRef<(THREE.Sprite | null)[]>([]);
  const started = useRef<number | null>(null);
  const spin = useRef(0);
  const nextId = useRef(1);
  const arcsRef = useRef<(Arc | null)[]>(Array.from({ length: ARC_SLOTS }, () => null));
  const [arcs, setArcs] = useState<(Arc | null)[]>(() => Array.from({ length: ARC_SLOTS }, () => null));
  const { camera, size } = useThree();
  const restView = useMemo(() => restCamera(size.width / Math.max(size.height, 1)), [size.width, size.height]);

  const planetMaterial = useMemo(() => planetShader(day, night), [day, night]);
  const cloudMaterial = useMemo(() => cloudShader(clouds), [clouds]);
  const spots = useMemo(() => brightSpots(night), [night]);
  const sunOnLimb = useMemo(() => limbPoint(limbFrame(), Math.PI / 2, -0.03, 1.0), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (started.current === null) started.current = t;
    const elapsed = t - started.current;

    // Intro: the camera eases in from afar while the sun fades up.
    const k = reduced ? 1 : Math.min(elapsed / INTRO_SECONDS, 1);
    const eased = k >= 1 ? 1 : 1 - Math.pow(2, -10 * k);
    camera.position.lerpVectors(CAMERA_INTRO, CAMERA_REST, eased);
    camera.lookAt(LOOK_AT);
    if (flareRef.current) {
      flareRef.current.traverse((child) => {
        if (child instanceof THREE.Sprite) child.material.opacity = (child.userData.opacity as number) * eased;
      });
    }

    // The spin, the clouds drifting a touch faster, and the sun's rays turning slowly against each other. Set from
    // a running angle each frame, so a re-render can never put the planet back where it started.
    if (!reduced) {
      spin.current += Math.min(delta, 0.1) * SPIN_SPEED;
      raysRef.current.forEach((ray, i) => {
        if (ray) ray.material.rotation += delta * (i === 0 ? 0.012 : -0.018);
      });
    }
    if (spinRef.current) spinRef.current.rotation.y = SPIN_START + spin.current;
    if (cloudsRef.current) cloudsRef.current.rotation.y = SPIN_START + 0.4 + spin.current * 1.06;

    // The price lines: each slot draws a line, holds it, fades it, then starts another between two other towns.
    const planet = planetRef.current;
    if (planet) {
      let changed = false;
      const next = arcsRef.current.slice();
      next.forEach((arc, i) => {
        const due = arc ? !reduced && elapsed - arc.born > ARC_LIFE : elapsed > 0.8 + i * (ARC_LIFE / ARC_SLOTS) && (!reduced || i === 0);
        if (!due) return;
        const others = next.filter((other, j): other is Arc => other !== null && other.length > 0 && j !== i);
        const fresh = pickArc(spots, planet, restView, nextId.current, others);
        nextId.current += 1;
        // An empty slot (open ocean in view) tries again a second later.
        next[i] = fresh
          ? { ...fresh, color: ARC_COLORS[i % ARC_COLORS.length], born: elapsed }
          : { id: -nextId.current, color: "", points: [], length: 0, from: PLANET, to: PLANET, born: elapsed - ARC_LIFE + 1 };
        changed = true;
      });
      if (changed) {
        arcsRef.current = next;
        setArcs(next);
      }
    }

    arcsRef.current.forEach((arc, i) => {
      if (!arc || arc.length === 0) return;
      const age = elapsed - arc.born;
      let drawn = 1;
      let fade = 1;
      if (!reduced) {
        drawn = easeInOutCubic(Math.min(age / ARC_DRAW, 1));
        if (age > ARC_DRAW + ARC_HOLD) fade = Math.max(1 - (age - ARC_DRAW - ARC_HOLD) / ARC_FADE, 0);
      }
      ARC_LAYERS.forEach((layer, l) => {
        const line = lineRefs.current[i * ARC_LAYERS.length + l];
        if (!line) return;
        line.material.dashOffset = arc.length * (1 - drawn);
        line.material.opacity = layer.opacity * fade;
      });
      // The town it leaves glows while it climbs; the one it lands on flares up and pulses.
      const start = glowRefs.current[i * 2];
      const end = glowRefs.current[i * 2 + 1];
      if (start) start.material.opacity = 0.5 * fade * Math.min(age / 0.4, 1);
      if (end) end.material.opacity = drawn > 0.97 ? fade * (0.6 + 0.15 * Math.sin(age * 5)) : 0;
    });
  });

  return (
    <>
      <Starfield radius={60} depth={20} count={2200} size={1.8} opacity={0.55} />

      <group position={PLANET.toArray()}>
        <group quaternion={POLE}>
          <group ref={spinRef}>
            <mesh ref={planetRef} material={planetMaterial}>
              <sphereGeometry args={[1, 192, 192]} />
            </mesh>
            {/* The lines turn with the planet, so they stay on the towns they join. */}
            {arcs.map((arc, i) =>
              arc && arc.length > 0 ? (
                <group key={arc.id}>
                  {ARC_LAYERS.map((layer, l) => (
                    <Line
                      key={l}
                      ref={(el) => {
                        lineRefs.current[i * ARC_LAYERS.length + l] = el;
                      }}
                      points={arc.points}
                      color={arc.color}
                      lineWidth={layer.width}
                      transparent
                      opacity={0}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                      dashed
                      dashSize={arc.length}
                      gapSize={arc.length}
                      dashOffset={arc.length}
                    />
                  ))}
                  <TownGlow position={arc.from} color={arc.color} ref={(el) => void (glowRefs.current[i * 2] = el)} />
                  <TownGlow position={arc.to} color={arc.color} ref={(el) => void (glowRefs.current[i * 2 + 1] = el)} />
                </group>
              ) : null,
            )}
          </group>
          <mesh ref={cloudsRef} material={cloudMaterial}>
            <sphereGeometry args={[1.006, 128, 128]} />
          </mesh>
        </group>
        {/* The evening side seen through the air: a blue veil over the ground toward the horizon, brightest toward the sun. */}
        <Atmosphere radius={1.003} inner="#0b3f9e" outer="#58b4ff" power={1.7} edge={1} opacity={0.45} side="front" sunWeight={0.92} />
        {/* The thin bright limb and the wide soft halo beyond it. */}
        <Atmosphere radius={1.012} inner="#4fb2ff" outer="#e6fbff" power={4} edge={0.6} opacity={1.1} side="back" />
        <Atmosphere radius={1.07} inner="#1a5fe0" outer="#7cc0ff" power={5} edge={0.42} opacity={0.5} side="back" />
      </group>

      {/* The sun, just behind the horizon: a hot core, rays all round, turning slowly, and a warm haze near it. */}
      <group ref={flareRef} position={sunOnLimb.toArray()}>
        <Flare kind="haze" scale={[0.62, 0.34]} opacity={0.5} position={[0, 0.05, 0]} />
        <Flare kind="haze" scale={[1.3, 0.55]} opacity={0.14} position={[0, 0.08, 0]} />
        <Flare kind="rays" scale={[0.3, 0.3]} opacity={0.42} ref={(el) => void (raysRef.current[0] = el)} />
        <Flare kind="rays2" scale={[0.21, 0.21]} opacity={0.36} ref={(el) => void (raysRef.current[1] = el)} />
        <Flare kind="core" scale={[0.09, 0.09]} opacity={0.95} />
      </group>
    </>
  );
}

/**
 * The planet's surface. Daylight is a low evening sun: a soft ramp from the terminator to the horizon, the land's
 * greens and browns showing through. The night side keeps a faint earthshine so coasts and land still read, and the
 * city lights come on as the ground passes into the night: every town at its own moment in the dusk, and broken into
 * many small points where the texture would otherwise show soft blobs.
 */
function planetShader(day: THREE.Texture, night: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { dayMap: { value: day }, nightMap: { value: night }, sunDir: { value: SUN_DIR } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D dayMap;
      uniform sampler2D nightMap;
      uniform vec3 sunDir;
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      // A sin-free hash (Dave Hoskins), random at every scale used here.
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      // The same, smoothed between cells, so no square ever shows however close the ground comes.
      float smoothNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }

      // Whether a cell's towns are on: each cell has its own moment in the dusk.
      float cellOn(vec2 cell, float nightfall) {
        float onset = hash(cell) * 0.75;
        return smoothstep(onset, onset + 0.12, nightfall);
      }

      // Cells blended into their neighbours, so towns come on one by one without square edges.
      float townsOn(vec2 p, float nightfall) {
        vec2 i = floor(p - 0.5);
        vec2 f = fract(p - 0.5);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(cellOn(i, nightfall), cellOn(i + vec2(1.0, 0.0), nightfall), u.x),
          mix(cellOn(i + vec2(0.0, 1.0), nightfall), cellOn(i + vec2(1.0, 1.0), nightfall), u.x),
          u.y
        );
      }

      void main() {
        float dayness = dot(normalize(vWorldNormal), sunDir);
        vec3 ground = texture2D(dayMap, vUv).rgb;
        vec3 lights = texture2D(nightMap, vUv).rgb;

        // Evening light from a sun low behind the horizon, and a faint cool earthshine on the night side.
        float light = smoothstep(-0.03, 0.16, dayness);
        vec3 evening = ground * (0.22 + 1.0 * light) * light;
        // Seen through the evening air: cooler, under a blue veil.
        evening = evening * vec3(0.7, 0.84, 1.05) + vec3(0.02, 0.05, 0.12) * light;
        vec3 earthshine = ground * vec3(0.16, 0.16, 0.2);
        vec3 color = mix(earthshine, evening, light);

        // Town by town: each cell of the map switches on at its own moment as the ground goes from dusk to night.
        float nightfall = smoothstep(0.03, -0.05, dayness);
        float on = townsOn(vUv * vec2(1440.0, 720.0), nightfall);
        // Where a texel covers several pixels, break its glow into points of different brightness.
        vec2 fine = vUv * vec2(8192.0, 4096.0);
        float spread = length(fwidth(fine));
        float grain = smoothNoise(fine + 17.0);
        float sparkle = mix(1.0, 0.25 + 1.6 * grain * grain, clamp(1.4 - spread * 0.6, 0.0, 1.0));
        float level = dot(lights, vec3(0.35, 0.45, 0.2));
        vec3 glow = vec3(1.0, 0.7, 0.38) * pow(level, 1.5) * 3.8 * sparkle * on;

        gl_FragColor = vec4(color + glow, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** The clouds: white in the evening light, nearly gone on the night side so they never dim the towns. */
function cloudShader(clouds: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { cloudMap: { value: clouds }, sunDir: { value: SUN_DIR } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D cloudMap;
      uniform vec3 sunDir;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        float cover = texture2D(cloudMap, vUv).a;
        float light = smoothstep(-0.06, 0.28, dot(normalize(vWorldNormal), sunDir));
        vec3 color = mix(vec3(0.02, 0.025, 0.04), vec3(0.8, 0.8, 0.82), light);
        gl_FragColor = vec4(color, cover * (0.05 + 0.5 * light));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

type AtmosphereProps = {
  radius: number;
  inner: string;
  outer: string;
  power: number;
  edge: number;
  opacity: number;
  /** `back` glows beyond the limb (a halo); `front` tints the planet's own surface toward its edge. */
  side: "front" | "back";
  /** How much the glow favours the side facing the sun: 0 is even all round, 1 is dark away from the sun. */
  sunWeight?: number;
};

/**
 * A glow with a fresnel falloff, added on top: brightest where the surface faces the sun and fading toward the
 * sides, so the horizon reads as lit from behind the center.
 */
function Atmosphere({ radius, inner, outer, power, edge, opacity, side, sunWeight = 0.78 }: AtmosphereProps) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          colorA: { value: new THREE.Color(inner) },
          colorB: { value: new THREE.Color(outer) },
          opacity: { value: opacity },
          power: { value: power },
          edge: { value: edge },
          sunDir: { value: SUN_DIR },
          sunWeight: { value: sunWeight },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorldNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 colorA;
          uniform vec3 colorB;
          uniform float opacity;
          uniform float power;
          uniform float edge;
          uniform vec3 sunDir;
          uniform float sunWeight;
          varying vec3 vNormal;
          varying vec3 vWorldNormal;
          void main() {
            float facing = dot(vNormal, vec3(0.0, 0.0, 1.0));
            float rim = pow(clamp(edge - facing, 0.0, 1.0), power);
            float toward = clamp(dot(vWorldNormal, sunDir) * 0.5 + 0.5, 0.0, 1.0);
            float lit = (1.0 - sunWeight) + sunWeight * pow(toward, 2.2);
            vec3 color = mix(colorA, colorB, rim * lit);
            gl_FragColor = vec4(color, rim * lit * opacity);
          }
        `,
        blending: THREE.AdditiveBlending,
        side: side === "front" ? THREE.FrontSide : THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [inner, outer, opacity, power, edge, side, sunWeight],
  );
  return (
    <mesh material={material}>
      <sphereGeometry args={[radius, 96, 96]} />
    </mesh>
  );
}

type FlareKind = "core" | "rays" | "rays2" | "haze";

type FlareProps = {
  kind: FlareKind;
  scale: [number, number];
  opacity: number;
  position?: [number, number, number];
  ref?: React.Ref<THREE.Sprite>;
};

/** A soft sprite that always faces the camera, drawn over everything (no depth test) so it sits on the limb. */
function Flare({ kind, scale, opacity, position = [0, 0, 0], ref }: FlareProps) {
  const texture = useMemo(() => flareTexture(kind), [kind]);
  return (
    <sprite ref={ref} position={position} scale={[scale[0], scale[1], 1]} userData={{ opacity }}>
      <spriteMaterial map={texture} transparent opacity={0} blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} />
    </sprite>
  );
}

/** The glow on a town a line leaves or lands on, in the line's color over a white-hot center. */
function TownGlow({ position, color, ref }: { position: THREE.Vector3; color: string; ref?: React.Ref<THREE.Sprite> }) {
  const texture = useMemo(() => flareTexture("core"), []);
  const tint = useMemo(() => new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.6), [color]);
  return (
    <sprite ref={ref} position={position.clone().multiplyScalar(1.004).toArray()} scale={[0.012, 0.012, 1]}>
      <spriteMaterial map={texture} color={tint} transparent opacity={0} blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} />
    </sprite>
  );
}

/* ---- Helpers ------------------------------------------------------------------------------------------------- */

const flareTextures = new Map<FlareKind, THREE.Texture>();

/** Drawn once per kind: a white-hot core, two sets of rays reaching out all round, and the orange haze. */
function flareTexture(kind: FlareKind): THREE.Texture {
  const cached = flareTextures.get(kind);
  if (cached) return cached;
  const size = kind === "rays" || kind === "rays2" ? 1024 : 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  if (kind === "rays" || kind === "rays2") {
    drawRays(ctx, c, kind === "rays" ? 11 : 29, kind === "rays" ? 52 : 40);
  } else {
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    if (kind === "core") {
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.18, "rgba(255,248,230,0.95)");
      gradient.addColorStop(0.42, "rgba(255,205,140,0.35)");
      gradient.addColorStop(1, "rgba(255,170,90,0)");
    } else {
      gradient.addColorStop(0, "rgba(255,160,80,0.8)");
      gradient.addColorStop(0.3, "rgba(255,130,60,0.3)");
      gradient.addColorStop(0.6, "rgba(200,90,50,0.05)");
      gradient.addColorStop(0.75, "rgba(120,50,40,0)");
      gradient.addColorStop(1, "rgba(120,50,40,0)");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  flareTextures.set(kind, texture);
  return texture;
}

/**
 * Rays all round the center, like the sun's glare through a lens: thin wedges of different lengths and widths,
 * white-hot at the center and fading out, the odd one reaching much further than the rest.
 */
function drawRays(ctx: CanvasRenderingContext2D, c: number, seed: number, count: number) {
  const random = mulberry32(seed);
  ctx.globalCompositeOperation = "lighter";
  ctx.filter = "blur(1.2px)";
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (random() - 0.5) * 0.1;
    const long = random() > 0.82;
    const length = c * (long ? 0.7 + random() * 0.28 : 0.2 + random() * 0.38);
    const base = (long ? 3.5 : 2) + random() * 3;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, length);
    gradient.addColorStop(0, `rgba(255,252,245,${long ? 0.9 : 0.7})`);
    gradient.addColorStop(0.18, "rgba(255,242,222,0.38)");
    gradient.addColorStop(0.55, "rgba(255,226,196,0.1)");
    gradient.addColorStop(1, "rgba(255,214,180,0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(c - dy * base, c + dx * base);
    ctx.lineTo(c + dx * length, c + dy * length);
    ctx.lineTo(c + dy * base, c - dx * base);
    ctx.closePath();
    ctx.fill();
  }
  ctx.filter = "none";
  const glow = ctx.createRadialGradient(c, c, 0, c, c, c * 0.3);
  glow.addColorStop(0, "rgba(255,250,240,0.55)");
  glow.addColorStop(1, "rgba(255,230,200,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, c * 2, c * 2);
}

type LimbFrame = { center: THREE.Vector3; toCamera: THREE.Vector3; right: THREE.Vector3; forward: THREE.Vector3; cosHalf: number; sinHalf: number };

/**
 * The limb (horizon) of the planet as seen from the resting camera, as a frame to place things on: `forward` points
 * along the view, `right` across it, both in the limb's plane.
 */
function limbFrame(): LimbFrame {
  const toCamera = CAMERA_REST.clone().sub(PLANET).normalize();
  const distance = CAMERA_REST.distanceTo(PLANET);
  const look = LOOK_AT.clone().sub(CAMERA_REST);
  const forward = look.sub(toCamera.clone().multiplyScalar(look.dot(toCamera))).normalize();
  const right = new THREE.Vector3().crossVectors(forward, toCamera).normalize();
  const cosHalf = 1 / distance;
  const sinHalf = Math.sqrt(1 - cosHalf * cosHalf);
  return { center: PLANET.clone(), toCamera, right, forward, cosHalf, sinHalf };
}

/**
 * A point near the limb. `theta` runs around the limb (π/2 is the horizon straight ahead, larger is to the left);
 * `phi` rotates it toward the camera (down onto the visible night side); `radius` scales from the planet's surface.
 */
function limbPoint(frame: LimbFrame, theta: number, phi: number, radius = 1): THREE.Vector3 {
  const ring = frame.right.clone().multiplyScalar(Math.cos(theta)).add(frame.forward.clone().multiplyScalar(Math.sin(theta)));
  const n = frame.toCamera.clone().multiplyScalar(frame.cosHalf).add(ring.multiplyScalar(frame.sinHalf)).normalize();
  const rotated = n.multiplyScalar(Math.cos(phi)).add(frame.toCamera.clone().multiplyScalar(Math.sin(phi))).normalize();
  return frame.center.clone().add(rotated.multiplyScalar(radius));
}

/** The camera at rest, for deciding what is in the frame once the intro has settled. */
function restCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(FOV, aspect, 0.01, 100);
  cam.position.copy(CAMERA_REST);
  cam.lookAt(LOOK_AT);
  cam.updateMatrixWorld();
  return cam;
}

type Spot = { local: THREE.Vector3; bright: number };

/**
 * A point on the unit sphere, in the planet mesh's own space, from latitude and longitude, using the same mapping
 * as three.js's SphereGeometry gives the equirectangular textures (longitude −180° at the texture's left edge).
 */
function surfacePoint(lat: number, lon: number): THREE.Vector3 {
  const phi = ((lon + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
}

/**
 * The lit places of the night texture: the image is read at a modest size, every cell keeps its brightest texel if
 * it is bright enough, and each becomes a point on the planet. These are where the price lines start and end.
 */
function brightSpots(night: THREE.Texture): Spot[] {
  const image = night.image as CanvasImageSource & { width?: number; height?: number };
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !image) return [];
  try {
    ctx.drawImage(image, 0, 0, w, h);
  } catch {
    return [];
  }
  const data = ctx.getImageData(0, 0, w, h).data;
  const cell = 6;
  const spots: Spot[] = [];
  for (let cy = 0; cy < h; cy += cell) {
    for (let cx = 0; cx < w; cx += cell) {
      let best = 0;
      let bx = cx;
      let by = cy;
      for (let y = cy; y < Math.min(cy + cell, h); y++) {
        for (let x = cx; x < Math.min(cx + cell, w); x++) {
          const i = (y * w + x) * 4;
          const lum = data[i] * 0.4 + data[i + 1] * 0.45 + data[i + 2] * 0.15;
          if (lum > best) {
            best = lum;
            bx = x;
            by = y;
          }
        }
      }
      if (best > 70) {
        const lat = 90 - ((by + 0.5) / h) * 180;
        const lon = ((bx + 0.5) / w) * 360 - 180;
        spots.push({ local: surfacePoint(lat, lon), bright: best / 255 });
      }
    }
  }
  return spots;
}

/**
 * Two lit towns for a new line: both on the night side, in the frame, well inside the planet's disc and high enough
 * in the frame to stay in it while the planet turns; a few degrees to a sixth of the planet apart, and clear of the
 * lines already showing. Bright towns first, smaller ones when the frame is over sparse land; null over open ocean.
 */
function pickArc(spots: Spot[], planet: THREE.Object3D, camera: THREE.PerspectiveCamera, id: number, others: Arc[]): Omit<Arc, "color" | "born"> | null {
  const random = mulberry32(1000 + id * 7919);
  const world = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const ndc = new THREE.Vector3();
  const usable = (local: THREE.Vector3) => {
    planet.localToWorld(world.copy(local));
    normal.copy(world).sub(PLANET).normalize();
    toCamera.copy(camera.position).sub(world).normalize();
    ndc.copy(world).project(camera);
    // normal.y is how far down the frame the point is: 0.976 is about 13° from under the camera, 0.927 about 22°.
    return ndc.z < 1 && Math.abs(ndc.x) < 0.78 && normal.y > 0.927 && normal.y < 0.976 && normal.dot(toCamera) > 0.2 && normal.dot(SUN_DIR) < -0.03;
  };
  const onScreen = (local: THREE.Vector3) => planet.localToWorld(world.copy(local)).project(camera).clone();
  const taken = others.flatMap((arc) => [arc.from, arc.to]);
  const middles = others.map((arc) => arc.from.clone().add(arc.to).normalize());
  const clear = (p: THREE.Vector3) => taken.every((q) => q.angleTo(p) > 0.06);
  const visible = spots.filter((spot) => usable(spot.local) && clear(spot.local));
  const bright = visible.filter((spot) => spot.bright > 0.45);
  const pool = bright.length >= 4 ? bright : visible;
  if (pool.length < 2) return null;
  for (let attempt = 0; attempt < 160; attempt++) {
    const a = pool[Math.floor(random() * pool.length)].local;
    const b = pool[Math.floor(random() * pool.length)].local;
    if (a === b) continue;
    const angle = a.angleTo(b);
    if (angle < 0.07 || angle > 0.26) continue;
    // Clear of the line already showing, so the two never tangle.
    const middle = a.clone().add(b).normalize();
    if (middles.some((m) => m.angleTo(middle) < 0.1)) continue;
    // Across the frame rather than straight at the camera, so it reads as a chart and not a needle.
    const pa = onScreen(a);
    const pb = onScreen(b);
    const across = Math.abs(pa.x - pb.x) * camera.aspect;
    const down = Math.abs(pa.y - pb.y);
    if (across < 0.8 * down || Math.hypot(across, down) < 0.3) continue;
    // From the farther town to the nearer one: the climb runs gently into the distance and the landing is the steep
    // drop, the way a chart falls back onto its last price.
    const [from, to] = pa.y >= pb.y ? [a, b] : [b, a];
    const points = priceArc(from, to, id);
    return { id, points, length: polylineLength(points), from: from.clone(), to: to.clone() };
  }
  return null;
}

/**
 * A price chart standing up from the planet between towns `a` and `b` (unit vectors in the planet's space): it
 * leaves the first town, climbs in a rising trend with a jagged wobble and the odd sharp move, and drops back onto
 * the second town. The ground track is the great circle between them; the height is the chart.
 */
function priceArc(a: THREE.Vector3, b: THREE.Vector3, seed: number): THREE.Vector3[] {
  const random = mulberry32(seed * 31 + 7);
  const steps = 120;
  const angle = a.angleTo(b);
  const axis = new THREE.Vector3().crossVectors(a, b).normalize();
  const height = THREE.MathUtils.clamp(angle * 0.38, 0.022, 0.06);
  const q = new THREE.Quaternion();
  const points: THREE.Vector3[] = [];
  let wobble = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    wobble = wobble * 0.82 + (random() - 0.5) * 0.16 + (random() > 0.93 ? (random() - 0.5) * 0.35 : 0);
    const trend = Math.pow(Math.min(t / 0.86, 1), 1.1);
    const land = t < 0.86 ? 1 : 1 - Math.pow((t - 0.86) / 0.14, 1.2);
    const level = THREE.MathUtils.clamp(trend * (1 + wobble), 0, 1.25) * land;
    const ground = a.clone().applyQuaternion(q.setFromAxisAngle(axis, angle * t)).normalize();
    points.push(ground.multiplyScalar(1.0015 + height * level));
  }
  return points;
}

function polylineLength(points: THREE.Vector3[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += points[i].distanceTo(points[i - 1]);
  return length;
}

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

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

useTexture.preload(TEXTURES);
