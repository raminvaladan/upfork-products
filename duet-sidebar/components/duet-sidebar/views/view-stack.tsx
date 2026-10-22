"use client";

import { motion } from "motion/react";
import * as React from "react";
import { useDuet } from "../context";
import { useIsoLayoutEffect, useNode } from "../hooks/use-controllable";
import { useScrollFade } from "../hooks/use-scroll-fade";
import { pageVariants, PUSH } from "../springs";

const HelpView = React.lazy(() => import("./help-view"));

/**
 * A view pushed inside the panel (iOS-style): the menu slides 24 px away and fades, the view slides in from 24 px
 * on the other side. The panel keeps its height; the breadcrumb, Esc or a swipe toward the reading end goes back.
 */
export function ViewPage() {
  const ctx = useDuet();
  // Kept from mount: while the page slides out after "back", the context's view is already gone.
  const [id] = React.useState(() => ctx.view!.id);
  const info = ctx.viewInfo(id);
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  const [scrollEl, setScrollEl] = useNode<HTMLDivElement>();
  const swipe = React.useRef<{ x: number; y: number; id: number } | null>(null);
  useScrollFade(scrollEl);

  useIsoLayoutEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (ctx.dom.takeFocus((v) => v === "view")) headingRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const kind = info?.item.view;
  let content: React.ReactNode;
  if (kind === "settings") content = ctx.settings ?? <p className="duet-empty">{ctx.labels.noSettings}</p>;
  else if (kind === "help")
    content = (
      <React.Suspense fallback={null}>
        <HelpView />
      </React.Suspense>
    );
  else if (kind && typeof kind === "object") content = kind.render();

  const sign = ctx.edge === "left" ? 1 : -1;
  const back = ctx.dir === "rtl" ? -1 : 1;

  return (
    <motion.div
      className="duet-page"
      custom={1}
      variants={pageVariants(sign, ctx.reduced)}
      initial="enter"
      animate="center"
      exit="exit"
      transition={PUSH}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }}
      onPointerUp={(e) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s || s.id !== e.pointerId) return;
        const dx = (e.clientX - s.x) * back;
        if (dx > 60 && Math.abs(e.clientY - s.y) < 40) ctx.popView();
      }}
      onPointerCancel={() => (swipe.current = null)}
    >
      <div ref={setScrollEl} className="duet-scroll" role="group" aria-labelledby={`${ctx.ids.base}-view-title`}>
        <h3 ref={headingRef} id={`${ctx.ids.base}-view-title`} className="duet-sr" tabIndex={-1}>
          {info?.title}
        </h3>
        {content}
      </div>
    </motion.div>
  );
}
