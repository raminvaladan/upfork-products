"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BlackHole } from "@/components/black-hole/BlackHole";
import type { BlackHoleApi, BlackHoleStats } from "@/components/black-hole/engine/engine";
import { DEFAULT_SETTINGS, type BlackHoleSettings } from "@/components/black-hole/engine/settings";

export type CompareMode = "split" | "render" | "reference";

/** The reference picture is 2000 × 1121; the stage keeps that frame so both line up pixel for pixel. */
const REF_ASPECT = 2000 / 1121;
const REF_SRC = "/_reference/black-hole.webp";

type Props = {
  initialView: CompareMode;
  initialSplit: number;
  showUi: boolean;
  overrides: Partial<BlackHoleSettings>;
  adaptive: boolean;
};

export function CompareView({ initialView, initialSplit, showUi, overrides, adaptive }: Props) {
  const [view, setView] = useState<CompareMode>(initialView);
  const [split, setSplit] = useState(initialSplit);
  const [missing, setMissing] = useState(false);
  const [panel, setPanel] = useState(false);
  const [stats, setStats] = useState<BlackHoleStats | null>(null);
  const [api, setApi] = useState<BlackHoleApi | null>(null);
  const [settings] = useState(overrides);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  // keyboard: space flips between the two whole pictures, arrows move the divider, G opens the tuning panel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, select, textarea, .lil-gui")) return;
      if (e.key === " ") {
        e.preventDefault();
        setView((v) => (v === "render" ? "reference" : "render"));
      } else if (e.key === "s" || e.key === "S") setView("split");
      else if (e.key === "g" || e.key === "G") setPanel((p) => !p);
      else if (e.key === "ArrowLeft") setSplit((s) => Math.max(0, s - 0.02));
      else if (e.key === "ArrowRight") setSplit((s) => Math.min(1, s + 0.02));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // the tuning panel (lil-gui), only while open
  useEffect(() => {
    if (!panel || !api || !panelRef.current) return;
    let gui: { destroy(): void } | null = null;
    let cancelled = false;
    import("lil-gui").then(({ default: GUI }) => {
      if (cancelled || !panelRef.current) return;
      const g = new GUI({ container: panelRef.current, title: "Black hole", width: 300 });
      gui = g;
      const s = api.getSettings() as Record<string, unknown>;
      const set = (key: string) => (value: unknown) => api.setSettings({ [key]: value } as Partial<BlackHoleSettings>);
      const num = (folder: ReturnType<typeof g.addFolder>, key: string, min: number, max: number, step: number) =>
        folder.add(s, key, min, max, step).onChange(set(key));
      const cam = g.addFolder("Camera");
      num(cam, "distance", 8, 120, 0.5);
      num(cam, "inclination", 45, 89.5, 0.1);
      num(cam, "azimuth", -180, 180, 0.5);
      num(cam, "roll", -45, 45, 0.1);
      num(cam, "fov", 8, 70, 0.1);
      num(cam, "shiftX", -1, 1, 0.005);
      num(cam, "shiftY", -1, 1, 0.005);
      const disk = g.addFolder("Disk");
      num(disk, "innerRadius", 1.6, 6, 0.01);
      num(disk, "hotRadius", 1.6, 6, 0.01);
      num(disk, "outerRadius", 4, 60, 0.1);
      num(disk, "falloff", 0, 4, 0.01);
      num(disk, "tail", 0, 0.5, 0.001);
      num(disk, "innerSoftness", 0.05, 4, 0.01);
      num(disk, "limb", 0, 1.5, 0.01);
      num(disk, "diskGain", 0, 20, 0.05);
      num(disk, "density", 0, 5, 0.01);
      num(disk, "spin", 0, 10, 0.01);
      num(disk, "shimmer", 0, 3, 0.01);
      disk.add(s, "spinDirection", { right: 1, left: -1 }).onChange(set("spinDirection"));
      num(disk, "doppler", 0, 1, 0.01);
      num(disk, "strands", 0, 1, 0.01);
      num(disk, "filamentScale", 0.3, 3, 0.01);
      num(disk, "threadWidth", 0.5, 3, 0.01);
      num(disk, "clump", 0, 1, 0.01);
      num(disk, "secondary", 0, 2, 0.01);
      num(disk, "secondaryWidth", 0.1, 10, 0.05);
      num(disk, "secondaryInner", 0.5, 1.2, 0.01);
      num(disk, "photonRing", 0, 30, 0.1);
      num(disk, "crescentBias", 0, 1, 0.01);
      num(disk, "crescentAngle", -180, 180, 1);
      num(disk, "crescentSpan", 10, 180, 1);
      const colors = g.addFolder("Colours");
      for (const key of ["hot", "warm", "ember", "dust"]) colors.addColor(s, key).onChange(set(key));
      const dust = g.addFolder("Dust");
      num(dust, "dustGain", 0, 3, 0.01);
      num(dust, "dustInner", 2, 30, 0.1);
      num(dust, "dustOuter", 10, 200, 1);
      const sparks = g.addFolder("Gold dust");
      num(sparks, "sparkles", 0, 3, 0.01);
      num(sparks, "sparkleCount", 2000, 80000, 1000);
      num(sparks, "sparkleSize", 0.3, 3, 0.01);
      num(sparks, "sparkleInner", 3, 30, 0.1);
      num(sparks, "sparkleOuter", 10, 90, 0.5);
      num(sparks, "sparkleThickness", 0, 0.08, 0.001);
      num(sparks, "bokeh", 0, 1.5, 0.01);
      num(sparks, "bokehMax", 1, 30, 0.1);
      num(sparks, "sparkleFarSide", 0, 1, 0.01);
      num(sparks, "sparkleFrontBack", 0, 1, 0.01);
      for (const key of ["sparkleGold", "sparklePale", "sparkleWhite"]) sparks.addColor(s, key).onChange(set(key));
      const lane = g.addFolder("Dust lane");
      num(lane, "haze", 0, 1, 0.005);
      lane.addColor(s, "hazeColor").onChange(set("hazeColor"));
      num(lane, "hazeWidth", 0.5, 20, 0.1);
      num(lane, "hazeOffset", -10, 10, 0.1);
      num(lane, "hazeTilt", -30, 30, 0.1);
      const sky = g.addFolder("Stars");
      num(sky, "starGain", 0, 5, 0.01);
      num(sky, "starDensity", 0, 4, 0.01);
      num(sky, "starLens", 0, 1, 0.01);
      const post = g.addFolder("Film");
      num(post, "exposure", 0, 4, 0.01);
      num(post, "bloom", 0, 3, 0.01);
      num(post, "bloomRadius", 0, 1, 0.01);
      post.addColor(s, "bloomTint").onChange(set("bloomTint"));
      post.add(s, "toneMapping", ["aces", "agx"]).onChange(set("toneMapping"));
      num(post, "saturation", 0, 2, 0.01);
      num(post, "contrast", 0.5, 1.5, 0.01);
      num(post, "warmth", -1, 1, 0.01);
      num(post, "vignette", 0, 1, 0.01);
      num(post, "grain", 0, 0.15, 0.001);
      const motion = g.addFolder("Motion (main page)");
      num(motion, "parallaxX", 0, 15, 0.1);
      num(motion, "parallaxY", 0, 8, 0.1);
      num(motion, "introDuration", 0.5, 8, 0.1);
      motion.close();
      const quality = g.addFolder("Quality");
      num(quality, "renderScale", 0.25, 1.5, 0.05);
      num(quality, "maxDpr", 0.5, 3, 0.25);
      quality.close();
      g.add(
        {
          copy: () => {
            const now = api.getSettings() as Record<string, unknown>;
            const base = DEFAULT_SETTINGS as Record<string, unknown>;
            const diff = Object.fromEntries(Object.entries(now).filter(([k, v]) => base[k] !== v));
            void navigator.clipboard?.writeText(JSON.stringify(diff, null, 2));
          },
        },
        "copy",
      ).name("Copy changed settings (JSON)");
    });
    return () => {
      cancelled = true;
      gui?.destroy();
    };
  }, [panel, api]);

  const moveDivider = useCallback((clientX: number) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    setSplit(Math.min(1, Math.max(0, (clientX - box.left) / box.width)));
  }, []);

  const refClip =
    view === "reference" ? "inset(0 0 0 0)" : view === "render" ? "inset(0 0 0 100%)" : `inset(0 0 0 ${split * 100}%)`;

  return (
    <main className="fixed inset-0 flex items-center justify-center bg-black select-none">
      <div
        ref={stageRef}
        className="relative cursor-ew-resize touch-none"
        style={{ width: `min(100vw, calc(100vh * ${REF_ASPECT}))`, aspectRatio: `${REF_ASPECT}` }}
        onPointerDown={(e) => {
          if (view !== "split") return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveDivider(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && moveDivider(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
      >
        <BlackHole
          className="absolute inset-0"
          settings={settings}
          adaptive={adaptive}
          intro={false}
          parallax={false}
          onReady={setApi}
          onStats={setStats}
        />
        {!missing && (
          <img
            src={REF_SRC}
            alt="Reference"
            draggable={false}
            onError={() => setMissing(true)}
            className="absolute inset-0 h-full w-full"
            style={{ clipPath: refClip }}
          />
        )}
        {view === "split" && !missing && (
          <div className="pointer-events-none absolute inset-y-0 w-px bg-white/70" style={{ left: `${split * 100}%` }}>
            <div className="absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/50 text-[13px] text-white/85 backdrop-blur-md">
              ⇆
            </div>
          </div>
        )}
        {showUi && (
          <>
            <span className="absolute bottom-3 left-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] tracking-wider text-white/75 uppercase">
              Infall · live
            </span>
            {!missing && (
              <span className="absolute right-3 bottom-3 rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] tracking-wider text-white/75 uppercase">
                Reference
              </span>
            )}
          </>
        )}
      </div>

      {showUi && (
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/70">
          <Link href="/" className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/15">
            ← Full screen
          </Link>
          {(["split", "render", "reference"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setView(m)}
              className={`rounded-md px-2 py-1 uppercase ${view === m ? "bg-white/25 text-white" : "bg-white/10 hover:bg-white/15"}`}
            >
              {m}
            </button>
          ))}
          <button onClick={() => setPanel((p) => !p)} className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/15">
            {panel ? "Hide" : "Tune"} (G)
          </button>
          <span className="px-1">Drag · Space flips · S split</span>
          {stats && (
            <span className="px-1 text-white/55">
              {Math.round(stats.fps)} fps · {stats.width}×{stats.height}
            </span>
          )}
          {missing && <span className="text-amber-300/90">Reference picture not on this machine (public/_reference)</span>}
        </div>
      )}
      <div ref={panelRef} className="absolute top-12 right-3 max-h-[calc(100vh-4rem)] overflow-auto" />
    </main>
  );
}
