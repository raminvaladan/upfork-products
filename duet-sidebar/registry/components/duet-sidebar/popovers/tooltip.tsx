"use client";

import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import * as React from "react";
import { useDuet, type TooltipApi } from "../context";
import { POP } from "../springs";
import { DuetPortal } from "./portal";

const FIRST_DELAY = 300;
const COOL_DOWN = 600;

/**
 * The dock's tooltips while the panel is closed: one glass pill beside the dock, centred on the icon, with the label
 * and its shortcut. 300 ms before the first, then instant while the pointer moves between icons; 600 ms after leaving
 * it cools down again. Text, position and fade are written straight to the DOM: hovering never renders React.
 */
export function Tooltip() {
  const ctx = useDuet();
  const { bus, edge, dom, reduced } = ctx;
  const boxRef = React.useRef<HTMLDivElement | null>(null);
  const labelRef = React.useRef<HTMLSpanElement | null>(null);
  const kbdRef = React.useRef<HTMLElement | null>(null);
  const px = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const shift = useMotionValue(0);
  const opacity = useMotionValue(0);
  const x = useTransform(() => px.get() + shift.get());

  React.useEffect(() => {
    let timer = 0;
    let cool = 0;
    let warm = false;
    let visible = false;
    let anims: AnimationPlaybackControls[] = [];
    const stop = () => {
      anims.forEach((a) => a.stop());
      anims = [];
    };
    const sign = edge === "left" ? 1 : -1;

    const place = (target: HTMLElement) => {
      const box = boxRef.current;
      const dock = dom.get("dock");
      if (!box || !dock) return null;
      const r = target.getBoundingClientRect();
      const d = dock.getBoundingClientRect();
      const w = box.offsetWidth;
      return { x: edge === "left" ? d.right + 12 : d.left - 12 - w, y: r.top + r.height / 2 - box.offsetHeight / 2 };
    };

    const reveal = (target: HTMLElement, label: string, kbd?: string) => {
      if (labelRef.current) labelRef.current.textContent = label;
      if (kbdRef.current) kbdRef.current.textContent = kbd ?? "";
      const p = place(target);
      if (!p) return;
      stop();
      if (visible && !reduced) {
        px.set(p.x);
        anims = [animate(y, p.y, { type: "spring", stiffness: 500, damping: 40 })];
      } else {
        px.set(p.x);
        y.set(p.y);
        shift.set(reduced ? 0 : -6 * sign);
        anims = [animate(shift, 0, POP), animate(opacity, 1, { duration: reduced ? 0.12 : 0.14, ease: "easeOut" })];
      }
      visible = true;
      warm = true;
    };

    const api: TooltipApi = {
      show(target, label, kbd) {
        window.clearTimeout(timer);
        window.clearTimeout(cool);
        if (warm || visible) reveal(target, label, kbd);
        else timer = window.setTimeout(() => reveal(target, label, kbd), FIRST_DELAY);
      },
      hide() {
        window.clearTimeout(timer);
        if (visible) {
          stop();
          anims = [animate(opacity, 0, { duration: 0.12, ease: "easeIn" })];
          visible = false;
        }
        window.clearTimeout(cool);
        cool = window.setTimeout(() => (warm = false), COOL_DOWN);
      },
    };
    bus.setTooltip(api);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(cool);
      stop();
      bus.clearTooltip(api);
    };
  }, [bus, edge, dom, reduced, px, y, shift, opacity]);

  // Opening the panel puts the labels on screen: the tooltip steps aside.
  React.useEffect(() => {
    if (ctx.open) bus.tooltip()?.hide();
  }, [ctx.open, bus]);

  return (
    <DuetPortal>
      <motion.div ref={boxRef} className="duet-pop duet-tooltip" aria-hidden="true" style={{ x, y, opacity }}>
        <span ref={labelRef} className="duet-tooltip-label" />
        <kbd ref={kbdRef} className="duet-kbd" />
      </motion.div>
    </DuetPortal>
  );
}
