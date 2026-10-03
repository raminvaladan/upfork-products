"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "system" | "dark";

const STORAGE_KEY = "infall-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && matchMedia(DARK_QUERY).matches);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  applyTheme(theme);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  const media = matchMedia(DARK_QUERY);
  const onSystemChange = () => applyTheme(readTheme());
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    applyTheme(readTheme());
    notify();
  };
  listeners.add(notify);
  media.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

const icons: Record<Theme, React.ReactNode> = {
  light: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
  system: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
    </svg>
  ),
};

const options = [
  { value: "light", label: "Light theme" },
  { value: "system", label: "System theme" },
  { value: "dark", label: "Dark theme" },
] as const;

/**
 * Demo only: switches the page between light, dark and the system theme. Not part of the hero. It sits in the middle
 * of the hero's bar where the links fold away (under 900 px), else under the bar on the right, so it never covers the
 * menu or the readouts.
 */
export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);

  return (
    <div
      role="group"
      aria-label="Theme"
      className="fixed top-3.5 left-1/2 z-50 flex -translate-x-1/2 min-[900px]:top-[84px] min-[900px]:right-4 min-[900px]:left-auto min-[900px]:translate-x-0 gap-1 rounded-full border border-stone-900/10 bg-white/60 p-1 backdrop-blur-md dark:border-white/10 dark:bg-black/50"
    >
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className="grid size-8 cursor-pointer place-items-center rounded-full text-stone-500 transition-colors duration-200 hover:text-stone-950 focus-visible:outline-2 focus-visible:outline-amber-600 aria-pressed:bg-stone-900/5 aria-pressed:text-stone-950 dark:text-stone-400 dark:hover:text-white dark:focus-visible:outline-amber-300 dark:aria-pressed:bg-white/10 dark:aria-pressed:text-white [&_svg]:size-4"
        >
          {icons[value]}
        </button>
      ))}
    </div>
  );
}
