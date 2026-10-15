import { hashString } from "@/lib/rng";
import { cn } from "@/lib/utils";

/** Warm, legible pairs (tint background, ink text) for colour-hashed initials. */
const palette: [string, string][] = [
  ["#FCEFD6", "#8A5300"],
  ["#E4F3EA", "#22714A"],
  ["#E6ECFA", "#2D4C9E"],
  ["#F2E8F6", "#6B3D80"],
  ["#FBE5E8", "#A82A42"],
  ["#DFF2F4", "#136872"],
  ["#EFE9E1", "#5A4F46"],
];
const darkPalette: [string, string][] = [
  ["#3A2C17", "#F7C266"],
  ["#173023", "#5BC48A"],
  ["#1C2340", "#8DA5F0"],
  ["#2C1F33", "#C092D6"],
  ["#36191F", "#EC7A8C"],
  ["#12302F", "#3FC3CF"],
  ["#2A231D", "#C9BBAC"],
];

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\s.-]/gu, "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

const sizes = { xs: "size-6 text-[10px]", sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-11 text-sm", xl: "size-16 text-lg" } as const;

/**
 * Colour-hashed initials. The same person always gets the same colours. Light and dark pairs are
 * picked with CSS so the server render matches the client.
 */
export function PersonAvatar({
  name,
  seed,
  size = "md",
  className,
  ring,
}: {
  name: string;
  seed?: string;
  size?: keyof typeof sizes;
  className?: string;
  ring?: boolean;
}) {
  const i = hashString(seed ?? name) % palette.length;
  const [bg, fg] = palette[i];
  const [dbg, dfg] = darkPalette[i];
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-wide select-none",
        "bg-[var(--av-bg)] text-[var(--av-fg)] dark:bg-[var(--av-dbg)] dark:text-[var(--av-dfg)]",
        ring && "ring-2 ring-card",
        sizes[size],
        className,
      )}
      style={{ ["--av-bg" as string]: bg, ["--av-fg" as string]: fg, ["--av-dbg" as string]: dbg, ["--av-dfg" as string]: dfg }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ people, max = 4, size = "sm" }: { people: { id: string; name: string }[]; max?: number; size?: keyof typeof sizes }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="flex items-center -space-x-1.5 rtl:space-x-reverse">
      {shown.map((p) => (
        <PersonAvatar key={p.id} name={p.name} seed={p.id} size={size} ring />
      ))}
      {rest > 0 ? (
        <span className={cn("inline-grid place-items-center rounded-full bg-muted font-semibold text-muted-foreground ring-2 ring-card", sizes[size])}>+{rest}</span>
      ) : null}
    </span>
  );
}
