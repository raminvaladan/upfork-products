"use client";

/* eslint-disable @next/next/no-img-element -- uploaded photos are data URLs kept in the item, not static files */
import { DishImage } from "@/components/media/dish-image";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";

/** True for a photo the user uploaded (kept in the item as a data or object URL). */
export const isUpload = (src: string | undefined): src is string => !!src && (src.startsWith("data:") || src.startsWith("blob:"));

/**
 * A dish thumbnail: the item's primary uploaded photo when it has one (square, rounded), otherwise the drawn
 * cut-out on its plate tint (DishImage).
 */
export function ItemThumb({ itemId, src, size = 40, className, plate = true, title }: { itemId: string; src?: string; size?: number; className?: string; plate?: boolean; title?: string }) {
  const primary = useDb((d) => d.items?.[itemId]?.images?.[0]);
  const photo = src ?? primary;
  if (isUpload(photo))
    return (
      <span className={cn("relative inline-block shrink-0 overflow-hidden rounded-[22%] bg-muted shadow-xs ring-1 ring-black/5", className)} style={{ width: size, height: size }}>
        <img src={photo} alt={title ?? ""} width={size} height={size} className="size-full object-cover" draggable={false} />
      </span>
    );
  return <DishImage itemId={itemId} size={size} plate={plate} className={className} title={title} />;
}
