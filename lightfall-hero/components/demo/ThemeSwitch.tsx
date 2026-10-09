"use client";

import { useCallback, useSyncExternalStore, type ReactNode } from "react";

const KEY = "lightfall-demo-theme";
type Choice = "light" | "system" | "dark";

const listeners = new Set<() => void>();
const read = (): Choice => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
};

function apply(choice: Choice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const html = document.documentElement;
  html.classList.toggle("dark", dark);
  html.classList.toggle("light", !dark);
  html.style.colorScheme = dark ? "dark" : "light";
}

const ICONS: Record<Choice, ReactNode> = {
  light: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.2M8 13.3v1.2M1.5 8h1.2M13.3 8h1.2M3.4 3.4l.85.85M11.75 11.75l.85.85M3.4 12.6l.85-.85M11.75 4.25l.85-.85" />
    </>
  ),
  system: (
    <>
      <rect x="1.75" y="2.75" width="12.5" height="8.5" rx="1.5" />
      <path d="M5.5 13.75h5M8 11.25v2.5" />
    </>
  ),
  dark: <path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8Z" />,
};

/** Demo only: the page (and every hero on it, which run theme="auto") in light, system or dark. */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const choice = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onSystem = () => read() === "system" && apply("system");
      mq.addEventListener("change", onSystem);
      return () => {
        listeners.delete(fn);
        mq.removeEventListener("change", onSystem);
      };
    },
    read,
    () => "dark" as Choice,
  );

  const set = useCallback((c: Choice) => {
    try {
      localStorage.setItem(KEY, c);
    } catch {
      /* the choice lasts for this page only */
    }
    apply(c);
    listeners.forEach((fn) => fn());
  }, []);

  return (
    <div role="radiogroup" aria-label="Theme" className={`flex gap-0.5 rounded-full p-0.5 shadow-[inset_0_0_0_1px_var(--demo-line)] ${className}`}>
      {(["light", "system", "dark"] as const).map((id) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={choice === id}
          aria-label={id[0].toUpperCase() + id.slice(1)}
          title={id[0].toUpperCase() + id.slice(1)}
          onClick={() => set(id)}
          className={`demo-focus grid size-7 place-items-center rounded-full transition-colors ${
            choice === id ? "bg-ink text-page" : "text-ink-2 hover:text-ink"
          }`}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICONS[id]}
          </svg>
        </button>
      ))}
    </div>
  );
}
