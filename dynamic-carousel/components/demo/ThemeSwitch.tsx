"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Choice = "light" | "system" | "dark";
const KEY = "dynamic-carousel-theme";

function apply(choice: Choice) {
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const el = document.documentElement;
  el.classList.toggle("dark", dark);
  el.classList.toggle("light", !dark);
  el.style.colorScheme = dark ? "dark" : "light";
}

const read = (): Choice => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "system" ? v : "light";
  } catch {
    return "light";
  }
};

const noop = () => () => {};

const ICONS: Record<Choice, React.ReactNode> = {
  light: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
    </svg>
  ),
  system: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="3" width="12" height="8.5" rx="1.5" />
      <path d="M6 14h4M8 11.5V14" strokeLinecap="round" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
      <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" />
    </svg>
  ),
};

/** Light / system / dark for the demo page; the carousels set to theme="auto" follow it. */
export function ThemeSwitch() {
  const stored = useSyncExternalStore(noop, read, () => "light" as Choice);
  const [choice, setChoice] = useState<Choice | null>(null);
  const current = choice ?? stored;

  useEffect(() => {
    if (current !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [current]);

  return (
    <div role="radiogroup" aria-label="Theme" className="flex items-center gap-0.5 rounded-full border border-[#151515]/10 p-0.5 dark:border-[#f2f1ed]/12">
      {(["light", "system", "dark"] as const).map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={current === c}
          aria-label={c[0].toUpperCase() + c.slice(1)}
          tabIndex={current === c ? 0 : -1}
          onClick={() => {
            setChoice(c);
            apply(c);
            try {
              localStorage.setItem(KEY, c);
            } catch {}
          }}
          onKeyDown={(e) => {
            const order: Choice[] = ["light", "system", "dark"];
            const i = order.indexOf(c);
            const next = e.key === "ArrowRight" ? order[(i + 1) % 3] : e.key === "ArrowLeft" ? order[(i + 2) % 3] : null;
            if (!next) return;
            e.preventDefault();
            setChoice(next);
            apply(next);
            try {
              localStorage.setItem(KEY, next);
            } catch {}
            (e.currentTarget.parentElement?.querySelector(`[aria-label="${next[0].toUpperCase() + next.slice(1)}"]`) as HTMLElement | null)?.focus();
          }}
          className="grid size-8 place-items-center rounded-full text-[#151515]/60 transition-colors duration-200 hover:text-[#151515] aria-checked:bg-[#151515] aria-checked:text-[#fafaf8] dark:text-[#f2f1ed]/60 dark:hover:text-[#f2f1ed] dark:aria-checked:bg-[#f2f1ed] dark:aria-checked:text-[#0b0b0c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ef5a2a] [&>svg]:size-4"
        >
          {ICONS[c]}
        </button>
      ))}
    </div>
  );
}
