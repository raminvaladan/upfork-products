"use client";

import { animate, motion, useTransform, type MotionValue } from "motion/react";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { CarouselEngine, EngineValues } from "./engine/useCarouselEngine";
import { arc, cssTransformFor, reveal, transformFor, type Geometry } from "./engine/pose";
import { useInViewPlayback } from "./hooks/useInViewPlayback";
import type { CarouselSlide, ImageSlide, RenderImage, StatSlide, VideoSlide } from "./types";
import { clamp, slotPosition } from "./engine/loop";

/** What screen readers and the live region call a slide. */
export function slideLabel(s: CarouselSlide): string {
  switch (s.kind) {
    case "image":
    case "video":
      return s.title ?? s.alt;
    case "statement":
      return s.word;
    case "text":
      return s.title;
    case "stat":
      return `${s.value} ${s.label}`;
    default:
      return s.label ?? "Slide";
  }
}

/** Whether a colour (hex) is light enough that dark ink and a dark hairline belong on it. */
export function isLight(color: string): boolean {
  const hex = color.trim().replace("#", "");
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) return false;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.36;
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 11 11 5M6 5h5v5" />
  </svg>
);

/** The motion values a card face reads: its distance from the anchor and the stage's geometry. */
export type FaceMotion = { d: MotionValue<number>; geometry: MotionValue<Geometry> };

function useParallax(m: FaceMotion | undefined, percent: boolean) {
  return useTransform(() => {
    if (!m) return percent ? "0%" : "0px";
    const g = m.geometry.get();
    const d = m.d.get();
    const p = g.measured ? g.parallax : 0.5;
    return percent ? `${clamp(-d * 6 * p, -6.8, 6.8).toFixed(3)}%` : `${(-d * 20 * p).toFixed(2)}px`;
  });
}

/** Shows the picture (fading it in unless it was drawn at once) and retires the blurred plate behind it. */
function loaded(el: HTMLElement) {
  el.setAttribute("data-loaded", "");
  el.setAttribute("data-done", "");
}

function Picture({ slide, priority, sizes, renderImage }: { slide: ImageSlide; priority: boolean; sizes: string; renderImage?: RenderImage }) {
  if (renderImage) return <>{renderImage({ slide, className: "dc-img", sizes, priority })}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- plain <img> so the component runs anywhere; pass renderImage for next/image
    <img
      className="dc-img"
      src={slide.src}
      srcSet={slide.srcSet}
      sizes={slide.srcSet ? sizes : undefined}
      alt={slide.alt}
      width={slide.width}
      height={slide.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding={priority ? "sync" : "async"}
      draggable={false}
      // First-screen pictures are drawn as soon as they arrive (no fade that would wait for hydration).
      data-loaded={priority ? "" : undefined}
      ref={(el) => {
        if (el?.complete && el.naturalWidth) loaded(el);
      }}
      onLoad={(e) => loaded(e.currentTarget)}
      // A picture that fails leaves its blurred plate, never the browser's broken-image alt text.
      onError={(e) => e.currentTarget.setAttribute("data-error", "")}
    />
  );
}

function Plate({ blur }: { blur?: string }) {
  return <div className="dc-plate" style={blur ? { backgroundImage: `url("${blur}")` } : undefined} aria-hidden />;
}

/** Tag, title and caption over a scrim: on the active card only, rising into place as the card arrives. */
function Caption({ slide, m }: { slide: ImageSlide | VideoSlide; m?: FaceMotion }) {
  const shown = useTransform(() => (m ? reveal(m.d.get()) : 1));
  const rise = useTransform(() => (m ? (1 - reveal(m.d.get())) * 8 : 0));
  if (!slide.title && !slide.caption && !slide.tag) return null;
  return (
    <>
      <motion.div className="dc-scrim dc-reveal" style={{ opacity: shown }} aria-hidden />
      {slide.tag && (
        <motion.span className="dc-tag dc-reveal" style={{ opacity: shown, y: rise }}>
          {slide.tag}
        </motion.span>
      )}
      {(slide.title || slide.caption) && (
        <motion.div className="dc-caption dc-reveal" style={{ opacity: shown, y: rise }}>
          <div>
            {slide.title && <p className="dc-title">{slide.title}</p>}
            {slide.caption && <p className="dc-sub">{slide.caption}</p>}
          </div>
          {slide.href && (
            <span className="dc-chip" aria-hidden>
              <Arrow />
            </span>
          )}
        </motion.div>
      )}
    </>
  );
}

function ImageFace({ slide, m, priority, sizes, renderImage, panel }: FaceProps & { slide: ImageSlide }) {
  const x = useParallax(m, true);
  return (
    <>
      <div className="dc-media">
        <motion.div className="dc-parallax" style={{ x }}>
          <Plate blur={slide.blurDataURL} />
          <Picture slide={slide} priority={priority} sizes={sizes} renderImage={renderImage} />
        </motion.div>
      </div>
      {!panel && <Caption slide={slide} m={m} />}
    </>
  );
}

const SoundOn = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2.5 6v4h2.5l3.5 3V3L5 6Z" fill="currentColor" stroke="none" />
    <path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.6a6 6 0 0 1 0 8.8" />
  </svg>
);
const SoundOff = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <path d="M2.5 6v4h2.5l3.5 3V3L5 6Z" fill="currentColor" stroke="none" />
    <path d="m11 6 3.5 4M14.5 6 11 10" />
  </svg>
);

function VideoFace({ slide, m, panel, playing }: FaceProps & { slide: VideoSlide }) {
  const x = useParallax(m, true);
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const shown = useTransform(() => (m ? reveal(m.d.get()) : 1));
  // Card copies play while they are the active card and in view; the detail view's copy plays while it is open.
  const p = playing;
  useInViewPlayback(ref, () => (p ? p.isActive() : true), p ? [p.index] : [], p?.inView ?? ALWAYS_IN_VIEW, !!p || !!panel);
  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);
  return (
    <>
      <div className="dc-media">
        <motion.div className="dc-parallax" style={{ x }}>
          <Plate blur={slide.blurDataURL} />
          <video
            ref={ref}
            className="dc-img"
            src={slide.src}
            poster={slide.poster}
            aria-label={slide.alt}
            muted
            playsInline
            loop
            preload="metadata"
            disablePictureInPicture
          />
        </motion.div>
      </div>
      {!panel && <Caption slide={slide} m={m} />}
      {slide.sound !== false && (
        <motion.button
          type="button"
          className="dc-sound"
          data-dc-nodrag=""
          style={{ opacity: shown }}
          aria-pressed={!muted}
          aria-label={muted ? "Turn sound on" : "Mute"}
          tabIndex={panel ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation();
            setMuted((v) => !v);
          }}
        >
          {muted ? <SoundOff /> : <SoundOn />}
        </motion.button>
      )}
    </>
  );
}

const ALWAYS_IN_VIEW = { get: () => 1, on: () => () => {} } as unknown as MotionValue<number>;

/** Big words also slide, a little, against their card. */
function useWordShift(m?: FaceMotion) {
  return useParallax(m, false);
}

function wordSize(word: string) {
  return Math.round(clamp(400 / (Math.max(word.length, 1) * 0.62), 72, 140));
}

function StatementFace({ slide, m }: FaceProps & { slide: Extract<CarouselSlide, { kind: "statement" }> }) {
  const x = useWordShift(m);
  return (
    <div className="dc-statement" data-align={slide.align ?? "bottom"}>
      {slide.subtitle ? <p className="dc-subtitle">{slide.subtitle}</p> : <span />}
      <motion.p className="dc-word" style={{ x, "--dc-word-size": wordSize(slide.word) } as unknown as CSSProperties}>
        {slide.word}
      </motion.p>
      <span className="dc-grain" aria-hidden />
    </div>
  );
}

function TextFace({ slide, m }: FaceProps & { slide: Extract<CarouselSlide, { kind: "text" }> }) {
  const x = useWordShift(m);
  const font = slide.titleFont ?? "serif";
  return (
    <div className="dc-text">
      <motion.p className={`dc-text-title dc-font-${font}`} style={{ x }}>
        {slide.title}
      </motion.p>
      <p className="dc-text-body">{slide.href ? <span className="dc-link">{slide.body}</span> : slide.body}</p>
      <span className="dc-grain" aria-hidden />
    </div>
  );
}

/** "48%" → { head: "", n: 48, tail: "%", decimals: 0 }; anything without a number is left alone. */
export function parseStat(value: string) {
  const match = /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)(.*)$/.exec(value);
  if (!match) return null;
  const [, head, num, tail] = match;
  const decimals = num.includes(".") ? num.split(".")[1].length : 0;
  return { head, n: Number(num.replace(/,/g, "")), tail, decimals, grouped: num.includes(",") };
}

function StatFace({ slide, m, reduced }: FaceProps & { slide: StatSlide }) {
  const valueRef = useRef<HTMLParagraphElement>(null);
  const x = useWordShift(m);
  useEffect(() => {
    const el = valueRef.current;
    const stat = parseStat(slide.value);
    if (!m || !el || !stat || reduced) return;
    const fmt = (v: number) =>
      stat.head +
      v.toLocaleString("en-US", { minimumFractionDigits: stat.decimals, maximumFractionDigits: stat.decimals, useGrouping: stat.grouped }) +
      stat.tail;
    // Counts up from zero once, the first time the card arrives. Until then it shows the real figure, so a
    // neighbour never reads "0%".
    let done = false;
    let run: ReturnType<typeof animate> | null = null;
    const check = (d: number) => {
      if (done || Math.abs(d) >= 0.5 || !m.geometry.get().measured) return;
      done = true;
      run = animate(0, stat.n, { duration: 0.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = fmt(v)) });
    };
    check(m.d.get());
    const off = m.d.on("change", check);
    return () => {
      off();
      run?.stop();
      el.textContent = slide.value;
    };
  }, [m, slide.value, reduced]);
  const sign = slide.delta?.trim().startsWith("-") || slide.delta?.trim().startsWith("−") ? "-" : "+";
  return (
    <div className="dc-stat">
      <div className="dc-stat-head">
        <p className="dc-stat-label">{slide.label}</p>
        {slide.delta && (
          <span className="dc-delta" data-sign={sign}>
            {slide.delta}
          </span>
        )}
      </div>
      <motion.p ref={valueRef} className="dc-stat-value" style={{ x }}>
        {slide.value}
      </motion.p>
      <span className="dc-grain" aria-hidden />
    </div>
  );
}

type FaceProps = {
  m?: FaceMotion;
  priority: boolean;
  sizes: string;
  renderImage?: RenderImage;
  panel?: boolean;
  reduced?: boolean;
  playing?: { isActive: () => boolean; index: MotionValue<number>; inView: MotionValue<number> };
};

/** A slide's face: the same component draws the card and the detail view's large copy of it. */
export function SlideFace({ slide, ...p }: FaceProps & { slide: CarouselSlide }) {
  const tone = "bg" in slide ? (isLight(slide.bg) ? "light" : "dark") : "dark";
  const style = "bg" in slide ? ({ "--dc-card-bg": slide.bg, "--dc-card-fg": slide.fg } as CSSProperties) : undefined;
  let body: ReactNode;
  switch (slide.kind) {
    case "image":
      body = <ImageFace slide={slide} {...p} />;
      break;
    case "video":
      body = <VideoFace slide={slide} {...p} />;
      break;
    case "statement":
      body = <StatementFace slide={slide} {...p} />;
      break;
    case "text":
      body = <TextFace slide={slide} {...p} />;
      break;
    case "stat":
      body = <StatFace slide={slide} {...p} />;
      break;
    default:
      body = slide.render();
  }
  return (
    <div className="dc-face" data-kind={slide.kind} data-tone={tone} style={style}>
      {body}
      {p.m && <Dim m={p.m} />}
      <span className="dc-edge" data-tone={tone} aria-hidden />
    </div>
  );
}

function Dim({ m }: { m: FaceMotion }) {
  const opacity = useTransform(() => {
    const g = m.geometry.get();
    return arc(m.d.get(), g.measured ? g.depth : 0.55).dim;
  });
  return <motion.div className="dc-dim" style={{ opacity }} aria-hidden />;
}

export type CarouselSlideCardProps = {
  slide: CarouselSlide;
  /** Position of this card in the DOM (0 … count × copies − 1). */
  slot: number;
  count: number;
  /** Cards from the anchor before anything is measured: what the server renders. */
  k0: number;
  values: EngineValues;
  lean: MotionValue<number>;
  engine: CarouselEngine;
  sizes: string;
  reduced: boolean;
  /** Load the nearest pictures eagerly with a high fetch priority (the carousel is on the first screen). */
  priority: boolean;
  renderImage?: RenderImage;
};

/** One card on the arc: every transform, shadow, dim and reveal is derived from the track's offset. */
export const CarouselSlideCard = memo(function CarouselSlideCard({
  slide,
  slot,
  count,
  k0,
  values,
  lean,
  engine,
  sizes,
  reduced,
  priority,
  renderImage,
}: CarouselSlideCardProps) {
  const { offset, geometry } = values;
  // Computed motion values subscribe to the values they read on their first run, so each reads all of its inputs
  // before any early return (the first run happens before the stage is measured).
  const d = useTransform(() => {
    const g = geometry.get();
    const at = offset.get();
    if (!g.measured) return k0;
    return slotPosition(slot * g.step, at, g.loopLength || undefined) / g.step;
  });
  const transform = useTransform(() => {
    const g = geometry.get();
    const dd = d.get();
    const v = lean.get();
    if (!g.measured) return cssTransformFor(k0);
    return transformFor(dd * g.step + g.shift, dd, g.depth, v, g.tilt);
  });
  const visibility = useTransform(() => {
    const g = geometry.get();
    const dd = d.get();
    if (!g.measured) return Math.abs(k0) <= 3 ? "visible" : "hidden";
    const left = g.stage / 2 + dd * g.step + g.shift - g.card / 2;
    return left < g.stage + g.card * 0.5 && left + g.card > -g.card * 0.5 ? "visible" : "hidden";
  });
  const near = useTransform(() => 1 - Math.min(Math.abs(d.get()), 1));
  const m = useMemo(() => ({ d, geometry }), [d, geometry]);
  const index = slot % count;
  return (
    <motion.div
      className="dc-card"
      data-dc-slot={slot}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}: ${slideLabel(slide)}`}
      tabIndex={-1}
      style={{ transform, visibility }}
    >
      <div className="dc-shadow" aria-hidden />
      <motion.div className="dc-shadow dc-shadow-near" style={{ opacity: near }} aria-hidden />
      <SlideFace
        slide={slide}
        m={m}
        priority={priority && Math.abs(k0) <= 1}
        sizes={sizes}
        reduced={reduced}
        renderImage={renderImage}
        playing={{ isActive: () => engine.activeSlot() === slot, index: values.index, inView: values.inView }}
      />
    </motion.div>
  );
});
