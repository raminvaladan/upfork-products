"use client";

import { MotionConfig, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useRef, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import type { Category, PetType } from "./hero-config";
import { icons } from "./icons";
import { PillRing } from "./PillRing";
import { useGazeTarget } from "./useGazeTarget";

const STORAGE_KEY = "commander-hero:pet-type";

/** The chosen pet type, remembered in localStorage (when the browser allows it). */
function createPetStore() {
  const listeners = new Set<() => void>();
  let memory: string | null = null;
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && fn();
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(fn);
        window.removeEventListener("storage", onStorage);
      };
    },
    get(): string | null {
      try {
        return window.localStorage.getItem(STORAGE_KEY) ?? memory;
      } catch {
        return memory;
      }
    },
    set(value: string) {
      memory = value;
      try {
        window.localStorage.setItem(STORAGE_KEY, value);
      } catch {
        /* private mode or blocked storage: the choice lasts for this page only */
      }
      listeners.forEach((fn) => fn());
    },
  };
}

const petStore = typeof window === "undefined" ? null : createPetStore();

type PetTypeValue = { value: PetType; setValue: (v: PetType) => void };

const PetTypeContext = createContext<PetTypeValue | null>(null);

export function usePetType(): PetTypeValue {
  const ctx = useContext(PetTypeContext);
  if (!ctx) throw new Error("usePetType must be used inside <PetTypeProvider>");
  return ctx;
}

export function PetTypeProvider({ initial, ids, children }: { initial: PetType; ids: readonly PetType[]; children: ReactNode }) {
  const stored = useSyncExternalStore(
    (fn) => petStore?.subscribe(fn) ?? (() => {}),
    () => petStore?.get() ?? null,
    () => null,
  );
  const value = stored && (ids as readonly string[]).includes(stored) ? (stored as PetType) : initial;
  const setValue = useCallback((v: PetType) => petStore?.set(v), []);
  const ctx = useMemo(() => ({ value, setValue }), [value, setValue]);
  // Motion inside the hero follows the visitor's reduced-motion setting.
  return (
    <PetTypeContext.Provider value={ctx}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </PetTypeContext.Provider>
  );
}

/**
 * A segmented radio group: the accent pill slides from one choice to the next; arrow keys move the choice and the
 * whole control is one tab stop.
 */
export function PetTypeChips({ categories, label }: { categories: readonly Category[]; label: string }) {
  const { value, setValue } = usePetType();
  const groupRef = useGazeTarget<HTMLDivElement>("pet-types");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (to: number) => {
    const i = (to + categories.length) % categories.length;
    setValue(categories[i].id);
    buttons.current[i]?.focus();
    buttons.current[i]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = categories.findIndex((c) => c.id === value);
    const keys: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: categories.length - 1,
    };
    if (e.key in keys) {
      e.preventDefault();
      move(keys[e.key]);
    }
  };

  return (
    <div ref={groupRef} className="cmd-seg-wrap">
      <PillRing id="cmd-ring-seg" radius={24.25} />
      <div role="radiogroup" aria-label={label} className="cmd-seg" onKeyDown={onKeyDown}>
        {categories.map((c, i) => {
          const Icon = icons[c.icon];
          const checked = c.id === value;
          return (
            <button
              key={c.id}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className="cmd-seg-opt"
              onClick={() => setValue(c.id)}
            >
              {checked && (
                <motion.span
                  layoutId="cmd-seg-pill"
                  className="cmd-seg-pill"
                  transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.9 }}
                />
              )}
              <span className="cmd-seg-icon">
                <Icon size={16} strokeWidth={2.1} aria-hidden="true" />
              </span>
              {c.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
