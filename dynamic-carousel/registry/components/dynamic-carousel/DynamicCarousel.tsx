"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { CarouselDetail } from "./CarouselDetail";
import { CarouselProgress } from "./CarouselProgress";
import { CarouselSlideCard, slideLabel } from "./CarouselSlideCard";
import { DragCursor } from "./DragCursor";
import { mod } from "./engine/loop";
import { useCarouselEngine, useIsoLayoutEffect } from "./engine/useCarouselEngine";
import { useFinePointer, useReducedMotion } from "./hooks/useReducedMotion";
import type { AutoplayOptions, CarouselSlide, DynamicCarouselHandle, DynamicCarouselProps } from "./types";
import "./styles.css";

const DEFAULT_AUTOPLAY: AutoplayOptions = { interval: 4500, pauseOnHover: true };
/** How far the carousel sinks behind an open detail view. */
const DIP = 0.96;

function hrefOf(s: CarouselSlide) {
  return "href" in s ? s.href : undefined;
}

/**
 * An editorial carousel on a shallow 3D arc, driven by its own physics: drag 1:1, flick with weight, land on a
 * card, loop without a seam. See README.md for the props, the imperative handle and the feel guide.
 */
export const DynamicCarousel = forwardRef<DynamicCarouselHandle, DynamicCarouselProps>(function DynamicCarousel(
  {
    slides,
    aspect = 8 / 11,
    cardWidth = 400,
    gap = 24,
    loop = true,
    autoplay = DEFAULT_AUTOPLAY,
    depth = 0.55,
    tilt = 0.6,
    parallax = 0.5,
    align = "center",
    showProgress = true,
    showArrows = true,
    cursor = "drag-pill",
    expandOnClick = true,
    wheel = "hijack",
    theme = "auto",
    accent,
    className,
    style,
    label = "Carousel",
    initialIndex = 0,
    onChange,
    onSlideClick,
    renderImage,
    priority = true,
  },
  ref,
) {
  const count = slides.length;
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const openRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const dip = useMotionValue(1);

  const canActivate = (i: number) => {
    const s = slides[i];
    return !!s && (!!onSlideClick || (expandOnClick && s.kind !== "custom") || !!hrefOf(s));
  };

  const activate = (i: number) => {
    const s = slides[i];
    if (!s || onSlideClick?.(s, i) === false) return;
    if (expandOnClick && s.kind !== "custom") {
      values.cursorMode.set("hidden");
      openRef.current = i;
      setOpenIndex(i);
    } else {
      const href = hrefOf(s);
      if (href) window.location.assign(href);
    }
  };

  const { engine, values, lean, copies, setCopies } = useCarouselEngine({
    count,
    loop,
    align,
    initialIndex,
    cardWidth,
    gap,
    depth,
    tilt,
    parallax,
    autoplay,
    wheel,
    reduced,
    canActivate,
    labelOf: (i) => slideLabel(slides[i]),
    onIndexChange: (i) => onChange?.(i, slides[i]),
    onActivate: activate,
  });

  useImperativeHandle(
    ref,
    () => ({
      next: engine.nextQuiet,
      prev: () => engine.goToQuiet(mod(engine.getIndex() - 1, count)),
      goTo: engine.goToQuiet,
      pause: engine.pause,
      play: engine.play,
      getIndex: engine.getIndex,
    }),
    [engine, count],
  );

  useEffect(() => {
    const [root, track, sizer] = [rootRef.current, trackRef.current, sizerRef.current];
    if (!root || !track || !sizer) return;
    return engine.attach({ root, track, sizer, live: liveRef.current }, setCopies);
  }, [engine, setCopies]);

  // Anything that changes the stage's geometry re-measures (resizes are the ResizeObserver's job).
  useIsoLayoutEffect(() => {
    engine.measure();
  }, [engine, count, cardWidth, gap, loop, align, depth, tilt, parallax, reduced, aspect]);

  // New cards (more copies round the loop) need their roving tabindex and active flag.
  useIsoLayoutEffect(() => {
    engine.syncCards();
  }, [engine, copies, slides]);

  useEffect(() => {
    engine.setPause("detail", openIndex !== null);
    const root = rootRef.current;
    if (openIndex === null) return;
    root?.setAttribute("data-dc-open", "");
    const run = animate(dip, DIP, reduced ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 28 });
    return () => run.stop();
  }, [engine, openIndex, dip, reduced]);

  const rootStyle = {
    "--dc-card-w-lg": `${cardWidth}px`,
    "--dc-gap-lg": `${gap}px`,
    "--dc-aspect": aspect,
    "--dc-depth": depth,
    ...(accent ? { "--dc-accent": accent } : {}),
    ...style,
  } as CSSProperties;

  const total = count * copies;
  const k0 = (slot: number) => (loop ? mod(slot - initialIndex + Math.floor(count / 2), count) - Math.floor(count / 2) : slot - initialIndex);
  const sizes = `(min-width: 1024px) ${Math.round(cardWidth * 1.16)}px, (min-width: 640px) min(${Math.round(cardWidth * 1.16)}px, 61vw), min(102vw, 418px)`;
  const cursorOn = cursor === "drag-pill" && fine && !reduced;

  /** The active card's face where it would be with the carousel at full size (the morph's start and end). */
  const cardRect = () => {
    const face = trackRef.current?.querySelector<HTMLElement>("[data-dc-slot][data-active] .dc-face");
    const frame = frameRef.current;
    if (!face || !frame) return null;
    const prev = frame.style.transform;
    frame.style.transform = "none";
    const rect = face.getBoundingClientRect();
    frame.style.transform = prev;
    return rect;
  };

  return (
    <div
      ref={rootRef}
      className={className ? `dc-root ${className}` : "dc-root"}
      data-dc-theme={theme}
      data-dc-align={align}
      data-dc-cursor={cursorOn ? "pill" : "native"}
      style={rootStyle}
    >
      <div ref={liveRef} className="dc-sr" aria-live="polite" aria-atomic="true" />
      <motion.div ref={frameRef} className="dc-frame" style={{ scale: dip }}>
        <div className="dc-stage">
          <div
            ref={trackRef}
            className="dc-track"
            role="region"
            aria-roledescription="carousel"
            aria-label={label}
            tabIndex={0}
            onKeyDown={engine.onKeyDown}
            onClickCapture={engine.onClickCapture}
          >
            <div ref={sizerRef} className="dc-sizer" aria-hidden />
            {Array.from({ length: total }, (_, slot) => (
              <CarouselSlideCard
                key={slot}
                slide={slides[slot % count]}
                slot={slot}
                count={count}
                k0={k0(slot)}
                values={values}
                lean={lean}
                engine={engine}
                sizes={sizes}
                reduced={reduced}
                priority={priority}
                renderImage={renderImage}
              />
            ))}
          </div>
        </div>
        {(showProgress || showArrows || autoplay) && (
          <CarouselProgress
            count={count}
            index={values.index}
            progress={values.progress}
            autoplayState={values.autoplayState}
            labelOf={(i) => slideLabel(slides[i])}
            initialIndex={initialIndex}
            showProgress={showProgress}
            showArrows={showArrows}
            autoplay={!!autoplay}
            magnetic={fine && !reduced}
            onSelect={(i) => engine.goTo(i)}
            onPrev={engine.prev}
            onNext={engine.next}
            onToggle={engine.toggle}
          />
        )}
      </motion.div>
      {cursorOn && (
        <DragCursor values={values} varsFrom={rootRef} isEnabled={() => openRef.current === null && values.geometry.get().bp === "lg"} />
      )}
      {openIndex !== null && (
        <CarouselDetail
          slides={slides}
          index={openIndex}
          aspect={aspect}
          accent={accent}
          reduced={reduced}
          renderImage={renderImage}
          cardRect={cardRect}
          varsFrom={() => rootRef.current}
          restoreFocus={() => trackRef.current?.querySelector<HTMLElement>("[data-dc-slot][data-active]")}
          onNavigate={(i) => {
            openRef.current = i;
            setOpenIndex(i);
            engine.goTo(i);
          }}
          onClosing={() => {
            animate(dip, 1, reduced ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 28 });
          }}
          onClosed={() => {
            rootRef.current?.removeAttribute("data-dc-open");
            openRef.current = null;
            setOpenIndex(null);
          }}
        />
      )}
    </div>
  );
});

export default DynamicCarousel;
