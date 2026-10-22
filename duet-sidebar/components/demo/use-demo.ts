"use client";

import * as React from "react";
import { TINTS, type DuetSidebarProps } from "@/components/duet-sidebar";
import { accountFor, LABELS, makeItems, type Lang } from "./data";

export type DemoTheme = "light" | "dark" | "system";
export type DemoTint = keyof typeof TINTS | "clear";

const KEY = "duet-demo-theme";
const listeners = new Set<() => void>();

/** Sets the page theme (a class on <html>) and remembers it. */
export function applyDemoTheme(choice: DemoTheme) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const el = document.documentElement;
  el.classList.toggle("dark", dark);
  el.classList.toggle("light", !dark);
  el.style.colorScheme = dark ? "dark" : "light";
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  listeners.forEach((cb) => cb());
}

function readChoice(): DemoTheme {
  try {
    return (localStorage.getItem(KEY) as DemoTheme) || "dark";
  } catch {
    return "dark";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", cb);
    mo.disconnect();
  };
}

/** The demo's theme choice and what the page actually shows (a .dark/.light class on <html> wins, then the system). */
export function useDemoTheme() {
  const choice = React.useSyncExternalStore(subscribe, readChoice, () => "dark" as DemoTheme);
  const shown = React.useSyncExternalStore(
    subscribe,
    () => {
      const el = document.documentElement;
      if (el.classList.contains("dark")) return "dark";
      if (el.classList.contains("light")) return "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    },
    () => "dark" as const,
  );
  return { choice, shown: shown as "light" | "dark", setChoice: applyDemoTheme };
}

const subscribeScheme = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Everything a demo can change, in one place, wired to the sidebar's real props.
 * `theme` gives the demo its own theme (starting there, whatever the page around it shows); without it the demo
 * follows the page (a .dark / .light class on <html>), as the showcase does.
 */
export function useDemoState(init: { pinned?: boolean; value?: string; theme?: DemoTheme } = {}) {
  const page = useDemoTheme();
  const [own, setOwn] = React.useState<DemoTheme | null>(init.theme ?? null);
  const systemDark = React.useSyncExternalStore(
    subscribeScheme,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => true,
  );
  const themeChoice: DemoTheme = own ?? page.choice;
  const shown: "light" | "dark" = own ? (own === "system" ? (systemDark ? "dark" : "light") : own) : page.shown;
  const setThemeChoice = (c: DemoTheme) => (own !== null ? setOwn(c) : page.setChoice(c));

  const [tint, setTint] = React.useState<DemoTint>("crimson");
  const [lang, setLang] = React.useState<Lang>("en");
  const [rtl, setRtl] = React.useState(false);
  const [autoplay, setAutoplay] = React.useState(true);
  const [captions, setCaptions] = React.useState(false);
  const [pinned, setPinned] = React.useState(init.pinned ?? false);
  const [search, setSearch] = React.useState(false);
  const [chrome, setChrome] = React.useState(true);
  const [dot, setDot] = React.useState(true);
  const [accountId, setAccountId] = React.useState("sami");
  const [value, setValue] = React.useState(init.value ?? "home");
  const [channel, setChannel] = React.useState<string | null>(null);

  const dir: "ltr" | "rtl" = rtl || lang === "fa" ? "rtl" : "ltr";
  const items = React.useMemo(() => makeItems(lang, dot), [lang, dot]);
  const account = React.useMemo(() => accountFor(accountId), [accountId]);
  const tintHex = tint === "clear" ? TINTS.crimson : TINTS[tint];

  const props: Partial<DuetSidebarProps> = {
    items,
    account,
    value,
    onValueChange: (v) => {
      setValue(v);
      if (v !== "subscriptions") setChannel(null);
    },
    pinned,
    onPinnedChange: setPinned,
    tint,
    chrome,
    search: search ? { onSubmit: () => {} } : false,
    labels: LABELS[lang],
    onAccountSwitch: setAccountId,
    onDotSeen: () => setDot(false),
    onChannelSelect: (c) => setChannel(c.id),
    onLogout: () => new Promise<void>((r) => setTimeout(r, 1100)),
    help: {
      about: "Playtide is a made-up video platform: the stage for Duet Sidebar, a glass dock and menu for React.",
      onFeedback: () => new Promise<void>((r) => setTimeout(r, 700)),
    },
  };

  return {
    themeChoice,
    setThemeChoice,
    shown,
    ownTheme: own !== null,
    tint,
    setTint,
    tintHex,
    lang,
    setLang,
    rtl,
    setRtl,
    dir,
    autoplay,
    setAutoplay,
    captions,
    setCaptions,
    pinned,
    setPinned,
    search,
    setSearch,
    chrome,
    setChrome,
    dot,
    setDot,
    value,
    setValue,
    channel,
    setChannel,
    props,
  };
}

export type DemoState = ReturnType<typeof useDemoState>;
