import { cn } from "@/lib/aptwork/cn";

const PALETTE: [string, string][] = [
  ["#ff8a3d", "#e8344e"],
  ["#7c5cff", "#3b2bd1"],
  ["#2ec5ff", "#1576d1"],
  ["#ff5fa2", "#b0246b"],
  ["#ffb347", "#e0661b"],
  ["#3ddc97", "#138a5c"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** A crisp gradient circle with the person's initials, at any size. Swap for a photo when you have one. */
export function InitialsAvatar({
  name,
  initials,
  hue,
  className,
}: {
  name: string;
  initials?: string;
  hue?: readonly [string, string] | readonly string[];
  className?: string;
}) {
  const [a, b] = hue && hue.length >= 2 ? [hue[0], hue[1]] : PALETTE[hash(name) % PALETTE.length];
  const text =
    initials ??
    name
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return (
    <span
      role="img"
      aria-label={name}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-medium tracking-[-0.02em] text-white shadow-[inset_0_1px_1px_#ffffff59]", className)}
      style={{ backgroundImage: `linear-gradient(140deg, ${a}, ${b})` }}
    >
      {text}
    </span>
  );
}
