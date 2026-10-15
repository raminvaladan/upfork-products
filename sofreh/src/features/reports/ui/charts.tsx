"use client";

import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { axisTick, ChartTip, rtlAxis } from "./chart-tip";

const box = "absolute inset-0 aspect-auto h-full w-full";

export type SeriesDef = { key: string; label: string; color: string; dashed?: boolean; kind?: "bar" | "line"; stack?: string; axis?: "left" | "right" };

/**
 * Bars (and optional lines) over a category axis — time periods, stations, zones. The category axis mirrors
 * in Persian; values are formatted by the caller.
 */
export function SeriesChart<T extends Record<string, unknown>>({
  data,
  x,
  xFormat,
  series,
  format,
  rightFormat,
  title,
  barSize,
  tickEvery,
}: {
  data: T[];
  x: keyof T & string;
  xFormat?: (v: T[keyof T]) => string;
  series: SeriesDef[];
  format: (v: number) => string;
  rightFormat?: (v: number) => string;
  title?: (row: T) => ReactNode;
  barSize?: number;
  tickEvery?: number;
}) {
  const rtl = useLocale() === "fa";
  const ax = rtlAxis(rtl);
  const hasRight = series.some((s) => s.axis === "right");
  return (
    <ChartContainer config={{}} className={box}>
      <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--border)" />
        <XAxis dataKey={x as never} tickLine={false} axisLine={false} tick={axisTick} tickFormatter={xFormat as never} interval={tickEvery !== undefined ? tickEvery : "preserveStartEnd"} minTickGap={8} {...ax.x} />
        <YAxis yAxisId="left" tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v: number) => format(v)} width={56} {...ax.y} />
        {hasRight ? <YAxis yAxisId="right" orientation={rtl ? "left" : "right"} tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v: number) => (rightFormat ?? format)(v)} width={40} /> : null}
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(p) => (
            <ChartTip
              {...p}
              title={(_, payload) => (title ? title(payload[0]?.payload as T) : xFormat ? xFormat((payload[0]?.payload as T)?.[x]) : String((payload[0]?.payload as T)?.[x] ?? ""))}
              rows={(payload) =>
                payload.map((it) => {
                  const s = series.find((d) => d.key === it.dataKey)!;
                  return { key: s.key, name: s.label, value: (s.axis === "right" ? (rightFormat ?? format) : format)(Number(it.value ?? 0)), color: s.color, dashed: s.dashed };
                })
              }
            />
          )}
        />
        {series.map((s) =>
          s.kind === "line" ? (
            <Line key={s.key} yAxisId={s.axis ?? "left"} dataKey={s.key} type="monotone" stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? "5 4" : undefined} dot={false} isAnimationActive={false} />
          ) : (
            <Bar key={s.key} yAxisId={s.axis ?? "left"} dataKey={s.key} fill={s.color} stackId={s.stack} radius={s.stack ? 0 : [4, 4, 0, 0]} maxBarSize={barSize ?? 40} isAnimationActive={false} />
          ),
        )}
      </ComposedChart>
    </ChartContainer>
  );
}

/** A ranking: horizontal bars with the names on the start edge. */
export function RankChart<T>({ data, label, value, color, format, nameWidth = 140 }: { data: T[]; label: (r: T) => string; value: (r: T) => number; color: (r: T, i: number) => string; format: (v: number) => string; nameWidth?: number }) {
  const rtl = useLocale() === "fa";
  const rows = data.map((r, i) => ({ name: label(r), v: value(r), fill: color(r, i) }));
  return (
    <ChartContainer config={{}} className={box}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }} barCategoryGap="24%">
        <CartesianGrid horizontal={false} strokeDasharray="3 4" stroke="var(--border)" />
        <XAxis type="number" tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v: number) => format(v)} reversed={rtl} />
        <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} tick={{ ...axisTick, fill: "var(--foreground)" }} width={nameWidth} orientation={rtl ? "right" : "left"} />
        <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={(p) => <ChartTip {...p} title={(l) => String(l ?? "")} rows={(payload) => payload.map((it) => ({ key: "v", name: String(it.payload?.name ?? ""), value: format(Number(it.value ?? 0)), color: String(it.payload?.fill ?? "") }))} />} />
        <Bar dataKey="v" radius={rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
          {rows.map((r) => (
            <Cell key={r.name} fill={r.fill} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

/** A donut with the total in the middle. */
export function DonutChart({ data, center, format }: { data: { key: string; label: string; value: number; color: string }[]; center: ReactNode; format: (v: number) => string }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  return (
    <div className="relative mx-auto aspect-square h-full max-w-full">
      <ChartContainer config={{}} className="absolute inset-0 aspect-square h-full w-full">
        <PieChart>
          <Tooltip content={(p) => <ChartTip {...p} rows={(payload) => payload.map((it) => ({ key: String(it.name), name: String(it.payload?.label ?? ""), value: `${format(Number(it.value ?? 0))} · ${Math.round((Number(it.value ?? 0) / total) * 100)}%`, color: String(it.payload?.color ?? "") }))} />} />
          <Pie data={data.filter((d) => d.value > 0)} dataKey="value" nameKey="key" innerRadius="62%" outerRadius="100%" paddingAngle={2} strokeWidth={0} isAnimationActive={false}>
            {data
              .filter((d) => d.value > 0)
              .map((d) => (
                <Cell key={d.key} fill={d.color} />
              ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  );
}

/** Legend chips for a chart (colour swatch, label, optional value). */
export function ChartLegend({ items }: { items: { key: string; label: ReactNode; color: string; value?: ReactNode; dashed?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((i) => (
        <li key={i.key} className="inline-flex items-center gap-1.5">
          <span className={i.dashed ? "h-0 w-3 border-t-2 border-dashed" : "size-2.5 rounded-[3px]"} style={i.dashed ? { borderColor: i.color } : { background: i.color }} />
          {i.label}
          {i.value !== undefined ? <span className="font-medium text-foreground tabular-nums">{i.value}</span> : null}
        </li>
      ))}
    </ul>
  );
}
