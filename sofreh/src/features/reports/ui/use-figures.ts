"use client";

import { useMemo } from "react";
import { currencies } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";

/**
 * Number formatting for analytics: money rounded to whole minor units, a short form for tiles and axes
 * (compact once the full figure gets long), CSV-friendly money, and minutes.
 */
export function useFigures() {
  const fmt = useFormat();
  return useMemo(() => {
    const decimals = currencies[fmt.currency].decimals;
    const money = (v: number) => fmt.money(Math.round(v));
    const digits = (s: string) => (s.match(/\p{Nd}/gu) ?? []).length;
    return {
      fmt,
      money,
      /** Full figure while it stays short (≤ 7 digits), compact after that ("$184.2K", «۲۵۴ میلیون تومان»). */
      short: (v: number) => {
        const s = money(v);
        return digits(s) > 7 ? fmt.money(Math.round(v), { compact: true }) : s;
      },
      axisMoney: (v: number) => fmt.money(Math.round(v), { compact: true }),
      csvMoney: (v: number) => (Math.round(v) / 10 ** decimals).toFixed(decimals),
      count: (v: number) => fmt.integer(Math.round(v)),
      one: (v: number) => fmt.number(v, { maximumFractionDigits: 1, minimumFractionDigits: 1 }),
      pct: (r: number, d = 0) => fmt.percent(r, d),
      minutes: (m: number) => fmt.duration(m),
    };
  }, [fmt]);
}

export type Figures = ReturnType<typeof useFigures>;
