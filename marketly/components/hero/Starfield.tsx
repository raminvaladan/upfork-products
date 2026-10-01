"use client";

import { useMemo } from "react";
import * as THREE from "three";

/**
 * A plain star field: points scattered on a shell around the camera, drawn as soft white dots of a fixed pixel
 * size, slightly brighter near the horizon's glow. Deterministic, so every visitor sees the same sky.
 */
export function Starfield({ count = 2500, radius = 60, depth = 20, size = 2.2, opacity = 0.85 }: { count?: number; radius?: number; depth?: number; size?: number; opacity?: number }) {
  const { positions, texture } = useMemo(() => {
    const random = mulberry32(2026);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = radius + random() * depth;
      const theta = Math.acos(1 - random() * 2);
      const phi = random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.4, "rgba(255,255,255,0.6)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    const texture = new THREE.CanvasTexture(canvas);
    return { positions, texture };
  }, [count, radius, depth]);

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={texture} color="#ffffff" size={size} sizeAttenuation={false} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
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
