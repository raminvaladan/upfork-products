/**
 * Soft clay illustrations for empty, error and success states. Every name below is drawn in one style
 * (rounded forms, matte saffron / espresso / basil / porcelain, a pomegranate accent, a soft shadow).
 */
import { cn } from "@/lib/utils";

export type IllustrationName =
  | "empty-tray"
  | "sleeping-bell"
  | "empty-plate"
  | "stove"
  | "clipboard"
  | "magnifier"
  | "closed-sign"
  | "unplugged"
  | "padlock"
  | "calendar-bell"
  | "pantry"
  | "receipt-heart";

export const illustrationNames: IllustrationName[] = [
  "empty-tray",
  "sleeping-bell",
  "empty-plate",
  "stove",
  "clipboard",
  "magnifier",
  "closed-sign",
  "unplugged",
  "padlock",
  "calendar-bell",
  "pantry",
  "receipt-heart",
];

export function Illustration({ name, size = 160, className }: { name: IllustrationName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" className={cn("shrink-0", className)} aria-hidden data-illustration={name}>
      <defs>
        <radialGradient id={`il-${name}`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#FFFAF1" />
          <stop offset="1" stopColor="#F3E6D2" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="168" rx="56" ry="9" fill="#1F1A16" opacity="0.1" />
      <circle cx="100" cy="98" r="58" fill={`url(#il-${name})`} />
      <circle cx="100" cy="98" r="58" fill="none" stroke="#F0A53A" strokeOpacity="0.5" strokeWidth="2" />
    </svg>
  );
}
