"use client";

import { animate, motion, MotionConfig, useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import * as React from "react";
import { AccountCard, ProfileSwitcher } from "./account";
import { accentVars } from "./accents";
import { VelvetContext, type PopoverId, type VelvetContextValue } from "./context";
import { EdgeToggle } from "./edge-toggle";
import { GlassLayers, GlowDivider, useSheen } from "./glass";
import { BellButton, TrafficLights, Wordmark } from "./header";
import {
  finePointer,
  isTypingTarget,
  readStore,
  useControllable,
  useDirection,
  useIsoLayoutEffect,
  useLatest,
  useMediaQuery,
  useResolvedTheme,
  useStored,
  writeStore,
} from "./hooks";
import { defaultLabels } from "./labels";
import { Drawer, MenuTrigger } from "./mobile";
import { NavList } from "./nav";
import { NotificationsPopover } from "./notifications";
import { SearchRow, type SearchHandle } from "./search";
import type { VelvetItem, VelvetProfile, VelvetSidebarHandle, VelvetSidebarProps } from "./types";
import "./velvet-sidebar.css";

export const EXPANDED_WIDTH = 288;
export const COLLAPSED_WIDTH = 84;
const SHELL_SPRING = { type: "spring", stiffness: 300, damping: 34, mass: 1 } as const;

const FALLBACK_PROFILE: VelvetProfile = { id: "you", name: "You", avatar: "" };

/** The rows scroll on short screens: masked fades appear only on the sides that have more to show. */
function ScrollArea({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 2;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
      el.toggleAttribute("data-fade-top", top);
      el.toggleAttribute("data-fade-bottom", bottom);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className="vs-scroll">
      {children}
    </div>
  );
}

export const VelvetSidebar = React.forwardRef<VelvetSidebarHandle, VelvetSidebarProps>(
  function VelvetSidebar(props, ref) {
    const {
      brand,
      sections,
      theme = "auto",
      accent = "crimson",
      placement = "floating",
      side = "left",
      chrome = true,
      mobile = "drawer",
      peekOnHover = false,
      persistKey,
      search,
      notifications = [],
      profiles = [],
      footer,
      renderLink,
      onChrome,
      onLogout,
      onManageProfiles,
      verifyPin,
      className,
      style,
    } = props;

    const labels = React.useMemo(() => ({ ...defaultLabels, ...props.labels }), [props.labels]);
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const shellRef = React.useRef<HTMLElement | null>(null);
    const drawerShellRef = React.useRef<HTMLElement | null>(null);
    const reduced = useReducedMotion() ?? false;
    const resolved = useResolvedTheme(theme, rootRef);
    const dir = useDirection(rootRef);
    const phone = useMediaQuery("(max-width: 767px)");
    const isMobile = mobile === "drawer" && phone;
    const autoId = React.useId();
    const navId = props.id ?? `vs-${autoId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    // "left" is the start side: in RTL it mirrors. The free edge is the one facing the page.
    const startSide = side === "left";
    const edge: "left" | "right" = startSide === (dir === "ltr") ? "right" : "left";

    // ── Value ──
    const allItems = React.useMemo(() => sections.flatMap((s) => s.items), [sections]);
    const firstId = allItems.find((i) => !i.disabled && !i.action)?.id ?? "";
    const [value, setValue] = useControllable(props.value, props.defaultValue ?? firstId, props.onValueChange);

    // ── Collapsed: controlled, else the user's last choice (persisted), else the default (tablets start as a rail) ──
    const storedCollapsed = useStored(persistKey, "collapsed");
    const tablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
    const [chosenCollapsed, setChosenCollapsed] = React.useState<boolean | null>(null);
    const collapsed =
      props.collapsed ??
      chosenCollapsed ??
      (storedCollapsed !== null ? storedCollapsed === "1" : (props.defaultCollapsed ?? tablet));
    const onCollapsedChangeRef = useLatest(props.onCollapsedChange);
    const setCollapsedPersist = React.useCallback(
      (next: boolean) => {
        setChosenCollapsed(next);
        writeStore(persistKey, "collapsed", next ? "1" : "0");
        onCollapsedChangeRef.current?.(next);
      },
      [persistKey, onCollapsedChangeRef],
    );

    // ── Peek (the collapsed rail opens over the page on hover intent) ──
    const [peeking, setPeeking] = React.useState(false);
    const peekTimer = React.useRef<number | undefined>(undefined);
    React.useEffect(() => () => window.clearTimeout(peekTimer.current), []);
    const [prevCollapsed, setPrevCollapsed] = React.useState(collapsed);
    if (prevCollapsed !== collapsed) {
      setPrevCollapsed(collapsed);
      if (!collapsed) setPeeking(false);
    }

    const rail = !isMobile && collapsed && !peeking;

    // ── Widths: the slot (space the page gives up) and the frame (what you see; wider than the slot while peeking) ──
    const instant = React.useRef(true);
    const slotW = useMotionValue(collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH);
    const frameW = useMotionValue(collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH);
    const frameWpx = useMotionTemplate`${frameW}px`;
    useIsoLayoutEffect(() => {
      const slot = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
      const frame = rail ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
      if (instant.current || reduced) {
        slotW.jump(slot);
        frameW.jump(frame);
        return;
      }
      const a = animate(slotW, slot, SHELL_SPRING);
      const b = animate(frameW, frame, SHELL_SPRING);
      return () => {
        a.stop();
        b.stop();
      };
    }, [collapsed, rail, reduced, slotW, frameW]);
    React.useEffect(() => {
      // Everything after the first paint (and the restored state) animates.
      const raf = requestAnimationFrame(() => {
        instant.current = false;
      });
      return () => cancelAnimationFrame(raf);
    }, []);

    // ── Profiles: controlled, else the last pick (persisted), else the default ──
    const storedProfile = useStored(persistKey, "profile");
    const [chosenProfile, setChosenProfile] = React.useState<string | null>(null);
    const profileId =
      props.profileId ??
      chosenProfile ??
      (storedProfile && profiles.some((p) => p.id === storedProfile)
        ? storedProfile
        : (props.defaultProfileId ?? profiles[0]?.id ?? FALLBACK_PROFILE.id));
    const profile = profiles.find((p) => p.id === profileId) ?? profiles[0] ?? FALLBACK_PROFILE;
    const onProfileChangeRef = useLatest(props.onProfileChange);

    // ── Notifications: "seen" clears the bell's count, "read" clears each row's dot ──
    const [seen, setSeen] = React.useState<Set<string>>(() => new Set());
    const [read, setRead] = React.useState<Set<string>>(() => new Set());
    const unseen = notifications.filter((n) => n.unread && !read.has(n.id) && !seen.has(n.id)).length;

    // ── Popovers ──
    const [popover, setPopover] = React.useState<PopoverId | null>(null);
    const bellRef = React.useRef<HTMLButtonElement | null>(null);
    const cardRef = React.useRef<HTMLButtonElement | null>(null);
    const drawerBellRef = React.useRef<HTMLButtonElement | null>(null);
    const drawerCardRef = React.useRef<HTMLButtonElement | null>(null);
    const [prevRail, setPrevRail] = React.useState(rail);
    if (prevRail !== rail) {
      setPrevRail(rail);
      // The bell isn't on the rail: its popover closes with it.
      if (rail && popover === "notifications") setPopover(null);
    }

    const onNotesSeenRef = useLatest(props.onNotificationsSeen);
    React.useEffect(() => {
      if (popover !== "notifications") return;
      const ids = notifications.filter((n) => n.unread).map((n) => n.id);
      const t = window.setTimeout(() => {
        setSeen((prev) => new Set([...prev, ...ids]));
        onNotesSeenRef.current?.();
      }, 1200);
      return () => window.clearTimeout(t);
    }, [popover, notifications, onNotesSeenRef]);

    // ── Live region ──
    const [message, setMessage] = React.useState("");
    const announce = React.useCallback((m: string) => {
      setMessage("");
      window.setTimeout(() => setMessage(m), 40);
    }, []);

    // ── Drawer (phones) ──
    const [drawerWanted, setDrawerOpen] = React.useState(false);
    const drawerOpen = isMobile && drawerWanted;
    const triggerRef = React.useRef<HTMLButtonElement | null>(null);

    // ── First-visit hint on the edge toggle ──
    const [hint, setHint] = React.useState(false);
    React.useEffect(() => {
      if (readStore(persistKey, "hinted")) return;
      const show = window.setTimeout(() => setHint(true), 700);
      const hide = window.setTimeout(() => {
        setHint(false);
        writeStore(persistKey, "hinted", "1");
      }, 3100);
      return () => {
        window.clearTimeout(show);
        window.clearTimeout(hide);
      };
    }, [persistKey]);

    // ── Actions ──
    const searchRef = React.useRef<SearchHandle | null>(null);
    const drawerSearchRef = React.useRef<SearchHandle | null>(null);
    const toggle = React.useCallback(() => {
      setHint(false);
      setPeeking(false);
      const next = !collapsed;
      setCollapsedPersist(next);
      announce(next ? labels.collapsed : labels.expanded);
    }, [collapsed, setCollapsedPersist, announce, labels]);
    const expand = React.useCallback(() => {
      if (collapsed) toggle();
    }, [collapsed, toggle]);
    const collapse = React.useCallback(() => {
      if (!collapsed) toggle();
    }, [collapsed, toggle]);
    const focusSearch = React.useCallback(() => {
      if (isMobile) {
        setDrawerOpen(true);
        requestAnimationFrame(() => requestAnimationFrame(() => drawerSearchRef.current?.focus()));
        return;
      }
      searchRef.current?.focus();
    }, [isMobile]);

    React.useImperativeHandle(ref, () => ({ collapse, expand, toggle, focusSearch }), [collapse, expand, toggle, focusSearch]);

    const keys = useLatest({ toggle, focusSearch, isMobile, hasSearch: !!search });
    React.useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented) return;
        const k = keys.current;
        const mod = e.metaKey || e.ctrlKey;
        if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "b") {
          if (k.isMobile) return;
          e.preventDefault();
          k.toggle();
          return;
        }
        if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k" && k.hasSearch) {
          e.preventDefault();
          k.focusSearch();
          return;
        }
        if (mod || e.altKey || isTypingTarget(e.target)) return;
        if (e.key === "[" && !k.isMobile) {
          e.preventDefault();
          k.toggle();
        } else if (e.key === "/" && k.hasSearch) {
          e.preventDefault();
          k.focusSearch();
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [keys]);

    const onSelect = React.useCallback(
      (item: VelvetItem) => {
        setValue(item.id);
        if (isMobile) window.setTimeout(() => setDrawerOpen(false), 180);
      },
      [setValue, isMobile],
    );

    const pickProfile = (id: string) => {
      setChosenProfile(id);
      onProfileChangeRef.current?.(id);
      writeStore(persistKey, "profile", id);
      setPopover(null);
      const p = profiles.find((x) => x.id === id);
      if (p) announce(labels.switchedTo(p.name));
    };

    // ── Peek handlers ──
    const onFrameEnter = () => {
      if (!peekOnHover || !collapsed || isMobile || !finePointer()) return;
      window.clearTimeout(peekTimer.current);
      peekTimer.current = window.setTimeout(() => setPeeking(true), 350);
    };
    const onFrameLeave = () => {
      window.clearTimeout(peekTimer.current);
      if (!peeking) return;
      peekTimer.current = window.setTimeout(() => {
        // Stay open while a popover from the peeked panel is up.
        setPeeking(false);
      }, 250);
    };

    const sheen = useSheen(shellRef, !reduced && !isMobile);
    const portalTheme = resolved ?? (theme === "auto" ? "auto" : theme);
    const accentStyle = React.useMemo(() => accentVars(accent) as React.CSSProperties, [accent]);

    const getShell = React.useCallback(() => shellRef.current, []);
    const getDrawerShell = React.useCallback(() => drawerShellRef.current, []);
    const ctx: VelvetContextValue = {
      labels,
      brandName: brand.name,
      collapsed: rail,
      mode: "frame",
      edge,
      dir,
      reduced,
      shellRef,
      getShell,
      portal: { theme: portalTheme, style: accentStyle },
      announce,
      popover,
      setPopover,
    };
    const drawerCtx: VelvetContextValue = { ...ctx, collapsed: false, mode: "drawer", shellRef: drawerShellRef, getShell: getDrawerShell };

    const lights = {
      close: onChrome?.close,
      minimize: onChrome?.minimize ?? (rail ? undefined : collapse),
      zoom: onChrome?.zoom ?? (rail ? expand : undefined),
    };

    const panel = (where: "frame" | "drawer") => {
      const inDrawer = where === "drawer";
      const bRef = inDrawer ? drawerBellRef : bellRef;
      const cRef = inDrawer ? drawerCardRef : cardRef;
      return (
        <div className="vs-content">
          <div className="vs-top">
            {chrome ? <TrafficLights actions={inDrawer ? { close: () => setDrawerOpen(false) } : lights} /> : null}
            <div className="vs-header">
              <Wordmark name={brand.name} monogram={brand.monogram} logo={brand.logo} />
              <BellButton
                ref={bRef}
                count={unseen}
                expanded={popover === "notifications"}
                controls={`${navId}-notes`}
                onClick={() => setPopover((p) => (p === "notifications" ? null : "notifications"))}
              />
            </div>
            <GlowDivider />
            {profiles.length > 0 ? (
              <>
                <AccountCard
                  profile={profile}
                  open={popover === "profiles"}
                  onOpen={() => setPopover((p) => (p === "profiles" ? null : "profiles"))}
                  buttonRef={cRef}
                  controls={`${navId}-profiles`}
                />
                <GlowDivider />
              </>
            ) : null}
            {search ? (
              <SearchRow
                ref={inDrawer ? drawerSearchRef : searchRef}
                search={search}
                items={allItems}
                onNavigate={onSelect}
                onExpand={expand}
              />
            ) : null}
          </div>
          <ScrollArea>
            <NavList sections={sections} value={value} onSelect={onSelect} onLogout={onLogout} renderLink={renderLink} />
            {footer ? <div className="vs-footer">{footer}</div> : null}
          </ScrollArea>
          <ProfileSwitcher
            open={popover === "profiles"}
            anchorEl={() => cRef.current}
            profiles={profiles}
            current={profile.id}
            onPick={pickProfile}
            onClose={() => setPopover(null)}
            onManage={onManageProfiles}
            verifyPin={verifyPin}
            returnFocus={cRef}
            id={`${navId}-profiles`}
          />
          <NotificationsPopover
            open={popover === "notifications"}
            anchorEl={() => bRef.current}
            items={notifications}
            readIds={read}
            onRead={(id) => setRead((prev) => new Set([...prev, id]))}
            onReadAll={() => {
              const ids = notifications.filter((n) => n.unread).map((n) => n.id);
              setRead((prev) => new Set([...prev, ...ids]));
              announce(labels.markedRead(ids.length));
            }}
            onClose={() => setPopover(null)}
            returnFocus={bRef}
            id={`${navId}-notes`}
          />
        </div>
      );
    };

    return (
      <MotionConfig reducedMotion="user">
        <VelvetContext.Provider value={ctx}>
          <motion.div
            ref={rootRef}
            className={className ? `vs-root ${className}` : "vs-root"}
            data-vs-theme={theme}
            data-placement={placement}
            data-edge={edge}
            data-side={side}
            data-collapsed={rail ? "" : undefined}
            data-peek={peeking ? "" : undefined}
            data-mobile={mobile}
            style={{ ...accentStyle, ...style, width: slotW }}
          >
            <motion.div
              className="vs-frame"
              style={{ width: frameW, ["--vs-shell-w" as string]: frameWpx }}
              onPointerEnter={onFrameEnter}
              onPointerLeave={onFrameLeave}
            >
              <div className="vs-shadow" aria-hidden="true" />
              <nav
                ref={(el) => {
                  shellRef.current = el;
                }}
                id={navId}
                className="vs-shell"
                aria-label={labels.nav}
              >
                <GlassLayers sheen={sheen} />
                {panel("frame")}
              </nav>
              <EdgeToggle
                collapsed={collapsed}
                peeking={peeking}
                hint={hint && !isMobile}
                controls={navId}
                unread={unseen}
                onToggle={toggle}
                onPin={() => {
                  setPeeking(false);
                  setCollapsedPersist(false);
                }}
              />
            </motion.div>

            {mobile === "drawer" ? (
              <MenuTrigger ref={triggerRef} open={drawerOpen} onClick={() => setDrawerOpen(!drawerOpen)} controls={`${navId}-drawer`} />
            ) : null}
            <span className="vs-sr" role="status" aria-live="polite">
              {message}
            </span>
          </motion.div>

          {isMobile ? (
            <VelvetContext.Provider value={drawerCtx}>
              <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} returnFocus={triggerRef} id={`${navId}-drawer`}>
                <div className="vs-drawer__frame">
                  <div className="vs-shadow" aria-hidden="true" />
                  <nav
                    ref={(el) => {
                      drawerShellRef.current = el;
                    }}
                    className="vs-shell"
                    aria-label={labels.nav}
                  >
                    <GlassLayers sheen={sheen} />
                    {panel("drawer")}
                  </nav>
                </div>
              </Drawer>
            </VelvetContext.Provider>
          ) : null}
        </VelvetContext.Provider>
      </MotionConfig>
    );
  },
);
