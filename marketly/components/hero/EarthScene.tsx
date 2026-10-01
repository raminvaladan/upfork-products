"use client";

import { Suspense, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
 * the center: the band of the planet nearest the limb is its day side seen through the atmosphere (blue), the rest is
 * night with the city lights on.
 */
const PLANET = new THREE.Vector3(0, -1.25, 0);
const CAMERA_REST = new THREE.Vector3(0, 0, 0);
const CAMERA_INTRO = new THREE.Vector3(0, 0.45, 1.3);
const LOOK_AT = new THREE.Vector3(0, -0.675, -1);
const FOV = 38;
/** Direction from the planet's center to the sun. */
const SUN = new THREE.Vector3(0.12, -0.42, -0.9);
const SUN_DIR = SUN.clone().normalize();
const TILT = -0.12;
const INTRO_SECONDS = 2.2;
/* The price lines draw in, hold, fade, and draw again between two other cities. */
const DRAW_SECONDS = 6;
const HOLD_SECONDS = 5;
const FADE_SECONDS = 1.2;
const CYCLE_SECONDS = DRAW_SECONDS + HOLD_SECONDS + FADE_SECONDS;
const LINE_COLORS = ["#ff2d9b", "#5b8bff"];

const TEXTURES = ["/textures/earth_day.jpg", "/textures/earth_night.jpg", "/textures/earth_clouds.webp", "/textures/earth_normal.jpg"];

/*
 * The planet's pole is tipped toward the horizon and the spin runs around it, so mid-latitudes (where the cities
 * are) face the camera and cross the terminator as the planet turns. The spin starts over Europe.
 */
const PLANET_TILT = -0.9;
const PLANET_SPIN_START = 4.4;

type LineHandle = React.ComponentRef<typeof Line>;

type Props = {
  /** False while the hero is off screen: the loop pauses. */
  active?: boolean;
  className?: string;
};

/**
 * The rotating Earth: a blue day-side band under the horizon, the night side toward us with amber city lights that
 * come on as the planet turns them past the terminator, the sun rising behind the horizon with a bright core and a
 * warm haze, a thin atmosphere brightest toward the sun, stars, and two jagged "price lines" drawing themselves from
 * one city's lights to another's. Falls back to a still without WebGL or on low-memory devices.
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
              <Bloom mipmapBlur luminanceThreshold={0.7} luminanceSmoothing={0.2} intensity={0.6} radius={0.5} />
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

type Segment = { color: string; points: THREE.Vector3[]; length: number };

function Scene({ reduced }: { reduced: boolean }) {
  const [day, night, clouds, normal] = useTexture(TEXTURES, (textures) => {
    const [d, n] = textures as THREE.Texture[];
    d.colorSpace = THREE.SRGBColorSpace;
    n.colorSpace = THREE.SRGBColorSpace;
    for (const t of textures as THREE.Texture[]) t.anisotropy = 4;
  });
  const planetRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const lineGroupRef = useRef<THREE.Group>(null);
  const flareRef = useRef<THREE.Group>(null);
  const lineRefs = useRef<(LineHandle | null)[]>([]);
  const started = useRef<number | null>(null);
  const cycleRef = useRef(-1);
  const [segments, setSegments] = useState<Segment[]>([]);
  const { camera, size } = useThree();
  const restView = useMemo(() => restCamera(size.width / Math.max(size.height, 1)), [size.width, size.height]);

  const planetMaterial = useMemo(() => nightMaskedMaterial(day, night, normal), [day, night, normal]);
  const spots = useMemo(() => brightSpots(night), [night]);
  const sunOnLimb = useMemo(() => limbPoint(limbFrame(), Math.PI / 2 - 0.08, -0.03, 1.0), []);
  const sun = useMemo(() => ({ position: PLANET.clone().add(SUN_DIR.clone().multiplyScalar(6)), target: new THREE.Object3D() }), []);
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
      if (planetRef.current && lineGroupRef.current) lineGroupRef.current.rotation.copy(planetRef.current.rotation);
      if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.012 * 1.3;
    }

    // The price lines: at the start of every cycle pick two pairs of cities on the night side facing us, then
    // draw in, hold and fade; with reduced motion one pair is simply there.
    const planet = planetRef.current;
    const cycle = Math.floor(Math.max(elapsed - 0.6, 0) / CYCLE_SECONDS);
    if (planet && cycle !== cycleRef.current && (!reduced || cycleRef.current < 0)) {
      cycleRef.current = cycle;
      setSegments(pickSegments(spots, planet, restView, cycle));
    }
    let drawn = 1;
    let fade = 1;
    if (!reduced) {
      const phase = Math.max(elapsed - 0.6, 0) % CYCLE_SECONDS;
      if (phase < DRAW_SECONDS) drawn = easeOutCubic(phase / DRAW_SECONDS);
      else if (phase > DRAW_SECONDS + HOLD_SECONDS) fade = 1 - (phase - DRAW_SECONDS - HOLD_SECONDS) / FADE_SECONDS;
    }
    lineRefs.current.forEach((line, i) => {
      if (!line) return;
      const segment = segments[i % Math.max(segments.length, 1)];
      if (!segment) return;
      line.material.dashOffset = segment.length * (1 - drawn);
      line.material.opacity = LINE_LAYERS[Math.floor(i / Math.max(segments.length, 1))].opacity * fade;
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
        <mesh ref={planetRef} rotation={[PLANET_TILT, PLANET_SPIN_START, 0]} material={planetMaterial}>
          <sphereGeometry args={[1, 128, 128]} />
        </mesh>
        {/* The lines follow the planet's rotation, so they stay on the cities they join. */}
        <group ref={lineGroupRef} rotation={[PLANET_TILT, PLANET_SPIN_START, 0]}>
          {LINE_LAYERS.map((layer, l) =>
            segments.map((segment, i) => (
              <Line
                key={`${l}-${i}-${segment.length.toFixed(4)}`}
                ref={(el) => {
                  lineRefs.current[l * segments.length + i] = el;
                }}
                points={segment.points}
                color={segment.color}
                lineWidth={layer.width}
                transparent
                opacity={0}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                dashed
                dashSize={segment.length}
                gapSize={segment.length}
                dashOffset={segment.length}
              />
            )),
          )}
        </group>
        <mesh ref={cloudsRef} rotation={[PLANET_TILT, 1.1, 0]}>
          <sphereGeometry args={[1.012, 96, 96]} />
          <meshStandardMaterial alphaMap={clouds} color="#9fb0c4" transparent opacity={0.32} depthWrite={false} roughness={1} />
        </mesh>
        {/* The day side seen through the air: a blue band over the planet's edge, brightest toward the sun. */}
        <Atmosphere radius={1.003} inner="#0b3f9e" outer="#58b4ff" power={1.7} edge={1} opacity={0.72} side="front" sunWeight={0.92} />
        {/* The thin bright limb and the wide soft halo beyond it. */}
        <Atmosphere radius={1.012} inner="#4fb2ff" outer="#e6fbff" power={4} edge={0.6} opacity={1.1} side="back" />
        <Atmosphere radius={1.07} inner="#1a5fe0" outer="#7cc0ff" power={5} edge={0.42} opacity={0.5} side="back" />
      </group>

      {/* The sun, just behind the horizon: a hot core, a streak along the limb and a warm haze that stays near it. */}
      <group ref={flareRef} position={sunOnLimb.toArray()}>
        <Flare kind="core" scale={[0.13, 0.13]} opacity={0.95} />
        <Flare kind="streak" scale={[0.8, 0.045]} opacity={0.4} />
        <Flare kind="haze" scale={[0.62, 0.34]} opacity={0.5} position={[0, 0.05, 0]} />
        <Flare kind="haze" scale={[1.3, 0.55]} opacity={0.14} position={[0, 0.08, 0]} />
      </group>
    </>
  );
}

/**
 * The planet's material: the day texture lit by the sun, and the city lights as emission that only shows on the
 * night side, so lights switch on as the planet turns them past the terminator.
 */
function nightMaskedMaterial(day: THREE.Texture, night: THREE.Texture, normal: THREE.Texture): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    map: day,
    emissiveMap: night,
    emissive: new THREE.Color("#ffcf8a"),
    emissiveIntensity: 1.6,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.9,
    metalness: 0,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: SUN_DIR };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldNormalM;")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWorldNormalM = normalize(mat3(modelMatrix) * objectNormal);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldNormalM;\nuniform vec3 uSunDir;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\nfloat dayness = dot(normalize(vWorldNormalM), uSunDir);\ntotalEmissiveRadiance *= smoothstep(0.12, -0.1, dayness);",
      );
  };
  material.customProgramCacheKey = () => "marketly-night-mask";
  return material;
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
            float facing = ${side === "front" ? "dot(vNormal, vec3(0.0, 0.0, 1.0))" : "dot(vNormal, vec3(0.0, 0.0, 1.0))"};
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

/** The camera at rest, for deciding what is in the frame once the intro has settled. */
function restCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(FOV, aspect, 0.1, 100);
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
      if (best > 120) {
        const lat = 90 - ((by + 0.5) / h) * 180;
        const lon = ((bx + 0.5) / w) * 360 - 180;
        spots.push({ local: surfacePoint(lat, lon), bright: best / 255 });
      }
    }
  }
  return spots;
}

/** Where the ray through a point of the frame (NDC) meets the planet, in the planet's own space; null if it misses. */
function surfaceUnderFrame(x: number, y: number, camera: THREE.PerspectiveCamera, planet: THREE.Object3D): THREE.Vector3 | null {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  const hit = new THREE.Vector3();
  if (!ray.ray.intersectSphere(new THREE.Sphere(PLANET, 1), hit)) return null;
  return planet.worldToLocal(hit).normalize();
}

/**
 * Two pairs of lit places for this cycle: both on the night side, both in the frame and facing the camera well
 * inside the planet's disc, a few degrees to a quarter planet apart; then a jagged line from one to the other.
 * Over open ocean, where nothing is lit, the lines run between points of the visible surface instead.
 */
function pickSegments(spots: Spot[], planet: THREE.Object3D, camera: THREE.PerspectiveCamera, cycle: number): Segment[] {
  const random = mulberry32(1000 + cycle);
  const world = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const ndc = new THREE.Vector3();
  const usable = (local: THREE.Vector3) => {
    planet.localToWorld(world.copy(local));
    normal.copy(world).sub(PLANET).normalize();
    toCamera.copy(camera.position).sub(world).normalize();
    ndc.copy(world).project(camera);
    const inFrame = ndc.z < 1 && Math.abs(ndc.x) < 0.9 && ndc.y > -0.95 && ndc.y < 0.05;
    return inFrame && normal.dot(toCamera) > 0.18 && normal.dot(SUN_DIR) < 0.05;
  };
  const pool: THREE.Vector3[] = spots.filter((spot) => usable(spot.local)).map((spot) => spot.local);
  if (pool.length < 6) {
    for (let k = 0; k < 24; k++) {
      const point = surfaceUnderFrame(-0.8 + random() * 1.6, -0.9 + random() * 0.85, camera, planet);
      if (point && usable(point)) pool.push(point);
    }
  }
  const used: THREE.Vector3[] = [];
  const segments: Segment[] = [];
  for (let attempt = 0; attempt < 120 && segments.length < 2; attempt++) {
    const a = pool[Math.floor(random() * pool.length)];
    const b = pool[Math.floor(random() * pool.length)];
    if (!a || !b || a === b) continue;
    const angle = a.angleTo(b);
    if (angle < 0.14 || angle > 0.9) continue;
    // Keep the two lines apart from each other.
    if (used.some((u) => u.angleTo(a) < 0.08 || u.angleTo(b) < 0.08)) continue;
    used.push(a, b);
    const points = surfaceChartLine(a, b, 7919 * (cycle + 1) + segments.length * 31);
    segments.push({ color: LINE_COLORS[segments.length], points, length: polylineLength(points) });
  }
  return segments;
}

/**
 * A price-chart-like walk over the planet's surface from `a` to `b` (unit vectors in the planet's space): the great
 * circle between them, pushed sideways by a jagged random walk with the odd spike, a hair above the surface.
 */
function surfaceChartLine(a: THREE.Vector3, b: THREE.Vector3, seed: number): THREE.Vector3[] {
  const random = mulberry32(seed);
  const steps = 140;
  const points: THREE.Vector3[] = [];
  const axis = new THREE.Vector3().crossVectors(a, b).normalize();
  const angle = a.angleTo(b);
  const q = new THREE.Quaternion();
  let wander = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const onArc = a.clone().applyQuaternion(q.setFromAxisAngle(axis, angle * t)).normalize();
    // Sideways is the tangent perpendicular to the path: the axis itself, projected onto the tangent plane.
    const side = axis.clone().sub(onArc.clone().multiplyScalar(axis.dot(onArc))).normalize();
    // Jaggedness scales with the distance, so a short hop between neighbours stays legible.
    const scale = Math.min(angle / 0.6, 1);
    wander = wander * 0.8 + (random() - 0.5) * 0.012 * scale;
    const spike = random() > 0.9 ? (random() - 0.5) * 0.035 * scale : 0;
    // Both ends sit exactly on their cities.
    const envelope = Math.sin(Math.PI * t);
    const offset = (wander + spike) * envelope * 3;
    points.push(onArc.add(side.multiplyScalar(offset)).normalize().multiplyScalar(1.006));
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
