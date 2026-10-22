"use client";

import * as React from "react";

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function readStore(key: string | undefined, field: string): string | null {
  if (!key) return null;
  try {
    return window.localStorage.getItem(`${key}:${field}`);
  } catch {
    return null;
  }
}

export function writeStore(key: string | undefined, field: string, value: string) {
  if (!key) return;
  try {
    window.localStorage.setItem(`${key}:${field}`, value);
  } catch {
    /* private mode or blocked storage: the sidebar simply forgets */
  }
  listeners.forEach((cb) => cb());
}

/** A remembered value: null on the server, without a key, and wherever storage is missing or blocked. */
export function usePersisted(key: string | undefined, field: string): string | null {
  return React.useSyncExternalStore(
    subscribe,
    () => readStore(key, field),
    () => null,
  );
}
