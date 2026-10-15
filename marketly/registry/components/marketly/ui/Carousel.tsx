"use client";

import { useCallback, useSyncExternalStore } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "@/lib/utils";
import { CarouselArrow } from "./CarouselArrow";

type Props = {
  children: React.ReactNode;
  /** Gap between slides, in px (matches the design: 32 for cards, 48 for ideas). */
  gap?: number;
  className?: string;
  label?: string;
  /** Vertical offset of the arrows from the top, so they center on the cards rather than on captions below them. */
  arrowTop?: string;
};

/**
 * A horizontal card carousel on embla: drag-free on touch, one slide per step, round arrows that overlap the first and
 * last card and disappear at the edges, ←/→ when focused. On phones the slides bleed to the viewport edge.
 */
export function Carousel({ children, gap = 32, className, label = "Carousel", arrowTop }: Props) {
  const [emblaRef, embla] = useEmblaCarousel({ align: "start", slidesToScroll: 1, dragFree: true, containScroll: "trimSnaps" });

  // Which arrows apply, read straight from embla whenever it reports a change.
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!embla) return () => {};
      embla.on("select", listener).on("reInit", listener).on("resize", listener).on("init", listener);
      return () => {
        embla.off("select", listener).off("reInit", listener).off("resize", listener).off("init", listener);
      };
    },
    [embla],
  );
  const edges = useSyncExternalStore(
    subscribe,
    () => (embla ? `${embla.canScrollPrev()}:${embla.canScrollNext()}` : "false:false"),
    () => "false:false",
  );
  const [canPrev, canNext] = edges.split(":").map((v) => v === "true");

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") { e.preventDefault(); embla?.scrollNext(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); embla?.scrollPrev(); }
  }

  return (
    <div className={cn("relative", className)} aria-roledescription="carousel" aria-label={label}>
      <div
        ref={emblaRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="-mx-gutter-m overflow-hidden px-gutter-m outline-none focus-visible:rounded-chip focus-visible:outline-2 focus-visible:outline-link lg:mx-0 lg:px-0"
      >
        <div className="flex touch-pan-y" style={{ gap }}>
          {children}
        </div>
      </div>
      <CarouselArrow direction="prev" onClick={() => embla?.scrollPrev()} disabled={!canPrev} className={arrowTop ? "translate-y-0" : undefined} />
      <CarouselArrow direction="next" onClick={() => embla?.scrollNext()} disabled={!canNext} className={arrowTop ? "translate-y-0" : undefined} />
    </div>
  );
}

/**
 * One slide: a fixed width on desktop, 1.15 cards per screen on phones (the next one peeks). Pass `basis` instead of
 * `width` for slides that share the row evenly (the classes that set `flex-basis` at each breakpoint).
 */
export function Slide({ children, width, basis, className }: { children: React.ReactNode; width?: number; basis?: string; className?: string }) {
  return (
    <div
      className={cn("min-w-0 shrink-0 grow-0", basis ?? "basis-[86%] sm:basis-[var(--slide)]", className)}
      style={width ? ({ "--slide": `${width}px` } as React.CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
