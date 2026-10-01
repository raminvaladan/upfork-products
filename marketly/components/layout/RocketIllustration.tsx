/**
 * The footer's launch: a bright trail from bottom-center to top-right with a warm glow, drawn in SVG so it scales and
 * weighs nothing. Swap it for a photo by replacing this component.
 */
export function RocketIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 720 620" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="trail" x1="360" y1="620" x2="580" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffb060" stopOpacity="0" />
          <stop offset="0.35" stopColor="#ffb060" stopOpacity="0.55" />
          <stop offset="0.8" stopColor="#ffe3c2" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id="base" cx="0.5" cy="1" r="0.7">
          <stop offset="0" stopColor="#ffb060" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ffd9a8" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tip" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#ffe9d0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb060" stopOpacity="0" />
        </radialGradient>
        <filter id="blur-wide" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="blur-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <ellipse cx="360" cy="620" rx="420" ry="260" fill="url(#base)" />
      <path d="M360 620 C 400 470, 470 300, 575 48" stroke="url(#trail)" strokeWidth="46" strokeLinecap="round" filter="url(#blur-wide)" opacity="0.9" />
      <path d="M360 620 C 400 470, 470 300, 575 48" stroke="url(#trail)" strokeWidth="14" strokeLinecap="round" filter="url(#blur-soft)" />
      <path d="M360 620 C 400 470, 470 300, 575 48" stroke="url(#trail)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="575" cy="48" r="42" fill="url(#tip)" />
      <g transform="translate(575 48) rotate(22)">
        <path d="M0 -22 C 6 -14, 7 2, 5 12 L -5 12 C -7 2, -6 -14, 0 -22 Z" fill="#f5f5f5" />
        <path d="M-5 6 L -11 14 L -5 12 Z" fill="#e0e0e0" />
        <path d="M5 6 L 11 14 L 5 12 Z" fill="#e0e0e0" />
        <circle cx="0" cy="-4" r="2.2" fill="#2962ff" />
      </g>
    </svg>
  );
}
