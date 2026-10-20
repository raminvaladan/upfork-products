"use client";

import { Play } from "lucide-react";
import { motion, useSpring } from "motion/react";
import * as React from "react";
import { CountBadge } from "./badge";
import { useVelvet } from "./context";
import { edgeAnchor, Floating, sidePlacement } from "./popover";
import type { VelvetItem } from "./types";

/** The collapsed rail's labels: a glass pill past the edge with the badge and the shortcut. Purely visual. */
export function RailTooltip({
  open,
  item,
  getRow,
}: {
  open: boolean;
  item: VelvetItem | undefined;
  getRow: (id: string) => HTMLElement | undefined;
}) {
  const { edge, getShell } = useVelvet();
  const id = item?.id;
  const anchor = React.useMemo(() => (id ? edgeAnchor(getShell, () => getRow(id), edge) : null), [id, getShell, getRow, edge]);
  const count = typeof item?.badge === "number" ? item.badge : 0;
  return (
    <Floating open={open} anchor={anchor} placement={sidePlacement(edge)} offset={12} className="vs-tip" wrapperProps={{ "aria-hidden": "true" }}>
      {item ? (
        <>
          <span className="vs-tip__label">{item.label}</span>
          {count > 0 ? <CountBadge value={count} size="sm" /> : null}
          {item.fresh ? <span className="vs-fresh vs-fresh--sm">{item.fresh === true ? "NEW" : `${item.fresh} NEW`}</span> : null}
          {item.shortcut ? <kbd className="vs-kbd">{item.shortcut}</kbd> : null}
        </>
      ) : null}
    </Floating>
  );
}

function FadeImage({ src, className, alt = "" }: { src: string; className?: string; alt?: string }) {
  const [loaded, setLoaded] = React.useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      data-loaded={loaded ? "" : undefined}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true);
      }}
    />
  );
}

/** Preview flyouts: what a row leads to, on pointer rest. Never the only way to reach anything (aria-hidden). */
export function Flyout({
  open,
  item,
  getRow,
  onPointerEnter,
  onPointerLeave,
}: {
  open: boolean;
  item: VelvetItem | undefined;
  getRow: (id: string) => HTMLElement | undefined;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  const { edge, labels, getShell } = useVelvet();
  const id = item?.id;
  const anchor = React.useMemo(() => (id ? edgeAnchor(getShell, () => getRow(id), edge) : null), [id, getShell, getRow, edge]);
  const rx = useSpring(0, { stiffness: 260, damping: 26 });
  const ry = useSpring(0, { stiffness: 260, damping: 26 });
  const preview = item?.preview;

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * 2.4);
    rx.set(-py * 2.4);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    onPointerLeave();
  };

  return (
    <Floating
      open={open && !!preview}
      anchor={anchor}
      placement={sidePlacement(edge)}
      offset={14}
      className="vs-fly"
      wrapperProps={{
        "aria-hidden": "true",
        onPointerEnter,
        onPointerLeave: onLeave,
        onPointerMove: onMove,
        className: "vs-fly-wrap",
      }}
    >
      {item && preview ? (
        <>
          {preview.kind !== "custom" && preview.title === item.label ? null : <span className="vs-fly__eyebrow">{item.label}</span>}
          {preview.kind === "resume" ? (
            <>
              <motion.div className="vs-fly__media" style={{ rotateX: rx, rotateY: ry, transformPerspective: 600 }}>
                <FadeImage src={preview.image} className="vs-fly__img" />
                <span className="vs-fly__scrim" aria-hidden="true" />
                <span className="vs-fly__progress" aria-hidden="true">
                  <span style={{ width: `${Math.round(Math.min(1, Math.max(0, preview.progress)) * 100)}%` }} />
                </span>
              </motion.div>
              <div className="vs-fly__body">
                <span className="vs-fly__title">{preview.title}</span>
                <span className="vs-fly__meta">{preview.meta}</span>
              </div>
              <a className="vs-fly__cta" href={preview.href ?? "#"} tabIndex={-1} onClick={(e) => !preview.href && e.preventDefault()}>
                <Play className="vs-fly__cta-glyph" strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
                {labels.resume}
              </a>
            </>
          ) : preview.kind === "stack" ? (
            <>
              <div className="vs-fly__stack">
                {preview.images.slice(0, 3).map((src, i) => (
                  <motion.span
                    key={src}
                    className="vs-fly__poster"
                    initial={{ rotate: 0, x: 0, opacity: 0 }}
                    animate={{ rotate: (i - 1) * 7, x: (i - 1) * 50, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.04 * i }}
                    style={{ zIndex: i === 1 ? 2 : 1 }}
                  >
                    <FadeImage src={src} className="vs-fly__img" />
                  </motion.span>
                ))}
              </div>
              <div className="vs-fly__body">
                <span className="vs-fly__title">{preview.title}</span>
                <span className="vs-fly__meta">{preview.meta}</span>
              </div>
            </>
          ) : (
            preview.render()
          )}
        </>
      ) : null}
    </Floating>
  );
}
