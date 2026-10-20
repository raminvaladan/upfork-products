"use client";

import * as React from "react";

export type DemoTheme = "light" | "dark" | "system";

const KEY = "velvet-demo-theme";

/** What the page around the demo looks like: a .dark/.light class on an ancestor wins, then the system. */
export function useAmbientTheme(): "light" | "dark" {
  const [theme, setTheme] = React.useState<"light" | "dark">("dark");
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const el = document.documentElement;
      const marked = el.classList.contains("dark") || el.dataset.theme === "dark"
        ? "dark"
        : el.classList.contains("light") || el.dataset.theme === "light"
          ? "light"
          : null;
      const body = document.body.classList.contains("dark") ? "dark" : document.body.classList.contains("light") ? "light" : null;
      setTheme(marked ?? body ?? (mq.matches ? "dark" : "light"));
    };
    read();
    mq.addEventListener("change", read);
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => {
      mq.removeEventListener("change", read);
      mo.disconnect();
    };
  }, []);
  return theme;
}

/** Sets the page theme (a class on <html>) and remembers it. Only the local demo pages offer this switch. */
export function applyDemoTheme(choice: DemoTheme) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const el = document.documentElement;
  el.classList.toggle("dark", dark);
  el.classList.toggle("light", !dark);
  el.style.colorScheme = dark ? "dark" : "light";
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  themeListeners.forEach((cb) => cb());
}

const themeListeners = new Set<() => void>();

/** The saved demo theme as an external store (null on the server). */
export function useStoredDemoTheme(): DemoTheme {
  return React.useSyncExternalStore(
    (cb) => {
      themeListeners.add(cb);
      return () => themeListeners.delete(cb);
    },
    readDemoTheme,
    () => "dark",
  );
}

export function readDemoTheme(): DemoTheme {
  try {
    return (localStorage.getItem(KEY) as DemoTheme) || "dark";
  } catch {
    return "dark";
  }
}
