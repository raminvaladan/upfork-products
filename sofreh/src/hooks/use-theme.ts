"use client";

/**
 * Light / dark / system, kept in localStorage ("sofreh:theme") and applied as the `dark` class on <html>.
 * The inline boot script in <head> applies it before the first paint; this store keeps it in sync after.
 */
import { useEffect } from "react";
import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";
export const THEME_KEY = "sofreh:theme";

const systemDark = () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
const read = (): ThemeMode => {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
};

type ThemeState = { theme: ThemeMode; resolvedTheme: "light" | "dark"; setTheme: (t: ThemeMode) => void };

export const useThemeStore = create<ThemeState>((set) => ({
  theme: "system",
  resolvedTheme: "light",
  setTheme: (theme) => {
    try {
      if (theme === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
    const resolvedTheme = theme === "system" ? (systemDark() ? "dark" : "light") : theme;
    apply(resolvedTheme);
    set({ theme, resolvedTheme });
  },
}));

function apply(mode: "light" | "dark") {
  const root = document.documentElement;
  root.classList.add("no-transitions");
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("no-transitions")));
}

export const useTheme = () => useThemeStore();

/** Mount once: reads the saved choice and follows the system when set to "system". */
export function ThemeSync() {
  useEffect(() => {
    const theme = read();
    const resolved = theme === "system" ? (systemDark() ? "dark" : "light") : theme;
    useThemeStore.setState({ theme, resolvedTheme: resolved });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (useThemeStore.getState().theme !== "system") return;
      const r = mq.matches ? "dark" : "light";
      apply(r);
      useThemeStore.setState({ resolvedTheme: r });
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return null;
}
