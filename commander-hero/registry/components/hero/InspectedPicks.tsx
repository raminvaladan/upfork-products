"use client";

import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import type { HeroCopy, Product } from "./hero-config";
import { usePetType } from "./PetTypeChips";
import { ProductCard } from "./ProductCard";

type Props = {
  products: readonly Product[];
  copy: Pick<HeroCopy, "picksTitle" | "picksLink" | "approved" | "addToCart">;
  slots?: number;
};

/**
 * Three picks for the chosen pet type. With fewer than three in that category, the best-rated others fill in,
 * so the row never changes size.
 */
export function InspectedPicks({ products, copy, slots = 3 }: Props) {
  const { value } = usePetType();
  const shown = useMemo(() => {
    const own = products.filter((p) => p.category === value);
    const rest = products.filter((p) => p.category !== value).sort((a, b) => b.rating - a.rating);
    return [...own, ...rest].slice(0, slots);
  }, [products, value, slots]);

  return (
    <div className="cmd-picks" data-cmd-gaze="picks">
      <div className="cmd-container">
        <div className="cmd-picks-head">
          <h2 className="cmd-picks-title">{copy.picksTitle}</h2>
          <a href={copy.picksLink.href} className="cmd-picks-link inline-flex items-center gap-1.5">
            {copy.picksLink.label}
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
        <ul className="cmd-cards">
          {shown.map((product, i) => (
            <ProductCard key={i} index={i} product={product} copy={copy} />
          ))}
        </ul>
      </div>
    </div>
  );
}
