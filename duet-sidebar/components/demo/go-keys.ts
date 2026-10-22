"use client";

import * as React from "react";

const KEYS: Record<string, string> = { h: "home", e: "explore", s: "shorts", u: "subscriptions" };

function typing(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

/** The demo's "G then H/E/S/U" shortcuts (the hints shown in the dock's tooltips). */
export function useGoKeys(go: (id: string) => void) {
  const goRef = React.useRef(go);
  React.useEffect(() => {
    goRef.current = go;
  });
  React.useEffect(() => {
    let armed = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "g") {
        armed = e.timeStamp;
        return;
      }
      if (armed && e.timeStamp - armed < 1200 && KEYS[k]) {
        e.preventDefault();
        goRef.current(KEYS[k]);
      }
      armed = 0;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
