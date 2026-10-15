"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
/** Where the choice is kept: next-themes' key, so a site that uses next-themes keeps one choice. */
const STORAGE_KEY = "theme";

/**
 * For a site where nothing else sets the theme before the page paints: inline it in <head> (app/layout.tsx) and a
 * visitor who chose dark never sees a white flash. Sites with next-themes don't need it.
 */
export const themeScript = `(function(){try{if(localStorage.getItem("${STORAGE_KEY}")==="dark"){var h=document.documentElement;h.classList.add("dark");h.style.colorScheme="dark"}}catch(e){}})();`;

/*
 * The truth is the `dark` class on <html>, as on every shadcn/ui site: whoever sets it (next-themes, your own toggle,
 * the switch in Marketly's menus), Marketly follows.
 */
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function getServerTheme(): Theme {
  return "light";
}
function applyTheme(next: Theme) {
  const html = document.documentElement;
  html.classList.toggle("dark", next === "dark");
  html.style.colorScheme = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* private mode: the choice lasts for the page only */
  }
}

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({ theme: "light", setTheme: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const setTheme = useCallback((next: Theme) => applyTheme(next), []);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
