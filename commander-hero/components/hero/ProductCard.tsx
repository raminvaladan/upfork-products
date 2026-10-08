"use client";

import { Check, Plus, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useCart } from "../cart/CartProvider";
import { useOptionalGaze } from "./GazeProvider";
import type { HeroCopy, Product } from "./hero.config";
import { icons } from "./icons";
import { formatPrice } from "./search";
import { useGazeTarget } from "./useGazeTarget";

type Props = {
  /** The product in this slot; changing it cross-fades the card's contents while the glass stays put. */
  product: Product;
  copy: Pick<HeroCopy, "approved" | "addToCart">;
  index: number;
};

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * One "Inspected this week" card. The glass panel never unmounts (a fading parent would switch its backdrop blur
 * off and on again); only the layer inside it changes when the pet type does, old and new overlapping.
 */
export function ProductCard({ product, copy, index }: Props) {
  const ref = useGazeTarget<HTMLLIElement>(`card-${index}`);
  const thumbRef = useRef<HTMLDivElement>(null);
  const cart = useCart();
  const gaze = useOptionalGaze();

  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => setAdded(false), 1400);
    return () => window.clearTimeout(t);
  }, [added]);

  const add = () => {
    cart.add(product, thumbRef.current);
    gaze?.nod();
    setAdded(true);
  };

  // The ring and the glow follow the pointer across the card (only this card repaints).
  const onPointerMove = (e: PointerEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--cx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--cy", `${e.clientY - r.top}px`);
  };

  const Icon = icons[product.icon];
  const reviews = product.reviews.toLocaleString("en-US");

  return (
    <li ref={ref} className="cmd-card cmd-ringed" style={{ "--i": index } as CSSProperties} onPointerMove={onPointerMove}>
      <span className="cmd-card-glow" aria-hidden="true" />
      <span className="cmd-sheen" aria-hidden="true" />
      <AnimatePresence initial={false}>
        <motion.div
          key={product.id}
          className="cmd-card-inner"
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.55, ease, delay: 0.07 * index + 0.08 } }}
          exit={{ opacity: 0, y: -12, filter: "blur(6px)", transition: { duration: 0.24, ease, delay: 0.04 * index } }}
        >
          <div ref={thumbRef} className="cmd-thumb" style={{ "--t1": product.tone[0], "--t2": product.tone[1] } as CSSProperties}>
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.image} alt="" loading="lazy" />
            ) : (
              <Icon size={40} strokeWidth={1.6} aria-hidden="true" />
            )}
            <span className="cmd-stamp" aria-hidden="true">
              <Check size={10} strokeWidth={3.2} />
              {copy.approved}
            </span>
          </div>
          <div className="cmd-card-body">
            <a href={product.href} className="cmd-card-name">
              {product.name}
              <span className="sr-only">, {copy.approved.toLowerCase()}</span>
            </a>
            <p className="cmd-card-spec">{product.spec}</p>
            <div className="cmd-card-foot">
              <div className="min-w-0">
                <span className="cmd-price tabular-nums">{formatPrice(product.price, product.currency)}</span>
                <span className="cmd-rating">
                  <Star size={12} aria-hidden="true" />
                  <span>
                    {product.rating.toFixed(1)}
                    <span className="sr-only"> out of 5,</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {reviews}
                    <span className="sr-only"> reviews</span>
                  </span>
                </span>
              </div>
              <button
                type="button"
                className="cmd-add"
                data-added={added ? "" : undefined}
                aria-label={copy.addToCart.replace("{name}", product.name)}
                onClick={add}
              >
                <Plus className="cmd-add-plus" size={20} strokeWidth={2.4} aria-hidden="true" />
                <Check className="cmd-add-check" size={19} strokeWidth={2.8} aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </li>
  );
}
