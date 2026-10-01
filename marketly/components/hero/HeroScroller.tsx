"use client";

import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { hero } from "@/data/copy";
import { useElementSize, useInView, useMediaQuery, usePrefersReducedMotion } from "@/lib/hooks";
import { EarthSceneLazy as EarthScene } from "./EarthSceneLazy";
import { FloatingPill } from "./FloatingPill";
import { HeroCopy } from "./HeroCopy";
import { GlassFrame, SuperchartsTitle } from "./SuperchartsScene";

/* Where things come to rest, in px from the top of the stage (the viewport minus the 64px header). */
const TITLE_START = -232; // viewport -168
const TITLE_END = 56; // viewport 120
const FRAME_END_DESKTOP = 232; // viewport 296
const FRAME_END_MOBILE = 172;
const FRAME_START_GAP = 32; // the frame starts just below the fold

/**
 * The pinned "scrollytelling" hero: a black track (1,880px on desktop) with a sticky stage. Scene 1 (headline, CTA,
 * the story pill) parallaxes away; scene 2 (the Supercharts title and the glass video frame) comes in from above
 * and below and pins; the Earth stays put the whole time, then the stage scrolls off with the page. With reduced
 * motion both scenes are laid out statically.
 */
export function HeroScroller() {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const inView = useInView(trackRef, 0, "200px");
  const { height: stageHeight } = useElementSize(stageRef);
  const stageH = stageHeight || 836;

  const { scrollY } = useScroll();
  const copyY = useTransform(scrollY, (v) => -v * 0.82);
  const copyOpacity = useTransform(scrollY, [140, 300], [1, 0]);
  const pillOpacity = useTransform(scrollY, [60, 240], [1, 0]);
  const titleY = useTransform(scrollY, [250, 650], [0, TITLE_END - TITLE_START]);
  const frameEnd = isDesktop ? FRAME_END_DESKTOP : FRAME_END_MOBILE;
  const frameY = useTransform(scrollY, [0, 900], [0, -(stageH + FRAME_START_GAP - frameEnd)]);

  // The page behind the hero is black until the white sheet, including the overscroll area.
  useEffect(() => {
    document.documentElement.setAttribute("data-landing", "");
    return () => document.documentElement.removeAttribute("data-landing");
  }, []);

  if (reduced) return <StaticHero />;

  return (
    <section ref={trackRef} className="relative bg-hero h-[1500px] lg:h-[1880px]" aria-label="Introduction">
      <div ref={stageRef} className="sticky top-16 h-[calc(100vh-64px)] overflow-hidden">
        <EarthScene active={inView} className="absolute inset-0" />

        {/* Scene 1 */}
        <motion.div style={{ y: copyY, opacity: copyOpacity }} className="absolute inset-x-0 top-20">
          <HeroCopy />
        </motion.div>
        <motion.div style={{ y: copyY, opacity: pillOpacity }} className="absolute inset-x-4 bottom-10 flex justify-center lg:inset-x-0 lg:top-[723px] lg:bottom-auto">
          <FloatingPill title={hero.story.title} sub={hero.story.sub} href={hero.story.href} avatar={hero.avatar} className="w-full sm:w-[320px]" />
        </motion.div>

        {/* Scene 2 */}
        <motion.div style={{ y: titleY, top: TITLE_START }} className="absolute inset-x-0">
          <SuperchartsTitle />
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
      <div className="relative min-h-[calc(100vh-64px)] overflow-hidden">
        <EarthScene active={false} className="absolute inset-0" />
        <div className="relative pt-20 pb-40">
          <HeroCopy />
        </div>
        <div className="relative flex justify-center px-4 pb-16">
          <FloatingPill title={hero.story.title} sub={hero.story.sub} href={hero.story.href} avatar={hero.avatar} className="w-full sm:w-[320px]" />
        </div>
      </div>
      <div className="page-gutter flex flex-col items-center pt-16 pb-24">
        <SuperchartsTitle />
        <GlassFrame className="mt-10 w-full max-w-[1117px]" />
      </div>
    </section>
  );
}
