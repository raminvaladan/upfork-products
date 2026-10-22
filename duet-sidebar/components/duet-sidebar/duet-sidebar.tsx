"use client";

import { AnimatePresence } from "motion/react";
import * as React from "react";
import { createBus, createDom, DuetContext, type DuetContextValue, type PopoverFrom, type Source, type ViewState } from "./context";
import { Dock } from "./dock";
import { useFinePointer, useIsoLayoutEffect, useLatest, useReducedMotion } from "./hooks/use-controllable";
import { useContainerMode, useDirection, useResolvedTheme } from "./hooks/use-environment";
import { useHotkeys } from "./hooks/use-hotkeys";
import { usePersisted, writeStore } from "./hooks/use-persisted";
import { focusItem } from "./hooks/use-roving-focus";
import { defaultLabels } from "./labels";
import { LightBridge } from "./light-bridge";
import { Tooltip } from "./popovers/tooltip";
import { resolveTint } from "./tints";
import type { DuetItem, DuetLinkProps, DuetSidebarHandle, DuetSidebarProps } from "./types";
import "./duet-sidebar.css";

const AccountPopover = React.lazy(() => import("./popovers/account-popover"));
const LogoutConfirm = React.lazy(() => import("./popovers/logout-confirm"));
const Mobile = React.lazy(() => import("./mobile/mobile"));
/** The panel loads on its own: when the browser is idle after mount, or on hover intent over the mark at the latest. */
const loadPanel = () => import("./panel");
const Panel = React.lazy(() => loadPanel().then((m) => ({ default: m.Panel })));

const defaultRenderLink = (props: DuetLinkProps) => <a {...props} />;

/** How long an unpinned panel waits after a choice, so the tile is seen landing before it folds. */
const CLOSE_AFTER_SELECT = 220;

/**
 * Duet Sidebar: a slim glass dock that is always there, and a menu panel that unfurls beside it from the brand mark.
 * One `items` array drives both, so they never disagree; one selection moves the dock's indicator and tile and the
 * panel's tile together.
 */
export function DuetSidebar(props: DuetSidebarProps & { ref?: React.Ref<DuetSidebarHandle> }) {
  const {
    brand,
    items,
    value: valueProp,
    defaultValue,
    onValueChange,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    pinned: pinnedProp,
    defaultPinned = false,
    onPinnedChange,
    closeOnSelect = true,
    account,
    onAccountSwitch,
    onLogout,
    settings,
    help,
    search = false,
    theme = "auto",
    tint = "crimson",
    chrome = true,
    bridge = true,
    layout = "auto",
    side = "left",
    persistKey,
    renderLink = defaultRenderLink,
    labels: labelsProp,
    onChannelSelect,
    onDotSeen,
    className,
    style,
    ref,
  } = props;

  const labels = React.useMemo(() => ({ ...defaultLabels, ...labelsProp }), [labelsProp]);
  const primary = React.useMemo(() => items.filter((i) => i.group === "primary"), [items]);
  const secondary = React.useMemo(() => items.filter((i) => i.group === "secondary"), [items]);

  // Created once: the shared elements (callback refs) and the hover bus. Read only in effects and handlers.
  const [dom] = React.useState(createDom);
  const [bus] = React.useState(createBus);
  const rootEl = dom.getter("root");

  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const resolved = useResolvedTheme(theme, rootEl);
  const dir = useDirection(rootEl);
  const { mode, room, ready } = useContainerMode(layout, rootEl);
  const edge = (side === "left") === (dir === "ltr") ? "left" : "right";
  const canPin = mode === "desktop";

  // ── value ────────────────────────────────────────────────────────────────────────
  const storedValue = usePersisted(persistKey, "value");
  const [innerValue, setInnerValue] = React.useState<string | undefined>(undefined);
  const knownStored = storedValue && items.some((i) => i.id === storedValue && !i.view && !i.action) ? storedValue : undefined;
  const value = valueProp ?? innerValue ?? knownStored ?? defaultValue ?? primary[0]?.id;

  // ── pinned ───────────────────────────────────────────────────────────────────────
  const storedPinned = usePersisted(persistKey, "pinned");
  const [innerPinned, setInnerPinned] = React.useState<boolean | undefined>(undefined);
  const pinnedValue = pinnedProp ?? innerPinned ?? (storedPinned === "1" ? true : storedPinned === "0" ? false : defaultPinned);
  const pinned = pinnedValue && canPin;

  // ── open, views, lists, layers ───────────────────────────────────────────────────
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const openValue = openProp ?? innerOpen;
  const open = openValue || pinned;
  const [openCount, setOpenCount] = React.useState(0);
  const [view, setView] = React.useState<ViewState>(null);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [accountFrom, setAccountFrom] = React.useState<PopoverFrom | null>(null);
  const [confirm, setConfirm] = React.useState<DuetContextValue["confirm"]>(null);

  // ── announcements ────────────────────────────────────────────────────────────────
  const [message, setMessage] = React.useState("");
  const announce = (m: string) => {
    // Clear first so the same words twice in a row are still read out.
    setMessage("");
    requestAnimationFrame(() => setMessage(m));
  };

  const callbacks = useLatest({ onValueChange, onOpenChange, onPinnedChange, onAccountSwitch, onLogout, onDotSeen });
  const closeTimer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const setPinned = (next: boolean) => {
    if (pinnedProp === undefined) setInnerPinned(next);
    writeStore(persistKey, "pinned", next ? "1" : "0");
    callbacks.current.onPinnedChange?.(next);
    if (next && openProp === undefined) setInnerOpen(true);
    if (next && !openValue) callbacks.current.onOpenChange?.(true);
    announce(next ? labels.menuPinned : labels.menuUnpinned);
  };

  const setOpen: DuetContextValue["setOpen"] = (next, how = {}) => {
    window.clearTimeout(closeTimer.current);
    const focus = how.focus ?? "none";
    if (next) {
      if (open) {
        if (focus === "menu") focusItem(dom.get("panelList"), value);
        return;
      }
      dom.setSquash(false);
      if (focus === "menu") dom.setFocus("menu");
      if (openProp === undefined) setInnerOpen(true);
      callbacks.current.onOpenChange?.(true);
      setOpenCount((c) => c + 1);
      announce(labels.menuOpened);
      return;
    }
    if (!open) return;
    dom.setSquash(!!how.squash);
    if (pinned) {
      if (pinnedProp === undefined) setInnerPinned(false);
      writeStore(persistKey, "pinned", "0");
      callbacks.current.onPinnedChange?.(false);
    }
    if (openProp === undefined) setInnerOpen(false);
    callbacks.current.onOpenChange?.(false);
    setView(null);
    setAccountFrom((f) => (f === "panel" || f === "sheet" ? null : f));
    announce(labels.menuClosed);
    if (focus === "logo") requestAnimationFrame(() => dom.get("logo")?.focus({ preventScroll: true }));
  };

  const switchAccount = (id: string) => {
    const next = account?.others?.find((o) => o.id === id);
    callbacks.current.onAccountSwitch?.(id);
    if (next) announce(labels.switchedTo(next.name));
  };

  const logout = async () => {
    await callbacks.current.onLogout?.();
  };

  // ── dots ─────────────────────────────────────────────────────────────────────────
  const [seen, setSeen] = React.useState<ReadonlySet<string>>(() => new Set());
  const dotKey = items
    .filter((i) => i.dot)
    .map((i) => i.id)
    .join(",");
  const [prevDotKey, setPrevDotKey] = React.useState(dotKey);
  const [news, setNews] = React.useState<{ text: string } | null>(null);
  if (dotKey !== prevDotKey) {
    // A dot that was cleared and comes back is news again.
    setPrevDotKey(dotKey);
    const now = new Set(dotKey.split(","));
    const before = new Set(prevDotKey.split(","));
    setSeen((s) => new Set([...s].filter((id) => now.has(id) && before.has(id))));
    const fresh = items.find((i) => i.dot && !before.has(i.id) && i.channels);
    if (fresh) setNews({ text: labels.newUploads(freshCount(fresh)) });
  }
  // "3 new uploads in Subscriptions" when a dot appears.
  React.useEffect(() => {
    if (!news) return;
    const raf = requestAnimationFrame(() => setMessage(news.text));
    return () => cancelAnimationFrame(raf);
  }, [news]);
  const dotVisible = (item: DuetItem) => !!item.dot && !seen.has(item.id);

  const setExpandedAndSee = (id: string | null) => {
    setExpanded(id);
    if (!id) return;
    setSeen((s) => (s.has(id) ? s : new Set(s).add(id)));
    callbacks.current.onDotSeen?.(id);
  };

  const viewInfo = (id: string) => {
    const item = items.find((i) => i.id === id);
    const v = item?.view;
    if (!item || !v) return null;
    return { item, title: typeof v === "object" ? v.title : item.label };
  };

  const pushView = (item: DuetItem) => {
    const info = viewInfo(item.id);
    if (!info) return;
    dom.setFocus("view");
    setView({ id: item.id });
    setAccountFrom(null);
    announce(labels.viewOpened(info.title));
  };

  const popView = () => {
    if (!view) return;
    const from = view.id;
    setView(null);
    requestAnimationFrame(() => focusItem(dom.get("panelList"), from));
  };

  const select: DuetContextValue["select"] = (id, from, el) => {
    const item = items.find((i) => i.id === id);
    if (!item || item.disabled) return;
    window.clearTimeout(closeTimer.current);
    if (item.view) {
      if (!open) setOpen(true);
      pushView(item);
      return;
    }
    if (item.action === "logout") {
      const source = from === "dock" || from === "bottom" ? "dock" : "panel";
      setAccountFrom(null);
      setConfirm({ from: source, anchor: () => el ?? (source === "dock" ? bus.dockEl(id) : bus.rowEl(id)) });
      return;
    }
    const fromMenu = from === "panel" || from === "sheet";
    if (item.channels?.length && fromMenu) {
      if (id === value) {
        setExpandedAndSee(expanded === id ? null : id);
        return;
      }
      setExpandedAndSee(id);
    }
    if (id !== value) {
      if (valueProp === undefined) setInnerValue(id);
      writeStore(persistKey, "value", id);
      callbacks.current.onValueChange?.(id);
    }
    const keepOpen = item.channels?.length && fromMenu;
    if (open && !pinned && closeOnSelect && !keepOpen && from !== "api") {
      const focus = from === "dock" || from === "bottom" ? "none" : "logo";
      closeTimer.current = window.setTimeout(() => setOpen(false, { focus }), CLOSE_AFTER_SELECT);
    }
  };

  useIsoLayoutEffect(() => {
    bus.sync(value, open);
  }, [bus, value, open]);

  // ── Esc, outside clicks, hotkeys ─────────────────────────────────────────────────
  const state = useLatest({ open, pinned, view, mode, setOpen, popView });
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const s = state.current;
      if (s.view) {
        e.preventDefault();
        s.popView();
      } else if (s.open && !s.pinned) {
        const root = dom.get("root");
        const active = document.activeElement;
        // Only an Esc that belongs to the sidebar (or to nothing in particular) closes it.
        if (active && active !== document.body && root && !root.contains(active)) return;
        e.preventDefault();
        s.setOpen(false, { focus: "logo" });
      }
    };
    const onPointer = (e: PointerEvent) => {
      const s = state.current;
      if (!s.open || s.pinned || s.mode === "mobile") return;
      const t = e.target as Element | null;
      if (!t || dom.get("root")?.contains(t) || t.closest?.(".duet-portal")) return;
      s.setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, [state, dom]);

  const focusSearch = () => {
    if (!search) return;
    const field = dom.get("search");
    if (open && field) {
      field.focus();
      return;
    }
    dom.setFocus("search");
    setView(null);
    setOpen(true);
  };

  useHotkeys({
    toggle: () => setOpen(!open, { focus: open ? "logo" : "menu" }),
    search: search ? focusSearch : undefined,
  });

  const handle = useLatest({ setOpen, open, setPinned, pinnedValue, focusSearch });
  React.useImperativeHandle(
    ref,
    () => ({
      open: () => handle.current.setOpen(true),
      close: () => handle.current.setOpen(false),
      toggle: () => handle.current.setOpen(!handle.current.open),
      pin: (v?: boolean) => handle.current.setPinned(v ?? !handle.current.pinnedValue),
      focusSearch: () => handle.current.focusSearch(),
    }),
    [handle],
  );

  // Publish the width the sidebar takes on its parent too, for layouts that place it out of flow.
  useIsoLayoutEffect(() => {
    const parent = dom.get("root")?.parentElement;
    if (!parent) return;
    const reserved = mode === "mobile" ? 0 : 48 + 95 + (pinned ? 65 + 430 : 0);
    parent.style.setProperty("--duet-reserved", `${reserved}px`);
    if (pinned) parent.setAttribute("data-duet-pinned", "");
    else parent.removeAttribute("data-duet-pinned");
  }, [mode, pinned, dom]);

  const tintHex = resolveTint(tint);
  const tintAttr = tintHex ? (tint in { crimson: 1, ocean: 1, violet: 1, graphite: 1 } ? String(tint) : "custom") : "clear";
  const tintStyle = { "--duet-tint": tintHex ?? "transparent" } as React.CSSProperties;
  const base = `duet-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const ctx: DuetContextValue = {
    brand,
    items,
    primary,
    secondary,
    labels,
    renderLink,
    search,
    settings,
    help,
    chrome,
    bridge,
    value,
    select,
    open,
    setOpen,
    pinned,
    canPin,
    setPinned,
    openCount,
    view,
    viewInfo,
    pushView,
    popView,
    expanded,
    setExpanded: setExpandedAndSee,
    dotVisible,
    freshCount,
    onChannelSelect,
    account,
    accountFrom,
    openAccount: (from) => {
      setConfirm(null);
      setAccountFrom(from);
    },
    closeAccount: () => setAccountFrom(null),
    switchAccount,
    confirm,
    askLogout: (from, anchor) => {
      setAccountFrom(null);
      setConfirm({ from, anchor });
    },
    closeConfirm: () => setConfirm(null),
    logout,
    mode,
    edge,
    dir,
    theme,
    resolved,
    tintAttr,
    reduced,
    fine,
    bus,
    dom,
    ids: { panel: `${base}-panel`, title: `${base}-title`, base },
    announce,
    portal: { theme, style: tintStyle, tint: tintAttr },
  };

  return (
    <DuetContext.Provider value={ctx}>
      <nav
        ref={dom.ref("root")}
        className={className ? `duet ${className}` : "duet"}
        aria-label={labels.nav}
        data-duet-theme={theme}
        data-duet-resolved={resolved ?? undefined}
        data-mode={mode}
        data-edge={edge}
        data-open={open ? "" : undefined}
        data-pinned={pinned ? "" : undefined}
        data-chrome={chrome ? "" : undefined}
        data-search={search ? "" : undefined}
        data-tint={tintAttr}
        data-ready={ready ? "" : undefined}
        dir={dir}
        style={{ ...tintStyle, ...(room ? { "--duet-room": `${room}px` } : null), ...style } as React.CSSProperties}
      >
        {mode === "mobile" ? (
          <React.Suspense fallback={null}>
            <Mobile />
          </React.Suspense>
        ) : (
          <DesktopPair />
        )}
        <div className="duet-sr" role="status" aria-live="polite" aria-atomic="true">
          {message}
        </div>
      </nav>
      {mode !== "mobile" && fine ? <Tooltip /> : null}
      {accountFrom && account ? (
        <React.Suspense fallback={null}>
          <AccountPopover />
        </React.Suspense>
      ) : null}
      {confirm ? (
        <React.Suspense fallback={null}>
          <LogoutConfirm />
        </React.Suspense>
      ) : null}
    </DuetContext.Provider>
  );
}

/** How many channels under an item have something new (fresh uploads or a live stream). */
function freshCount(item: DuetItem) {
  return item.channels?.filter((c) => c.fresh || c.live).length ?? 0;
}

function DesktopPair() {
  const ctx = React.useContext(DuetContext)!;
  React.useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => void loadPanel());
    return () => cancel(id);
  }, []);
  return (
    <div className="duet-pair">
      <Dock />
      {ctx.bridge ? <LightBridge /> : null}
      <AnimatePresence initial={false}>
        {ctx.open ? (
          <React.Suspense key="panel" fallback={null}>
            <Panel />
          </React.Suspense>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export type { PopoverFrom, Source };
