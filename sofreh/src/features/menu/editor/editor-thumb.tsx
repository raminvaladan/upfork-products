"use client";

import { DishImage } from "@/components/media/dish-image";
import { DishPlaceholder } from "@/components/media/dish-placeholder";
import type { CategoryKey } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { isUpload, ItemThumb } from "../components/item-thumb";

/**
 * The dish as the editor currently has it: its first uploaded photo, else the drawn cut-out of a saved dish,
 * else (a new dish) the house plate for the chosen category.
 */
export function EditorThumb({ itemId, image, categoryId, size = 56, plate = true }: { itemId: string; image?: string; categoryId: string; size?: number; plate?: boolean }) {
  const saved = useDb((d) => !!d.items[itemId]);
  const key = useDb((d) => d.categories[categoryId]?.key) as CategoryKey | undefined;
  if (isUpload(image)) return <ItemThumb itemId={itemId} src={image} size={size} />;
  if (saved) return <DishImage itemId={itemId} size={size} plate={plate} />;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      {plate ? <span className="absolute inset-[4%] rounded-full" style={{ background: `radial-gradient(closest-side, var(--plate-${key ?? "grill"}) 0%, transparent 100%)` }} /> : null}
      <DishPlaceholder category={key ?? "grill"} size={size} />
    </span>
  );
}
