import { brand } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/**
 * The full-width tagline band: the brand's line as SVG text stretched to the band's width, in the display font and
 * the current color (so it turns light in the dark theme by itself).
 */
export function FooterTagline({ className }: { className?: string }) {
  const text = brand.tagline.join(" ");
  return (
    <div className={cn("text-fg-primary", className)} role="img" aria-label={text}>
      <svg viewBox="0 0 1360 100" className="block h-auto w-full" aria-hidden>
        <text
          x="0"
          y="84"
          textLength="1360"
          lengthAdjust="spacing"
          fontSize="84"
          fontWeight="600"
          fill="currentColor"
          style={{ fontFamily: "var(--font-display)", letterSpacing: "0.32em" }}
        >
          {text}
        </text>
      </svg>
    </div>
  );
}
