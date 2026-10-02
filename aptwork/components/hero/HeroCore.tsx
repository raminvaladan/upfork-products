"use client";

import { CodeXml, Database, Mail, MessageSquare, UserCheck, Webhook, type LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/cn";

/**
 * The hero's living emblem: an AI spark that glows like a small star, with the tools of a workflow
 * orbiting it on two tilted rings. Whenever a tool swings to the front it sends a pulse into the
 * core, which flares. Embers drift up around it. Everything is drawn in code (SVG, HTML and one
 * canvas), so it stays sharp at any size and nothing has a box edge.
 */

type Orbit = { radius: number; tilt: number; spin: number; speed: number; dashed?: boolean };

// radius: share of the emblem box; tilt: how far the ring leans back (deg); spin: its turn on screen (deg);
// speed: revolutions per second (the sign sets the direction)
const ORBITS: Orbit[] = [
  { radius: 0.355, tilt: 71, spin: -15, speed: 1 / 24 },
  { radius: 0.468, tilt: 65, spin: 19, speed: -1 / 34, dashed: true },
];

const NODES: { icon: LucideIcon; color: string; orbit: number; phase: number; label: string }[] = [
  { icon: Mail, color: "#ff9b4a", orbit: 0, phase: 0.05, label: "Email" },
  { icon: Database, color: "#6aa8ff", orbit: 0, phase: 0.38, label: "Database" },
  { icon: MessageSquare, color: "#45dda0", orbit: 0, phase: 0.72, label: "Team chat" },
  { icon: CodeXml, color: "#b69cff", orbit: 1, phase: 0.2, label: "Code" },
  { icon: UserCheck, color: "#ff7a9c", orbit: 1, phase: 0.53, label: "Approval" },
  { icon: Webhook, color: "#ffc187", orbit: 1, phase: 0.86, label: "Webhook" },
];

const TAU = Math.PI * 2;
const rad = (d: number) => (d * Math.PI) / 180;

/** A point on a tilted ring, projected to the screen; `depth` runs from -1 (behind) to 1 (in front). */
function project(o: Orbit, theta: number, size: number) {
  const r = o.radius * size;
  const t = rad(o.tilt);
  const s = rad(o.spin);
  const x = r * Math.cos(theta);
  const yl = r * Math.sin(theta);
  const y = yl * Math.cos(t);
  return {
    x: x * Math.cos(s) - y * Math.sin(s),
    y: x * Math.sin(s) + y * Math.cos(s),
    depth: Math.sin(theta),
  };
}

/** The two halves of a ring as SVG arcs in a 1000 × 1000 box (front = lower half, nearer the viewer). */
function ringArcs(o: Orbit) {
  const p0 = project(o, 0, 1000);
  const p1 = project(o, Math.PI, 1000);
  const rx = o.radius * 1000;
  const ry = rx * Math.cos(rad(o.tilt));
  const a = (p: { x: number; y: number }) => `${(500 + p.x).toFixed(2)} ${(500 + p.y).toFixed(2)}`;
  return {
    front: `M ${a(p0)} A ${rx} ${ry} ${o.spin} 0 1 ${a(p1)}`,
    back: `M ${a(p1)} A ${rx} ${ry} ${o.spin} 0 1 ${a(p0)}`,
  };
}

/** A four-point spark of arm length `l`, centred on (cx, cy). */
function sparkPath(cx: number, cy: number, l: number) {
  const k = 0.115 * l;
  const m = 0.36 * l;
  return [
    `M ${cx} ${cy - l}`,
    `C ${cx + k} ${cy - m} ${cx + m} ${cy - k} ${cx + l} ${cy}`,
    `C ${cx + m} ${cy + k} ${cx + k} ${cy + m} ${cx} ${cy + l}`,
    `C ${cx - k} ${cy + m} ${cx - m} ${cy + k} ${cx - l} ${cy}`,
    `C ${cx - m} ${cy - k} ${cx - k} ${cy - m} ${cx} ${cy - l}`,
    "Z",
  ].join(" ");
}

type Ember = { x: number; y: number; vy: number; sway: number; freq: number; phase: number; size: number; life: number; max: number; hue: number };
const EMBER_COLORS = ["#ffd9a8", "#ffb36b", "#ff8a3d", "#ff5a2b"];

export function HeroCore({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const coreRef = useRef<SVGGElement>(null);
  const flareRef = useRef<SVGGElement>(null);
  const pulseRefs = useRef<(SVGLineElement | null)[]>([]);
  const arcs = ORBITS.map(ringArcs);
  const L = 205;

  useEffect(() => {
    const root = rootRef.current;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!root || !box || !canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let size = box.clientWidth;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      size = box.clientWidth;
      box.style.setProperty("--node", `${Math.max(36, Math.min(70, size * 0.084)).toFixed(1)}px`);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    ro.observe(canvas);

    // a soft round sprite for the embers
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext("2d")!;
    const g = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);
    const tinted = EMBER_COLORS.map((c) => {
      const t = document.createElement("canvas");
      t.width = t.height = 64;
      const tc = t.getContext("2d")!;
      tc.drawImage(sprite, 0, 0);
      tc.globalCompositeOperation = "source-in";
      tc.fillStyle = c;
      tc.fillRect(0, 0, 64, 64);
      return t;
    });

    const embers: Ember[] = [];
    const count = window.innerWidth < 768 ? 46 : 96;
    const spawn = (initial = false): Ember => {
      const b = box.getBoundingClientRect();
      const c = canvas.getBoundingClientRect();
      const cx = b.left - c.left + b.width / 2;
      const cy = b.top - c.top + b.height / 2;
      const spread = b.width * 0.42;
      const ang = Math.random() * TAU;
      const rr = Math.sqrt(Math.random()) * spread;
      const max = 3 + Math.random() * 5;
      return {
        x: cx + Math.cos(ang) * rr,
        y: cy + Math.sin(ang) * rr * 0.8 + (initial ? 0 : b.height * 0.12),
        vy: 12 + Math.random() * 34,
        sway: 6 + Math.random() * 16,
        freq: 0.6 + Math.random() * 1.4,
        phase: Math.random() * TAU,
        size: 0.8 + Math.random() * 2.6,
        life: initial ? Math.random() * max : max,
        max,
        hue: Math.floor(Math.random() * tinted.length),
      };
    };
    for (let i = 0; i < count; i++) embers.push(spawn(true));

    // pointer parallax (the emblem drifts further than the embers)
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (fine && !reduced) window.addEventListener("pointermove", onMove, { passive: true });

    // pulses into the core when a tool swings to the front
    const lastDepth = NODES.map(() => 0);
    let pulseSlot = 0;
    const fire = (x: number, y: number) => {
      const line = pulseRefs.current[pulseSlot++ % pulseRefs.current.length];
      if (!line) return;
      line.setAttribute("x1", String(500 + (x / size) * 1000));
      line.setAttribute("y1", String(500 + (y / size) * 1000));
      const len = Math.hypot(x, y) / size * 1000;
      gsap.killTweensOf(line);
      gsap.fromTo(
        line,
        { strokeDasharray: `${len} ${len}`, strokeDashoffset: len, opacity: 1 },
        { strokeDashoffset: 0, duration: 0.55, ease: "power2.in", onComplete: () => void gsap.to(line, { opacity: 0, duration: 0.35 }) },
      );
      if (flareRef.current) {
        gsap.killTweensOf(flareRef.current);
        gsap.fromTo(flareRef.current, { opacity: 0 }, { opacity: 1, duration: 0.18, delay: 0.5, ease: "power2.out", yoyo: true, repeat: 1, repeatDelay: 0.05 });
      }
    };

    let visible = true;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0 });
    io.observe(root);

    let elapsed = 0;
    const tick = (_time: number, deltaMs: number) => {
      if (!visible) return;
      const dt = Math.min(deltaMs, 50) / 1000;
      elapsed += reduced ? 0 : dt;

      // parallax
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      box.style.transform = `translate3d(${(-26 * cur.x).toFixed(2)}px, ${(-20 * cur.y).toFixed(2)}px, 0)`;
      canvas.style.transform = `translate3d(${(-9 * cur.x).toFixed(2)}px, ${(-7 * cur.y).toFixed(2)}px, 0)`;

      // the core breathes and turns a little
      if (coreRef.current) {
        const breathe = 1 + Math.sin(elapsed * 0.9) * 0.025;
        const turn = Math.sin(elapsed * 0.35) * 7;
        coreRef.current.setAttribute("transform", `rotate(${turn.toFixed(2)} 500 500) translate(500 500) scale(${breathe.toFixed(4)}) translate(-500 -500)`);
      }

      // tools on their rings
      NODES.forEach((n, i) => {
        const el = nodeRefs.current[i];
        if (!el) return;
        const o = ORBITS[n.orbit];
        const theta = (n.phase + elapsed * o.speed) * TAU;
        const p = project(o, theta, size);
        const d = p.depth;
        const scale = 0.72 + 0.28 * ((d + 1) / 2);
        el.style.transform = `translate3d(${(p.x + size / 2).toFixed(2)}px, ${(p.y + size / 2).toFixed(2)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        el.style.opacity = (0.32 + 0.68 * ((d + 1) / 2)).toFixed(3);
        el.style.zIndex = d > 0 ? "6" : "2";
        if (!reduced && lastDepth[i] < 0.985 && d >= 0.985) fire(p.x, p.y);
        lastDepth[i] = d;
      });

      // embers
      if (ctx && !reduced) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          e.life -= dt;
          if (e.life <= 0) {
            embers[i] = spawn();
            continue;
          }
          e.y -= e.vy * dt;
          e.x += Math.sin(elapsed * e.freq + e.phase) * e.sway * dt;
          const age = 1 - e.life / e.max;
          const fade = Math.min(1, age * 5) * Math.min(1, (e.life / e.max) * 2.5);
          const flicker = 0.65 + 0.35 * Math.sin(elapsed * 9 + e.phase * 3);
          ctx.globalAlpha = Math.max(0, fade * flicker * 0.9);
          const s = e.size * 3;
          ctx.drawImage(tinted[e.hue], e.x - s, e.y - s, s * 2, s * 2);
        }
        ctx.globalAlpha = 1;
      }
    };
    gsap.ticker.add(tick);
    tick(0, 16);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={rootRef} className={cn("pointer-events-none absolute inset-0 isolate", className)} aria-hidden>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />

      <div
        ref={boxRef}
        className={cn(
          "absolute aspect-square will-change-transform",
          "top-[76%] left-1/2 w-[min(96vw,48svh)] -translate-x-1/2 -translate-y-1/2",
          "md:top-[70%] md:w-[min(76vw,50svh)]",
          "lg:top-[54%] lg:left-[69%] lg:w-[min(54vw,88svh)]",
        )}
      >
        <div className="absolute inset-0">
          {/* warm light behind everything; it reaches zero before its own edge */}
          <div
            className="absolute -inset-[30%] rounded-full"
            style={{
              background:
                "radial-gradient(closest-side, rgba(255,112,46,0.30), rgba(232,40,24,0.13) 42%, rgba(232,40,24,0.04) 70%, rgba(232,40,24,0) 100%)",
            }}
          />

          {/* rings, back halves */}
          <svg viewBox="0 0 1000 1000" className="absolute inset-0 z-[1] size-full overflow-visible">
            {arcs.map((a, i) => (
              <path
                key={i}
                d={a.back}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.13}
                strokeWidth={ORBITS[i].dashed ? 1.6 : 2}
                strokeDasharray={ORBITS[i].dashed ? "2 10" : undefined}
                strokeLinecap="round"
              />
            ))}
          </svg>

          {/* the core */}
          <svg viewBox="0 0 1000 1000" className="absolute inset-0 z-[3] size-full overflow-visible">
            <defs>
              <radialGradient id="core-body" cx="500" cy="500" r={L} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#fff8ec" />
                <stop offset="0.16" stopColor="#ffd9a3" />
                <stop offset="0.4" stopColor="#ff9a3c" />
                <stop offset="0.68" stopColor="#ff5a1e" />
                <stop offset="1" stopColor="#d4150e" />
              </radialGradient>
              <linearGradient id="core-volume" x1={500 - L} y1={500 - L} x2={500 + L} y2={500 + L} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.42" />
                <stop offset="0.46" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.6" stopColor="#3a0500" stopOpacity="0" />
                <stop offset="1" stopColor="#3a0500" stopOpacity="0.45" />
              </linearGradient>
              <linearGradient id="core-rim" x1={500 - L} y1={500 - L} x2={500 + L} y2={500 + L} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.08" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="core-hot" cx="500" cy="500" r={L * 0.42} gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="0.45" stopColor="#fff3dc" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ffd29a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="core-streak" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.95" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="core-streak-v" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              {/* filter regions cover the whole box so no blur is ever cut off */}
              <filter id="core-blur-l" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
                <feGaussianBlur stdDeviation="58" />
              </filter>
              <filter id="core-blur-m" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
                <feGaussianBlur stdDeviation="20" />
              </filter>
              <filter id="core-blur-s" filterUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
                <feGaussianBlur stdDeviation="7" />
              </filter>
            </defs>

            <g ref={coreRef}>
              <path d={sparkPath(500, 500, L * 1.32)} fill="#ff5a1e" opacity={0.6} filter="url(#core-blur-l)" />
              <path d={sparkPath(500, 500, L * 1.08)} fill="#ff7a2a" opacity={0.75} filter="url(#core-blur-m)" />
              <path d={sparkPath(500, 500, L)} fill="url(#core-body)" />
              <path d={sparkPath(500, 500, L)} fill="url(#core-volume)" />
              <path d={sparkPath(500, 500, L)} fill="none" stroke="url(#core-rim)" strokeWidth={2.4} />
              <circle cx="500" cy="500" r={L * 0.2} fill="#ffffff" opacity={0.85} filter="url(#core-blur-s)" />
              <path d={sparkPath(500, 500, L * 0.42)} fill="url(#core-hot)" />
              <rect x={500 - L * 1.25} y={498.75} width={L * 2.5} height={2.5} fill="url(#core-streak)" opacity={0.6} />
              <rect x={498.9} y={500 - L * 1.05} width={2.2} height={L * 2.1} fill="url(#core-streak-v)" opacity={0.4} />
            </g>
            {/* the flare a pulse sets off */}
            <g ref={flareRef} opacity={0}>
              <circle cx="500" cy="500" r={L * 0.62} fill="#ffb36b" opacity={0.55} filter="url(#core-blur-m)" />
              <rect x={500 - L * 2} y={497.5} width={L * 4} height={5} fill="url(#core-streak)" opacity={0.9} filter="url(#core-blur-s)" />
            </g>
          </svg>

          {/* rings, front halves, and the pulses */}
          <svg viewBox="0 0 1000 1000" className="absolute inset-0 z-[4] size-full overflow-visible">
            <defs>
              {arcs.map((_, i) => (
                <linearGradient key={i} id={`ring-front-${i}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0.1" />
                  <stop offset="0.5" stopColor="#ffd0a6" stopOpacity="0.75" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0.1" />
                </linearGradient>
              ))}
              <linearGradient id="pulse-stroke" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffe2c4" />
                <stop offset="1" stopColor="#ff6a2b" />
              </linearGradient>
            </defs>
            {arcs.map((a, i) => (
              <path
                key={i}
                d={a.front}
                fill="none"
                stroke={`url(#ring-front-${i})`}
                strokeWidth={ORBITS[i].dashed ? 1.8 : 2.2}
                strokeDasharray={ORBITS[i].dashed ? "2 10" : undefined}
                strokeLinecap="round"
              />
            ))}
            {[0, 1, 2].map((i) => (
              <line
                key={i}
                ref={(el) => {
                  pulseRefs.current[i] = el;
                }}
                x1="500"
                y1="500"
                x2="500"
                y2="500"
                stroke="url(#pulse-stroke)"
                strokeWidth={3}
                strokeLinecap="round"
                opacity={0}
              />
            ))}
          </svg>

          {/* the tools */}
          {NODES.map((n, i) => {
            const Icon = n.icon;
            return (
              <div
                key={n.label}
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                className="absolute top-0 left-0 will-change-transform"
              >
                <div
                  className="flex items-center justify-center rounded-[28%] border border-white/15 bg-gradient-to-b from-[#2d2645] to-[#17132a] shadow-[0_14px_34px_-12px_#000,inset_0_1px_0_#ffffff2e]"
                  style={{ width: "var(--node, 56px)", height: "var(--node, 56px)" }}
                >
                  <Icon className="size-[44%]" color={n.color} strokeWidth={1.7} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
