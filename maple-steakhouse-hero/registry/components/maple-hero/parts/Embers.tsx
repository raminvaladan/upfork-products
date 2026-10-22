"use client";

// Ember sparks that rise off a freshly picked plate and fade (Canvas 2D, only on that plate, only while they fly).

import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  hue: number;
}

/** Plays once each time `pick` changes to a new non-zero value (the guest picked this plate). */
export function Embers({ pick, min, max, ms }: { pick: number; min: number; max: number; ms: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    let sparks: Spark[] = [];
    let last = 0;
    /** A warm flash over the plate as the sparks leave it: 1 → 0. */
    let bloom = 0;
    const play = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const count = min + Math.floor(Math.random() * (max - min + 1));
      // From across the steak (an ellipse over the plate, seen at 45°), rising and drifting.
      sparks = Array.from({ length: count }, () => {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random());
        return {
          x: w / 2 + Math.cos(a) * d * w * 0.16,
          y: h * 0.6 + Math.sin(a) * d * w * 0.07,
          vx: (Math.random() - 0.5) * 46,
          vy: -(70 + Math.random() * 130),
          r: 1.1 + Math.random() * 1.9,
          life: 0.6 + Math.random() * 0.4,
          hue: 16 + Math.random() * 28,
        };
      });
      bloom = 1;
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const dpr = canvas.width / Math.max(1, canvas.clientWidth);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.globalCompositeOperation = "lighter";
      const span = ms / 1000;
      let alive = 0;
      if (bloom > 0) {
        bloom = Math.max(0, bloom - dt / 0.45);
        const cx = canvas.clientWidth / 2;
        const cy = canvas.clientHeight * 0.6;
        const rx = canvas.clientWidth * 0.26;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
        g.addColorStop(0, `hsla(28, 100%, 62%, ${0.42 * bloom * bloom})`);
        g.addColorStop(1, "hsla(28, 100%, 50%, 0)");
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, 0.5);
        ctx.translate(-cx, -cy);
        ctx.fillStyle = g;
        ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
        ctx.restore();
        alive++;
      }
      for (const s of sparks) {
        s.life -= dt / span;
        if (s.life <= 0) continue;
        alive++;
        s.vx += (Math.random() - 0.5) * 60 * dt;
        s.vy -= 30 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        // Bright while young, fading out smoothly: never a hard end.
        const a = Math.min(1, s.life * 1.6) * Math.min(1, s.life * 3);
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4);
        g.addColorStop(0, `hsla(${s.hue}, 100%, 72%, ${a})`);
        g.addColorStop(0.35, `hsla(${s.hue}, 95%, 55%, ${a * 0.6})`);
        g.addColorStop(1, `hsla(${s.hue}, 90%, 45%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (alive) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    };
    if (pick) play();
    return () => cancelAnimationFrame(raf);
  }, [pick, min, max, ms]);

  return <canvas ref={ref} className="mh-embers" aria-hidden="true" />;
}
