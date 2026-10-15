import Link from "next/link";
import { brand } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/** The placeholder mark: two bold bars and a small disc, 36×28, in the current color. Replace it with your own. */
export function LogoMark({ className, height = 28 }: { className?: string; height?: number }) {
  return (
    <svg viewBox="0 0 36 28" width={(height * 36) / 28} height={height} className={cn("shrink-0 fill-current", className)} aria-hidden>
      <rect x="1" y="0" width="9" height="28" rx="2.5" />
      <rect x="14" y="0" width="9" height="28" rx="2.5" />
      <circle cx="30.5" cy="22.5" r="5.5" />
    </svg>
  );
}

type Props = {
  className?: string;
  href?: string;
  /** Hide the wordmark (the collapsed header). */
  markOnly?: boolean;
  /** Hide the wordmark below the `xl` breakpoint. */
  wordmarkFromXl?: boolean;
  height?: number;
};

/** Mark + wordmark as a link home. The wordmark is the brand name in the display font. */
export function Logo({ className, href = "/", markOnly = false, wordmarkFromXl = false, height = 28 }: Props) {
  return (
    <Link href={href} aria-label={`${brand.name} home`} className={cn("inline-flex items-center gap-2.5 text-current no-underline", wordmarkFromXl && "xl:min-w-[189px]", className)}>
      <LogoMark height={height} />
      {!markOnly && (
        <span
          className={cn("font-display font-semibold tracking-[-0.02em] whitespace-nowrap", wordmarkFromXl && "hidden xl:inline")}
          style={{ fontSize: Math.round(height * 0.86), lineHeight: 1 }}
        >
          {brand.name}
        </span>
      )}
    </Link>
  );
}
