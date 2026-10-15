"use client";

/**
 * Sofreh's own diet and allergen icons (EU-14), drawn on a 24-unit grid with a 1.75 stroke to sit next to lucide.
 * Each has an accessible label and a tooltip.
 */
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Allergen, Badge, DietTag } from "@/mock/types";

const paths: Record<string, ReactNode> = {
  // Diets
  vegetarian: <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Zm0 0 8-8" />,
  vegan: (
    <>
      <path d="M12 20v-7" />
      <path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7Z" />
      <path d="M12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5Z" />
    </>
  ),
  contains_meat: (
    <>
      <path d="M15.5 4.5a5 5 0 0 1 0 7l-4 4a3.5 3.5 0 0 1-5-5l4-4a5 5 0 0 1 5-2Z" />
      <path d="m7 15-3 3m1.5-4.5L3 16m5 1.5L6 20" />
    </>
  ),
  seafood: (
    <>
      <path d="M3 12c3-4 8-5 12-3l4-3v12l-4-3c-4 2-9 1-12-3Z" />
      <circle cx="8" cy="11" r="0.6" fill="currentColor" />
    </>
  ),
  egg: <path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3Z" />,
  gluten_free: (
    <>
      <path d="M12 21V9m0 0c-2-1-3-3-3-5 2 0 3 1.5 3 3Zm0 0c2-1 3-3 3-5-2 0-3 1.5-3 3Zm0 5c-2-1-3.5-2.5-3.5-4.5 2 0 3.5 1.5 3.5 3Zm0 0c2-1 3.5-2.5 3.5-4.5-2 0-3.5 1.5-3.5 3Z" />
      <path d="M4 4l16 16" />
    </>
  ),
  // Allergens
  gluten: <path d="M12 21V9m0 0c-2-1-3-3-3-5 2 0 3 1.5 3 3Zm0 0c2-1 3-3 3-5-2 0-3 1.5-3 3Zm0 5c-2-1-3.5-2.5-3.5-4.5 2 0 3.5 1.5 3.5 3Zm0 0c2-1 3.5-2.5 3.5-4.5-2 0-3.5 1.5-3.5 3Zm0 5c-2-1-3.5-2.5-3.5-4.5 2 0 3.5 1.5 3.5 3Zm0 0c2-1 3.5-2.5 3.5-4.5-2 0-3.5 1.5-3.5 3Z" />,
  crustaceans: (
    <>
      <path d="M6 14c0-5 4-9 9-9 2 0 4 1 4 3s-2 3-4 3c-3 0-5 2-5 5" />
      <path d="M10 16c-1 2-3 3-5 3m7-3c0 2 1 3.5 3 4m-9-8-2-1m2 4-2.5 1" />
    </>
  ),
  eggs: <path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3Z" />,
  fish: (
    <>
      <path d="M3 12c3-4 8-5 12-3l4-3v12l-4-3c-4 2-9 1-12-3Z" />
      <circle cx="8" cy="11" r="0.6" fill="currentColor" />
    </>
  ),
  peanuts: <path d="M9 4.5a4 4 0 0 1 6 0 4 4 0 0 1 0 5c-.6.8-.6 1.7 0 2.5a4 4 0 0 1 0 5 4 4 0 0 1-6 0 4 4 0 0 1 0-5c.6-.8.6-1.7 0-2.5a4 4 0 0 1 0-5Z" />,
  soy: (
    <>
      <path d="M5 16c-1-4 2-9 7-11 4-1 8 1 7 4-1 4-6 2-9 6-1.5 2-3 3-5 1Z" />
      <circle cx="12" cy="9" r="1.2" />
      <circle cx="9" cy="13" r="1.2" />
    </>
  ),
  milk: (
    <>
      <path d="M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3Z" />
      <path d="M7 12h10" />
    </>
  ),
  nuts: (
    <>
      <path d="M5 10h14a7 7 0 0 1-14 0Z" />
      <path d="M5 10c0-3 3-5 7-5s7 2 7 5M12 5V3" />
    </>
  ),
  celery: <path d="M10 21V10m4 11V10M8 10c0-4 1.5-7 4-7s4 3 4 7M7 21h10" />,
  mustard: (
    <>
      <path d="M9 3h6v4H9zM8 7h8l1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1Z" />
      <path d="M9.5 13h5" />
    </>
  ),
  sesame: (
    <>
      <ellipse cx="8" cy="9" rx="2" ry="3" transform="rotate(-25 8 9)" />
      <ellipse cx="15" cy="8" rx="2" ry="3" transform="rotate(20 15 8)" />
      <ellipse cx="11.5" cy="16" rx="2" ry="3" transform="rotate(-5 11.5 16)" />
    </>
  ),
  sulphites: (
    <>
      <path d="M8 3h8l-1 7a3 3 0 0 1-6 0Z" />
      <path d="M12 13v7m-3 0h6" />
    </>
  ),
  lupin: (
    <>
      <path d="M12 21V8" />
      <path d="M12 8c-2 0-3-1.5-3-3s1-2 3-2 3 .5 3 2-1 3-3 3Zm0 5c-2 0-3.5-1-3.5-2.5S10 8 12 8m0 5c2 0 3.5-1 3.5-2.5S14 8 12 8m0 9c-2 0-3.5-1-3.5-2.5S10 12 12 13m0 4c2 0 3.5-1 3.5-2.5S14 12 12 13" />
    </>
  ),
  molluscs: <path d="M4 16c0-6 4-11 8-11s8 5 8 11H4Zm8-11v11M8 7.5l2 8.5m6-8.5-2 8.5M4 16l1 3h14l1-3" />,
  // Badges
  chef: <path d="M7 14v5h10v-5M7 14a4 4 0 1 1 1.5-7.7A4 4 0 0 1 16 6a3.5 3.5 0 1 1 1 8Z" />,
  bestseller: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5Z" />,
  new: <path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6" />,
  seasonal: <path d="M12 21c-5-3-8-7-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-3 8-8 11Z" />,
};

function Glyph({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={cn("size-4", className)} aria-hidden>
      {paths[name]}
    </svg>
  );
}

const dietTone: Record<DietTag, string> = {
  vegetarian: "text-success-ink dark:text-success",
  vegan: "text-success-ink dark:text-success",
  gluten_free: "text-info-ink",
  contains_meat: "text-destructive-ink",
  seafood: "text-turquoise-ink",
  egg: "text-warning-ink dark:text-warning",
  halal: "text-success-ink dark:text-success",
};

/** One diet mark with its tooltip. Halal is a small word badge, as on real menus. */
export function DietIcon({ diet, className }: { diet: DietTag; className?: string }) {
  const t = useTranslations("data.diet");
  const label = t(diet);
  const body =
    diet === "halal" ? (
      <span className={cn("inline-flex h-4 items-center rounded-[4px] border border-current px-1 text-[9px] leading-none font-bold tracking-wide", dietTone[diet], className)} aria-label={label}>
        {label}
      </span>
    ) : (
      <span className={cn("inline-grid", dietTone[diet], className)} aria-label={label} role="img">
        <Glyph name={diet} />
      </span>
    );
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The marks for a dish. "south_asia" style uses the square veg / triangle non-veg marks instead. */
export function DietMarks({ diet, style = "global", className, max = 3 }: { diet: DietTag[]; style?: "global" | "south_asia"; className?: string; max?: number }) {
  const t = useTranslations("data.diet");
  if (style === "south_asia") {
    const veg = diet.includes("vegetarian") || diet.includes("vegan");
    const egg = diet.includes("egg");
    const color = veg ? "#2E8655" : egg ? "#C9831A" : "#A82A42";
    return (
      <span className={cn("inline-grid size-4 place-items-center rounded-[3px] border-[1.5px] bg-card", className)} style={{ borderColor: color }} role="img" aria-label={veg ? t("vegetarian") : egg ? t("egg") : t("contains_meat")}>
        {veg || egg ? <span className="size-2 rounded-full" style={{ background: color }} /> : <span className="size-0 border-x-[4px] border-b-[7px] border-x-transparent" style={{ borderBottomColor: color }} />}
      </span>
    );
  }
  const shown = diet.filter((d) => d !== "contains_meat" || diet.length === 1).slice(0, max);
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {shown.map((d) => (
        <DietIcon key={d} diet={d} />
      ))}
    </span>
  );
}

export function AllergenIcon({ allergen, className, withLabel }: { allergen: Allergen; className?: string; withLabel?: boolean }) {
  const t = useTranslations("data.allergen");
  const label = t(allergen);
  const body = (
    <span className={cn("inline-flex items-center gap-1", className)} role="img" aria-label={label}>
      <Glyph name={allergen} />
      {withLabel ? <span className="text-xs">{label}</span> : null}
    </span>
  );
  if (withLabel) return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function BadgeIcon({ badge, className }: { badge: Badge; className?: string }) {
  return <Glyph name={badge === "chef" ? "chef" : badge} className={className} />;
}

/** 1–3 chillies. */
export function SpiceLevel({ level, className }: { level: 0 | 1 | 2 | 3; className?: string }) {
  const t = useTranslations("data.spice");
  if (!level) return null;
  return (
    <span className={cn("inline-flex items-center text-destructive-ink", className)} role="img" aria-label={t(String(level))} title={t(String(level))}>
      {Array.from({ length: level }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className="-ms-1 size-3.5 first:ms-0" fill="currentColor" aria-hidden>
          <path d="M16 3c-1 0-1.5 1-1.5 2 0 .6.2 1 .5 1.4C12 7 9 10 7 14c-1.6 3.2-3 4.6-4 5 3 1.5 9 .5 12.5-3.5 2.5-3 3-6.5 2.5-8.5.4-.4.7-1 .5-1.8-.2-1-1.2-1.7-2.5-2.2Z" />
        </svg>
      ))}
    </span>
  );
}

export { Glyph as FoodGlyph };
