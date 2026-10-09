"use client";

import { motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode, type RefObject } from "react";
import type { AutoplayState } from "./engine/useCarouselEngine";
import { useMagnetic } from "./hooks/useMagnetic";

const pad = (n: number) => String(n).padStart(2, "0");

export type CarouselProgressProps = {
  count: number;
  index: MotionValue<number>;
  progress: MotionValue<number>;
  autoplayState: MotionValue<AutoplayState>;
  labelOf: (i: number) => string;
  initialIndex: number;
  showProgress?: boolean;
  showArrows?: boolean;
  /** Shows the play / pause button. */
  autoplay?: boolean;
  /** Magnetic icons (fine pointers only). */
  magnetic?: boolean;
  onSelect: (i: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
};

function Segment({ i, index, progress, autoplayState, label, current, onSelect }: {
  i: number;
  index: MotionValue<number>;
  progress: MotionValue<number>;
  autoplayState: MotionValue<AutoplayState>;
  label: string;
  current: boolean;
  onSelect: (i: number) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  // Reads all three every time: a computed value only follows what its first run read.
  const scaleX = useTransform(() => {
    const [at, state, p] = [index.get(), autoplayState.get(), progress.get()];
    return at === i ? (state === "off" ? 1 : p) : 0;
  });
  useMotionValueEvent(index, "change", (v) => ref.current?.setAttribute("aria-current", String(v === i)));
  return (
    <button
      ref={ref}
      type="button"
      className="dc-seg"
      tabIndex={-1}
      aria-label={`Go to slide ${i + 1}: ${label}`}
      aria-current={current}
      onClick={() => onSelect(i)}
    >
      <span className="dc-seg-track">
        <motion.span className="dc-seg-fill" style={{ scaleX }} />
      </span>
    </button>
  );
}

function MagneticButton({ label, area, enabled, onClick, className = "", children, buttonRef }: {
  label: string;
  area: RefObject<HTMLElement | null>;
  enabled: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const own = useRef<HTMLButtonElement>(null);
  const ref = buttonRef ?? own;
  const { x, y } = useMagnetic(ref, area, { enabled });
  return (
    <button ref={ref} type="button" className={`dc-btn ${className}`} aria-label={label} onClick={onClick}>
      <motion.span style={{ x, y, display: "grid" }}>{children}</motion.span>
    </button>
  );
}

const Chevron = ({ dir }: { dir: 1 | -1 }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {dir === 1 ? <path d="M3 8h10M9 4l4 4-4 4" /> : <path d="M13 8H3M7 4 3 8l4 4" />}
  </svg>
);
const Pause = () => (
  <svg className="dc-ico-pause" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <rect x="4" y="3" width="2.6" height="10" rx="1" />
    <rect x="9.4" y="3" width="2.6" height="10" rx="1" />
  </svg>
);
const Play = () => (
  <svg className="dc-ico-play" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" />
  </svg>
);

/** Index, segmented progress, play / pause and the magnetic arrows. Nothing here re-renders while it plays. */
export function CarouselProgress({
  count,
  index,
  progress,
  autoplayState,
  labelOf,
  initialIndex,
  showProgress = true,
  showArrows = true,
  autoplay = true,
  magnetic = true,
  onSelect,
  onPrev,
  onNext,
  onToggle,
}: CarouselProgressProps) {
  const area = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const current = useTransform(() => pad(index.get() + 1));
  useMotionValueEvent(autoplayState, "change", (s) =>
    toggle.current?.setAttribute("aria-label", s === "stopped" ? "Play slideshow" : "Pause slideshow"),
  );
  return (
    <div className="dc-controls" ref={area}>
      <p className="dc-count" aria-hidden>
        <motion.span className="dc-count-now">{current}</motion.span>
        <span className="dc-count-sep" />
        <span>{pad(count)}</span>
      </p>
      {showProgress ? (
        <div className="dc-segs" role="group" aria-label="Slides">
          {Array.from({ length: count }, (_, i) => (
            <Segment
              key={i}
              i={i}
              index={index}
              progress={progress}
              autoplayState={autoplayState}
              label={labelOf(i)}
              current={i === initialIndex}
              onSelect={onSelect}
            />
          ))}
        </div>
      ) : (
        <span />
      )}
      <div className="dc-buttons">
        {autoplay && (
          <MagneticButton label="Pause slideshow" area={area} enabled={magnetic} onClick={onToggle} buttonRef={toggle}>
            <Pause />
            <Play />
          </MagneticButton>
        )}
        {showArrows && (
          <>
            <MagneticButton label="Previous slide" area={area} enabled={magnetic} onClick={onPrev} className="dc-btn-step">
              <Chevron dir={-1} />
            </MagneticButton>
            <MagneticButton label="Next slide" area={area} enabled={magnetic} onClick={onNext} className="dc-btn-step">
              <Chevron dir={1} />
            </MagneticButton>
          </>
        )}
      </div>
    </div>
  );
}
