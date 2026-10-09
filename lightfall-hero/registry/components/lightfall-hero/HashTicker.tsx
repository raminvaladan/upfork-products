"use client";

import { useEffect, useRef, useState } from "react";
import { formatNumber } from "./format";

const HEX = "0123456789abcdef";
const hex = (n: number) => Array.from({ length: n }, () => HEX[(Math.random() * 16) | 0]).join("");

/** A block's fake hash, shortened the way explorers show it: 0x7f3a…c21e. */
function nextBlock() {
  return { head: hex(4), tail: hex(4), secs: (1.6 + Math.random() * 1.1).toFixed(1) };
}

/**
 * The quiet readout under the content: block height, a hash and its time to finality. On every new block each hash
 * character cycles a few random glyphs (300 ms, staggered) and settles. Decorative (aria-hidden): the eyebrow carries
 * the height for everyone.
 */
export function HashTicker({ height, animate = true }: { height: number; animate?: boolean }) {
  // The first block is fixed so the server and the first render agree; later ones are random.
  const [block, setBlock] = useState({ head: "7f3a", tail: "c21e", secs: "2.1", at: height });
  if (block.at !== height) setBlock({ ...nextBlock(), at: height });
  const chars = useRef<(HTMLSpanElement | null)[]>([]);
  const shown = useRef("");
  const settled = `${block.head}${block.tail}`;

  useEffect(() => {
    // Scramble only when the hash really changed (not on mount, not on StrictMode's second run).
    const was = shown.current;
    shown.current = settled;
    if (!was || was === settled || !animate) return;
    const els = chars.current;
    const timers: number[] = [];
    els.forEach((el, i) => {
      if (!el) return;
      const cycles = 3 + (i % 2);
      for (let c = 0; c < cycles; c++) timers.push(window.setTimeout(() => (el.textContent = HEX[(Math.random() * 16) | 0]), i * 22 + c * 60));
      timers.push(window.setTimeout(() => (el.textContent = settled[i]), i * 22 + cycles * 60));
    });
    return () => {
      timers.forEach(clearTimeout);
      els.forEach((el, i) => el && (el.textContent = settled[i]));
    };
  }, [settled, animate]);

  const glyphs = (s: string, offset: number) =>
    s.split("").map((ch, i) => (
      <span key={i} ref={(el) => void (chars.current[offset + i] = el)}>
        {ch}
      </span>
    ));

  return (
    <div className="lf-hash" aria-hidden="true">
      <span>
        Block <b>#{formatNumber(height)}</b>
      </span>
      <span>
        0x{glyphs(block.head, 0)}…{glyphs(block.tail, 4)} · {block.secs}s
      </span>
    </div>
  );
}
