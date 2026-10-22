"use client";

// Maple's stage: the poster (the LCP image, preloaded) until the frame engine has drawn, the canvas the engine
// draws into, her own contact shadow, and the speech bubble's anchor at her mouth. The engine is imported only
// after first paint, in idle time; with reduced motion it never loads and the smile poster stays.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { preload } from "react-dom";
import type { MapleBus } from "../bus";
import type { HeroSettings, Palette } from "../hero-settings";
import type { MapleManifest } from "../engine/types";
import type { MapleRuntime, PaletteLook } from "../engine/runtime";
import { SpeechBubble } from "./SpeechBubble";

export interface MapleStageProps {
  manifest: MapleManifest;
  settings: HeroSettings;
  bus: MapleBus;
  /** The palette in use, or null while "auto" is still unresolved (the server render). */
  palette: Palette | null;
  /** For "auto" on the server: the light and dark palettes, picked by prefers-color-scheme. */
  autoPair: { light: Palette; dark: Palette } | null;
  reduced: boolean;
  heroRef: React.RefObject<HTMLElement | null>;
  boardRef: React.RefObject<HTMLElement | null>;
  onIntroLine: () => void;
}

function variantOf(p: Palette | null, kind: "gl" | "2d" | null) {
  return p?.scarf && kind !== "2d" ? p.scarf.toLowerCase() : "native";
}

function posterSet(m: MapleManifest, pose: "neutral" | "smile", variant: string) {
  const v = m.posters[pose].variants[variant] ?? m.posters[pose].variants.native;
  return { src: v.desktop, srcSet: `${v.mobile} ${m.posters.size.mobile.width}w, ${v.desktop} ${m.posters.size.desktop.width}w` };
}

const SIZES = "(max-width: 599px) 52vw, (max-width: 1179px) 40vw, 34vw";

/** ?rim=0.2 overrides every palette's rim light, for comparing (debug). */
const rimOverride = (() => {
  if (typeof window === "undefined") return null;
  const v = new URLSearchParams(window.location.search).get("rim");
  return v === null ? null : Number(v);
})();

function look(p: Palette): PaletteLook {
  return { scarf: p.scarf, rim: p.rim.color, rimStrength: rimOverride ?? p.rim.strength };
}

export function MapleStage(props: MapleStageProps) {
  const { manifest: m, settings, bus, palette, reduced } = props;
  const stage = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const anchor = useRef<HTMLDivElement | null>(null);
  const runtime = useRef<MapleRuntime | null>(null);
  const [drawn, setDrawn] = useState<"gl" | "2d" | null>(null);
  const [posterLoaded, setPosterLoaded] = useState(false);
  const pose = reduced ? "smile" : "neutral";
  const main = posterSet(m, pose, variantOf(palette ?? props.autoPair?.light ?? null, drawn));
  const dark = props.autoPair ? posterSet(m, pose, variantOf(props.autoPair.dark, drawn)) : null;

  // The LCP image: preloaded with the same srcset and sizes as the <img>, at high priority.
  preload(main.src, { as: "image", imageSrcSet: main.srcSet, imageSizes: SIZES, fetchPriority: "high" });

  // The palette reaches the shader as a tweened uniform.
  const paletteLook = palette ? look(palette) : null;
  const lookKey = paletteLook ? `${paletteLook.scarf}|${paletteLook.rim}|${paletteLook.rimStrength}` : "";
  useEffect(() => {
    if (paletteLook) runtime.current?.setPalette(paletteLook, true);
    // lookKey stands for paletteLook's contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookKey]);

  // Start the engine after first paint, when the browser is idle.
  const startLook = useRef(paletteLook);
  useEffect(() => {
    startLook.current = paletteLook;
  });
  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const begin = () => {
      void import("../engine/runtime").then(({ startMaple }) => {
        if (cancelled || !stage.current || !canvas.current || !props.heroRef.current) return;
        const debug = params.get("debug");
        runtime.current = startMaple({
          hero: props.heroRef.current,
          stage: stage.current,
          canvas: canvas.current,
          board: props.boardRef.current,
          anchor: anchor.current,
          bus,
          manifest: m,
          settings,
          palette: startLook.current ?? { scarf: null, rim: "#ffffff", rimStrength: 0 },
          gl: params.get("gl") === "0" ? "off" : "auto",
          maskView: debug === "mask",
          sharpness: params.has("sharp") ? Number(params.get("sharp")) : undefined,
          tier: params.get("tier") === "mobile" ? "mobile" : params.get("tier") === "desktop" ? "desktop" : undefined,
          debug: debug !== null,
          onFirstFrame: (kind) => setDrawn(kind),
          onIntroLine: props.onIntroLine,
        });
      });
    };
    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 1200 });
      else setTimeout(cb, 300);
    };
    const go = () => idle(begin);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", go);
      runtime.current?.dispose();
      runtime.current = null;
    };
    // The engine starts once per mount; palette changes go through setPalette.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const fig = m.figure;
  // Before the runtime places her speech (and with reduced motion, when it never does), CSS puts it beside the
  // poster's head from these.
  const muzzle = reduced ? m.muzzle.smile : m.muzzle.neutral;
  const head = reduced ? m.head.smile : m.head.neutral;
  return (
    <div
      className="mh-stage"
      ref={stage}
      style={
        {
          "--mh-stance-x": fig.stanceX,
          "--mh-stance-w": fig.stanceWidth,
          "--mh-feet": fig.feet,
        } as CSSProperties
      }
    >
      <span className="mh-pool" aria-hidden="true" />
      <span className="mh-contact" aria-hidden="true" />
      {/* The 16 px placeholder, blurred by scaling, until the poster has loaded (never behind it: it would glow
          through the transparent edges). Without JavaScript the <noscript> style keeps it out. */}
      <span className="mh-poster-ph" data-gone={posterLoaded ? "" : undefined} style={{ backgroundImage: `url("${m.posters.placeholder}")` }} aria-hidden="true" />
      <noscript>
        <style>{".mh-poster-ph{display:none}"}</style>
      </noscript>
      <picture className="mh-poster" data-hidden={drawn ? "" : undefined}>
        {dark && <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} sizes={SIZES} />}
        <img
          src={main.src}
          srcSet={main.srcSet}
          sizes={SIZES}
          alt=""
          width={m.posters.size.desktop.width}
          height={m.posters.size.desktop.height}
          fetchPriority="high"
          decoding="async"
          draggable={false}
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setPosterLoaded(true);
          }}
          onLoad={() => setPosterLoaded(true)}
        />
      </picture>
      {!reduced && <canvas className="mh-canvas" ref={canvas} aria-hidden="true" data-on={drawn ? "" : undefined} />}
      <div
        className="mh-anchor"
        ref={anchor}
        style={{ "--mh-head-l": head[1], "--mh-head-r": head[3], "--mh-head-t": head[4], "--mh-mouth-y": muzzle[1] } as CSSProperties}
      >
        <SpeechBubble
          bus={bus}
          name={settings.maple.name}
          msPerChar={settings.timings.typingMsPerChar}
          hideMs={settings.timings.bubbleHideMs}
          reduced={reduced}
        />
      </div>
    </div>
  );
}
