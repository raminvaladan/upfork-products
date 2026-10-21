"use client";

// The kitchen ticket: a paper slip in JetBrains Mono that prints out of a brass slot. Every change re-prints it:
// the paper slides out a little and settles while the numbers tick. The time is the restaurant's own.
// In short heroes it folds into one line.

import { motion, useAnimationControls } from "motion/react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { getMinute, getServerMinute, subscribeMinute, ticketTime } from "../clock";
import type { Cut, Doneness, Units } from "../hero-settings";
import { useCount } from "./count";

export interface KitchenTicketProps {
  cut: Cut;
  doneness: Doneness;
  units: Units;
  header: string;
  stamp: string;
  timeZone: string;
  reduced: boolean;
  /** Bumped on every approval: the stamp lands again. */
  stampKey: number;
}

const money = (v: number) => `$${v.toFixed(2)}`;

export function KitchenTicket({ cut, doneness, units, header, stamp, timeZone, reduced, stampKey }: KitchenTicketProps) {
  const minute = useSyncExternalStore(subscribeMinute, getMinute, getServerMinute);
  const time = minute ? ticketTime(new Date(minute * 60000), timeZone) : "--:--";
  const temp = units === "F" ? `${doneness.f}°F` : `${doneness.c}°C`;
  const paper = useAnimationControls();
  const stampCtl = useAnimationControls();
  const first = useRef(true);
  const priceRef = useCount<HTMLSpanElement>(cut.price, money, 520, reduced);
  const priceRef2 = useCount<HTMLSpanElement>(cut.price, money, 520, reduced);
  const filter = useId().replace(/:/g, "");

  // Re-print: the slip comes 12 px further out of the slot and settles; the stamp lands again on approvals.
  const printKey = `${cut.id}|${doneness.key}|${units}`;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    void paper.start({ y: [12, 0], transition: { type: "spring", stiffness: 260, damping: 20, mass: 0.9 } });
  }, [printKey, paper, reduced]);
  useEffect(() => {
    if (!stampKey || reduced) return;
    void stampCtl.start({
      scale: [1.35, 0.96, 1],
      opacity: [0, 1, 1],
      rotate: [-14, -7, -8],
      transition: { duration: 0.42, times: [0, 0.7, 1], ease: "easeOut" },
    });
  }, [stampKey, stampCtl, reduced]);

  return (
    <div className="mh-ticket-slot">
      <motion.div className="mh-ticket" role="status" aria-label="Kitchen ticket" animate={paper} initial={false}>
        <svg className="mh-ticket-edge" viewBox="0 0 240 6" preserveAspectRatio="none" aria-hidden="true">
          <path d={perforation(240, 6, 24)} />
        </svg>
        <div className="mh-ticket-full">
          <p className="mh-tk-row">
            <span>{header}</span>
            <span>{time}</span>
          </p>
          <p className="mh-tk-rule" aria-hidden="true" />
          <p className="mh-tk-row">
            <span>1 × {cut.name.toUpperCase()}</span>
            <span>{cut.ticketWeight}</span>
          </p>
          <p className="mh-tk-indent">
            TEMP&nbsp; {doneness.label.toUpperCase()} · {temp}
          </p>
          <p className="mh-tk-indent">{cut.ticketNote}</p>
          <p className="mh-tk-price">
            <span ref={priceRef}>{money(cut.price)}</span>
          </p>
          <p className="mh-tk-rule" aria-hidden="true" />
          <p className="mh-tk-stampline" aria-hidden="true" />
        </div>
        <p className="mh-ticket-line">
          <span>1 × {cut.name.toUpperCase()}</span>
          <span>
            {doneness.short.toUpperCase()} {temp}
          </span>
          <span ref={priceRef2}>{money(cut.price)}</span>
        </p>
        <motion.span className="mh-stamp" animate={stampCtl} initial={false} style={{ rotate: -8 }}>
          <svg viewBox="0 0 150 34" aria-hidden="true">
            <defs>
              <filter id={`ink-${filter}`} x="-5%" y="-20%" width="110%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.35" result="holes" />
                <feComposite in="SourceGraphic" in2="holes" operator="in" result="inked" />
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="3" result="w" />
                <feDisplacementMap in="inked" in2="w" scale="1.6" />
              </filter>
            </defs>
            <g filter={`url(#ink-${filter})`}>
              <rect x="2" y="2" width="146" height="30" rx="4" fill="none" strokeWidth="2.4" />
              <text x="75" y="22" textAnchor="middle" textLength="126" lengthAdjust="spacingAndGlyphs">
                {stamp.toUpperCase()}
              </text>
            </g>
          </svg>
        </motion.span>
      </motion.div>
      <span className="mh-slot" aria-hidden="true" />
    </div>
  );
}

/** A torn-off perforation: half-round notches along the top edge. */
function perforation(w: number, h: number, notches: number): string {
  const step = w / notches;
  const r = Math.min(step * 0.32, h * 0.8);
  let d = `M0 ${h} L0 0`;
  for (let i = 0; i < notches; i++) {
    const cx = step * (i + 0.5);
    d += ` L${(cx - r).toFixed(2)} 0 A${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${(cx + r).toFixed(2)} 0`;
  }
  d += ` L${w} 0 L${w} ${h} Z`;
  return d;
}
