// The hero's buttons. "brass": a polished brass pill with an inner highlight and a dark disc holding a brass arrow;
// on hover a band of light crosses the brass and the arrow slides out as another slides in. "line": a quiet
// outlined pill with a small brass menu mark. "nav": the brass pill, compact, for the bar. All draw their own focus
// ring (PillRing).

import type { MouseEvent, ReactNode } from "react";
import { PillRing } from "./PillRing";

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3 8h9.2M8.6 4.4 12.2 8l-3.6 3.6" />
  </svg>
);

export function Cta({
  href,
  variant,
  children,
  onClick,
}: {
  href: string;
  variant: "brass" | "line" | "nav";
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a className={`mh-btn mh-btn--${variant}`} href={href} onClick={onClick}>
      {variant !== "line" && <span className="mh-btn-sheen" aria-hidden="true" />}
      {variant === "line" && (
        <span className="mh-btn-menu" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
      <span className="mh-btn-label">{children}</span>
      {variant === "brass" && (
        <span className="mh-btn-icon" aria-hidden="true">
          <Arrow />
          <Arrow />
        </span>
      )}
      <PillRing />
    </a>
  );
}
