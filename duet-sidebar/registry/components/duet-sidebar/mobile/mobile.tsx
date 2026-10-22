"use client";

import { animate, AnimatePresence, motion, useMotionValue, usePresence, useTransform } from "motion/react";
import * as React from "react";
import { BrandMark, CustomMark } from "../brand-mark";
import { useDuet } from "../context";
import { Slab } from "../glass";
import { useIsoLayoutEffect, useNode } from "../hooks/use-controllable";
import { useRovingFocus } from "../hooks/use-roving-focus";
import { Indicator } from "../indicator";
import { MenuContent } from "../menu";
import { preloadImages, preloadLayers } from "../parts";
import { SHEET, TILE } from "../springs";
import type { DuetItem } from "../types";

/** On a phone the duet becomes a floating bottom dock with the mark raised in its middle, and a bottom sheet. */
export default function Mobile() {
  const ctx = useDuet();
  return (
    <>
      <BottomDock />
      <AnimatePresence>{ctx.open ? <Sheet key="sheet" /> : null}</AnimatePresence>
    </>
  );
}

function BottomDock() {
  const ctx = useDuet();
  const { bus, value } = ctx;
  const [dockEl, setDockEl] = useNode<HTMLDivElement>();
  const [rowEl, setRowEl] = useNode<HTMLDivElement>();
  const items = ctx.primary.slice(0, 4);
  const left = items.slice(0, 2);
  const right = items.slice(2);
  const roving = useRovingFocus(rowEl, { orientation: "horizontal", dir: ctx.dir });
  const stop = value && items.some((i) => i.id === value) ? value : items[0]?.id;

  return (
    <Slab
      ref={setDockEl}
      className="duet-bottom"
      after={
        <>
          <Indicator
            axis="x"
            length={22}
            container={dockEl}
            target={() => bus.dockEl(value)}
            value={value}
            reduced={ctx.reduced}
            className="duet-bottom-indicator"
          />
          <MarkButton />
        </>
      }
    >
      <div ref={setRowEl} className="duet-bottom-row" role="group" aria-label={ctx.labels.dock} onKeyDown={roving.onKeyDown} onFocus={roving.onFocus}>
        {left.map((item) => (
          <BottomItem key={item.id} item={item} stop={stop === item.id} />
        ))}
        <span aria-hidden="true" />
        {right.map((item) => (
          <BottomItem key={item.id} item={item} stop={stop === item.id} />
        ))}
      </div>
    </Slab>
  );
}

function MarkButton() {
  const ctx = useDuet();
  const { open, labels, brand, dom } = ctx;
  return (
    <button
      ref={dom.ref("logo")}
      type="button"
      className="duet-bottom-mark"
      style={{ position: "absolute", left: "50%", top: 8, translate: "-50% 0" }}
      aria-expanded={open}
      aria-controls={open ? ctx.ids.panel : undefined}
      aria-label={open ? labels.closeMenu : labels.openMenu}
      onPointerDown={() => {
        preloadLayers();
        preloadImages([ctx.account?.avatar]);
      }}
      onClick={() => ctx.setOpen(!open, { focus: open ? "logo" : "menu" })}
    >
      <span className="duet-shadow" aria-hidden="true" />
      <span className="duet-glass" aria-hidden="true" />
      <span className="duet-face" aria-hidden="true" />
      {brand.mark ? <CustomMark mark={brand.mark} open={open} /> : <BrandMark open={open} />}
    </button>
  );
}

function BottomItem({ item, stop }: { item: DuetItem; stop: boolean }) {
  const ctx = useDuet();
  const { bus } = ctx;
  const active = item.id === ctx.value;
  const dot = ctx.dotVisible(item);
  const Icon = item.icon;
  const register = (el: HTMLElement | null) => {
    bus.register("dock", item.id, el);
  };
  const fresh = ctx.freshCount(item);
  const label = [item.label, dot && fresh ? ctx.labels.freshShort(fresh) : null].filter(Boolean).join(", ");
  const content = (
    <span ref={register} style={{ position: "relative", display: "grid", placeItems: "center", width: "100%", height: "100%" }}>
      {active ? (
        <motion.span
          layoutId={ctx.reduced ? undefined : `${ctx.ids.base}-bottom-tile`}
          className="duet-tile-active"
          aria-hidden="true"
          style={{ borderRadius: 18 }}
          transition={TILE}
        />
      ) : null}
      <span className="duet-tile-glyph">
        <Icon filled={active} />
      </span>
      <AnimatePresence>
        {dot ? (
          <motion.span
            key="dot"
            className="duet-tile-dot"
            aria-hidden="true"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.2, opacity: 0 }}
          />
        ) : null}
      </AnimatePresence>
    </span>
  );
  const common = {
    className: "duet-bottom-item",
    "data-roving": "",
    "data-duet-id": item.id,
    tabIndex: stop ? 0 : -1,
    "aria-label": label,
    onClick: (e: React.MouseEvent) => {
      if (item.view || item.action) e.preventDefault();
      ctx.select(item.id, "bottom", e.currentTarget as HTMLElement);
    },
  };
  return item.href && !item.view && !item.action ? (
    <>{ctx.renderLink({ ...common, href: item.href, "aria-current": active ? "page" : undefined, children: content })}</>
  ) : (
    <button type="button" {...common} aria-current={active ? "page" : undefined}>
      {content}
    </button>
  );
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The menu as a bottom sheet: snaps at 62 % and 94 % of the height, a drag handle, drag down to close (past 30 % or
 * faster than 600 px/s). Focus stays inside and the page behind does not scroll while it is open.
 */
function Sheet() {
  const ctx = useDuet();
  const { dom, labels, reduced } = ctx;
  const [isPresent, safeToRemove] = usePresence();
  const y = useMotionValue(4000);
  const anim = React.useRef<ReturnType<typeof animate> | null>(null);
  const height = useMotionValue(1);
  const scrimOpacity = useTransform(() => Math.max(0, Math.min(1, 1 - y.get() / height.get())));

  const stops = () => {
    const box = dom.get("root")?.clientHeight ?? window.innerHeight;
    const sheet = box * 0.94;
    height.set(sheet);
    return { full: 0, half: sheet - box * 0.62, closed: sheet };
  };

  const to = (target: number, velocity = 0) => {
    anim.current?.stop();
    anim.current = reduced ? animate(y, target, { duration: 0 }) : animate(y, target, { ...SHEET, velocity });
    return anim.current;
  };

  useIsoLayoutEffect(() => {
    const s = stops();
    y.set(s.closed);
    to(s.half);
    return () => anim.current?.stop();
  }, []);

  React.useEffect(() => {
    if (isPresent) return;
    const s = stops();
    const a = to(s.closed);
    a.then(() => safeToRemove?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPresent]);

  // Keep the page still behind the sheet.
  React.useEffect(() => {
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    let scroller: HTMLElement | null = dom.get("root")?.parentElement ?? null;
    while (scroller && scroller !== document.body && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const own = scroller && scroller !== document.body ? scroller : null;
    const ownPrevious = own?.style.overflow ?? "";
    if (own) own.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
      if (own) own.style.overflow = ownPrevious;
    };
  }, [dom]);

  // Drag from the handle or the header.
  const drag = React.useRef<{ id: number; start: number; from: number; samples: [number, number][] } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if (!t.closest(".duet-handle, .duet-panel-head") || t.closest("button, a, input")) return;
    anim.current?.stop();
    drag.current = { id: e.pointerId, start: e.clientY, from: y.get(), samples: [[e.timeStamp, e.clientY]] };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    let next = d.from + (e.clientY - d.start);
    if (next < 0) next = next / 3; // resist above the top stop
    y.set(next);
    d.samples.push([e.timeStamp, e.clientY]);
    if (d.samples.length > 6) d.samples.shift();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const [t0, y0] = d.samples[0];
    const [t1, y1] = d.samples[d.samples.length - 1];
    const v = t1 > t0 ? ((y1 - y0) / (t1 - t0)) * 1000 : 0;
    const s = stops();
    const current = y.get();
    if (v > 600 || current > s.closed * 0.3 + s.half * 0.7) {
      ctx.setOpen(false, { focus: "logo" });
      return;
    }
    const target = v < -400 ? s.full : v > 400 ? s.half : Math.abs(current - s.full) < Math.abs(current - s.half) ? s.full : s.half;
    to(target, v);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const sheet = dom.get("panel");
    if (e.key !== "Tab" || !sheet) return;
    const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <motion.div className="duet-scrim" aria-hidden="true" style={{ opacity: scrimOpacity }} onClick={() => ctx.setOpen(false, { focus: "logo" })} />
      <Slab
        ref={dom.ref("panel")}
        className="duet-sheet"
        id={ctx.ids.panel}
        role="dialog"
        aria-modal="true"
        aria-label={labels.menu}
        style={{ y }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <div className="duet-panel-inner">
          <button
            type="button"
            className="duet-handle"
            aria-label={labels.dragToClose}
            onClick={() => {
              const s = stops();
              to(Math.abs(y.get() - s.full) < 4 ? s.half : s.full);
            }}
          />
          <MenuContent variant="sheet" entrance={!reduced} />
        </div>
      </Slab>
    </>
  );
}
