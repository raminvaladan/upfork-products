import { useId } from "react";
import { brand } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";

/**
 * The mark: an AI spark with a run looping around it — the arc fades in behind and ends in a node,
 * the way a workflow's steps come round to the next one. The spark carries the fire gradient; the
 * arc and node take the current text color.
 */
export function Mark({ className, mono = false }: { className?: string; mono?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 32 32" className={cn("shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${id}`} x1="6" y1="6" x2="25" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffd29a" />
          <stop offset="0.42" stopColor="#ff7a1f" />
          <stop offset="1" stopColor="#e61416" />
        </linearGradient>
        <linearGradient id={`loop-${id}`} x1="7" y1="24.5" x2="24.7" y2="8.3" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.55" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <path d="M7.01 24.49A12 12 0 1 1 24.69 8.29" fill="none" stroke={`url(#loop-${id})`} strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="24.69" cy="8.29" r="2.45" fill="currentColor" />
      <path
        d="M15.5 6.5C16.25 12.6 19 15.25 25 16 19 16.75 16.25 19.4 15.5 25.5 14.75 19.4 12 16.75 6 16 12 15.25 14.75 12.6 15.5 6.5Z"
        fill={mono ? "currentColor" : `url(#spark-${id})`}
      />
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
      className="inline-flex items-center gap-[0.3em] leading-none font-medium tracking-[-0.045em]"
      style={{ fontSize: typeof size === "number" ? `${size}px` : size }}
    >
      <Mark className="size-[1.25em] translate-y-[-0.02em] text-white transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:rotate-[200deg]" />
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
