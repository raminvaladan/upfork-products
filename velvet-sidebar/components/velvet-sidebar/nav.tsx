"use client";

import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import * as React from "react";
import { CountBadge } from "./badge";
import { useVelvet } from "./context";
import { Flyout, RailTooltip } from "./flyout";
import { finePointer, useIsoLayoutEffect } from "./hooks";
import { LogoutConfirm } from "./logout-confirm";
import type { VelvetItem, VelvetLinkProps, VelvetSection } from "./types";

type Pos = { t: number; b: number };

const LEAD = { type: "spring", stiffness: 620, damping: 44, mass: 1 } as const;
const TRAIL = { type: "spring", stiffness: 380, damping: 36, mass: 1 } as const;
const GHOST = { stiffness: 380, damping: 36, mass: 1 };
const BLOOM_H = 124;

type NavListProps = {
  sections: VelvetSection[];
  value: string;
  onSelect: (item: VelvetItem) => void;
  onLogout?: () => void | Promise<void>;
  renderLink?: (props: VelvetLinkProps) => React.ReactNode;
};

export function NavList({ sections, value, onSelect, onLogout, renderLink }: NavListProps) {
  const ctx = useVelvet();
  const { collapsed, reduced } = ctx;
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const pos = React.useRef(new Map<string, Pos>());
  const rowEls = React.useRef(new Map<string, HTMLElement>());

  const items = React.useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const enabled = React.useMemo(() => items.filter((i) => !i.disabled), [items]);

  // ── The bar: two edges on two springs, so it stretches toward where it's going and the tail catches up. ──
  const top = useMotionValue(0);
  const bottom = useMotionValue(0);
  const barOpacity = useMotionValue(0);
  const height = useTransform(() => bottom.get() - top.get());
  const bloomY = useTransform(() => (top.get() + bottom.get()) / 2 - BLOOM_H / 2);
  const placed = React.useRef(false);
  const valueRef = React.useRef(value);

  // ── The hover glow: a softer spring, full-bleed like the bar. ──
  const ghostY = useSpring(0, GHOST);
  const ghostH = useSpring(46, GHOST);
  const ghostO = useMotionValue(0);
  const ghostOn = React.useRef<string | null>(null);

  const measure = React.useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const base = list.getBoundingClientRect().top;
    pos.current.clear();
    rowEls.current.clear();
    list.querySelectorAll<HTMLElement>("[data-row-id]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const id = el.dataset.rowId!;
      pos.current.set(id, { t: r.top - base, b: r.bottom - base });
      rowEls.current.set(id, el);
    });
  }, []);

  const light = React.useCallback(() => {
    // The row the bar's middle is in turns white; timed to the bar, not to the click.
    const c = (top.get() + bottom.get()) / 2;
    const visible = barOpacity.get() > 0.01;
    rowEls.current.forEach((el, id) => {
      const p = pos.current.get(id);
      const lit = visible && !!p && c >= p.t && c < p.b;
      if (lit !== el.hasAttribute("data-lit")) el.toggleAttribute("data-lit", lit);
    });
  }, [top, bottom, barOpacity]);

  const place = React.useCallback(
    (animated: boolean) => {
      const p = pos.current.get(valueRef.current);
      if (!p) {
        animate(barOpacity, 0, { duration: 0.15 });
        light();
        return;
      }
      if (!animated || !placed.current) {
        top.jump(p.t);
        bottom.jump(p.b);
        barOpacity.jump(1);
        placed.current = true;
        light();
        return;
      }
      if (barOpacity.get() < 1) animate(barOpacity, 1, { duration: 0.15 });
      if (reduced) {
        top.jump(p.t);
        bottom.jump(p.b);
        animate(barOpacity, [0.35, 1], { duration: 0.12 });
        light();
        return;
      }
      const down = p.t > top.get();
      animate(top, p.t, down ? TRAIL : LEAD);
      animate(bottom, p.b, down ? LEAD : TRAIL);
    },
    [top, bottom, barOpacity, reduced, light],
  );

  useIsoLayoutEffect(() => {
    measure();
    place(false);
  }, [measure, place, sections]);

  useIsoLayoutEffect(() => {
    if (valueRef.current === value) return;
    valueRef.current = value;
    place(true);
  }, [value, place]);

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => {
      measure();
      place(false);
    });
    ro.observe(list);
    const unsubT = top.on("change", light);
    const unsubB = bottom.on("change", light);
    return () => {
      ro.disconnect();
      unsubT();
      unsubB();
    };
  }, [measure, place, light, top, bottom]);

  const moveGhost = React.useCallback(
    (id: string | null) => {
      if (!id) {
        ghostOn.current = null;
        animate(ghostO, 0, { duration: 0.18 });
        return;
      }
      const p = pos.current.get(id);
      if (!p) return;
      const wasHidden = ghostOn.current === null || ghostO.get() < 0.05;
      if (wasHidden || reduced) {
        ghostY.jump(p.t);
        ghostH.jump(p.b - p.t);
      } else {
        ghostY.set(p.t);
        ghostH.set(p.b - p.t);
      }
      ghostOn.current = id;
      animate(ghostO, id === valueRef.current ? 0 : 1, { duration: 0.12 });
    },
    [ghostO, ghostY, ghostH, reduced],
  );

  // ── Rail tooltips and preview flyouts (pointer only). ──
  const [tip, setTip] = React.useState<{ id: string; via: "pointer" | "focus" } | null>(null);
  const [fly, setFly] = React.useState<string | null>(null);
  const tipTimer = React.useRef<number | undefined>(undefined);
  const flyTimer = React.useRef<number | undefined>(undefined);
  const flyClose = React.useRef<number | undefined>(undefined);
  const warm = React.useRef(false);
  const warmTimer = React.useRef<number | undefined>(undefined);
  React.useEffect(
    () => () => {
      window.clearTimeout(tipTimer.current);
      window.clearTimeout(flyTimer.current);
      window.clearTimeout(flyClose.current);
      window.clearTimeout(warmTimer.current);
    },
    [],
  );
  const [prevCollapsed, setPrevCollapsed] = React.useState(collapsed);
  if (prevCollapsed !== collapsed) {
    setPrevCollapsed(collapsed);
    setTip(null);
    setFly(null);
  }

  const rowFromEvent = (e: React.SyntheticEvent) =>
    (e.target as HTMLElement).closest<HTMLElement>("[data-row-id]")?.dataset.rowId ?? null;

  const onPointerOver = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const id = rowFromEvent(e);
    if (!id || ghostOn.current === id) return;
    const item = items.find((i) => i.id === id);
    if (!item || item.disabled) return;
    moveGhost(id);
    window.clearTimeout(flyClose.current);
    window.clearTimeout(tipTimer.current);
    window.clearTimeout(flyTimer.current);
    if (item.preview && finePointer()) {
      if (fly && fly !== id) setFly(null);
      flyTimer.current = window.setTimeout(() => setFly(id), 280);
      setTip(null);
    } else {
      if (fly) flyClose.current = window.setTimeout(() => setFly(null), 120);
      if (collapsed) {
        if (warm.current) setTip({ id, via: "pointer" });
        else tipTimer.current = window.setTimeout(() => setTip({ id, via: "pointer" }), 300);
      }
    }
  };

  const onPointerLeave = () => {
    moveGhost(null);
    window.clearTimeout(tipTimer.current);
    window.clearTimeout(flyTimer.current);
    flyClose.current = window.setTimeout(() => setFly(null), 160);
    if (tip?.via === "pointer") {
      warm.current = true;
      setTip(null);
      window.clearTimeout(warmTimer.current);
      warmTimer.current = window.setTimeout(() => (warm.current = false), 600);
    }
  };

  React.useEffect(() => {
    if (tip) warm.current = true;
  }, [tip]);

  const onFocus = (e: React.FocusEvent) => {
    const id = rowFromEvent(e);
    if (!id) return;
    const el = e.target as HTMLElement;
    let visible = false;
    try {
      visible = el.matches(":focus-visible");
    } catch {
      visible = false;
    }
    if (visible) {
      moveGhost(id);
      if (collapsed) setTip({ id, via: "focus" });
    }
  };
  const onBlur = (e: React.FocusEvent) => {
    if (listRef.current?.contains(e.relatedTarget as Node)) return;
    moveGhost(null);
    if (tip?.via === "focus") setTip(null);
  };

  // ── Roving focus: the list is one tab stop; arrows, Home and End move inside it. ──
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const tabStop = focusId && enabled.some((i) => i.id === focusId) ? focusId : (enabled.find((i) => i.id === value) ?? enabled[0])?.id;

  const onKeyDown = (e: React.KeyboardEvent) => {
    const id = rowFromEvent(e);
    if (!id) return;
    const idx = enabled.findIndex((i) => i.id === id);
    let next = -1;
    if (e.key === "ArrowDown") next = (idx + 1) % enabled.length;
    else if (e.key === "ArrowUp") next = (idx - 1 + enabled.length) % enabled.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = enabled.length - 1;
    else if (e.key === "Escape" && tip) {
      setTip(null);
      return;
    } else return;
    e.preventDefault();
    const target = enabled[next];
    setFocusId(target.id);
    rowEls.current.get(target.id)?.focus();
  };

  const getRow = React.useCallback((id: string) => rowEls.current.get(id), []);

  // ── Log out confirm. ──
  const [logoutRow, setLogoutRow] = React.useState<string | null>(null);
  const logoutReturn = React.useRef<HTMLElement | null>(null);

  const select = (item: VelvetItem, el: HTMLElement) => (e: React.MouseEvent<HTMLElement>) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    setFocusId(item.id);
    setTip(null);
    setFly(null);
    if (item.action === "logout") {
      e.preventDefault();
      logoutReturn.current = el;
      setLogoutRow(item.id);
      ctx.setPopover("logout");
      return;
    }
    onSelect(item);
  };

  let index = 0;
  const tipItem = tip ? items.find((i) => i.id === tip.id) : undefined;
  const flyItem = fly ? items.find((i) => i.id === fly) : undefined;

  return (
    <div
      ref={listRef}
      className="vs-list"
      onPointerOver={onPointerOver}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <motion.div className="vs-bloom" aria-hidden="true" style={{ y: bloomY, opacity: barOpacity, height: BLOOM_H }} />
      <motion.div className="vs-ghost" aria-hidden="true" style={{ y: ghostY, height: ghostH, opacity: ghostO }} />
      <motion.div className="vs-bar" aria-hidden="true" style={{ y: top, height, opacity: barOpacity }} />
      {sections.map((section, si) => {
        const headingId = `vs-sec-${section.id}`;
        return (
          <div className="vs-section" key={section.id}>
            {si > 0 ? <div className="vs-divider vs-divider--section" aria-hidden="true" /> : null}
            <div className="vs-section__head">
              <motion.span
                id={headingId}
                className="vs-section__label"
                initial={false}
                animate={{ opacity: collapsed ? 0 : 1 }}
                transition={{ duration: collapsed ? 0.12 : 0.22, delay: collapsed ? 0 : 0.2 }}
              >
                {section.label}
              </motion.span>
              {si === 0 ? (
                // Later sections already have a divider above them; only the first gets a dash in the rail.
                <motion.span
                  className="vs-section__dash"
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: collapsed ? 1 : 0, scaleX: collapsed ? 1 : 0.4 }}
                  transition={{ duration: 0.24, delay: collapsed ? 0.12 : 0 }}
                />
              ) : null}
            </div>
            <ul className="vs-section__list" aria-labelledby={headingId}>
              {section.items.map((item) => {
                const i = index++;
                return (
                  <li key={item.id} className="vs-section__item">
                    <Row
                      item={item}
                      active={item.id === value}
                      index={i}
                      tabIndex={item.id === tabStop ? 0 : -1}
                      onSelect={select}
                      renderLink={renderLink}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <RailTooltip
        open={!!tipItem && collapsed && !fly}
        item={tipItem}
        getRow={getRow}
      />
      <Flyout
        open={!!flyItem}
        item={flyItem}
        getRow={getRow}
        onPointerEnter={() => window.clearTimeout(flyClose.current)}
        onPointerLeave={() => (flyClose.current = window.setTimeout(() => setFly(null), 160))}
      />
      <LogoutConfirm
        open={ctx.popover === "logout" && !!logoutRow}
        rowId={logoutRow}
        getRow={getRow}
        returnFocus={logoutReturn}
        onClose={() => ctx.setPopover(null)}
        onLogout={onLogout}
      />
    </div>
  );
}

function ProgressChip({ progress, icon: Icon }: { progress: number; icon: VelvetItem["icon"] }) {
  const r = 14;
  return (
    <span className="vs-chip vs-chip--ring">
      <svg className="vs-ring" viewBox="0 0 32 32" aria-hidden="true">
        <circle className="vs-ring__track" cx="16" cy="16" r={r} />
        <motion.circle
          className="vs-ring__value"
          cx="16"
          cy="16"
          r={r}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.min(1, Math.max(0, progress)) }}
          transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delay: 0.3 }}
        />
      </svg>
      <Icon className="vs-chip__glyph" strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
    </span>
  );
}

type RowProps = {
  item: VelvetItem;
  active: boolean;
  index: number;
  tabIndex: number;
  onSelect: (item: VelvetItem, el: HTMLElement) => (e: React.MouseEvent<HTMLElement>) => void;
  renderLink?: (props: VelvetLinkProps) => React.ReactNode;
};

const Row = React.memo(function Row({ item, active, index, tabIndex, onSelect, renderLink }: RowProps) {
  const { collapsed, labels, dir } = useVelvet();
  const Icon = item.icon;
  const count = typeof item.badge === "number" ? item.badge : 0;
  const away = dir === "rtl" ? 6 : -6;

  const icon = item.chip ? (
    typeof item.progress === "number" ? (
      <ProgressChip progress={item.progress} icon={Icon} />
    ) : (
      <span className="vs-chip">
        <Icon className="vs-chip__glyph" strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
      </span>
    )
  ) : (
    <Icon className="vs-row__glyph" strokeWidth={1.9} aria-hidden="true" />
  );

  const content = (
    <>
      <span className="vs-row__icon">
        {icon}
        {item.badge !== undefined && (count > 0 || item.badge === "dot") ? (
          <motion.span
            className="vs-row__dot"
            aria-hidden="true"
            initial={false}
            animate={{ opacity: collapsed ? 1 : 0, scale: collapsed ? 1 : 0.4 }}
            transition={{ duration: 0.2, delay: collapsed ? 0.1 : 0 }}
          />
        ) : null}
      </span>
      <motion.span
        className="vs-row__label"
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? away : 0 }}
        transition={
          collapsed
            ? { duration: 0.14, ease: [0.4, 0, 1, 1] }
            : { duration: 0.24, ease: [0.2, 0.7, 0.2, 1], delay: 0.18 + index * 0.016 }
        }
      >
        {item.label}
      </motion.span>
      <motion.span
        className="vs-row__end"
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1 }}
        transition={collapsed ? { duration: 0.12 } : { duration: 0.24, delay: 0.22 + index * 0.016 }}
      >
        {item.fresh ? (
          <span className="vs-fresh">{item.fresh === true ? labels.isNew : labels.newCount(item.fresh)}</span>
        ) : null}
        {item.badge === "dot" ? <span className="vs-badge-dot" aria-hidden="true" /> : null}
        {count > 0 ? <CountBadge value={count} /> : null}
      </motion.span>
      {count > 0 ? <span className="vs-sr">{labels.badgeCount(item.label, count)}</span> : null}
    </>
  );

  const common = {
    className: "vs-row",
    "data-row-id": item.id,
    "data-active": active ? "" : undefined,
    "data-chip": item.chip ? "" : undefined,
    tabIndex,
    "aria-current": active ? ("page" as const) : undefined,
    "aria-disabled": item.disabled ? ("true" as const) : undefined,
  };

  const ref = React.useRef<HTMLElement | null>(null);
  const handle = (e: React.MouseEvent<HTMLElement>) => onSelect(item, e.currentTarget)(e);

  if (item.href && !item.action) {
    if (renderLink) {
      return <>{renderLink({ ...common, href: item.href, onClick: handle, children: content })}</>;
    }
    return (
      <a {...common} href={item.href} onClick={handle} ref={ref as React.Ref<HTMLAnchorElement>}>
        {content}
      </a>
    );
  }
  return (
    <button
      {...common}
      type="button"
      onClick={handle}
      aria-haspopup={item.action === "logout" ? "dialog" : undefined}
      ref={ref as React.Ref<HTMLButtonElement>}
    >
      {content}
    </button>
  );
});
