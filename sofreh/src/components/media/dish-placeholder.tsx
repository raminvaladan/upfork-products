import { plateHues } from "@/config/theme-presets";
import type { CategoryKey } from "@/mock/types";

/** A designed stand-in: the house plate (warm white, hairline saffron rim) with a category glyph. */
const glyphs: Record<CategoryKey, string> = {
  burgers: "M30 56h40a3 3 0 0 1 0 6H30a3 3 0 0 1 0-6Zm2-14c0-9 8-15 18-15s18 6 18 15Zm-3 6h42v4H29Zm2 18h38c0 4-4 7-9 7H40c-5 0-9-3-9-7Z",
  pizza: "M50 26 74 70c-15 7-33 7-48 0Zm-6 26a3 3 0 1 0 0 .1Zm10 8a3 3 0 1 0 0 .1Zm1-16a2.6 2.6 0 1 0 0 .1Z",
  grill: "M24 64 72 30l3 3-48 34Zm12-7 5-4 4 6-5 3Zm9-6 6-4 4 6-6 4Zm10-7 5-4 4 6-5 3Z",
  bowls: "M24 48h52c0 15-12 24-26 24S24 63 24 48Zm8-4c2-7 9-11 18-11s16 4 18 11Z",
  pasta: "M50 30c11 0 20 8 20 18s-9 18-20 18-20-8-20-18 9-18 20-18Zm-10 12c6 4 14 4 20 0m-22 9c8 5 18 5 26 0",
  sides: "M36 34h28l-6 40H42Zm2-6 3-6m6 6v-8m7 8 3-7m5 8 4-6",
  desserts: "M30 60h40l-4 10H34Zm2-4c0-10 8-18 18-18s18 8 18 18Zm16-24c3-4 6-4 8 0",
  drinks: "M38 26h24l-3 46H41Zm4 12h16m-12-18 6-6",
};

export function DishPlaceholder({ category, size = 96 }: { category: CategoryKey; size?: number }) {
  const hue = plateHues[category] ?? "#B98A5E";
  const gid = `ph-${category}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <defs>
        <radialGradient id={`${gid}-plate`} cx="42%" cy="38%" r="65%">
          <stop offset="0" stopColor="#FFFDF8" />
          <stop offset="0.75" stopColor="#F6F0E6" />
          <stop offset="1" stopColor="#E9DFD0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="83" rx="30" ry="5" fill="#1F1A16" opacity="0.12" />
      <circle cx="50" cy="50" r="37" fill={`url(#${gid}-plate)`} />
      <circle cx="50" cy="50" r="36.3" fill="none" stroke="#D9A24A" strokeWidth="0.7" opacity="0.85" />
      <circle cx="50" cy="50" r="27" fill="none" stroke={hue} strokeOpacity="0.18" strokeWidth="5" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#E6DCCB" strokeWidth="0.6" />
      <path d={glyphs[category]} fill={hue} fillOpacity="0.55" stroke={hue} strokeOpacity="0.75" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(50 50) scale(0.62) translate(-50 -50)" />
    </svg>
  );
}
