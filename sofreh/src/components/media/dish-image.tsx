"use client";

import type { CategoryKey } from "@/mock/types";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { DishArt, hasDishArt } from "./dish-art";
import { DishPlaceholder } from "./dish-placeholder";

/**
 * A dish, the same way everywhere: the drawn cut-out on its category's plate tint. When a generated photo
 * exists in /public/images/dishes (see scripts/images) it can replace the drawing; a dish without either
 * gets the designed plate placeholder — never an empty grey box.
 */
export function DishImage({
  itemId,
  size = 96,
  className,
  plate = true,
  glow = true,
  title,
}: {
  itemId: string;
  size?: number;
  className?: string;
  /** Draw the soft category tint behind the dish. */
  plate?: boolean;
  glow?: boolean;
  title?: string;
}) {
  const category = useDb((d) => d.items?.[itemId]?.categoryId) as CategoryKey | undefined;
  return (
    <span className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: size, height: size }} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {plate ? (
        <span
          aria-hidden
          className="absolute inset-[4%] rounded-full"
          style={{
            background: `radial-gradient(closest-side, var(--plate-${category ?? "grill"}) 0%, color-mix(in oklch, var(--plate-${category ?? "grill"}) 70%, transparent) 62%, transparent 100%)`,
            opacity: glow ? 1 : 0.7,
          }}
        />
      ) : null}
      {hasDishArt(itemId) ? <DishArt itemId={itemId} size={size} /> : <DishPlaceholder category={category ?? "grill"} size={size} />}
    </span>
  );
}
