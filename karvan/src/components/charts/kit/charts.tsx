"use client"

import { useId } from "react"
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  Text,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"

import { KitTooltip, useChartDir, useChartPicture } from "./frame"

/**
 * The kit's Recharts pieces, on `components/ui/chart.tsx` (whose recharts is pinned: never let `shadcn add` move it, P1.1). Colours are the
 * theme's chart tokens, which P1 separated for colour-vision deficiency (P1.18); the x-axis runs right to left in Persian and the value axis
 * stands at the reading start. Every label and value arrives formatted, so the reader's digits and calendar are the page's.
 */

export type ComboPoint = { key: string; label: string; area: number; bars: number; ghost: number | null }

/** Area for money, bars for a count on their own axis, and a dashed line for the period before (§10.3 row 2). */
export function ComboChart({
  data,
  names,
  formatArea,
  formatBars,
  formatTick,
  ghost,
  height = 280,
}: {
  data: readonly ComboPoint[]
  names: { area: string; bars: string; ghost: string }
  formatArea: (value: number) => string
  formatBars: (value: number) => string
  formatTick: (value: number) => string
  ghost: boolean
  height?: number
}) {
  const { reversed, valueSide, otherSide } = useChartDir()
  const picture = useChartPicture()
  const gradient = useId().replace(/:/g, "")
  const config = {
    area: { label: names.area, color: "var(--chart-1)" },
    bars: { label: names.bars, color: "var(--chart-3)" },
    ghost: { label: names.ghost, color: "var(--muted-foreground)" },
  } satisfies ChartConfig
  return (
    <ChartContainer
      config={config}
      className="kit-chart aspect-auto w-full"
      style={{ height }}
      data-kit-chart="combo"
      {...picture}
    >
      <ComposedChart data={[...data]} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer={false}>
        <defs>
          <linearGradient id={`area-${gradient}`} x1="0" y1="0" x2="0" y2="1">
            {/* Eased to nothing inside its own area, so the fill never ends in an edge (BUILD-RULES). */}
            <stop offset="0%" stopColor="var(--color-area)" stopOpacity={0.28} />
            <stop offset="55%" stopColor="var(--color-area)" stopOpacity={0.1} />
            <stop offset="100%" stopColor="var(--color-area)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 4" className="kit-grid" />
        <XAxis
          dataKey="label"
          reversed={reversed}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          interval="preserveStartEnd"
          tickMargin={8}
        />
        <YAxis
          yAxisId="area"
          orientation={valueSide}
          tickLine={false}
          axisLine={false}
          width={64}
          tickFormatter={formatTick}
        />
        <YAxis
          yAxisId="bars"
          orientation={otherSide}
          tickLine={false}
          axisLine={false}
          width={36}
          allowDecimals={false}
          tickFormatter={formatBars}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: "3 4" }}
          content={({ active, payload, label }) => (
            <KitTooltip
              active={active}
              label={label}
              rows={(payload ?? []).map((item) => {
                const key = String(item.dataKey)
                const value = Number(item.value ?? 0)
                return {
                  key,
                  name: names[key as keyof typeof names],
                  value: key === "bars" ? formatBars(value) : formatArea(value),
                  color: `var(--color-${key})`,
                  dashed: key === "ghost",
                }
              })}
            />
          )}
        />
        <Bar
          yAxisId="bars"
          dataKey="bars"
          fill="var(--color-bars)"
          fillOpacity={0.55}
          radius={[3, 3, 0, 0]}
          maxBarSize={18}
          isAnimationActive={false}
        />
        <Area
          yAxisId="area"
          dataKey="area"
          type="monotone"
          stroke="var(--color-area)"
          strokeWidth={2}
          fill={`url(#area-${gradient})`}
          isAnimationActive={false}
          dot={false}
          activeDot={{ r: 4 }}
        />
        {ghost ? (
          <Line
            yAxisId="area"
            dataKey="ghost"
            type="monotone"
            stroke="var(--color-ghost)"
            strokeWidth={1.5}
            strokeDasharray="5 5"
            dot={false}
            isAnimationActive={false}
            activeDot={false}
          />
        ) : null}
      </ComposedChart>
    </ChartContainer>
  )
}

export type Slice = { key: string; name: string; value: number; color: string }

/** A donut with its total in the hole; the legend beside it is the page's (it reads in the reading direction and lists every count). */
export function DonutChart({
  slices,
  total,
  totalLabel,
  format,
  size = 180,
}: {
  slices: readonly Slice[]
  total: string
  totalLabel: string
  format: (value: number) => string
  size?: number
}) {
  const config = Object.fromEntries(
    slices.map((slice) => [slice.key, { label: slice.name, color: slice.color }]),
  ) satisfies ChartConfig
  const picture = useChartPicture()
  return (
    <div className="kit-donut" style={{ inlineSize: size, blockSize: size }} data-kit-chart="donut" {...picture}>
      <ChartContainer config={config} className="aspect-square size-full">
        <PieChart accessibilityLayer={false}>
          <ChartTooltip
            content={({ active, payload }) => (
              <KitTooltip
                active={active}
                label={null}
                rows={(payload ?? []).map((item) => ({
                  key: String(item.name),
                  name: String(item.name),
                  value: format(Number(item.value)),
                  color: String(item.payload?.color),
                }))}
              />
            )}
          />
          {/* rootTabIndex: Recharts puts the donut's layer in the tab order by default (0); a picture has nothing for a key to do (LESSONS P7a.8). */}
          <Pie
            rootTabIndex={-1}
            data={[...slices]}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="100%"
            paddingAngle={slices.filter((slice) => slice.value > 0).length > 1 ? 1.5 : 0}
            strokeWidth={0}
            isAnimationActive={false}
            startAngle={90}
            endAngle={-270}
          >
            {slices.map((slice) => (
              <Cell key={slice.key} fill={slice.color} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="kit-donut-hole" aria-hidden="true">
        <span className="kit-donut-total">{total}</span>
        <span className="kit-donut-label">{totalLabel}</span>
      </div>
    </div>
  )
}

export type BarDatum = { key: string; label: string; value: number; second?: number }

/** Vertical bars, one series or two side by side (channels: revenue and the period before). */
/**
 * A category label that wraps within its own band (the axis's width over the ticks shown): "Organic search" takes two lines in a
 * phone's 53 px band instead of running into "Direct" and "Paid ads", and one line where there's room (LESSONS P7a.17).
 */
function WrappingTick({
  x,
  y,
  payload,
  width,
  visibleTicksCount,
  fill,
}: {
  x?: number
  y?: number
  payload?: { value?: string | number }
  width?: number
  visibleTicksCount?: number
  fill?: string
}) {
  const room = Math.max(40, (width ?? 0) / Math.max(1, visibleTicksCount ?? 1) - 6)
  return (
    <Text
      x={x}
      y={y}
      width={room}
      textAnchor="middle"
      verticalAnchor="start"
      fill={fill}
      className="recharts-cartesian-axis-tick-value"
      lineHeight="1.15em"
    >
      {String(payload?.value ?? "")}
    </Text>
  )
}

export function BarsChart({
  data,
  names,
  format,
  formatTick,
  height = 220,
  colors = ["var(--chart-1)", "var(--chart-2)"],
}: {
  data: readonly BarDatum[]
  names: { value: string; second?: string }
  format: (value: number) => string
  formatTick: (value: number) => string
  height?: number
  colors?: readonly [string, string]
}) {
  const { reversed, valueSide } = useChartDir()
  const picture = useChartPicture()
  const config = {
    value: { label: names.value, color: colors[0] },
    second: { label: names.second ?? "", color: colors[1] },
  } satisfies ChartConfig
  const two = data.some((datum) => datum.second !== undefined)
  return (
    <ChartContainer
      config={config}
      className="kit-chart aspect-auto w-full"
      style={{ height }}
      data-kit-chart="bars"
      {...picture}
    >
      <BarChart data={[...data]} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer={false}>
        <CartesianGrid vertical={false} strokeDasharray="3 4" className="kit-grid" />
        <XAxis
          dataKey="label"
          reversed={reversed}
          tickLine={false}
          axisLine={false}
          interval={0}
          tickMargin={8}
          height={44}
          tick={<WrappingTick />}
        />
        <YAxis orientation={valueSide} tickLine={false} axisLine={false} width={64} tickFormatter={formatTick} />
        <ChartTooltip
          cursor={{ fillOpacity: 0.5 }}
          content={({ active, payload, label }) => (
            <KitTooltip
              active={active}
              label={label}
              rows={(payload ?? []).map((item) => ({
                key: String(item.dataKey),
                name: String(item.dataKey) === "second" ? (names.second ?? "") : names.value,
                value: format(Number(item.value)),
                color: `var(--color-${String(item.dataKey)})`,
              }))}
            />
          )}
        />
        <Bar
          dataKey="value"
          fill="var(--color-value)"
          radius={[4, 4, 0, 0]}
          maxBarSize={36}
          isAnimationActive={false}
        />
        {two ? (
          <Bar
            dataKey="second"
            fill="var(--color-second)"
            fillOpacity={0.7}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
            isAnimationActive={false}
          />
        ) : null}
      </BarChart>
    </ChartContainer>
  )
}
