"use client";

import * as React from "react";
import { Close } from "./marks";

const SQUIRCLE = "M12 3H20C26 3 29 6 29 12V17.6C25.6 17.7 23.5 19.8 23 22.8C22.5 25.8 20.6 28.3 17.6 29H12C6 29 3 26 3 20V12C3 6 6 3 12 3Z";
const CREST = "M29.1 21.4C27.3 21.8 26.2 23.1 25.8 24.9C25.4 26.8 24.1 28.4 21.6 29.1";
const TRIANGLE = "M11.8 10.2L11.8 20.6L20.7 15.4Z";
const CHEVRON = "M13.9 11L18.2 15.4L13.9 19.8";

/**
 * The Playtide mark: a soft squircle whose lower-right edge is cut by a wave, with a tide crest beyond the cut and a
 * play notch. Opening the panel turns the notch around: the triangle rotates 180° about its centroid and, at mid-turn,
 * its fill drains into a chevron pointing back at the dock: one shape turning, never two icons swapping.
 */
export function BrandMark({ open, className = "duet-mark-svg" }: { open: boolean; className?: string }) {
  const raw = React.useId();
  const id = `duet-mark-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 32 32" data-open={open ? "" : undefined} aria-hidden="true" focusable="false">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="#fff" />
          <g className="duet-mark-turn">
            <path className="duet-mark-tri" d={TRIANGLE} fill="#000" stroke="#000" strokeWidth="2.6" strokeLinejoin="round" />
            <path
              className="duet-mark-chev"
              d={CHEVRON}
              fill="none"
              stroke="#000"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </mask>
      </defs>
      <path d={SQUIRCLE} fill="currentColor" mask={`url(#${id})`} />
      <path d={CREST} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/** A host's own mark: shown as given, cross-fading to a close glyph while the panel is open. */
export function CustomMark({ mark, open }: { mark: React.ReactNode; open: boolean }) {
  return (
    <span className="duet-custom-mark" data-open={open ? "" : undefined} aria-hidden="true">
      <span className="duet-custom-mark-own">{mark}</span>
      <Close className="duet-custom-mark-close" />
    </span>
  );
}
