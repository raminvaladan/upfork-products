"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { MediaDesktop, MediaFolder, type MediaFolderHandle, type Theme } from "@/components/media-folder";
import { inspiration, myWorld } from "./items";
import { DEFAULTS, TunePanel, type Tuning } from "./TunePanel";

const noop = () => () => {};
/** The Tune panel shows in development, or anywhere with ?tune in the address. */
const useTune = () =>
  useSyncExternalStore(
    noop,
    () => process.env.NODE_ENV !== "production" || new URLSearchParams(location.search).has("tune"),
    () => false,
  );

const FRAME = "rounded-[22px] shadow-[0_0_0_1px_var(--demo-line),0_40px_100px_-60px_rgb(10_30_70/0.55)]";

/** Demo only: when a folder opens on a desktop that is not fully on screen, bring the whole desktop into view. */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const reveal = (open: boolean) => {
    const el = ref.current;
    if (!open || !el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: r.height + 32 <= innerHeight ? "center" : "start" });
  };
  return { ref, reveal };
}

/** The hero desktop: "My World" in the centre, "Inspiration" in the top-left corner, both on one z-order. */
export function HeroDesktop() {
  const tune = useTune();
  const [t, setT] = useState<Tuning>(DEFAULTS);
  const world = useRef<MediaFolderHandle>(null);
  const { ref, reveal } = useReveal();
  return (
    <div ref={ref} className="scroll-m-4">
      <MediaDesktop theme={t.theme} label="Demo desktop" height="min(calc(100svh - 32px), 960px)" className={FRAME}>
        <MediaFolder
          ref={world}
          id="world"
          label="My World"
          items={myWorld}
          layout={t.layout}
          seed={t.seed}
          openOn={t.openOn}
          persistLayout={t.persistLayout ? "media-folder-demo:world" : false}
          sound={t.sound}
          onOpenChange={reveal}
        />
        <MediaFolder
          id="inspiration"
          label="Inspiration"
          items={inspiration}
          color="#f59e0b"
          icon="folder-photos"
          layout="ring"
          cell={{ col: -4, row: -2 }}
          onOpenChange={reveal}
        />
      </MediaDesktop>
      {tune && <TunePanel value={t} onChange={setT} onReset={() => world.current?.tidy()} />}
    </div>
  );
}

/** The same desktop in the dark, over the slow mesh wallpaper. */
export function DarkDesktop({ theme = "dark" }: { theme?: Theme }) {
  const { ref, reveal } = useReveal();
  return (
    <div ref={ref} className="scroll-m-4">
      <MediaDesktop theme={theme} wallpaper="mesh" label="Dark demo desktop" height="min(calc(100svh - 32px), 960px)" className={FRAME}>
        <MediaFolder id="world" label="My World" items={myWorld} seed={4} onOpenChange={reveal} />
        <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" layout="ring" cell={{ col: 4, row: 2 }} onOpenChange={reveal} />
      </MediaDesktop>
    </div>
  );
}
