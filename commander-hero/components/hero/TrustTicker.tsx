import type { CSSProperties } from "react";
import type { IconName } from "./icons";
import { icons } from "./icons";

type Item = { label: string; detail: string; icon: IconName };

/**
 * The shop's promises on a slow, endless rail between two hairlines. Each one is a lit badge, a title and a detail;
 * hovering the rail pauses it and brings the promise under the pointer forward. Under reduced motion it stands still.
 * The list is written twice so the loop has no seam; the copy is hidden from screen readers.
 */
export function TrustTicker({ items, label = "Why shop with us", seconds = 56 }: { items: readonly Item[]; label?: string; seconds?: number }) {
  const row = (hidden: boolean) => (
    <ul className="cmd-rail-row" aria-hidden={hidden || undefined}>
      {items.map((item) => {
        const Icon = icons[item.icon];
        return (
          <li key={item.label} className="cmd-rail-item">
            <span className="cmd-rail-badge cmd-ringed">
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="cmd-rail-text">
              <strong>{item.label}</strong>
              <span>{item.detail}</span>
            </span>
            <svg className="cmd-rail-sep" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 0c.6 4.6 2.8 6.9 8 8-5.2 1.1-7.4 3.4-8 8-.6-4.6-2.8-6.9-8-8 5.2-1.1 7.4-3.4 8-8Z" />
            </svg>
          </li>
        );
      })}
    </ul>
  );
  return (
    <section aria-label={label} className="cmd-rail" style={{ "--cmd-rail-s": `${seconds}s` } as CSSProperties}>
      <div className="cmd-rail-track">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
