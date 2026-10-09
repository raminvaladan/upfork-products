"use client";

import { motion } from "motion/react";
import { useEffect, useRef, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import type { Rig } from "./rig";
import type { PerspectiveCardItem, Placement, RenderImageProps } from "./types";

export type CardHandlers = {
  enter: (id: string, e: React.PointerEvent) => void;
  leave: (id: string, e: React.PointerEvent) => void;
  down: (id: string, e: React.PointerEvent) => void;
  up: (id: string) => void;
  focus: (id: string, el: HTMLElement) => void;
  blur: (id: string) => void;
  /** Opens the lightbox (or calls onCardClick); prevents the event's default when it does. */
  open: (index: number, el: HTMLElement, e: React.MouseEvent) => void;
};

export type PerspectiveCardProps = {
  item: PerspectiveCardItem;
  placement: Placement;
  rig: Rig;
  handlers: CardHandlers;
  /** "high": eager + fetchpriority high; "lazy": loading=lazy. */
  priority: "high" | "auto" | "lazy";
  /** The card is in the lightbox: its place stays, it isn't drawn. */
  hidden?: boolean;
  /** A link (lightbox off and the item has an href) or a button. */
  as?: "button" | "a";
  /** "zoom-in" when the lightbox opens on click. */
  zoom?: boolean;
  renderImage?: (props: RenderImageProps) => ReactNode;
  registerButton?: (id: string, el: HTMLElement | null) => void;
};

/** Marks the face loaded so the photo fades and settles in over its placeholder. */
function markLoaded(e: SyntheticEvent<HTMLElement>) {
  e.currentTarget.dataset.loaded = "true";
}

export function CardImage({
  item,
  sizes,
  priority,
  renderImage,
  className = "pc-img",
}: {
  item: PerspectiveCardItem;
  sizes: string;
  priority: "high" | "auto" | "lazy";
  renderImage?: (props: RenderImageProps) => ReactNode;
  className?: string;
}) {
  if (renderImage) return <>{renderImage({ item, className, sizes, priority: priority === "high" })}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- plain <img> so the component runs in any React app.
    <img
      className={className}
      src={item.src}
      srcSet={item.srcSet}
      sizes={item.srcSet ? sizes : undefined}
      alt=""
      width={item.width}
      height={item.height}
      loading={priority === "lazy" ? "lazy" : "eager"}
      fetchPriority={priority === "high" ? "high" : undefined}
      decoding="async"
      draggable={false}
    />
  );
}

/**
 * One card: a 3D-transformed button (shadows, photo, edge light, glare) plus its caption, which lives in a flat
 * sibling layer so the text is never rasterised in 3D. All motion comes from the rig; this component renders once
 * per layout, not per frame.
 */
export function PerspectiveCard({
  item,
  placement: p,
  rig,
  handlers: h,
  priority,
  hidden,
  as = "button",
  zoom = true,
  renderImage,
  registerButton,
}: PerspectiveCardProps) {
  const face = useRef<HTMLSpanElement>(null);
  const titleId = `pc-t-${item.id}`;
  const altId = `pc-a-${item.id}`;
  const sizes = `${Math.ceil(p.w * p.scale * 1.12)}px`;
  const glare = Math.round(Math.max(p.w, p.h) * 1.6);

  useEffect(() => {
    // A cached photo can finish before React attaches onLoad.
    const img = face.current?.querySelector("img");
    if (img?.complete && img.naturalWidth && face.current) face.current.dataset.loaded = "true";
  }, []);

  const style = {
    width: p.w,
    height: p.h,
    transform: rig.transform,
    opacity: rig.alpha,
    zIndex: rig.zIndex,
    "--pc-blur": `${p.blur.toFixed(2)}px`,
    "--pc-sh-y": `${(14 - p.z * 4).toFixed(1)}px`,
    "--pc-sh-b": `${(32 - p.z * 10).toFixed(1)}px`,
    "--pc-sh-a": (0.22 + p.z * 0.04).toFixed(3),
    cursor: zoom ? "zoom-in" : "pointer",
  } as unknown as CSSProperties;

  const common = {
    "data-pc-card": item.id,
    "data-pc-hidden": hidden || undefined,
    "aria-labelledby": titleId,
    "aria-describedby": altId,
    className: "pc-card",
    ref: (el: HTMLElement | null) => registerButton?.(item.id, el),
    onPointerEnter: (e: React.PointerEvent) => h.enter(item.id, e),
    onPointerLeave: (e: React.PointerEvent) => h.leave(item.id, e),
    onPointerDown: (e: React.PointerEvent) => h.down(item.id, e),
    onPointerUp: () => h.up(item.id),
    onPointerCancel: () => h.up(item.id),
    onFocus: (e: React.FocusEvent<HTMLElement>) => h.focus(item.id, e.currentTarget),
    onBlur: () => h.blur(item.id),
    onClick: (e: React.MouseEvent<HTMLElement>) => h.open(p.index, e.currentTarget, e),
    style,
  };

  const body = (
    <>
      <motion.span className="pc-shadow pc-shadow-rest" style={{ opacity: rig.restAlpha }} aria-hidden="true" />
      <motion.span className="pc-shadow pc-shadow-lift" style={{ opacity: rig.lift }} aria-hidden="true" />
      <span ref={face} className="pc-face" data-pc-face="" onLoadCapture={markLoaded}>
        <span
          className="pc-ph"
          aria-hidden="true"
          style={item.blurDataURL ? { backgroundImage: `url("${item.blurDataURL}")` } : undefined}
        />
        <span className={p.blur > 0 ? "pc-media pc-media-soft" : "pc-media"}>
          <CardImage item={item} sizes={sizes} priority={priority} renderImage={renderImage} />
        </span>
        {p.blur > 0 && (
          // The far cards sit out of focus; hovering one brings a sharp copy up over it (opacity, never filter).
          <motion.span className="pc-media pc-media-sharp" style={{ opacity: rig.lift }} aria-hidden="true">
            <CardImage item={item} sizes={sizes} priority="lazy" renderImage={renderImage} />
          </motion.span>
        )}
        <span className="pc-edge" aria-hidden="true" />
        <motion.span className="pc-glare" style={{ width: glare, height: glare, transform: rig.glare, opacity: rig.lift }} aria-hidden="true" />
      </span>
    </>
  );

  return (
    <>
      {as === "a" ? (
        <motion.a {...common} href={item.href}>
          {body}
        </motion.a>
      ) : (
        <motion.button {...common} type="button">
          {body}
        </motion.button>
      )}
      <motion.div
        className="pc-caption"
        data-pc-hidden={hidden || undefined}
        style={{ transform: rig.caption, opacity: rig.captionAlpha, zIndex: rig.zIndex }}
      >
        <div className="pc-caption-tilt" style={{ transform: `rotate(${(p.rotZ * 0.5).toFixed(2)}deg)` }}>
          <motion.span id={titleId} className="pc-cap-rest" style={{ opacity: rig.restAlpha }}>
            {item.title}
          </motion.span>
        </div>
        <motion.span className="pc-cap-lift" style={{ opacity: rig.lift }} aria-hidden="true">
          <span className="pc-cap-title">
            {item.title}
            <motion.svg className="pc-cap-arrow" style={{ transform: rig.arrow }} viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
              <path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </motion.svg>
          </span>
          {item.description && <span className="pc-cap-desc">{item.description}</span>}
        </motion.span>
        <span id={altId} className="pc-sr">
          {item.alt}
        </span>
      </motion.div>
    </>
  );
}
