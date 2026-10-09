"use client";

import { useEffect, useRef, useState } from "react";
import { useWin } from "../context";
import type { PaletteItem } from "../types";

/** Black or white text for a hex colour, whichever reads better (WCAG relative luminance). */
export function inkFor(hex: string) {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(hex.trim());
  if (!m) return "#111";
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const lin = (i: number) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#111" : "#fff";
}

/** Vertical stripes; hover shows a stripe's name and hex, a click copies the hex and says so for 900 ms. */
export function PaletteContent({ item }: { item: PaletteItem }) {
  const w = useWin();
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {}
    clearTimeout(timer.current);
    setCopied(hex);
    timer.current = window.setTimeout(() => setCopied(null), 900);
  };
  return (
    <div className="md-palette" data-shown={w.shown || w.expanded || undefined}>
      {item.colors.map((c, i) => (
        <button
          key={c + i}
          type="button"
          className="md-stripe"
          tabIndex={w.active ? 0 : -1}
          style={{ background: c, color: inkFor(c), animationDelay: `${0.18 + i * 0.05}s` }}
          aria-label={`Copy ${item.names?.[i] ? `${item.names[i]}, ` : ""}${c}`}
          onClick={() => copy(c)}
        >
          <span>
            {item.names?.[i] && <b>{item.names[i]}</b>}
            {c.toUpperCase()}
          </span>
        </button>
      ))}
      <span className="md-copied" data-on={copied ? "" : undefined} role="status">
        {copied ? `Copied ${copied.toUpperCase()}` : ""}
      </span>
    </div>
  );
}
