/* eslint-disable @next/next/no-img-element -- the photos are pre-sized WebP files (scripts/dish-photos.mjs); plain img + srcset works on any host */
"use client";

import photos from "@/config/dish-photos.json";
import type { CategoryKey } from "@/mock/types";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { DishArt, hasDishArt } from "./dish-art";
import { DishPlaceholder } from "./dish-placeholder";

/** Dishes with a real photo in public/images/dishes (credits in PHOTOS.md). */
export const hasDishPhoto = (itemId: string) => itemId in photos;

export function dishPhotoSrc(itemId: string, size: "sq" | "md" | "lg") {
  return size === "lg" ? `/images/dishes/${itemId}.webp` : `/images/dishes/${size}/${itemId}.webp`;
}

/**
 * A dish, the same way everywhere: its photo cropped round like a plate. A dish without a photo (one added in
 * the menu editor) gets its drawn cut-out on the category's plate tint, and failing that the designed plate
 * placeholder — never an empty grey box.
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
  /** Draw the soft category tint behind a drawn dish. */
  plate?: boolean;
  glow?: boolean;
  title?: string;
}) {
  const category = useDb((d) => d.items?.[itemId]?.categoryId) as CategoryKey | undefined;
  const photo = hasDishPhoto(itemId);
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {photo ? (
        <img
          src={dishPhotoSrc(itemId, size > 220 ? "lg" : size > 150 ? "md" : "sq")}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn(
            "size-full rounded-full object-cover",
            size >= 40
              ? "shadow-[0_6px_18px_-8px_rgb(40_20_0/0.55)] ring-1 ring-black/5 dark:ring-white/10"
              : "ring-1 ring-black/5 dark:ring-white/10",
          )}
        />
      ) : (
        <>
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
          {hasDishArt(itemId) ? (
            <DishArt itemId={itemId} size={size} />
          ) : (
            <DishPlaceholder category={category ?? "grill"} size={size} />
          )}
        </>
      )}
    </span>
  );
}

/**
 * The photo filling its box (cards, the guest menu, promo screens). `sizes` tells the browser how wide it shows,
 * so a card loads the 480 px file and a full-width hero the 960 px one. Renders nothing when there is no photo.
 */
export function DishPhoto({
  itemId,
  className,
  sizes = "(min-width: 768px) 240px, 50vw",
  eager,
  alt = "",
}: {
  itemId: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
  alt?: string;
}) {
  if (!hasDishPhoto(itemId)) return null;
  return (
    <img
      src={dishPhotoSrc(itemId, "md")}
      srcSet={`${dishPhotoSrc(itemId, "md")} 480w, ${dishPhotoSrc(itemId, "lg")} 960w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("size-full object-cover", className)}
    />
  );
}
