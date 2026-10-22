"use client";

import { AnimatePresence, animate, motion, useMotionValue, type AnimationPlaybackControls } from "motion/react";
import * as React from "react";
import { Channels } from "./channels";
import { useDuet } from "./context";
import { Divider } from "./glass";
import { Magnifier, Pin } from "./glyphs";
import { ChevronLeft, ChevronRight } from "./marks";
import { useIsoLayoutEffect } from "./hooks/use-controllable";
import { focusItem, useRovingFocus } from "./hooks/use-roving-focus";
import { useScrollFade } from "./hooks/use-scroll-fade";
import { Avatar, Badge, Dots, preloadLayers, Roll } from "./parts";
import { GHOST, pageVariants, PUSH, ROW, TILE } from "./springs";
import type { DuetItem } from "./types";
import { ViewPage } from "./views/view-stack";

type Variant = "panel" | "sheet";

/** When each part of the panel arrives during the unfurl (seconds after it starts). */
const AT = { word: 0.12, menu: 0.18, divider: 0.2, rows: 0.22, step: 0.04 };

/** Everything inside the panel (and the phone sheet): header, the menu or a pushed view, and the profile row. */
export function MenuContent({ variant, entrance }: { variant: Variant; entrance: boolean }) {
  const ctx = useDuet();
  const rowCount = ctx.items.length + (ctx.search ? 1 : 0);
  // Rows stagger in only with the unfurl, not when coming back from a view.
  const [menuSeen, setMenuSeen] = React.useState(false);
  return (
    <>
      <div className="duet-panel-head">
        {variant === "panel" ? (
          <div className="duet-panel-top">
            {ctx.chrome ? <Dots interactive /> : null}
            {ctx.canPin ? <PinButton /> : null}
          </div>
        ) : null}
        <p className="duet-wordmark" id={ctx.ids.title}>
          <motion.span
            className="duet-wordmark-line"
            initial={entrance ? { y: "105%" } : false}
            animate={{ y: 0 }}
            transition={{ ...ROW, delay: AT.word }}
          >
            {ctx.brand.name}
          </motion.span>
        </p>
        {ctx.search ? <SearchField entrance={entrance} /> : null}
        <Crumb entrance={entrance} />
        <DrawnDivider className="duet-head-divider" entrance={entrance} />
      </div>
      <div className="duet-panel-body">
        <AnimatePresence initial={false} custom={ctx.view ? 1 : -1}>
          {ctx.view ? (
            <ViewPage key={`view-${ctx.view.id}`} />
          ) : (
            <MenuPage key="menu" entrance={entrance && !menuSeen} offset={ctx.search ? 1 : 0} onMounted={setMenuSeen} />
          )}
        </AnimatePresence>
      </div>
      {ctx.account ? (
        <div className="duet-panel-foot">
          <DrawnDivider className="duet-foot-divider" entrance={entrance} />
          <Arrive entrance={entrance} delay={AT.rows + rowCount * AT.step}>
            <ProfileRow from={variant === "sheet" ? "sheet" : "panel"} />
          </Arrive>
        </div>
      ) : null}
    </>
  );
}

/** Fades and rises into place during the unfurl; static otherwise. */
function Arrive({ entrance, delay, children }: { entrance: boolean; delay: number; children: React.ReactNode }) {
  if (!entrance) return <>{children}</>;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...ROW, delay }}>
      {children}
    </motion.div>
  );
}

function DrawnDivider({ className, entrance }: { className: string; entrance: boolean }) {
  if (!entrance) return <Divider className={className} />;
  return (
    <motion.div
      className={`duet-divider ${className}`}
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1], delay: AT.divider }}
    />
  );
}

function PinButton() {
  const ctx = useDuet();
  return (
    <button
      type="button"
      className="duet-pin"
      aria-pressed={ctx.pinned}
      aria-label={ctx.pinned ? ctx.labels.unpin : ctx.labels.pin}
      onClick={() => ctx.setPinned(!ctx.pinned)}
    >
      <Pin />
    </button>
  );
}

/** "MENU", or "‹ MENU / SETTINGS" while a view is pushed. The letters settle from wide spacing as the panel opens. */
function Crumb({ entrance }: { entrance: boolean }) {
  const ctx = useDuet();
  const word = ctx.labels.menuTitle;
  return (
    <div className="duet-crumb">
      <AnimatePresence initial={false} mode="popLayout">
        {ctx.view ? (
          <motion.span
            key="crumb"
            style={{ display: "inline-flex", alignItems: "center" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <button type="button" className="duet-crumb-back" aria-label={ctx.labels.back} onClick={ctx.popView}>
              <ChevronLeft />
              <span aria-hidden="true">{word}</span>
            </button>
            <span className="duet-crumb-sep" aria-hidden="true">
              /
            </span>
            <span className="duet-crumb-current">{ctx.viewInfo(ctx.view.id)?.title}</span>
          </motion.span>
        ) : (
          <motion.span key="menu" className="duet-crumb-letters" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            <span className="duet-sr">{word}</span>
            {[...word].map((ch, i) => (
              <motion.span
                key={i}
                className="duet-crumb-letter"
                aria-hidden="true"
                // Letter-spacing settles from 0.45em to 0.2em: drawn as each letter sliding in (transform only).
                initial={entrance ? { opacity: 0, x: `${(i * 0.25).toFixed(2)}em` } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...ROW, delay: AT.menu }}
              >
                {ch}
              </motion.span>
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function SearchField({ entrance }: { entrance: boolean }) {
  const ctx = useDuet();
  const config = ctx.search || {};
  const [q, setQ] = React.useState("");
  return (
    <Arrive entrance={entrance} delay={AT.rows}>
      <form
        className="duet-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) config.onSubmit?.(q.trim());
        }}
      >
        <Magnifier />
        <input
          ref={ctx.dom.ref("search")}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={config.placeholder ?? ctx.labels.searchPlaceholder(ctx.brand.name)}
          aria-label={ctx.labels.searchLabel}
          enterKeyHint="search"
          onKeyDown={(e) => {
            if (e.key === "Escape" && q) {
              // First Esc clears, the next one closes.
              e.preventDefault();
              e.stopPropagation();
              setQ("");
            }
          }}
        />
        <kbd className="duet-kbd" aria-hidden="true">
          /
        </kbd>
      </form>
    </Arrive>
  );
}

/** The list of rows: one tab stop, ↑/↓ inside, ← back to the dock, → opens a row's channels. */
function MenuPage({ entrance: entranceProp, offset, onMounted }: { entrance: boolean; offset: number; onMounted: (v: boolean) => void }) {
  const ctx = useDuet();
  const { dom, primary, secondary, bus, value } = ctx;
  const [entrance] = React.useState(entranceProp);
  React.useEffect(() => onMounted(true), [onMounted]);
  const list = dom.getter("panelList");
  useScrollFade(list, [ctx.expanded]);

  const ghostY = useMotionValue(0);
  const ghostO = useMotionValue(0);
  const ghostAnims = React.useRef<AnimationPlaybackControls[]>([]);

  React.useEffect(() => {
    const ghost = (id: string | null, strength: number) => {
      ghostAnims.current.forEach((a) => a.stop());
      const el = id && id !== bus.active() ? bus.rowEl(id) : null;
      if (!el) {
        ghostAnims.current = [animate(ghostO, 0, { duration: 0.18, ease: "easeOut" })];
        return;
      }
      const y = el.offsetTop;
      const visible = ghostO.get() > 0.05;
      if (!visible || ctx.reduced) ghostY.set(y);
      ghostAnims.current = [
        ...(visible && !ctx.reduced ? [animate(ghostY, y, GHOST)] : []),
        animate(ghostO, strength, { duration: 0.12, ease: "easeOut" }),
      ];
    };
    bus.setGhost(ghost);
    const running = ghostAnims;
    return () => {
      bus.clearGhost(ghost);
      running.current.forEach((a) => a.stop());
    };
  }, [bus, ghostY, ghostO, ctx.reduced]);

  // Never over the active tile: when the selection lands on the hovered row, the ghost steps aside.
  React.useEffect(() => {
    bus.ghost(null, 0);
  }, [value, bus]);

  const roving = useRovingFocus(list, {
    dir: ctx.edge === "left" ? "ltr" : "rtl",
    onForward: (el) => {
      const id = el.dataset.duetId;
      const item = ctx.items.find((i) => i.id === id);
      if (item?.channels?.length && ctx.expanded !== id) {
        ctx.setExpanded(item.id);
        return true;
      }
      return false;
    },
    onBackward: (el) => {
      const id = el.dataset.duetId;
      const channelOf = el.dataset.duetChannelOf;
      if (channelOf) {
        ctx.setExpanded(null);
        focusItem(list(), channelOf);
        return true;
      }
      if (id && ctx.expanded === id) {
        ctx.setExpanded(null);
        return true;
      }
      if (ctx.mode === "mobile") return false;
      return focusItem(dom.get("dockList"), id && bus.hasDock(id) ? id : value);
    },
  });

  // Where focus goes once the panel has opened.
  useIsoLayoutEffect(() => {
    // Taken inside the frame, so React's dev double effects (run, clean up, run) still move focus once.
    const raf = requestAnimationFrame(() => {
      const want = dom.takeFocus((v) => v !== "view");
      if (!want) return;
      if (want === "search") dom.get("search")?.focus();
      else focusItem(dom.get("panelList"), want.startsWith("row:") ? want.slice(4) : bus.active());
    });
    return () => cancelAnimationFrame(raf);
  }, [dom, bus]);

  const stop = value && ctx.items.some((i) => i.id === value) ? value : primary[0]?.id;
  const sign = ctx.edge === "left" ? 1 : -1;

  return (
    <motion.div
      className="duet-page"
      custom={-1}
      variants={pageVariants(sign, ctx.reduced)}
      initial="enter"
      animate="center"
      exit="exit"
      transition={PUSH}
    >
      <div
        ref={dom.ref("panelList")}
        className="duet-scroll"
        onKeyDown={roving.onKeyDown}
        onFocus={roving.onFocus}
        onPointerLeave={() => {
          bus.ghost(null, 0);
          bus.fromPanel(null);
        }}
      >
        <div className="duet-rows">
          <motion.div className="duet-ghost" aria-hidden="true" style={{ y: ghostY, opacity: ghostO }} />
          <ul className="duet-row-list">
            {primary.map((item, i) => (
              <Row key={item.id} item={item} stop={stop === item.id} entrance={entrance} index={i + offset} />
            ))}
          </ul>
          {secondary.length ? (
            <>
              <DrawnDivider className="duet-rows-divider" entrance={entrance} />
              <ul className="duet-row-list">
                {secondary.map((item, i) => (
                  <Row key={item.id} item={item} stop={stop === item.id} entrance={entrance} index={primary.length + i + offset} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

function Row({ item, stop, entrance, index }: { item: DuetItem; stop: boolean; entrance: boolean; index: number }) {
  const ctx = useDuet();
  const { bus, labels } = ctx;
  const active = item.id === ctx.value && !item.view && !item.action;
  const dot = ctx.dotVisible(item);
  const hasChannels = !!item.channels?.length;
  const expanded = hasChannels && ctx.expanded === item.id;
  const Icon = item.icon;
  const listId = `${ctx.ids.base}-channels-${item.id}`;

  const liRef = (el: HTMLLIElement | null) => {
    bus.register("rows", item.id, el);
  };

  const onClick = (e: React.MouseEvent) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.view || item.action) e.preventDefault();
    if (item.action === "logout") preloadLayers();
    ctx.select(item.id, ctx.mode === "mobile" ? "sheet" : "panel", e.currentTarget as HTMLElement);
  };

  const content = (
    <>
      {active ? (
        ctx.reduced ? (
          <motion.span className="duet-row-tile" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12 }}>
            <span className="duet-row-chevron">
              <ChevronRight />
            </span>
          </motion.span>
        ) : (
          <motion.span layoutId={`${ctx.ids.base}-row-tile`} className="duet-row-tile" aria-hidden="true" transition={TILE}>
            <span className="duet-row-chevron">
              <ChevronRight />
            </span>
          </motion.span>
        )
      ) : null}
      <span className="duet-row-content">
        <span className="duet-row-glyph">
          <Icon filled={active} />
        </span>
        <span className="duet-row-label">{item.label}</span>
        <span className="duet-row-end">
          {item.badge ? <Badge count={item.badge} className="duet-badge duet-row-badge" /> : null}
          <AnimatePresence initial={false}>
            {dot ? (
              <motion.span
                key="dot"
                className="duet-row-dot"
                aria-hidden="true"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.2, opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            ) : null}
          </AnimatePresence>
          {hasChannels ? (
            <span
              className="duet-caret"
              aria-hidden="true"
              onClick={(e) => {
                // The caret opens the list without choosing the row.
                e.preventDefault();
                e.stopPropagation();
                ctx.setExpanded(expanded ? null : item.id);
              }}
            >
              <ChevronRight />
            </span>
          ) : null}
        </span>
      </span>
    </>
  );

  const fresh = ctx.freshCount(item);
  const common = {
    className: "duet-row",
    "data-roving": "",
    "data-duet-id": item.id,
    tabIndex: stop ? 0 : -1,
    "aria-disabled": item.disabled ? (true as const) : undefined,
    "aria-expanded": hasChannels ? expanded : undefined,
    "aria-controls": hasChannels && expanded ? listId : undefined,
    "aria-haspopup": item.action === "logout" ? ("dialog" as const) : undefined,
    "aria-describedby": undefined,
  };
  const srExtra = dot && fresh ? <span className="duet-sr">, {labels.freshShort(fresh)}</span> : null;

  const el =
    item.href && !item.view && !item.action ? (
      ctx.renderLink({
        ...common,
        href: item.href,
        "aria-current": active ? "page" : undefined,
        onClick,
        children: (
          <>
            {content}
            {srExtra}
          </>
        ),
      })
    ) : (
      <button type="button" {...common} aria-current={active ? "page" : undefined} onClick={onClick}>
        {content}
        {srExtra}
      </button>
    );

  const body = (
    <li
      ref={liRef}
      className="duet-row-li"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        bus.ghost(item.id, 1);
        bus.fromPanel(item.id);
      }}
    >
      {el}
      {hasChannels ? <Channels item={item} open={expanded} id={listId} /> : null}
    </li>
  );

  if (!entrance) return body;
  return (
    <motion.li
      ref={liRef}
      className="duet-row-li"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...ROW, delay: AT.rows + index * AT.step }}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        bus.ghost(item.id, 1);
        bus.fromPanel(item.id);
      }}
    >
      {el}
      {hasChannels ? <Channels item={item} open={expanded} id={listId} /> : null}
    </motion.li>
  );
}

/** The account row closing the panel: it opens the account popover upward. */
function ProfileRow({ from }: { from: "panel" | "sheet" }) {
  const ctx = useDuet();
  const account = ctx.account!;
  const open = ctx.accountFrom === from;
  return (
    <button
      ref={ctx.dom.ref("profile")}
      type="button"
      className="duet-profile"
      aria-haspopup="dialog"
      aria-expanded={open}
      onPointerEnter={preloadLayers}
      onClick={() => (open ? ctx.closeAccount() : ctx.openAccount(from))}
    >
      <Avatar src={account.avatar} name={account.name} className="duet-profile-avatar" />
      <span className="duet-profile-text">
        <span className="duet-sr">{ctx.labels.account}: </span>
        <span className="duet-profile-name">
          <Roll text={account.name} />
        </span>
        {account.plan ? (
          <span className="duet-profile-plan">
            <span className="duet-sr">, </span>
            {account.plan}
          </span>
        ) : null}
      </span>
      <span className="duet-profile-chevron" aria-hidden="true">
        <ChevronRight />
      </span>
    </button>
  );
}
