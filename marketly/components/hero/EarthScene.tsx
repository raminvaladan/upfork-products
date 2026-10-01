"use client";

import { Suspense, useMemo, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Line, useTexture } from "@react-three/drei";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { EarthFallbackVideo } from "./EarthFallbackVideo";
import { Starfield } from "./Starfield";

/* ---- Scene geometry (world units; the planet has radius 1) ---------------------------------------------------- */
/*
 * The camera floats a quarter radius above the night side and looks down at the horizon, so the limb runs as a wide,
 * gently curved line across the lower part of the frame. The sun sits behind the planet, up and to the right.
 */
const PLANET = new THREE.Vector3(0, -1.25, 0);
const CAMERA_REST = new THREE.Vector3(0, 0, 0);
const CAMERA_INTRO = new THREE.Vector3(0, 0.45, 1.3);
const LOOK_AT = new THREE.Vector3(0, -0.675, -1);
/* Direction from the planet's center to the sun: below and behind it from where the camera sits, a little to the
 * right, so only a thin crescent along the horizon is lit and the rest is night. */
const SUN = new THREE.Vector3(0.5, -0.5, -0.75);
const TILT = -0.12;
const INTRO_SECONDS = 2.2;
const DRAW_SECONDS = 6;

const TEXTURES = ["/textures/earth_day.jpg", "/textures/earth_night.jpg", "/textures/earth_clouds.webp", "/textures/earth_normal.jpg"];

type LineHandle = React.ComponentRef<typeof Line>;

type Props = {
  /** False while the hero is off screen: the loop pauses. */
  active?: boolean;
  className?: string;
  /** Post-processing bloom is left off by default for performance; the hook is here for later. */
  bloom?: boolean;
};

/**
 * The rotating Earth: night side toward us, city lights glowing amber, the sun just rising over the limb slightly
 * right of center, a thin blue atmosphere, stars, and two "trading lines" drawing themselves across the horizon.
 * Falls back to a still (or a video, when one is supplied) without WebGL or on low-memory devices.
 */
export function EarthScene({ active = true, className }: Props) {
  const reduced = usePrefersReducedMotion();
  // null on the server and during hydration, then whether this device can run the 3D scene.
  const capable = useSyncExternalStore(subscribeNever, getCapability, () => null);

  if (capable === false) return <EarthFallbackVideo className={className} />;
  if (capable === null) return <div className={className} aria-hidden />;

  return (
    <div className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        camera={{ fov: 38, near: 0.1, far: 100, position: CAMERA_INTRO.toArray() }}
        frameloop={active && !reduced ? "always" : "demand"}
        style={{ pointerEvents: "none" }}
      >
        {/* An opaque black canvas: the additive glows (stars, flare, lines) need a solid backdrop to add onto. */}
        <color attach="background" args={["#000000"]} />
        <Suspense fallback={null}>
          <Scene reduced={reduced} />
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
  const { camera } = useThree();

  const limb = useMemo(() => limbFrame(), []);
  const lines = useMemo(
    () => [
      { color: "#e91e63", points: chartLine(limb, 2.4, 1.62, 11, 0.42, 0.08) },
      { color: "#6b5bff", points: chartLine(limb, 1.55, 0.8, 7, 0.38, 0.06) },
    ],
    [limb],
  );
  const lengths = useMemo(() => lines.map((l) => polylineLength(l.points)), [lines]);
  const flarePosition = useMemo(() => limbPoint(limb, 1.25, 0.0, 1.015), [limb]);
  const sun = useMemo(() => ({ position: PLANET.clone().add(SUN.clone().normalize().multiplyScalar(6)), target: new THREE.Object3D() }), []);
  sun.target.position.copy(PLANET);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (started.current === null) started.current = t;
    const elapsed = t - started.current;

    // Intro: the camera eases in from afar while the flare fades up.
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

    // The trading lines draw in over six seconds, then hold.
    const drawn = reduced ? 1 : Math.min(Math.max(elapsed - 0.6, 0) / DRAW_SECONDS, 1);
    lineRefs.current.forEach((line, i) => {
      if (!line) return;
      const length = lengths[i % lengths.length];
      line.material.dashOffset = length * (1 - easeOutCubic(drawn));
    });
  });

  return (
    <>
      <ambientLight intensity={0.06} />
      <directionalLight position={sun.position.toArray()} target={sun.target} color="#fff5e6" intensity={2.4} />
      <primitive object={sun.target} />
      <Starfield radius={60} depth={20} count={2500} />

      <group position={PLANET.toArray()} rotation={[0, 0, TILT]}>
        <mesh ref={planetRef} rotation={[0, 2.4, 0]}>
          <sphereGeometry args={[1, 128, 128]} />
          <meshStandardMaterial
            map={day}
            emissiveMap={night}
            emissive="#ffb060"
            emissiveIntensity={1.6}
            normalMap={normal}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughness={0.92}
            metalness={0}
          />
        </mesh>
        <mesh ref={cloudsRef} rotation={[0, 1.1, 0]}>
          <sphereGeometry args={[1.012, 96, 96]} />
          <meshStandardMaterial alphaMap={clouds} color="#ffffff" transparent opacity={0.35} depthWrite={false} roughness={1} />
        </mesh>
        <Atmosphere />
      </group>

      <group ref={flareRef} position={flarePosition.toArray()}>
        <Flare scale={0.16} opacity={0.95} />
        <Flare scale={0.7} opacity={0.3} />
      </group>

      {lines.map((line, i) => (
        <group key={line.color}>
          <Line
            ref={(el) => {
              lineRefs.current[i] = el;
            }}
            points={line.points}
            color={line.color}
            lineWidth={1.5}
            transparent
            opacity={0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            dashed
            dashSize={lengths[i]}
            gapSize={lengths[i]}
            dashOffset={lengths[i]}
          />
          <Line
            ref={(el) => {
              lineRefs.current[i + 2] = el;
            }}
            points={line.points}
            color={line.color}
            lineWidth={5}
            transparent
            opacity={0.15}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            dashed
            dashSize={lengths[i]}
            gapSize={lengths[i]}
            dashOffset={lengths[i]}
          />
        </group>
      ))}
    </>
  );
}

/** The thin blue glow along the limb: a slightly larger back-faced sphere with a fresnel falloff, added on top. */
function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          colorA: { value: new THREE.Color("#4aa8ff") },
          colorB: { value: new THREE.Color("#7ad0ff") },
          opacity: { value: 0.85 },
        },
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 colorA;
          uniform vec3 colorB;
          uniform float opacity;
          varying vec3 vNormal;
          void main() {
            float rim = pow(clamp(0.55 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 3.5);
            vec3 color = mix(colorA, colorB, rim);
            gl_FragColor = vec4(color, rim * opacity);
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  return (
    <mesh material={material}>
      <sphereGeometry args={[1.02, 96, 96]} />
    </mesh>
  );
}

/** A soft radial sprite, always facing the camera, drawn over everything (no depth test) so it sits on the limb. */
function Flare({ scale, opacity }: { scale: number; opacity: number }) {
  const texture = useMemo(() => radialTexture(512), []);
  return (
    <Billboard>
      <sprite scale={[scale, scale, 1]} userData={{ opacity }}>
        <spriteMaterial map={texture} transparent opacity={0} blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} />
      </sprite>
    </Billboard>
  );
}

/* ---- Helpers ------------------------------------------------------------------------------------------------- */

function radialTexture(size: number): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.08, "rgba(255,244,224,0.95)");
  gradient.addColorStop(0.25, "rgba(255,190,120,0.45)");
  gradient.addColorStop(0.6, "rgba(255,150,80,0.08)");
  gradient.addColorStop(1, "rgba(255,150,80,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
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

/**
 * A price-chart-like random walk across the planet's surface: theta runs from `from` to `to` around the limb while
 * phi (how far down from the horizon) trends from `phiFrom` to `phiTo`, with jagged noise and the odd spike.
 */
function chartLine(frame: LimbFrame, from: number, to: number, seed: number, phiFrom: number, phiTo: number): THREE.Vector3[] {
  const random = mulberry32(seed);
  const steps = 110;
  const points: THREE.Vector3[] = [];
  let wander = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const theta = from + (to - from) * t;
    wander = wander * 0.82 + (random() - 0.5) * 0.028;
    const spike = random() > 0.93 ? (random() - 0.5) * 0.05 : 0;
    const phi = Math.max(0.02, phiFrom + (phiTo - phiFrom) * t + wander + spike);
    points.push(limbPoint(frame, theta, phi, 1.006));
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
