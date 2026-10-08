"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";

const KEY = "commander-hero-theme";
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
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

/** Demo only: switches the page (and the hero, which runs theme="auto" here) between light, system and dark. */
export function ThemeSwitch() {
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

  const options: { id: Choice; label: string; Icon: typeof Sun }[] = [
    { id: "light", label: "Light", Icon: Sun },
    { id: "system", label: "System", Icon: Monitor },
    { id: "dark", label: "Dark", Icon: Moon },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="fixed bottom-5 right-5 z-[80] flex gap-1 rounded-full border border-glass-border bg-[var(--cmd-glass-strong)] p-1 shadow-[var(--cmd-shadow)] backdrop-blur-xl"
    >
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={choice === id}
          aria-label={label}
          title={label}
          onClick={() => set(id)}
          className={`grid size-9 place-items-center rounded-full transition-colors sm:size-10 ${
            choice === id ? "bg-accent text-accent-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          <Icon size={17} strokeWidth={2} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
