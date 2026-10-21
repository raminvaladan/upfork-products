"use client";

// The demo page: the hero, with a palette switcher on the counter's end (five swatches with names, a radiogroup).

import { useState } from "react";
import { MapleHero } from "../maple-hero/MapleHero";
import { paletteOrder, palettes, type PaletteKey } from "../maple-hero/hero-settings";
import "./demo.css";

export function MapleDemo({ initial = "banquette" }: { initial?: PaletteKey }) {
  const [palette, setPalette] = useState<PaletteKey>(initial);
  const move = (dir: 1 | -1) => {
    const i = paletteOrder.indexOf(palette);
    const next = paletteOrder[(i + dir + paletteOrder.length) % paletteOrder.length];
    setPalette(next);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-swatch="${next}"]`)?.focus());
  };
  return (
    <div className="demo" data-mode={palettes[palette].mode}>
      <MapleHero palette={palette} />
      <div className="demo-switch" role="radiogroup" aria-label="Palette">
        {paletteOrder.map((key) => {
          const p = palettes[key];
          const on = key === palette;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              data-swatch={key}
              data-name={p.name}
              aria-label={`${p.name}: ${p.note}`}
              onClick={() => setPalette(key)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                  e.preventDefault();
                  move(1);
                } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                  e.preventDefault();
                  move(-1);
                }
              }}
            >
              <span className="demo-dot" style={{ background: `linear-gradient(135deg, ${p.colors.bg2}, ${p.colors.bg} 60%)`, boxShadow: `inset 0 0 0 2px ${p.colors.accent}` }} />
              <span className="demo-name">{p.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
