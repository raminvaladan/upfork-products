import { useLocale } from "next-intl";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * The Sofreh mark: an eight-point shamseh made of two rotated rounded squares, saffron on an espresso tile.
 * Drawn to stay crisp at 16 px.
 */
export function LogoMark({ size = 32, tile = true, className, title }: { size?: number; tile?: boolean; className?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={cn("shrink-0", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      {tile ? <rect width="32" height="32" rx="9" fill="#1C1713" /> : null}
      <g fill="#F0A53A">
        <rect x="9" y="9" width="14" height="14" rx="2.6" />
        <rect x="9" y="9" width="14" height="14" rx="2.6" transform="rotate(45 16 16)" />
      </g>
      <circle cx="16" cy="16" r="3.1" fill={tile ? "#1C1713" : "var(--background, #FAF7F2)"} />
      <circle cx="16" cy="16" r="1.25" fill="#F0A53A" />
    </svg>
  );
}

export function Wordmark({ locale = "en", className }: { locale?: string; className?: string }) {
  return locale === "fa" ? (
    <span className={cn("text-[1.2rem] leading-none font-extrabold tracking-normal", className)} style={{ fontFamily: '"Vazirmatn Variable", sans-serif' }}>
      سفره
    </span>
  ) : (
    <span className={cn("font-display text-[1.3rem] leading-none font-semibold tracking-[-0.02em]", className)}>sofreh</span>
  );
}

export function Logo({ locale, size = 30, className, wordClassName }: { locale?: string; size?: number; className?: string; wordClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <Wordmark locale={locale} className={wordClassName} />
    </span>
  );
}

/** A thin girih/khatam line pattern, used sparingly (auth corner, empty states, receipts, the guest-menu header). */
export function GirihPattern({ className, opacity = 0.07, id = "girih" }: { className?: string; opacity?: number; id?: string }) {
  return (
    <svg className={cn("pointer-events-none", className)} aria-hidden width="100%" height="100%">
      <defs>
        <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinejoin="round">
            <path d="M32 6 L39 25 L58 32 L39 39 L32 58 L25 39 L6 32 L25 25 Z" />
            <path d="M32 18 L46 32 L32 46 L18 32 Z" />
            <path d="M0 0 L12 12 M64 0 L52 12 M0 64 L12 52 M64 64 L52 52" />
            <circle cx="32" cy="32" r="4" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </svg>
  );
}

/** The product name in the page's language (Sofreh / سفره). */
export function BrandName() {
  return useLocale() === "fa" ? site.nameFa : site.name;
}
