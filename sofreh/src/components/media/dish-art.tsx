/**
 * Drawn dish cut-outs: one recipe of shapes per dish (src/components/media/dish-art/*), one house style — warm
 * key light from the top-left, warm-white ceramic with a hairline saffron-gold rim, soft contact shadows.
 * Deterministic (scatter seeded by the dish id), server-render safe, gradient ids namespaced per instance.
 */
import { memo, useId, useMemo } from "react";
import { categoryDefs } from "@/mock/seed/menu-data";
import type { CategoryKey } from "@/mock/types";
import { cn } from "@/lib/utils";
import { createKit } from "./dish-art/kit";
import { recipes } from "./dish-art/recipes";

export const dishArtIds = Object.keys(recipes);

export function hasDishArt(itemId: string): boolean {
  return itemId in recipes;
}

const cleanId = (id: string) => id.replace(/[^a-zA-Z0-9]/g, "");

export const DishArt = memo(function DishArt({
  itemId,
  size,
  className,
  title,
  zoom = 1,
  shiftY = 0,
}: {
  itemId: string;
  size: number;
  className?: string;
  title?: string;
  /** Crop in like a photo (1.15 = 15 % closer), centred, then shifted by `shiftY` viewBox units. */
  zoom?: number;
  shiftY?: number;
}) {
  const uid = cleanId(useId());
  const span = 100 / zoom;
  const viewBox = `${(100 - span) / 2} ${(100 - span) / 2 + shiftY} ${span} ${span}`;
  const fine = size >= 64;
  const drawn = useMemo(() => {
    const recipe = recipes[itemId];
    if (!recipe) return null;
    const k = createKit(`d${uid}`, itemId, fine);
    const body = recipe(k);
    return { body, defs: k.defs() };
  }, [itemId, uid, fine]);
  if (!drawn) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={cn("shrink-0 overflow-visible", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-dish-art={itemId}
    >
      <defs>{drawn.defs}</defs>
      {drawn.body}
    </svg>
  );
});

const heroes = Object.fromEntries(categoryDefs.map((c) => [c.key, c.heroItem])) as Record<CategoryKey, string>;

/**
 * A category's iconic dish on a round tint (POS category rail, category cards, guest-menu chips).
 * The dish is drawn a little larger than its box would allow so it fills the disc like a cropped photo.
 */
export function CategoryHero({ category, size = 64, className, active, title }: { category: CategoryKey; size?: number; className?: string; active?: boolean; title?: string }) {
  const itemId = heroes[category];
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full", className)}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 50% 42%, color-mix(in oklch, var(--plate-${category}) 100%, white 25%) 0%, var(--plate-${category}) 58%, color-mix(in oklch, var(--plate-${category}-hue) 22%, var(--plate-${category})) 100%)`,
        boxShadow: active ? "inset 0 0 0 2px var(--primary)" : "inset 0 0 0 1px color-mix(in oklch, var(--plate-" + category + "-hue) 22%, transparent)",
      }}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-category-hero={category}
    >
      {itemId ? <DishArt itemId={itemId} size={size} zoom={1.14} shiftY={-1} className="overflow-hidden" /> : null}
    </span>
  );
}
