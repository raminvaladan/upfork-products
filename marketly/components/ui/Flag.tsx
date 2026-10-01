import { cn } from "@/lib/cn";

/**
 * A round country flag from flag-icons (ISO 3166-1 alpha-2, lowercase; "eu" for the euro). The stylesheet is loaded
 * once in app/layout.tsx.
 */
export function Flag({ country, size = 36, className, title }: { country: string; size?: number; className?: string; title?: string }) {
  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("fi fis inline-block shrink-0 rounded-full bg-cover bg-center", `fi-${country.toLowerCase()}`, className)}
      style={{ width: size, height: size, lineHeight: `${size}px` }}
    />
  );
}

/** Two flags, the second overlapping the first by a third: a currency pair. */
export function FlagPair({ countries, size = 36, className }: { countries: [string, string]; size?: number; className?: string }) {
  const small = Math.round(size * 0.68);
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }} aria-hidden>
      <Flag country={countries[0]} size={small} className="absolute top-0 start-0" />
      <Flag country={countries[1]} size={small} className="absolute bottom-0 end-0 ring-2 ring-elevated" />
    </span>
  );
}
