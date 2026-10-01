"use client";

import { Suspense, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Line, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { EarthFallbackVideo } from "./EarthFallbackVideo";
import { Starfield } from "./Starfield";

/* ---- Scene geometry (world units; the planet has radius 1) ---------------------------------------------------- */
/*
 * The camera floats a quarter radius above the night side and looks down at the horizon, so the limb runs as a wide,
 * gently curved line across the lower part of the frame. The sun sits behind the planet, just under the horizon at
 * the center, so the limb glows, a thin crescent of lit clouds shows along it, and the rest is night.
 */
const PLANET = new THREE.Vector3(0, -1.25, 0);
const CAMERA_REST = new THREE.Vector3(0, 0, 0);
const CAMERA_INTRO = new THREE.Vector3(0, 0.45, 1.3);
const LOOK_AT = new THREE.Vector3(0, -0.675, -1);
const FOV = 38;
/** Direction from the planet's center to the sun. */
const SUN = new THREE.Vector3(0.12, -0.42, -0.9);
const TILT = -0.12;
const INTRO_SECONDS = 2.2;
/* The price lines draw in, hold, fade and draw again. */
const DRAW_SECONDS = 6;
const HOLD_SECONDS = 5;
const FADE_SECONDS = 1.2;
const CYCLE_SECONDS = DRAW_SECONDS + HOLD_SECONDS + FADE_SECONDS;

const TEXTURES = ["/textures/earth_day.jpg", "/textures/earth_night.jpg", "/textures/earth_clouds.webp", "/textures/earth_normal.jpg"];

type LineHandle = React.ComponentRef<typeof Line>;

type Props = {
  /** False while the hero is off screen: the loop pauses. */
  active?: boolean;
  className?: string;
};

/**
 * The rotating Earth: night side toward us lit faintly blue, city lights glowing amber, the sun rising behind the
 * horizon with a bright core, a lens streak and a warm haze, a thick blue atmosphere, stars, and two jagged
 * "price lines" drawing themselves across the surface. Falls back to a still without WebGL or on low-memory devices.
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
        camera={{ fov: FOV, near: 0.1, far: 100, position: CAMERA_INTRO.toArray() }}
        frameloop={active && !reduced ? "always" : "demand"}
        style={{ pointerEvents: "none" }}
      >
        {/* An opaque black canvas: the additive glows (stars, flare, lines) need a solid backdrop to add onto. */}
        <color attach="background" args={["#000000"]} />
        <Suspense fallback={null}>
          <Scene reduced={reduced} />
          {bloom && (
            <EffectComposer multisampling={0}>
              <Bloom mipmapBlur luminanceThreshold={0.5} luminanceSmoothing={0.25} intensity={0.85} radius={0.65} />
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

const LINE_LAYERS = [
  { width: 2.4, opacity: 1 },
  { width: 8, opacity: 0.2 },
  { width: 14, opacity: 0.05 },
];

function Scene({ reduced }: { reduced: boolean }) {
  const [day, night, clouds, normal] = useTexture(TEXTURES, (textures) => {
    const [d, n] = textures as THREE.Texture[];
    d.colorSpace = THREE.SRGBColorSpace;
    n.colorSpace = THREE.SRGBColorSpace;
    for (const t of textures as THREE.Texture[]) t.anisotropy = 4;
  });
  const planetRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const flareRef = useRef<THREE.Group>(null);
  const lineRefs = useRef<(LineHandle | null)[]>([]);
  const started = useRef<number | null>(null);
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(size.height, 1);

  /*
   * The lines are laid out on screen as fractions of the viewport (x from the left, y from the top), like the
   * reference footage, and projected onto the planet for the stage's real aspect ratio.
   */
  const lines = useMemo(
    () => [
      // Magenta: from the lower left up to just under the horizon, left of center.
      { color: "#ff2d9b", points: screenChartLine(aspect, [0.08, 0.98], [0.43, 0.72], 11, 1.0) },
      // Blue: from below the center up to the horizon on the right.
      { color: "#5b8bff", points: screenChartLine(aspect, [0.53, 0.94], [0.88, 0.71], 7, 0.85) },
    ],
    [aspect],
  );
  const lengths = useMemo(() => lines.map((l) => polylineLength(l.points)), [lines]);
  const sunOnLimb = useMemo(() => limbPoint(limbFrame(), Math.PI / 2 - 0.08, -0.03, 1.0), []);
  const sun = useMemo(() => ({ position: PLANET.clone().add(SUN.clone().normalize().multiplyScalar(6)), target: new THREE.Object3D() }), []);
  sun.target.position.copy(PLANET);
  const fill = useMemo(() => ({ position: CAMERA_REST.clone().add(new THREE.Vector3(-0.6, 0.8, 0.4)), target: new THREE.Object3D() }), []);
  fill.target.position.copy(PLANET);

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

    // Idle loop.
    if (!reduced) {
      if (planetRef.current) planetRef.current.rotation.y += delta * 0.012;
      if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.012 * 1.3;
    }

    // The price lines: draw in, hold, fade, and draw again; with reduced motion they are simply there.
    let drawn = 1;
    let fade = 1;
    if (!reduced) {
      const cycle = Math.max(elapsed - 0.6, 0) % CYCLE_SECONDS;
      if (cycle < DRAW_SECONDS) drawn = easeOutCubic(cycle / DRAW_SECONDS);
      else if (cycle > DRAW_SECONDS + HOLD_SECONDS) fade = 1 - (cycle - DRAW_SECONDS - HOLD_SECONDS) / FADE_SECONDS;
    }
    lineRefs.current.forEach((line, i) => {
      if (!line) return;
      const length = lengths[i % lengths.length];
      line.material.dashOffset = length * (1 - drawn);
      line.material.opacity = LINE_LAYERS[Math.floor(i / lengths.length)].opacity * fade;
    });
  });

  return (
    <>
      {/* The night side is never black: a faint cool fill from above the camera reads as moonlit ocean. */}
      <ambientLight intensity={0.04} color="#9fb4ff" />
      <directionalLight position={fill.position.toArray()} target={fill.target} color="#163460" intensity={0.25} />
      <primitive object={fill.target} />
      <directionalLight position={sun.position.toArray()} target={sun.target} color="#fff1dc" intensity={3} />
      <primitive object={sun.target} />
      <Starfield radius={60} depth={20} count={2200} size={1.8} opacity={0.55} />

      <group position={PLANET.toArray()} rotation={[0, 0, TILT]}>
        <mesh ref={planetRef} rotation={[0, 2.4, 0]}>
          <sphereGeometry args={[1, 128, 128]} />
          <meshStandardMaterial
            map={day}
            emissiveMap={night}
            emissive="#ffb766"
            emissiveIntensity={3.8}
            normalMap={normal}
            normalScale={new THREE.Vector2(0.4, 0.4)}
            roughness={0.9}
            metalness={0}
          />
        </mesh>
        <mesh ref={cloudsRef} rotation={[0, 1.1, 0]}>
          <sphereGeometry args={[1.012, 96, 96]} />
          <meshStandardMaterial alphaMap={clouds} color="#9fb0c4" transparent opacity={0.32} depthWrite={false} roughness={1} />
        </mesh>
        <Atmosphere radius={1.012} inner="#4fb2ff" outer="#e6fbff" power={4} edge={0.6} opacity={1.1} />
        <Atmosphere radius={1.07} inner="#1a5fe0" outer="#7cc0ff" power={5} edge={0.42} opacity={0.5} />
      </group>

      {/* The sun, just behind the horizon: a hot core, a streak along the limb and a warm haze that stays near it. */}
      <group ref={flareRef} position={sunOnLimb.toArray()}>
        <Flare kind="core" scale={[0.13, 0.13]} opacity={0.95} />
        <Flare kind="streak" scale={[0.8, 0.045]} opacity={0.4} />
        <Flare kind="haze" scale={[0.62, 0.34]} opacity={0.5} position={[0, 0.05, 0]} />
        <Flare kind="haze" scale={[1.3, 0.55]} opacity={0.14} position={[0, 0.08, 0]} />
      </group>

      {LINE_LAYERS.map((layer, l) =>
        lines.map((line, i) => (
          <Line
            key={`${l}-${i}`}
            ref={(el) => {
              lineRefs.current[l * lines.length + i] = el;
            }}
            points={line.points}
            color={line.color}
            lineWidth={layer.width}
            transparent
            opacity={layer.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            dashed
            dashSize={lengths[i]}
            gapSize={lengths[i]}
            dashOffset={lengths[i]}
          />
        )),
      )}
    </>
  );
}

type AtmosphereProps = { radius: number; inner: string; outer: string; power: number; edge: number; opacity: number };

/**
 * A glow along the limb: a slightly larger back-faced sphere with a fresnel falloff, added on top. It is brightest
 * where the limb faces the sun and fades toward the sides, so the horizon reads as lit from behind the center.
 */
function Atmosphere({ radius, inner, outer, power, edge, opacity }: AtmosphereProps) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          colorA: { value: new THREE.Color(inner) },
          colorB: { value: new THREE.Color(outer) },
          opacity: { value: opacity },
          power: { value: power },
          edge: { value: edge },
          sunDir: { value: SUN.clone().normalize() },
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
          varying vec3 vNormal;
          varying vec3 vWorldNormal;
          void main() {
            float rim = pow(clamp(edge - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), power);
            float toward = clamp(dot(vWorldNormal, sunDir) * 0.5 + 0.5, 0.0, 1.0);
            float lit = 0.22 + 0.78 * pow(toward, 2.2);
            vec3 color = mix(colorA, colorB, rim * lit);
            gl_FragColor = vec4(color, rim * lit * opacity);
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [inner, outer, opacity, power, edge],
  );
  return (
    <mesh material={material}>
      <sphereGeometry args={[radius, 96, 96]} />
    </mesh>
  );
}

type FlareKind = "core" | "streak" | "haze";

/** A soft sprite that always faces the camera, drawn over everything (no depth test) so it sits on the limb. */
function Flare({ kind, scale, opacity, position = [0, 0, 0] }: { kind: FlareKind; scale: [number, number]; opacity: number; position?: [number, number, number] }) {
  const texture = useMemo(() => flareTexture(kind), [kind]);
  return (
    <Billboard position={position}>
      <sprite scale={[scale[0], scale[1], 1]} userData={{ opacity }}>
        <spriteMaterial map={texture} transparent opacity={0} blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} />
      </sprite>
    </Billboard>
  );
}

/* ---- Helpers ------------------------------------------------------------------------------------------------- */

const flareTextures = new Map<FlareKind, THREE.Texture>();

/** Radial gradients drawn once per kind: a white-hot core, a warm streak and the orange haze. */
function flareTexture(kind: FlareKind): THREE.Texture {
  const cached = flareTextures.get(kind);
  if (cached) return cached;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (kind === "core") {
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.18, "rgba(255,248,230,0.95)");
    gradient.addColorStop(0.42, "rgba(255,205,140,0.35)");
    gradient.addColorStop(1, "rgba(255,170,90,0)");
  } else if (kind === "streak") {
    gradient.addColorStop(0, "rgba(255,246,228,0.9)");
    gradient.addColorStop(0.3, "rgba(255,215,160,0.4)");
    gradient.addColorStop(1, "rgba(255,180,110,0)");
  } else {
    gradient.addColorStop(0, "rgba(255,160,80,0.8)");
    gradient.addColorStop(0.3, "rgba(255,130,60,0.3)");
    gradient.addColorStop(0.6, "rgba(200,90,50,0.05)");
    gradient.addColorStop(0.75, "rgba(120,50,40,0)");
    gradient.addColorStop(1, "rgba(120,50,40,0)");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  flareTextures.set(kind, texture);
  return texture;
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

/** The resting camera at the stage's aspect ratio, for projecting screen positions onto the planet. */
function restCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 100);
  cam.position.copy(CAMERA_REST);
  cam.lookAt(LOOK_AT);
  cam.updateMatrixWorld();
  return cam;
}

/** Where the ray through a screen position (NDC, -1..1) meets the planet's surface, slightly above it; null if it misses. */
function screenToSurface(cam: THREE.PerspectiveCamera, x: number, y: number, radius = 1.007): THREE.Vector3 | null {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(x, y), cam);
  const sphere = new THREE.Sphere(PLANET, radius);
  const hit = new THREE.Vector3();
  return ray.ray.intersectSphere(sphere, hit) ? hit : null;
}

/**
 * A price-chart-like walk laid out on screen, from `from` to `to` (fractions of the viewport, y from the top), with
 * jagged noise and the odd spike (`amplitude` scales them), projected onto the planet; parts that would leave the
 * planet are dropped.
 */
function screenChartLine(aspect: number, from: [number, number], to: [number, number], seed: number, amplitude: number): THREE.Vector3[] {
  const cam = restCamera(aspect);
  const random = mulberry32(seed);
  const steps = 150;
  const points: THREE.Vector3[] = [];
  let wander = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    wander = wander * 0.8 + (random() - 0.5) * 0.022 * amplitude;
    const spike = random() > 0.9 ? (random() - 0.5) * 0.05 * amplitude : 0;
    const fx = from[0] + (to[0] - from[0]) * t;
    const fy = from[1] + (to[1] - from[1]) * t + wander + spike;
    const hit = screenToSurface(cam, fx * 2 - 1, 1 - fy * 2);
    if (hit) points.push(hit);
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

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

useTexture.preload(TEXTURES);
