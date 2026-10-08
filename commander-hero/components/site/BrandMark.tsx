/** The shop's mark: a cat's head under a beret, in the accent colour. PLACEHOLDER — replace with your logo. */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="17" fill="#132a2b" />
      <rect x="0.5" y="0.5" width="63" height="63" rx="16.5" fill="none" stroke="#fff" strokeOpacity="0.14" />
      <path d="M15 46V22l9 8c2.5-1.3 5.2-2 8-2s5.5.7 8 2l9-8v24c0 6-7.6 9-17 9s-17-3-17-9Z" fill="#e9813a" />
      <path d="M18 24.5c3.6-6.2 8.5-9.5 14-9.5s10.4 3.3 14 9.5c-4-1.6-8.7-2.5-14-2.5s-10 .9-14 2.5Z" fill="#f4efe6" />
      <circle cx="25.5" cy="40" r="2.6" fill="#132a2b" />
      <circle cx="38.5" cy="40" r="2.6" fill="#132a2b" />
    </svg>
  );
}
