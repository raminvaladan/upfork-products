/**
 * Cross-tab sync with no backend: every committed change is broadcast as Immer patches on
 * BroadcastChannel("sofreh") (localStorage "storage" events as a fallback). One tab is the leader
 * (Web Locks): it runs the live simulation and writes the saved demo state.
 */
import type { Patch } from "immer";

export type SyncMessage =
  | { kind: "patches"; from: string; patches: Patch[]; label?: string }
  | { kind: "reset"; from: string; reason: string }
  | { kind: "hello"; from: string };

export const TAB_ID = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `tab-${Math.random().toString(36).slice(2)}`;
const CHANNEL = "sofreh";
const FALLBACK_KEY = "sofreh:bus";

type Listener = (msg: SyncMessage) => void;
type Outgoing = SyncMessage extends infer M ? (M extends SyncMessage ? Omit<M, "from"> : never) : never;

export function openChannel(onMessage: Listener) {
  let bc: BroadcastChannel | null = null;
  const handle = (msg: SyncMessage) => {
    if (msg && msg.from !== TAB_ID) onMessage(msg);
  };
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(CHANNEL);
    bc.onmessage = (e) => handle(e.data as SyncMessage);
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key !== FALLBACK_KEY || !e.newValue) return;
    try {
      handle(JSON.parse(e.newValue) as SyncMessage);
    } catch {
      /* a malformed message from another tab is ignored */
    }
  };
  if (!bc) window.addEventListener("storage", onStorage);
  return {
    post(msg: Outgoing) {
      const full = { ...msg, from: TAB_ID } as SyncMessage;
      if (bc) bc.postMessage(full);
      else {
        try {
          localStorage.setItem(FALLBACK_KEY, JSON.stringify(full));
        } catch {
          /* storage full or blocked: other tabs simply won't hear this one */
        }
      }
    },
    close() {
      bc?.close();
      window.removeEventListener("storage", onStorage);
    },
  };
}

/**
 * Calls `onLeader` once this tab holds the "sofreh-leader" lock. The lock is released when the tab closes,
 * and the next waiting tab takes over. Without Web Locks every tab leads (the simulation guards itself).
 */
export function electLeader(onLeader: () => void): () => void {
  let released = false;
  let release: (() => void) | undefined;
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    navigator.locks
      .request("sofreh-leader", () => {
        if (released) return undefined;
        onLeader();
        return new Promise<void>((resolve) => (release = resolve));
      })
      .catch(() => undefined);
  } else onLeader();
  return () => {
    released = true;
    release?.();
  };
}

const ALIVE_KEY = "sofreh:alive";

/** The leader stamps this every few seconds so a new tab knows whether others are open. */
export function heartbeat() {
  try {
    localStorage.setItem(ALIVE_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export function othersAlive(): boolean {
  try {
    return Date.now() - Number(localStorage.getItem(ALIVE_KEY) ?? 0) < 6000;
  } catch {
    return false;
  }
}
