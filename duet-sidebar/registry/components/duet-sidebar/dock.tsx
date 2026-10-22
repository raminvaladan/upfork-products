"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { BrandMark, CustomMark } from "./brand-mark";
import { useDuet } from "./context";
import { Divider, Slab } from "./glass";
import { focusItem, useRovingFocus } from "./hooks/use-roving-focus";
import { useScrollFade } from "./hooks/use-scroll-fade";
import { useSheen } from "./hooks/use-sheen";
import { Indicator } from "./indicator";
import { Avatar, Badge, Dots, preloadImages, preloadLayers } from "./parts";
import { TILE } from "./springs";
import type { DuetItem } from "./types";

/** The slim slab that is always there: dots, the mark that opens the panel, the icons, the account. */
export function Dock() {
  const ctx = useDuet();
  const { dom, primary, secondary, labels, account, value, bus } = ctx;
  const sheen = useSheen(dom.getter("dock"), ctx.fine && !ctx.reduced);
  useScrollFade(dom.getter("dockList"), [primary.length, secondary.length]);

  const roving = useRovingFocus(dom.getter("dockList"), {
    // The arrow toward the panel (→ when the dock is on the left) opens it on the matching row.
    dir: ctx.edge === "left" ? "ltr" : "rtl",
    onForward: (el) => {
      const id = el.dataset.duetId;
      if (!id) return false;
      if (ctx.open && focusItem(dom.get("panelList"), id)) return true;
      dom.setFocus(`row:${id}`);
      ctx.setOpen(true);
      return true;
    },
  });

  const dockIds = [...primary, ...secondary].map((i) => i.id);
  const stop = value && dockIds.includes(value) ? value : dockIds[0];

  const onLeave = () => {
    bus.fromDock(null);
    bus.tooltip()?.hide();
  };

  return (
    <Slab
      ref={dom.ref("dock")}
      className="duet-dock"
      sheen={sheen}
      after={
        <Indicator
          axis="y"
          length={30}
          container={dom.getter("dock")}
          target={() => bus.dockEl(value)}
          scroller={dom.getter("dockList")}
          value={value}
          reduced={ctx.reduced}
        />
      }
    >
      <div className="duet-dock-inner">
        {ctx.chrome ? <Dots /> : null}
        <div className="duet-mark-box">
          <MarkButton />
        </div>
        <Divider className="duet-dock-line" />
        <div
          ref={dom.ref("dockList")}
          className="duet-dock-scroll"
          role="group"
          aria-label={labels.dock}
          onKeyDown={roving.onKeyDown}
          onFocus={roving.onFocus}
          onPointerLeave={onLeave}
        >
          <ul className="duet-dock-list">
            {primary.map((item) => (
              <DockItem key={item.id} item={item} stop={stop === item.id} />
            ))}
          </ul>
          {secondary.length ? (
            <>
              <Divider className="duet-dock-line" />
              <ul className="duet-dock-list">
                {secondary.map((item) => (
                  <DockItem key={item.id} item={item} stop={stop === item.id} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
        {account ? <DockAvatar /> : null}
      </div>
    </Slab>
  );
}

function MarkButton() {
  const ctx = useDuet();
  const { dom, labels, open, brand, account, items } = ctx;
  const warm = () => {
    preloadLayers();
    preloadImages([account?.avatar, ...items.flatMap((i) => i.channels?.map((c) => c.avatar) ?? [])]);
  };
  return (
    <button
      ref={dom.ref("logo")}
      type="button"
      className="duet-mark"
      aria-expanded={open}
      aria-controls={open ? ctx.ids.panel : undefined}
      aria-label={open ? labels.closeMenu : labels.openMenu}
      onPointerEnter={warm}
      onFocus={warm}
      onClick={() => ctx.setOpen(!open, { focus: open ? "logo" : "menu" })}
    >
      {brand.mark ? <CustomMark mark={brand.mark} open={open} /> : <BrandMark open={open} />}
    </button>
  );
}

function DockItem({ item, stop }: { item: DuetItem; stop: boolean }) {
  const ctx = useDuet();
  const { bus, labels } = ctx;
  const active = item.id === ctx.value && !item.view && !item.action;
  const dot = ctx.dotVisible(item);
  const fresh = ctx.freshCount(item);
  const Icon = item.icon;
  const liRef = (el: HTMLLIElement | null) => {
    bus.register("dock", item.id, el);
  };

  const tip = dot && fresh ? labels.newCount(item.label, fresh) : item.label;
  const show = (el: HTMLElement) => {
    if (!ctx.open) bus.tooltip()?.show(el, tip, item.shortcut);
  };

  const onClick = (e: React.MouseEvent) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (item.view || item.action) e.preventDefault();
    bus.tooltip()?.hide();
    ctx.select(item.id, "dock", e.currentTarget as HTMLElement);
  };

  const content = (
    <>
      <span className="duet-tile-ghost" aria-hidden="true" />
      {active ? (
        ctx.reduced ? (
          <motion.span className="duet-tile-active" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12 }} />
        ) : (
          <motion.span layoutId={`${ctx.ids.base}-dock-tile`} className="duet-tile-active" aria-hidden="true" transition={TILE} />
        )
      ) : null}
      <span className="duet-tile-glyph">
        <Icon filled={active} />
      </span>
      <AnimatePresence>
        {dot ? (
          <motion.span
            key="dot"
            className="duet-tile-dot"
            aria-hidden="true"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.2, opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        ) : null}
      </AnimatePresence>
      {item.badge ? <Badge count={item.badge} /> : null}
    </>
  );

  const label = [item.label, dot && fresh ? labels.freshShort(fresh) : null, item.badge ? String(item.badge) : null]
    .filter(Boolean)
    .join(", ");

  const common = {
    className: "duet-tile",
    "data-roving": "",
    "data-duet-id": item.id,
    tabIndex: stop ? 0 : -1,
    "aria-label": label,
    "aria-disabled": item.disabled ? (true as const) : undefined,
  };

  return (
    <li
      ref={liRef}
      className="duet-dock-li"
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        bus.fromDock(item.id);
        show(e.currentTarget);
      }}
      onFocus={(e) => {
        if ((e.target as HTMLElement).matches(":focus-visible")) show(e.currentTarget);
      }}
      onBlur={() => bus.tooltip()?.hide()}
    >
      {item.href && !item.view && !item.action ? (
        ctx.renderLink({
          ...common,
          href: item.href,
          "aria-current": active ? "page" : undefined,
          onClick,
          children: content,
        })
      ) : (
        <button type="button" {...common} aria-current={active ? "page" : undefined} onClick={onClick}>
          {content}
        </button>
      )}
    </li>
  );
}

function DockAvatar() {
  const ctx = useDuet();
  const account = ctx.account!;
  const open = ctx.accountFrom === "dock";
  return (
    <button
      ref={ctx.dom.ref("avatar")}
      type="button"
      className="duet-dock-avatar"
      aria-label={`${ctx.labels.account}: ${account.name}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      onPointerEnter={preloadLayers}
      onClick={() => (open ? ctx.closeAccount() : ctx.openAccount("dock"))}
    >
      <Avatar src={account.avatar} name={account.name} eager />
    </button>
  );
}
