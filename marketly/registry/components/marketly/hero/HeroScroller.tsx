"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { hero } from "@/lib/marketly/data/copy";
import { useElementSize, useInView, useMediaQuery, usePrefersReducedMotion } from "@/lib/marketly/hooks";
import { DarkTop } from "@/components/marketly/layout/DarkTop";
import { EarthSceneLazy as EarthScene } from "./EarthSceneLazy";
import { FloatingPill } from "./FloatingPill";
import { HeroCopy } from "./HeroCopy";
import { GlassFrame, ShowcaseTitle } from "./ShowcaseScene";

/*
 * The stage is the whole viewport (the header floats over it), so these are viewport positions: where things come
 * to rest, in px from the top.
 */
const TITLE_START = -168;
const TITLE_END = 120;
const FRAME_END_DESKTOP = 296;
const FRAME_END_MOBILE = 236;
const FRAME_START_GAP = 32; // the frame starts just below the fold

/**
 * The pinned "scrollytelling" hero: a black track (1,880px on desktop) with a sticky, viewport-tall stage. Scene 1
 * (headline, CTA, the story pill) parallaxes away; scene 2 (the showcase title and the glass video frame) comes
 * in from above and below and pins while the Earth softens into a warm, blurred glow behind it; the stage then
 * scrolls off with the page. With reduced motion both scenes are laid out statically.
 */
export function HeroScroller() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const inView = useInView(trackRef, 0, "200px");
  const { height: stageHeight } = useElementSize(stageRef);
  const stageH = stageHeight || 900;

  const { scrollY } = useScroll();
  const copyY = useTransform(scrollY, (v) => -v * 0.82);
  const copyOpacity = useTransform(scrollY, [140, 300], [1, 0]);
  const pillOpacity = useTransform(scrollY, [60, 240], [1, 0]);
  const titleY = useTransform(scrollY, [250, 650], [0, TITLE_END - TITLE_START]);
  const titleOpacity = useTransform(scrollY, [250, 600], [0.35, 1]);
  const frameEnd = isDesktop ? FRAME_END_DESKTOP : FRAME_END_MOBILE;
  const frameY = useTransform(scrollY, [0, 900], [0, -(stageH + FRAME_START_GAP - frameEnd)]);
  // Scene 2: the Earth blurs into a bokeh and warms up, like footage shot through a long lens.
  const earthFilter = useTransform(scrollY, [250, 750], ["blur(0px) saturate(1) brightness(1)", "blur(16px) saturate(1.35) brightness(1.15)"]);
  const glowOpacity = useTransform(scrollY, [250, 700], [0, 1]);
  // At rest the planet runs to the bottom edge, so the glass pill has its lights to blur; the fade into black comes
  // in as the page starts to move.
  const bottomFade = useTransform(scrollY, [0, 240], [0, 1]);

  if (reduced) return <StaticHero />;

  return (
    <section ref={trackRef} className="relative bg-hero h-[1500px] lg:h-[1880px]" aria-label="Introduction">
      <DarkTop />
      <div ref={stageRef} className="sticky top-0 h-dvh overflow-hidden">
        <motion.div style={{ filter: earthFilter }} className="absolute inset-0 will-change-[filter]">
          <EarthScene active={inView} className="absolute inset-0" />
        </motion.div>
        {/* The footage's warm bokeh for scene 2, over the blurred Earth. */}
        <motion.div
          aria-hidden
          style={{ opacity: glowOpacity }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_52%_46%_at_50%_58%,rgba(255,150,80,0.55),rgba(255,110,60,0.22)_45%,rgba(0,0,0,0)_75%)]"
        />
        {/* The stage fades into black at the top (under the header) and at the bottom (into the sheet). */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black via-black/70 to-transparent" />
        <motion.div
          aria-hidden
          style={{ opacity: bottomFade }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[200px] bg-[linear-gradient(to_top,#000,rgba(0,0,0,0.9)_15%,rgba(0,0,0,0.7)_30%,rgba(0,0,0,0.45)_50%,rgba(0,0,0,0.2)_72%,rgba(0,0,0,0))]"
        />

        {/* Scene 1 */}
        <motion.div style={{ y: copyY, opacity: copyOpacity }} className="absolute inset-x-0 top-[112px] lg:top-[144px]">
          <HeroCopy />
        </motion.div>
        <motion.div style={{ y: copyY, opacity: pillOpacity }} className="absolute inset-x-4 bottom-10 flex justify-center lg:inset-x-0">
          <FloatingPill title={hero.story.title} sub={hero.story.sub} href={hero.story.href} avatar={hero.avatar} className="w-full sm:w-[320px]" />
        </motion.div>

        {/* Scene 2 */}
        <motion.div style={{ y: titleY, top: TITLE_START, opacity: titleOpacity }} className="absolute inset-x-0">
          <ShowcaseTitle />
        </motion.div>
        <motion.div
          style={{ y: frameY, top: `calc(100% + ${FRAME_START_GAP}px)` }}
          className="absolute left-1/2 w-[calc(100vw-32px)] -translate-x-1/2 lg:w-[min(1117px,calc(100vw-80px))]"
        >
          <GlassFrame />
        </motion.div>
      </div>
    </section>
  );
}

/** The two scenes stacked, no parallax, no rotation (prefers-reduced-motion). */
function StaticHero() {
  return (
    <section className="relative bg-hero" aria-label="Introduction">
      <DarkTop />
      <div className="relative min-h-dvh overflow-hidden">
        <EarthScene active={false} className="absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[260px] bg-gradient-to-t from-black to-transparent" />
        <div className="relative pt-[112px] pb-40 lg:pt-[144px]">
          <HeroCopy />
        </div>
        <div className="relative flex justify-center px-4 pb-16">
          <FloatingPill title={hero.story.title} sub={hero.story.sub} href={hero.story.href} avatar={hero.avatar} className="w-full sm:w-[320px]" />
        </div>
      </div>
      <div className="page-gutter flex flex-col items-center pt-16 pb-24">
        <ShowcaseTitle />
        <GlassFrame className="mt-10 w-full max-w-[1117px]" />
      </div>
    </section>
  );
}
