"use client";

import { animate, motion, motionValue, transformValue, type MotionValue } from "motion/react";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { CardImage } from "./PerspectiveCard";
import type { Scene } from "./rig";
import type { FloatTarget } from "./hooks/useIdleFloat";
import type { PerspectiveCardItem, RenderImageProps } from "./types";

/** The fan: the front card upright, two behind it turned out like a hand of photos. x is a share of the card's width. */
const POSES = [
  { x: 0, y: 0, rx: 5, ry: 0, rz: -2, s: 1, depth: 1 },
  { x: -34, y: 16, rx: 3, ry: 16, rz: -9, s: 0.9, depth: -0.6 },
  { x: 34, y: 10, rx: 3, ry: -16, rz: 8, s: 0.92, depth: -0.2 },
];

type FanRig = { enter: MotionValue<number>; float: FloatTarget; transform: MotionValue<string>; alpha: MotionValue<number> };

function createFanRig(k: number, scene: Scene): FanRig {
  const pose = POSES[k];
  const enter = motionValue(0);
  const fy = motionValue(0);
  const fr = motionValue(0);
  const near = 0.5 + pose.depth * 0.5;
  return {
    enter,
    float: { y: fy, r: fr, amp: 4 + k * 1.2, ampR: 0.5, period: 6.2 + k * 1.1, periodR: 8 + k, phase: k * 2.1 },
    // Dealt from a tidy stack: the back cards fan out from behind the front one.
    transform: transformValue(() => {
      const e = enter.get();
      const ie = 1 - e;
      const px = scene.px.get();
      const py = scene.py.get();
      const calm = scene.calm.get();
      const tx = px * 16 * near * (1 - calm);
      const ty = py * 10 * near * (1 - calm);
      return `translate3d(calc(${(pose.x * e).toFixed(2)}% + ${tx.toFixed(2)}px),${(pose.y * e + 36 * ie + fy.get() + ty).toFixed(2)}px,${(-140 * ie).toFixed(1)}px) rotateX(${(pose.rx + 18 * ie - py * 9 * (1 - calm)).toFixed(2)}deg) rotateY(${(pose.ry * e + px * 12 * (1 - calm)).toFixed(2)}deg) rotateZ(${(pose.rz * e + fr.get()).toFixed(2)}deg) scale(${(pose.s * (0.86 + 0.14 * e)).toFixed(4)})`;
    }),
    alpha: transformValue(() => Math.min(1, enter.get() * 1.6)),
  };
}

const noop = () => () => {};

type DeviceOrientationWithPermission = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

export type PerspectiveDeckProps = {
  items: PerspectiveCardItem[];
  scene: Scene;
  entered: boolean;
  reduced: boolean;
  label: string;
  hiddenId: string | null;
  onOpen: (index: number, el: HTMLElement, e: React.MouseEvent) => void;
  register: (key: string, el: HTMLElement | null) => void;
  /** Hands the fan's float values to the component's single float loop. */
  floats: (targets: FloatTarget[] | null) => void;
  renderImage?: (props: RenderImageProps) => ReactNode;
};

/**
 * Phones: the orbit becomes a fanned deck of the first three cards (tilting with the phone once motion is enabled)
 * over a snap-scrolling strip of every card. The fan is a picture of the strip's first cards, so it is hidden from
 * assistive tech and the tab order; the strip carries the names.
 */
export function PerspectiveDeck({ items, scene, entered, reduced, label, hiddenId, onOpen, register, floats, renderImage }: PerspectiveDeckProps) {
  const fan = items.slice(0, Math.min(3, items.length));
  const [rigs] = useState(() => POSES.map((_, k) => createFanRig(k, scene)));
  const [on, setOn] = useState(false);
  // The "Enable motion" pill appears only on touch devices that can report tilt, and not under reduced motion.
  const canTilt = useSyncExternalStore(
    noop,
    () => !reduced && !!window.matchMedia?.("(pointer: coarse)").matches && "DeviceOrientationEvent" in window,
    () => false,
  );
  const tilt = !canTilt ? "none" : on ? "on" : "off";

  useEffect(() => {
    floats(rigs.slice(0, fan.length).map((r) => r.float));
    return () => floats(null);
  }, [floats, rigs, fan.length]);

  useEffect(() => {
    if (!entered) return;
    rigs.forEach((r, k) => {
      if (reduced) {
        r.enter.jump(1);
        return;
      }
      animate(r.enter, 1, { type: "spring", stiffness: 120, damping: 18, mass: 0.9, delay: 0.25 + (k === 0 ? 0 : 0.12 + k * 0.08) });
    });
  }, [entered, reduced, rigs]);

  useEffect(() => {
    if (tilt !== "on") return;
    let base: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      base ??= e.beta;
      scene.px.set(Math.max(-1, Math.min(1, e.gamma / 24)));
      scene.py.set(Math.max(-1, Math.min(1, (e.beta - base) / 24)));
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("deviceorientation", onTilt);
      scene.px.set(0);
      scene.py.set(0);
    };
  }, [tilt, scene]);

  const toggleTilt = async () => {
    if (on) return setOn(false);
    const DOE = window.DeviceOrientationEvent as DeviceOrientationWithPermission | undefined;
    try {
      if (DOE?.requestPermission && (await DOE.requestPermission()) !== "granted") return;
      setOn(true);
    } catch {
      /* permission refused: the deck stays still */
    }
  };

  return (
    <div className="pc-deck">
      <div className="pc-fan" aria-hidden="true">
        {[...fan.keys()].reverse().map((k) => {
          const item = fan[k];
          return (
            <motion.button
              key={item.id}
              type="button"
              tabIndex={-1}
              className="pc-fan-card"
              data-pc-hidden={hiddenId === item.id || undefined}
              ref={(el: HTMLElement | null) => register(`fan:${item.id}`, el)}
              style={{ aspectRatio: `${item.width} / ${item.height}`, transform: rigs[k].transform, opacity: rigs[k].alpha, zIndex: k === 0 ? 3 : 3 - k }}
              onClick={(e) => onOpen(k, e.currentTarget, e)}
            >
              <span className="pc-shadow pc-shadow-rest" />
              <span className="pc-face" data-pc-face="" onLoadCapture={(e) => (e.currentTarget.dataset.loaded = "true")}>
                <span className="pc-ph" style={item.blurDataURL ? { backgroundImage: `url("${item.blurDataURL}")` } : undefined} />
                <span className="pc-media">
                  <CardImage item={item} sizes="60vw" priority={k === 0 ? "high" : "auto"} renderImage={renderImage} />
                </span>
                <span className="pc-edge" />
              </span>
            </motion.button>
          );
        })}
      </div>
      <div className="pc-motion-row">
        {tilt !== "none" && (
        <button type="button" className="pc-motion-pill" aria-pressed={tilt === "on"} onClick={toggleTilt}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect x="4.5" y="1.75" width="7" height="12.5" rx="1.75" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M1.5 5.5c-.8 1.6-.8 3.4 0 5M14.5 5.5c.8 1.6.8 3.4 0 5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          {tilt === "on" ? "Motion on" : "Enable motion"}
        </button>
        )}
      </div>
      <div className="pc-strip" role="list" aria-label={label}>
        {items.map((item, i) => (
          <div key={item.id} role="listitem" className="pc-strip-item" style={{ "--i": i } as React.CSSProperties}>
            <button
              type="button"
              className="pc-strip-card"
              data-pc-hidden={hiddenId === item.id || undefined}
              aria-labelledby={`pc-st-${item.id}`}
              aria-describedby={`pc-sa-${item.id}`}
              ref={(el) => register(item.id, el)}
              onClick={(e) => onOpen(i, e.currentTarget, e)}
            >
              <span className="pc-face" data-pc-face="" onLoadCapture={(e) => (e.currentTarget.dataset.loaded = "true")}>
                <span className="pc-ph" aria-hidden="true" style={item.blurDataURL ? { backgroundImage: `url("${item.blurDataURL}")` } : undefined} />
                <span className="pc-media">
                  <CardImage item={item} sizes="72vw" priority={i < 2 ? "auto" : "lazy"} renderImage={renderImage} />
                </span>
                <span className="pc-edge" aria-hidden="true" />
              </span>
            </button>
            <p id={`pc-st-${item.id}`} className="pc-strip-title mb-0 mt-3 truncate text-[15px] font-medium leading-5 tracking-[-0.01em] text-[color:var(--pc-fg)]">
              {item.title}
            </p>
            {item.description && (
              <p className="pc-strip-desc mb-0 mt-0.5 truncate text-[13px] leading-[18px] text-[color:var(--pc-muted)]">{item.description}</p>
            )}
            <span id={`pc-sa-${item.id}`} className="pc-sr">
              {item.alt}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
