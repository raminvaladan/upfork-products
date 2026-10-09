"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { FlipText } from "./FlipText";
import { formatNumber } from "./format";
import type { MarketTick, TickerSource } from "./types";

/** Price text: more decimals for smaller prices, grouped thousands. */
export function formatPrice(p: number) {
  return formatNumber(p, p >= 100 ? 2 : p >= 1 ? 3 : 4);
}

export const formatChange = (c: number) => `${c >= 0 ? "+" : "−"}${Math.abs(c).toFixed(2)}%`;

type Row = MarketTick & { history: number[]; dir: "up" | "down" | null; ver: number; prev: number };

const SPARK = 24;

/**
 * Reads a ticker source: a plain array, an AsyncIterable (a websocket adapter, the mock stream), or a fetcher polled
 * every `refreshMs`. An iterable may carry `initial` (a first snapshot the server can render). It is iterated afresh
 * on every mount, so return a new iterator each time (React StrictMode mounts twice in development).
 */
export function useTickerSource(source: TickerSource, refreshMs = 5000) {
  const initial = Array.isArray(source) ? source : ((source as { initial?: MarketTick[] }).initial ?? []);
  const [streamed, setTicks] = useState<MarketTick[]>(initial);

  useEffect(() => {
    let dead = false;
    if (Array.isArray(source)) return;
    if (typeof source === "function") {
      let timer = 0;
      const poll = async () => {
        try {
          const t = await source();
          if (!dead) setTicks(t);
        } catch {
          /* keep the last prices; try again next round */
        }
        if (!dead) timer = window.setTimeout(poll, refreshMs);
      };
      poll();
      return () => {
        dead = true;
        clearTimeout(timer);
      };
    }
    const it = source[Symbol.asyncIterator]();
    (async () => {
      try {
        while (!dead) {
          const r = await it.next();
          if (r.done || dead) break;
          setTicks(r.value);
        }
      } catch {
        /* a closed stream just stops updating */
      }
    })();
    return () => {
      dead = true;
      it.return?.();
    };
  }, [source, refreshMs]);

  return Array.isArray(source) ? source : streamed;
}

function Sparkline({ points }: { points: number[] }) {
  const id = useId();
  if (points.length < 2) return <svg className="lf-spark" viewBox="0 0 60 20" aria-hidden="true" />;
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of points) {
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  const span = hi - lo || 1;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * 60, 18 - ((p - lo) / span) * 16] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return (
    <svg className="lf-spark" viewBox="0 0 60 20" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--lf-c2)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--lf-c2)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line}L60 20L0 20Z`} fill={`url(#${id}g)`} />
      <path d={line} fill="none" stroke="var(--lf-c2)" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Icon({ tick }: { tick: MarketTick }) {
  if (tick.icon && typeof tick.icon !== "string") return <span className="lf-tick-icon">{tick.icon as ReactNode}</span>;
  if (typeof tick.icon === "string")
    // eslint-disable-next-line @next/next/no-img-element -- a plain <img> keeps the component framework-free
    return <img className="lf-tick-icon" src={tick.icon} alt="" width={20} height={20} loading="lazy" decoding="async" />;
  return <span className="lf-tick-icon lf-tick-mono">{tick.symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, 1)}</span>;
}

function Item({ row, animate }: { row: Row; animate: boolean }) {
  return (
    <li className="lf-tick" data-dir={row.dir ?? undefined}>
      {row.ver > 0 && row.dir && <span key={row.ver} className="lf-tick-flash" data-dir={row.dir} />}
      <Icon tick={row} />
      <span className="lf-tick-sym">{row.symbol}</span>
      <FlipText className="lf-tick-price" value={formatPrice(row.price)} animate={animate} sr={false} />
      <span className="lf-tick-chg" data-dir={row.change24h >= 0 ? "up" : "down"}>
        {formatChange(row.change24h)}
      </span>
      <Sparkline points={row.history} />
    </li>
  );
}

export type MarketTickerProps = {
  source: TickerSource;
  refreshMs?: number;
  /** Called for every price that moved: the hero turns these into pulses of light. */
  onMove?: (symbol: string, changePct: number) => void;
  /** false: no marquee, no flips; the row scrolls by hand (reduced motion). */
  animate?: boolean;
  /** Pixels per second. */
  speed?: number;
  label?: string;
  className?: string;
};

/**
 * The market band: an infinite marquee of pairs (pauses on hover and focus, and with its own button), digit-flip
 * prices, red/green flashes and inline sparklines. The moving copy is aria-hidden; screen readers get a quiet
 * "Market summary" list instead.
 */
export function MarketTicker({ source, refreshMs, onMove, animate = true, speed = 40, label = "Markets", className }: MarketTickerProps) {
  const ticks = useTickerSource(source, refreshMs);
  const [rows, setRows] = useState<Row[]>(() =>
    ticks.map((t) => ({ ...t, history: t.sparkline ?? [t.price], dir: null, ver: 0, prev: t.price })),
  );
  const [seen, setSeen] = useState(ticks);
  if (seen !== ticks) {
    setSeen(ticks);
    const before = new Map(rows.map((r) => [r.symbol, r]));
    setRows(
      ticks.map((t) => {
        const was = before.get(t.symbol);
        if (!was) return { ...t, history: t.sparkline ?? [t.price], dir: null, ver: 0, prev: t.price };
        const changed = t.price !== was.price;
        if (!changed) return { ...t, history: t.sparkline ?? was.history, dir: was.dir, ver: was.ver, prev: was.prev };
        const history = t.sparkline ?? [...was.history, t.price].slice(-SPARK);
        return { ...t, history, dir: t.price > was.price ? "up" : "down", ver: was.ver + 1, prev: was.price };
      }),
    );
  }

  // Every row whose version moved since the last look is a price move: tell the hero (it pulses the light).
  const onMoveRef = useRef(onMove);
  useEffect(() => {
    onMoveRef.current = onMove;
  });
  const told = useRef(new Map<string, number>());
  useEffect(() => {
    for (const r of rows) {
      const last = told.current.get(r.symbol) ?? 0;
      if (r.ver > last && r.prev) onMoveRef.current?.(r.symbol, ((r.price - r.prev) / r.prev) * 100);
      told.current.set(r.symbol, r.ver);
    }
  }, [rows]);

  // Marquee speed: one list's width at `speed` px/s, measured as fonts and data settle.
  const list = useRef<HTMLUListElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => track.current?.style.setProperty("--lf-marquee", `${Math.max(10, el.offsetWidth / speed)}s`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [speed]);

  const [paused, setPaused] = useState(false);
  const items = rows.map((r) => <Item key={r.symbol} row={r} animate={animate} />);

  return (
    <div className={`lf-ticker${className ? ` ${className}` : ""}`} role="region" aria-label={label} data-paused={paused || undefined} data-static={!animate || undefined}>
      <div className="lf-ticker-viewport" aria-hidden="true" tabIndex={animate ? undefined : -1}>
        <div ref={track} className="lf-track">
          <ul ref={list} className="lf-ticker-list">
            {items}
          </ul>
          {animate && <ul className="lf-ticker-list">{items}</ul>}
        </div>
      </div>
      {animate && (
        <button type="button" className="lf-ticker-pause" aria-pressed={paused} aria-label={paused ? "Play the ticker" : "Pause the ticker"} onClick={() => setPaused((p) => !p)}>
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
            {paused ? <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" /> : <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
          </svg>
        </button>
      )}
      <ul className="lf-sr" aria-label="Market summary" aria-live="off">
        {rows.map((r) => (
          <li key={r.symbol}>
            {r.name ?? r.symbol}: {formatPrice(r.price)}, {formatChange(r.change24h)} in 24 hours
          </li>
        ))}
      </ul>
    </div>
  );
}
