"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { flyToCart } from "./FlyToCart";
import { Toast } from "./Toast";

export type CartLine = { id: string; name: string; price: number; currency: string; qty: number };

type Addable = { id: string; name: string; price: number; currency: string };

type CartContextValue = {
  lines: CartLine[];
  /** Items whose flight has landed: what the badge shows. */
  count: number;
  /** Changes every time something lands, to replay the badge's bump. */
  bump: number;
  add(product: Addable, from?: HTMLElement | null): void;
  registerButton(el: HTMLElement | null): void;
};

const CartContext = createContext<CartContextValue | null>(null);

/** Without a provider the hero still works: adding only nods, nothing is counted. */
const NO_CART: CartContextValue = {
  lines: [],
  count: 0,
  bump: 0,
  add() {
    if (process.env.NODE_ENV !== "production") console.warn("CommanderHero: wrap the page in <CartProvider> to count added items.");
  },
  registerButton() {},
};

export function useCart(): CartContextValue {
  return useContext(CartContext) ?? NO_CART;
}

/** A demo cart: state in memory, the fly-to-cart flight, the badge bump and the confirmation toast. */
export function CartProvider({ children, toastMessage }: { children: ReactNode; toastMessage: string }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [count, setCount] = useState(0);
  const [bump, setBump] = useState(0);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const button = useRef<HTMLElement | null>(null);

  const registerButton = useCallback((el: HTMLElement | null) => {
    button.current = el;
  }, []);

  const add = useCallback(
    (product: Addable, from?: HTMLElement | null) => {
      setLines((current) => {
        const found = current.find((l) => l.id === product.id);
        if (found) return current.map((l) => (l.id === product.id ? { ...l, qty: l.qty + 1 } : l));
        return [...current, { ...product, qty: 1 }];
      });
      const land = () => {
        setCount((c) => c + 1);
        setBump((b) => b + 1);
      };
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Reduced motion keeps the badge bump and the toast, without the flight.
      if (!reduce && from && button.current) void flyToCart(from, button.current).then(land);
      else land();
      setToast({ id: Date.now(), message: toastMessage });
    },
    [toastMessage],
  );

  const hideToast = useCallback(() => setToast(null), []);

  const value = useMemo(() => ({ lines, count, bump, add, registerButton }), [lines, count, bump, add, registerButton]);

  return (
    <CartContext.Provider value={value}>
      {children}
      <Toast toast={toast} onDone={hideToast} />
    </CartContext.Provider>
  );
}
