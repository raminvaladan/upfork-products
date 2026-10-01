/**
 * The footer's launch: a near-vertical, white-hot trail rising from a soft cloud of exhaust at the bottom to a tiny
 * rocket near the top, drawn in SVG so it scales and weighs nothing. Laid out for a 980×715 box, like the reference
 * photograph it stands in for; swap in a photo by replacing this component.
 */
export function RocketIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 980 715" className={className} aria-hidden fill="none" preserveAspectRatio="xMidYMax slice">
      <defs>
        <radialGradient id="rk-sky" cx="0.55" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#b9cde6" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#cbdaec" stopOpacity="0.82" />
          <stop offset="0.75" stopColor="#e0e9f4" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rk-cloud" cx="0.5" cy="1" r="0.75">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.2" stopColor="#e4ecf7" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#c6d4e8" stopOpacity="0.6" />
          <stop offset="0.8" stopColor="#d6e0ee" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rk-warm" cx="0.5" cy="1" r="0.6">
          <stop offset="0" stopColor="#ffd9b8" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="#ffe6cf" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rk-trail" x1="510" y1="715" x2="666" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffe7d2" stopOpacity="0.1" />
          <stop offset="0.25" stopColor="#ffd8b8" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#fff4ea" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="rk-core" x1="510" y1="715" x2="666" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <radialGradient id="rk-tip" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.3" stopColor="#fff3e6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd3a8" stopOpacity="0" />
        </radialGradient>
        <filter id="rk-blur-xl" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="36" />
        </filter>
        <filter id="rk-blur-l" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="rk-blur-s" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* The sky of the photograph: a soft blue-grey haze that fills the corner and fades out toward the page. */}
      <ellipse cx="620" cy="520" rx="640" ry="520" fill="url(#rk-sky)" />
      {/* The exhaust cloud at the pad: a wide cool-white haze with a warm heart. */}
      <ellipse cx="540" cy="715" rx="440" ry="290" fill="url(#rk-cloud)" />
      <ellipse cx="530" cy="715" rx="210" ry="140" fill="url(#rk-warm)" filter="url(#rk-blur-l)" />

      {/* The trail: a wide warm glow, a bright body and a white core, all on the same gentle curve. */}
      <path d="M510 715 C 534 560, 590 380, 666 140" stroke="url(#rk-trail)" strokeWidth="44" strokeLinecap="round" filter="url(#rk-blur-xl)" opacity="0.7" />
      <path d="M510 715 C 534 560, 590 380, 666 140" stroke="url(#rk-trail)" strokeWidth="12" strokeLinecap="round" filter="url(#rk-blur-s)" />
      <path d="M510 715 C 534 560, 590 380, 666 140" stroke="url(#rk-core)" strokeWidth="3" strokeLinecap="round" />

      {/* The flame and the rocket, a speck at the top of the trail. */}
      <circle cx="666" cy="140" r="18" fill="url(#rk-tip)" />
      <g transform="translate(666 140) rotate(15)">
        <path d="M0 -24 C 4.5 -17, 5.5 -4, 4 6 L -4 6 C -5.5 -4, -4.5 -17, 0 -24 Z" fill="#f7f7f7" />
        <path d="M-4 1 L -8 8 L -4 6 Z" fill="#dcdcdc" />
        <path d="M4 1 L 8 8 L 4 6 Z" fill="#dcdcdc" />
        <path d="M-3 6 L 0 16 L 3 6 Z" fill="#ffffff" opacity="0.95" />
      </g>
    </svg>
  );
}
