"use client";

import { hashSeed } from "../engine/prng";
import { useWin } from "../context";
import type { LinkItem } from "../types";

/**
 * A bookmark: optional preview, a letter badge for the domain (no favicon request), title, description and domain.
 * The whole body is the link; the title bar stays the window's.
 */
export function LinkContent({ item }: { item: LinkItem }) {
  const w = useWin();
  const hue = hashSeed(7, item.domain) % 360;
  return (
    <a className="md-link" href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={w.active ? 0 : -1} draggable={false}>
      {item.preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="md-link-preview" src={item.preview} alt="" loading={w.eager ? "eager" : "lazy"} draggable={false} />
      )}
      <span className="md-link-row">
        <span className="md-link-badge" style={{ background: `oklch(0.62 0.15 ${hue})` }} aria-hidden>
          {item.domain.replace(/^www\./, "").charAt(0).toUpperCase()}
        </span>
        <span className="md-link-text">
          <span className="md-link-title">{item.title}</span>
          {item.description && <span className="md-link-desc">{item.description}</span>}
          <span className="md-link-domain">
            {item.domain}
            <svg viewBox="0 0 12 12" aria-hidden>
              <path d="M4 3h5v5M9 3 3 9" />
            </svg>
          </span>
        </span>
      </span>
    </a>
  );
}
