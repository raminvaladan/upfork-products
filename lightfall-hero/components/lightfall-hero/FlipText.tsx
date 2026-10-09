"use client";

import { useState } from "react";

/**
 * Text whose changed characters flip like a flight board: the old glyph slides up and out, the new one in from below
 * (220 ms). Characters are compared from the right, so 99.98 → 100.02 flips the digits that moved, not the whole
 * string. Unchanged characters never re-render their animation.
 */
export function FlipText({
  value,
  animate = true,
  sr = true,
  className,
}: {
  value: string;
  /** false: the text just changes (reduced motion). */
  animate?: boolean;
  /** Also render the plain value for screen readers (off inside aria-hidden regions). */
  sr?: boolean;
  className?: string;
}) {
  const [state, setState] = useState({ cur: value, old: value, ver: 0 });
  if (state.cur !== value) setState({ cur: value, old: state.cur, ver: state.ver + 1 });
  const { old, ver } = state;
  const chars = value.split("");
  const n = chars.length;
  return (
    <span className={`lf-flip${className ? ` ${className}` : ""}`}>
      {sr && <span className="lf-sr">{value}</span>}
      <span className="lf-flip-chars" aria-hidden="true">
        {chars.map((ch, i) => {
          const o = old[old.length - n + i];
          const changed = animate && ver > 0 && o !== ch;
          return (
            <span key={n - i} className="lf-ch">
              {changed ? (
                <>
                  <span key={`o${ver}`} className="lf-ch-old">
                    {o ?? ""}
                  </span>
                  <span key={`n${ver}`} className="lf-ch-new">
                    {ch}
                  </span>
                </>
              ) : (
                ch
              )}
            </span>
          );
        })}
      </span>
    </span>
  );
}
