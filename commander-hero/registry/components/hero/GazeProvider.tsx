"use client";

import { createContext, useCallback, useContext, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

/** The part of the gaze controller the rest of the hero talks to. */
export type GazeHandle = {
  setTarget(id: string, heroY: number): void;
  clearTarget(id: string): void;
  nod(): void;
};

type GazeContextValue = {
  heroRef: React.RefObject<HTMLElement | null>;
  /** The stage hands over its controller once the engine has loaded (and null when it goes away). */
  register(handle: GazeHandle | null): void;
  /** Look at an element: its vertical centre, relative to the hero. */
  setTarget(id: string, el: Element): void;
  clearTarget(id: string): void;
  nod(): void;
};

const GazeContext = createContext<GazeContextValue | null>(null);

export function useGaze(): GazeContextValue {
  const ctx = useContext(GazeContext);
  if (!ctx) throw new Error("useGaze must be used inside <GazeProvider>");
  return ctx;
}

/** The same, or null outside a hero: for pieces (such as product cards) that may also live elsewhere. */
export function useOptionalGaze(): GazeContextValue | null {
  return useContext(GazeContext);
}

type Props = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  "aria-label"?: string;
  "data-cmd-theme"?: string;
};

/** Renders the hero's <section> and lets anything inside steer the Commander's attention. */
export function GazeProvider({ children, ...rest }: Props) {
  const heroRef = useRef<HTMLElement | null>(null);
  const handle = useRef<GazeHandle | null>(null);
  // Targets set before the engine arrives are kept and handed over when it does.
  const pending = useRef(new Map<string, Element>());

  const heroY = useCallback((el: Element) => {
    const hero = heroRef.current;
    if (!hero) return null;
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2 - hero.getBoundingClientRect().top;
  }, []);

  const register = useCallback(
    (h: GazeHandle | null) => {
      handle.current = h;
      if (!h) return;
      for (const [id, el] of pending.current) {
        const y = heroY(el);
        if (y !== null) h.setTarget(id, y);
      }
    },
    [heroY],
  );

  const setTarget = useCallback(
    (id: string, el: Element) => {
      pending.current.set(id, el);
      const y = heroY(el);
      if (y !== null) handle.current?.setTarget(id, y);
    },
    [heroY],
  );

  const clearTarget = useCallback((id: string) => {
    pending.current.delete(id);
    handle.current?.clearTarget(id);
  }, []);

  const nod = useCallback(() => handle.current?.nod(), []);

  const value = useMemo(() => ({ heroRef, register, setTarget, clearTarget, nod }), [register, setTarget, clearTarget, nod]);

  return (
    <GazeContext.Provider value={value}>
      <section ref={heroRef} {...rest}>
        {children}
      </section>
    </GazeContext.Provider>
  );
}
