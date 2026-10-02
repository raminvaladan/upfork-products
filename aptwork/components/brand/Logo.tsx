import { useId } from "react";
import { brand } from "@/data/site";
import { cn } from "@/lib/cn";

/** The A mark: a peak with an orb in its doorway, filled with the fire gradient. */
export function Mark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 28 28" className={cn("shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`mark-${id}`} x1="4" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffb36b" />
          <stop offset="0.45" stopColor="#f26b0d" />
          <stop offset="1" stopColor="#e61416" />
        </linearGradient>
      </defs>
      <g fill={mono ? "currentColor" : `url(#mark-${id})`}>
        <path d="M12.6 2.6a1.6 1.6 0 0 1 2.8 0l10.2 19.6a1.6 1.6 0 0 1-1.42 2.34H18.4l-4.4-8.6-4.4 8.6H4.22a1.6 1.6 0 0 1-1.42-2.34z" />
        <circle cx="14" cy="21.2" r="2.6" />
      </g>
    </svg>
  );
}

/** Mark + two-tone wordmark. `size` sets the wordmark's font size in px (or any CSS length). */
export function Logo({
  className,
  size = 21,
  href = "/",
  label = true,
}: {
  className?: string;
  size?: number | string;
  href?: string | null;
  label?: boolean;
}) {
  const [bright, dim] = brand.wordmark;
  const content = (
    <span
      className="inline-flex items-center gap-[0.32em] leading-none font-medium tracking-[-0.045em]"
      style={{ fontSize: typeof size === "number" ? `${size}px` : size }}
    >
      <Mark className="size-[1.18em] translate-y-[-0.04em] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:rotate-[-8deg] group-hover:scale-110" />
      {label && (
        <span>
          <span className="text-white">{bright}</span>
          <span className="text-[#a9a6b0] transition-colors duration-300 group-hover:text-white">{dim}</span>
        </span>
      )}
    </span>
  );
  if (href === null) return <span className={cn("group inline-flex", className)}>{content}</span>;
  return (
    <a href={href} className={cn("group inline-flex", className)} aria-label={`${brand.name} home`}>
      {content}
    </a>
  );
}
