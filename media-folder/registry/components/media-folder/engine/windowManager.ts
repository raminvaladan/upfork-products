/**
 * The window manager: which windows are open, minimized or closed, their stacking order, which one has focus, which
 * one is expanded, which folder is selected. A plain store (subscribe / getState) so React reads it with
 * useSyncExternalStore and nothing here renders. Windows of every folder on a desktop share one z-order.
 */
export type WinStatus = "open" | "minimized" | "closed";

export type Win = {
  key: string;
  folder: string;
  item: string;
  status: WinStatus;
  z: number;
  /** Moved by the user: kept where it is when the layout runs again, until a tidy. */
  pinned: boolean;
  /** When it was minimized (orders the thumbnails peeking out of an open folder). */
  minimizedAt: number;
};

export type FolderState = { open: boolean; keys: string[] };

export type WmState = {
  wins: Readonly<Record<string, Win>>;
  folders: Readonly<Record<string, FolderState>>;
  focused: string | null;
  expanded: string | null;
  selected: string | null;
  topZ: number;
};

export const winKey = (folder: string, item: string) => `${folder}/${item}`;

export type WindowManager = ReturnType<typeof createWindowManager>;

export function createWindowManager() {
  let state: WmState = { wins: {}, folders: {}, focused: null, expanded: null, selected: null, topZ: 0 };
  let clock = 0;
  const listeners = new Set<() => void>();
  const commit = (next: Partial<WmState>) => {
    state = { ...state, ...next };
    for (const l of listeners) l();
  };
  const isVisible = (w: Win | undefined): w is Win => !!w && w.status === "open" && !!state.folders[w.folder]?.open;
  /** Visible windows, topmost first. */
  const order = () =>
    Object.values(state.wins)
      .filter(isVisible)
      .sort((a, b) => b.z - a.z)
      .map((w) => w.key);
  const topIn = (folder: string, except?: string) =>
    order().find((k) => k !== except && state.wins[k].folder === folder) ?? null;
  const patch = (key: string, p: Partial<Win>) => ({ ...state.wins, [key]: { ...state.wins[key], ...p } });

  const api = {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    isVisible: (key: string) => isVisible(state.wins[key]),
    order,

    /** Adds a folder (or updates its items); windows keep their state when the same item ids come back. */
    register(folder: string, items: string[], open = false) {
      const wins = { ...state.wins };
      const keys = items.map((id) => winKey(folder, id));
      for (const k of state.folders[folder]?.keys ?? []) if (!keys.includes(k)) delete wins[k];
      let z = state.topZ;
      keys.forEach((key, i) => {
        wins[key] ??= { key, folder, item: items[i], status: "open", z: ++z, pinned: false, minimizedAt: 0 };
      });
      commit({ wins, topZ: z, folders: { ...state.folders, [folder]: { open: state.folders[folder]?.open ?? open, keys } } });
    },
    unregister(folder: string) {
      const f = state.folders[folder];
      if (!f) return;
      const wins = { ...state.wins };
      for (const k of f.keys) delete wins[k];
      const folders = { ...state.folders };
      delete folders[folder];
      const gone = (k: string | null) => (k && !wins[k] ? null : k);
      commit({ wins, folders, focused: gone(state.focused), expanded: gone(state.expanded), selected: state.selected === folder ? null : state.selected });
    },

    /** Every window comes out (closed and minimized ones too); past `max`, the rest wait minimized in the folder. */
    openFolder(folder: string, max = Infinity) {
      const f = state.folders[folder];
      if (!f) return;
      const wins = { ...state.wins };
      let z = state.topZ;
      f.keys.forEach((key, i) => {
        const open = i < max;
        wins[key] = { ...wins[key], status: open ? "open" : "minimized", z: ++z, minimizedAt: open ? 0 : ++clock };
      });
      commit({ wins, topZ: z, folders: { ...state.folders, [folder]: { ...f, open: true } }, selected: folder });
    },
    closeFolder(folder: string) {
      const f = state.folders[folder];
      if (!f?.open) return;
      const mine = (k: string | null) => (k && state.wins[k]?.folder === folder ? null : k);
      commit({ folders: { ...state.folders, [folder]: { ...f, open: false } }, focused: mine(state.focused), expanded: mine(state.expanded) });
    },
    /** Open, but every window closed one by one: the folder shows an empty face. */
    isEmpty(folder: string) {
      const f = state.folders[folder];
      return !!f?.open && f.keys.every((k) => state.wins[k].status === "closed");
    },

    /** Brings a visible window to the front and makes it the active one. */
    focus(key: string) {
      const w = state.wins[key];
      if (!isVisible(w)) return;
      if (state.focused === key && w.z === state.topZ) return;
      const z = w.z === state.topZ ? w.z : state.topZ + 1;
      commit({ wins: patch(key, { z }), topZ: z, focused: key, selected: w.folder });
    },
    blur() {
      if (state.focused) commit({ focused: null });
    },
    close(key: string) {
      const w = state.wins[key];
      if (!w || w.status === "closed") return;
      const wins = patch(key, { status: "closed" });
      state = { ...state, wins };
      commit({ focused: state.focused === key ? topIn(w.folder) : state.focused, expanded: state.expanded === key ? null : state.expanded });
    },
    minimize(key: string) {
      const w = state.wins[key];
      if (!w || w.status !== "open") return;
      state = { ...state, wins: patch(key, { status: "minimized", minimizedAt: ++clock }) };
      commit({ focused: state.focused === key ? topIn(w.folder) : state.focused, expanded: state.expanded === key ? null : state.expanded });
    },
    /** Brings a minimized or closed window back (opening its folder if needed) and focuses it. */
    restore(key: string) {
      const w = state.wins[key];
      if (!w) return;
      const f = state.folders[w.folder];
      const z = state.topZ + 1;
      commit({
        wins: patch(key, { status: "open", z, minimizedAt: 0 }),
        topZ: z,
        focused: key,
        selected: w.folder,
        folders: f.open ? state.folders : { ...state.folders, [w.folder]: { ...f, open: true } },
      });
    },
    expand(key: string) {
      if (!isVisible(state.wins[key])) return;
      api.focus(key);
      commit({ expanded: key });
    },
    collapse() {
      if (state.expanded) commit({ expanded: null });
    },
    pin(key: string, pinned = true) {
      if (state.wins[key] && state.wins[key].pinned !== pinned) commit({ wins: patch(key, { pinned }) });
    },
    /** Un-pins every window of a folder (or of every folder) so the layout places them again. */
    tidy(folder?: string) {
      const wins = { ...state.wins };
      for (const w of Object.values(wins)) if ((!folder || w.folder === folder) && w.pinned) wins[w.key] = { ...w, pinned: false };
      commit({ wins });
    },
    select(folder: string | null) {
      if (state.selected !== folder) commit({ selected: folder });
    },
    /** Minimized windows of a folder, oldest first. */
    minimized(folder: string) {
      return (state.folders[folder]?.keys ?? [])
        .map((k) => state.wins[k])
        .filter((w) => w.status === "minimized")
        .sort((a, b) => a.minimizedAt - b.minimizedAt)
        .map((w) => w.key);
    },
    /** Windows of a folder that are not closed: the folder's badge. */
    count(folder: string) {
      return (state.folders[folder]?.keys ?? []).filter((k) => state.wins[k].status !== "closed").length;
    },
    /** The next window after `key` in a z-order snapshot, or null at the end (Tab then leaves the desktop). */
    step(snapshot: string[], key: string, dir: 1 | -1) {
      const i = snapshot.indexOf(key);
      const next = snapshot[i + dir];
      return i < 0 || !next || !isVisible(state.wins[next]) ? null : next;
    },
  };
  return api;
}
