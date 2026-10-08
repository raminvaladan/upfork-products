"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";

/** The nav's cart: where the thumbnails fly to. The badge bumps each time one lands. */
export function CartButton({ label, href = "/cart" }: { label: string; href?: string }) {
  const { count, bump, registerButton } = useCart();
  return (
    <a
      ref={registerButton}
      href={href}
      aria-label={label.replace("{count}", String(count))}
      className="relative grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-glass"
    >
      <ShoppingBag size={20} strokeWidth={2} aria-hidden="true" />
      <span
        key={bump}
        aria-hidden="true"
        className={`cmd-badge absolute right-0.5 top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-accent px-1 text-[11px] font-extrabold tabular-nums text-accent-ink ${
          count ? "" : "scale-0"
        } ${bump ? "cmd-badge-bump" : ""}`}
      >
        {count}
      </span>
    </a>
  );
}
