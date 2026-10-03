/** The mark: a black hole seen almost edge on, its photon ring and the disk crossing in front. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" className={className} aria-hidden>
      <defs>
        <linearGradient id="ifh-mark-disk" x1="0" x2="1">
          <stop offset="0" stopColor="var(--ifh-mark-a)" />
          <stop offset="0.5" stopColor="var(--ifh-mark-b)" />
          <stop offset="1" stopColor="var(--ifh-mark-a)" />
        </linearGradient>
      </defs>
      <circle cx="13" cy="13" r="7.4" fill="none" stroke="var(--ifh-mark-a)" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="13" cy="13" r="6" fill="var(--ifh-mark-void)" />
      <ellipse
        cx="13"
        cy="13"
        rx="12"
        ry="3.1"
        fill="none"
        stroke="url(#ifh-mark-disk)"
        strokeWidth="1.5"
        transform="rotate(-18 13 13)"
      />
    </svg>
  );
}
