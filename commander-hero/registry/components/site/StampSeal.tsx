/**
 * The Quality Office's seal: a ring of text that turns slowly round a paw. Drawn in SVG, so it is sharp at any size
 * and takes the accent colour of whatever it sits on.
 */
export function StampSeal({ text, id, className }: { text: string; id: string; className?: string }) {
  const path = `${id}-ring`;
  return (
    <svg className={`cmd-seal ${className ?? ""}`} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id={path} d="M100,100 m-73,0 a73,73 0 1,1 146,0 a73,73 0 1,1 -146,0" />
        <radialGradient id={`${id}-core`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#f6a462" />
          <stop offset="0.55" stopColor="#e07a2f" />
          <stop offset="1" stopColor="#b9581c" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="97" className="cmd-seal-edge" />
      <circle cx="100" cy="100" r="89" className="cmd-seal-dash" />
      <g className="cmd-seal-turn">
        <text className="cmd-seal-text">
          <textPath href={`#${path}`} textLength="458" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </g>
      <circle cx="100" cy="100" r="55" fill={`url(#${id}-core)`} />
      <circle cx="100" cy="100" r="55" className="cmd-seal-core-ring" />
      {/* The paw. */}
      <g fill="#1a0f07" opacity="0.88">
        <ellipse cx="100" cy="112" rx="19" ry="15.5" />
        <ellipse cx="78" cy="94" rx="7.2" ry="9.4" transform="rotate(-22 78 94)" />
        <ellipse cx="92" cy="82" rx="7.4" ry="9.8" transform="rotate(-8 92 82)" />
        <ellipse cx="108" cy="82" rx="7.4" ry="9.8" transform="rotate(8 108 82)" />
        <ellipse cx="122" cy="94" rx="7.2" ry="9.4" transform="rotate(22 122 94)" />
      </g>
    </svg>
  );
}
