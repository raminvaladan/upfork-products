"use client";

import type { PointerEvent } from "react";
import type { HeroLink } from "./types";

/**
 * The main call to action. At rest it is the brightest thing on the page; hovered (or focused), a black disc
 * opens from where the pointer came in and the button becomes a little black hole: a golden photon ring round it
 * and the warm glow of a crescent from below. The big black hole flares at the same time (onHoverChange).
 */
export function EclipseButton({ label, href, onHoverChange }: HeroLink & { onHoverChange?: (on: boolean) => void }) {
  const origin = (e: PointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ifh-x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--ifh-y", `${e.clientY - r.top}px`);
  };
  return (
    <a
      href={href}
      className="ifh-eclipse"
      onPointerEnter={(e) => {
        origin(e);
        onHoverChange?.(true);
      }}
      onPointerLeave={(e) => {
        origin(e);
        onHoverChange?.(false);
      }}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <span className="ifh-eclipse-void" aria-hidden />
      <span className="ifh-eclipse-label">
        {label}
        <svg viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </a>
  );
}

/** The quieter call to action: glass, with a gold dot orbiting its play mark. */
export function FilmButton({ label, href }: HeroLink) {
  return (
    <a href={href} className="ifh-film">
      <span className="ifh-film-mark" aria-hidden>
        <svg viewBox="0 0 9 10">
          <path d="M1 1.2v7.6L8 5z" fill="currentColor" />
        </svg>
        <span className="ifh-film-orbit">
          <i />
        </span>
      </span>
      {label}
    </a>
  );
}
