"use client"

import * as React from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Rectangle,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts"

import { useChartHeight } from "@/components/charts/chart-card"
import { ChartTooltipContent, type TooltipSeries } from "@/components/charts/chart-parts"
import {
  activeDot,
  axisTick,
  axisWidth,
  crosshair,
  gridProps,
  niceStep,
  useFirstDrawAnimation,
  useValueFormatter,
  type ValueKind,
} from "@/components/charts/chart-utils"
import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { budgetColors, chartChrome, polarityColor, polarityColors } from "@/lib/colors"
import { formatPercent } from "@/lib/format"

/**
 * Cartesian presets of the chart kit (§8.7) on Recharts 3, through shadcn's ChartContainer. They share the §8.6 specs:
 * horizontal dashed grid, no axis lines, compact Y ticks in a width measured from the longest label (D5), monotone
 * 2px lines, bars with 4px top corners, 28px max width, 32% category gap and a 2px card-coloured gap between
 * stacked or grouped bars, a dashed crosshair on lines, siblings dimmed to 45% on bar hover, 500ms first draw only.
 */

export type ChartRow = Record<string, string | number | null | undefined> & { label: string }

export type ChartSeries = TooltipSeries

const BAR = { maxBarSize: 28, stroke: chartChrome.surface, strokeWidth: 2 } as const

function configOf(series: TooltipSeries[]): ChartConfig {
  return Object.fromEntries(series.map((item) => [item.key, { label: item.label, color: item.color }]))
}

function numbers(data: ChartRow[], keys: string[]) {
  return data.flatMap((row) => keys.map((key) => Number(row[key] ?? 0)))
}

function Frame({ series, children, label }: { series: TooltipSeries[]; children: React.ReactElement; label: string }) {
  const height = useChartHeight()
  return (
    <ChartContainer
      config={configOf(series)}
      role="figure"
      aria-label={label}
      className="aspect-auto w-full [&_.recharts-surface]:overflow-visible"
      style={{ height }}
      initialDimension={{ width: 640, height }}
    >
      {children}
    </ChartContainer>
  )
}

/** Index of the hovered category, for dimming the other bars. */
function useActiveIndex() {
  const [active, setActive] = React.useState<number | null>(null)
  const handlers = {
    onMouseMove: (state: { activeTooltipIndex?: number | string | null }) => {
      const index = state?.activeTooltipIndex
      setActive(index === undefined || index === null ? null : Number(index))
    },
    onMouseLeave: () => setActive(null),
  }
  return [active, handlers] as const
}

const dimmed = (active: number | null, index: number) => (active === null || active === index ? 1 : 0.45)

/** At most `count` X labels, evenly spaced and always the first and last (§12.10: max 6, horizontal). */
// The axes use interval "preserveStartEnd" even with these ticks: Recharts then slides the last label inside the plot
// ("Oct 2043" at the right edge was clipped with interval 0, which places every tick centred on its point).
function evenTicks(data: ChartRow[], count?: number) {
  if (!count || data.length <= count) return undefined
  const last = data.length - 1
  return [...new Set(Array.from({ length: count }, (_, index) => data[Math.round((index * last) / (count - 1))].label))]
}

/** An actual-spend bar; over its budget it wears a 2px negative cap at its end (top, or right when lying down; §12.6). */
function CappedBar({ over, horizontal, ...props }: BarShapeProps & { over: boolean; horizontal: boolean }) {
  const { x = 0, y = 0, width = 0, height = 0 } = props
  return (
    <g>
      <Rectangle {...(props as React.ComponentProps<typeof Rectangle>)} />
      {over &&
        (horizontal ? (
          <rect x={x + width - 2} y={y} width={2} height={Math.max(0, height)} rx={1} fill="var(--negative)" />
        ) : (
          <rect x={x} y={y} width={Math.max(0, width)} height={2} rx={1} fill="var(--negative)" />
        ))}
    </g>
  )
}

/** A nice domain and its ticks (1, 2, 2.5, 5 × 10ⁿ steps), with room below for a label under the lowest point. */
function niceDomain(min: number, max: number, { floorAtZero = true, room = 0.2 } = {}) {
  const span = max - min || Math.abs(max) || 1
  const step = niceStep(span / 4)
  let low = Math.floor((min - span * room) / step) * step
  if (floorAtZero && min >= 0) low = Math.max(0, low)
  const high = Math.ceil((max + span * 0.08) / step) * step
  const ticks: number[] = []
  for (let value = low; value <= high + step / 2; value += step) ticks.push(Number(value.toPrecision(12)))
  return { domain: [low, high] as [number, number], ticks }
}

type MarkerLabelProps = { viewBox?: { x?: number; y?: number; width?: number; height?: number } }

/**
 * The text beside a low / high marker: above the high point, below the low one, anchored so it never runs off the
 * plot (start-aligned near the left edge, end-aligned near the right).
 */
function markerLabel(text: string, index: number, count: number, place: "above" | "below", strong: boolean) {
  return function MarkerLabel({ viewBox }: MarkerLabelProps) {
    const x = (viewBox?.x ?? 0) + (viewBox?.width ?? 0) / 2
    const y = (viewBox?.y ?? 0) + (viewBox?.height ?? 0) / 2
    const anchor = index < count * 0.3 ? "start" : index > count * 0.7 ? "end" : "middle"
    const shift = anchor === "start" ? -4 : anchor === "end" ? 4 : 0
    return (
      <text
        x={x + shift}
        y={y + (place === "above" ? -10 : 20)}
        textAnchor={anchor}
        fontSize={12}
        fontWeight={strong ? 600 : 500}
        fill={strong ? "var(--foreground)" : "var(--muted-foreground)"}
      >
        {text}
      </text>
    )
  }
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * One series over time as an area (2px line, 22% → 0% gradient), with an optional dashed step line on the same axis
 * (invested capital) and labelled low/high markers.
 */
export function TimeSeriesArea({
  data,
  series,
  step,
  kind = "money",
  markers = false,
  maxXTicks,
  label,
}: {
  data: ChartRow[]
  series: ChartSeries
  step?: ChartSeries
  kind?: ValueKind
  /** Label the lowest and highest points ("12-week low $706K"). */
  markers?: false | { low: string; high: string }
  /** At most this many X labels, evenly spaced (the first and last always shown). */
  maxXTicks?: number
  label: string
}) {
  const format = useValueFormatter(kind)
  const animate = useFirstDrawAnimation()
  const gradientId = React.useId().replace(/:/g, "")
  const all = step ? [series, step] : [series]
  const values = numbers(data, all.map((item) => item.key))
  const width = axisWidth(values, format)
  const points = data.map((row) => Number(row[series.key] ?? 0))
  const lowIndex = points.indexOf(Math.min(...points))
  const highIndex = points.indexOf(Math.max(...points))
  const { domain, ticks } = niceDomain(Math.min(...values), Math.max(...values), { room: markers ? 0.22 : 0.08 })

  return (
    <Frame series={all} label={label}>
      <ComposedChart data={data} margin={{ top: markers ? 22 : 8, right: 12, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series.color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={series.color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} ticks={evenTicks(data, maxXTicks)} interval="preserveStartEnd" />
        <YAxis
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={width}
          ticks={ticks}
          tickFormatter={format}
          domain={domain}
        />
        <Tooltip cursor={crosshair} content={(props) => <ChartTooltipContent active={props.active} payload={props.payload} label={props.label} series={all} kind={kind} />} />
        <Area
          type="monotone"
          dataKey={series.key}
          name={series.label}
          stroke={series.color}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={{ ...activeDot, fill: series.color }}
          isAnimationActive={animate}
          animationDuration={500}
        />
        {step && (
          <Line
            type="stepAfter"
            dataKey={step.key}
            name={step.label}
            stroke={step.color}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            activeDot={false}
            isAnimationActive={animate}
            animationDuration={500}
          />
        )}
        {markers && data[lowIndex] && (
          <ReferenceDot x={data[lowIndex].label} y={points[lowIndex]} r={3} fill="var(--card)" stroke={series.color} strokeWidth={2}
            label={markerLabel(`${markers.low} ${format(points[lowIndex])}`, lowIndex, data.length, "below", false)} />
        )}
        {markers && data[highIndex] && (
          <ReferenceDot x={data[highIndex].label} y={points[highIndex]} r={3} fill={series.color} stroke="var(--card)" strokeWidth={2}
            label={markerLabel(`${markers.high} ${format(points[highIndex])}`, highIndex, data.length, "above", true)} />
        )}
      </ComposedChart>
    </Frame>
  )
}

/** 2–3 lines (portfolio 2px, benchmarks 1.5px), with the last value labelled at the end of each line. */
export function MultiLine({
  data,
  series,
  kind = "percent",
  endLabels = true,
  hidden = [],
  maxXTicks,
  label,
}: {
  data: ChartRow[]
  /** The first series is the hero (2px); the others are benchmarks (1.5px). */
  series: ChartSeries[]
  kind?: ValueKind
  endLabels?: boolean
  hidden?: string[]
  /** At most this many X labels, evenly spaced (the first and last always shown). */
  maxXTicks?: number
  label: string
}) {
  const format = useValueFormatter(kind, { compact: true })
  const animate = useFirstDrawAnimation()
  const shown = series.filter((item) => !hidden.includes(item.key))
  const width = axisWidth(numbers(data, shown.map((item) => item.key)), format)
  const last = data.at(-1)
  return (
    <Frame series={series} label={label}>
      <LineChart data={data} margin={{ top: 8, right: endLabels ? 56 : 12, bottom: 0, left: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} ticks={evenTicks(data, maxXTicks)} interval="preserveStartEnd" />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={["auto", "auto"]} />
        <Tooltip cursor={crosshair} content={(props) => <ChartTooltipContent active={props.active} payload={props.payload} label={props.label} series={shown} kind={kind} />} />
        {shown.map((item, index) => (
          <Line
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={index === 0 ? 2 : 1.5}
            strokeLinecap="round"
            dot={false}
            activeDot={{ ...activeDot, fill: item.color }}
            isAnimationActive={animate}
            animationDuration={500}
            label={
              endLabels && last
                ? (props: { x?: number | string; y?: number | string; index?: number }) =>
                    props.index === data.length - 1 ? (
                      <text x={Number(props.x) + 8} y={Number(props.y)} dy={4} fill={item.color} fontSize={12} fontWeight={600}>
                        {format(Number(last[item.key] ?? 0))}
                      </text>
                    ) : (
                      <g />
                    )
                : undefined
            }
          />
        ))}
      </LineChart>
    </Frame>
  )
}

/**
 * Bars per category, side by side (inflow vs outflow; budget vs actual). `line` adds a series as a 2px line on the
 * same axis (net cash flow — same unit, so allowed; `dashed` makes it a dashed step line, e.g. the budget over months).
 * `ghost` draws one series as the budget ghost (Other at 50% with
 * a dashed outline); bars above their ghost get a negative 2px cap. `layout="horizontal-bars"` turns the chart on its
 * side when category names are long (no rotated labels).
 */
export function GroupedBars({
  data,
  series,
  line,
  ghost,
  flag,
  kind = "money",
  hidden = [],
  layout = "columns",
  label,
}: {
  data: ChartRow[]
  series: ChartSeries[]
  line?: ChartSeries
  /** The key of the series drawn as a ghost (budget). */
  ghost?: string
  /** A row field that flags a category (a month over budget): a small negative marker above its bars (§12.6). */
  flag?: { key: string; label: string; otherwise: string }
  kind?: ValueKind
  hidden?: string[]
  layout?: "columns" | "horizontal-bars"
  label: string
}) {
  const format = useValueFormatter(kind)
  const animate = useFirstDrawAnimation()
  const [active, handlers] = useActiveIndex()
  const shown = series.filter((item) => !hidden.includes(item.key))
  const tooltipSeries = line && !hidden.includes(line.key) ? [...shown, line] : shown
  const values = numbers(data, tooltipSeries.map((item) => item.key))
  const width = axisWidth(values, format)
  const negative = values.some((value) => value < 0)
  const horizontal = layout === "horizontal-bars"
  const categoryWidth = Math.min(160, Math.max(...data.map((row) => row.label.length)) * 7 + 12)
  const actual = shown.find((item) => item.key !== ghost)
  const ghostBar = horizontal ? 14 : 20

  return (
    <Frame series={tooltipSeries} label={label}>
      <ComposedChart
        data={data}
        layout={horizontal ? "vertical" : "horizontal"}
        barCategoryGap="32%"
        // A ghost (budget) sits behind its actual bar, bullet-style: the overlap is a negative gap of one bar.
        barGap={ghost ? -ghostBar : 2}
        margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
        {...handlers}
      >
        <CartesianGrid {...gridProps} vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} tickFormatter={format} tickCount={5} domain={[0, "auto"]} />
            <YAxis type="category" dataKey="label" tick={axisTick} tickLine={false} axisLine={false} width={categoryWidth} />
          </>
        ) : (
          <>
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
            <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={negative ? ["auto", "auto"] : [0, "auto"]} />
          </>
        )}
        {negative && !horizontal && <ReferenceLine y={0} stroke={polarityColors.baseline} strokeWidth={1} />}
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(props) => (
            <ChartTooltipContent
              active={props.active}
              payload={props.payload}
              label={props.label}
              series={tooltipSeries.map((item) => ({ ...item, dashed: item.dashed || item.key === ghost }))}
              kind={kind}
              footer={
                ghost && actual
                  ? (row) => (Number(row[actual.key]) > Number(row[ghost]) ? <span className="text-negative-text">Over budget</span> : <span>Within budget</span>)
                  : flag
                    ? (row) => (row[flag.key] ? <span className="text-negative-text">{flag.label}</span> : <span>{flag.otherwise}</span>)
                    : undefined
              }
            />
          )}
        />
        {shown.map((item) => {
          const isGhost = item.key === ghost
          return (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              fill={isGhost ? budgetColors.budget : item.color}
              fillOpacity={isGhost ? budgetColors.budgetOpacity : 1}
              radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
              barSize={ghost ? ghostBar : undefined}
              isAnimationActive={animate}
              animationDuration={500}
              {...BAR}
              {...(isGhost ? { stroke: chartChrome.axis, strokeWidth: 1, strokeDasharray: "3 3" } : {})}
              {...(ghost && !isGhost
                ? {
                    shape: (props: BarShapeProps) => {
                      const row = props.payload as ChartRow | undefined
                      return <CappedBar {...props} horizontal={horizontal} over={Number(row?.[item.key] ?? 0) > Number(row?.[ghost] ?? 0)} />
                    },
                  }
                : {})}
            >
              {data.map((_, index) => (
                <Cell key={index} fillOpacity={(isGhost ? budgetColors.budgetOpacity : 1) * dimmed(active, index)} />
              ))}
            </Bar>
          )
        })}
        {flag &&
          !horizontal &&
          data
            .filter((row) => row[flag.key])
            .map((row) => (
              <ReferenceDot
                key={`flag-${row.label}`}
                x={row.label}
                y={Math.max(...tooltipSeries.map((item) => Number(row[item.key] ?? 0)))}
                r={0}
                ifOverflow="visible"
                shape={(props: { cx?: number; cy?: number }) => <FlagMarker cx={props.cx} cy={props.cy} />}
              />
            ))}
        {line && !hidden.includes(line.key) && (
          <Line
            type={line.dashed ? "stepAfter" : "monotone"}
            dataKey={line.key}
            name={line.label}
            stroke={line.color}
            strokeWidth={2}
            strokeDasharray={line.dashed ? "4 4" : undefined}
            dot={false}
            activeDot={line.dashed ? false : { ...activeDot, fill: line.color }}
            isAnimationActive={animate}
            animationDuration={500}
          />
        )}
      </ComposedChart>
    </Frame>
  )
}

/** A small negative triangle above a flagged category (a month over budget), pointing down at its bars. */
function FlagMarker({ cx = 0, cy = 0 }: { cx?: number; cy?: number }) {
  const top = cy - 14
  return <path d={`M ${cx - 5} ${top} L ${cx + 5} ${top} L ${cx} ${top + 7} Z`} fill="var(--negative)" stroke="var(--card)" strokeWidth={1.5} strokeLinejoin="round" />
}

/**
 * One measure per period as bars (§12.5 spend trend, fixes D13): a domain from zero with nice ticks, every bar at least
 * 2px tall, the highlighted period at full strength and the others at 55%, and an optional dashed reference line (an
 * average; its value goes in the card's legend, where it can't sit on a bar).
 */
export function TrendBars({
  data,
  valueKey = "value",
  highlightKey = "current",
  color,
  reference,
  kind = "money",
  label,
}: {
  data: ChartRow[]
  valueKey?: string
  /** A truthy row field that marks the period drawn at full strength. */
  highlightKey?: string
  color: string
  reference?: { value: number; label: string }
  kind?: ValueKind
  label: string
}) {
  const format = useValueFormatter(kind)
  const animate = useFirstDrawAnimation()
  const [active, handlers] = useActiveIndex()
  const values = [...numbers(data, [valueKey]), ...(reference ? [reference.value] : [])]
  const { domain, ticks } = niceDomain(0, Math.max(0, ...values), { room: 0 })
  const width = axisWidth(ticks, format)
  const series: ChartSeries[] = [{ key: valueKey, label, color }]
  return (
    <Frame series={series} label={label}>
      <BarChart data={data} barCategoryGap="32%" margin={{ top: 8, right: 12, bottom: 0, left: 0 }} {...handlers}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} domain={domain} ticks={ticks} tickFormatter={format} />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(props) => (
            <ChartTooltipContent
              active={props.active}
              payload={props.payload}
              label={props.label}
              series={series}
              kind={kind}
              footer={
                reference
                  ? (row) => {
                      const value = Number(row[valueKey] ?? 0)
                      const versus = reference.value ? ((value - reference.value) / reference.value) * 100 : 0
                      return (
                        <span>
                          {formatPercent(versus, { sign: true })} vs {reference.label.toLowerCase()}
                        </span>
                      )
                    }
                  : undefined
              }
            />
          )}
        />
        {reference && (
          <ReferenceLine
            y={reference.value}
            stroke={chartChrome.axis}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            ifOverflow="extendDomain"
          />
        )}
        <Bar dataKey={valueKey} name={label} fill={color} radius={[4, 4, 0, 0]} minPointSize={2} isAnimationActive={animate} animationDuration={500} {...BAR}>
          {data.map((row, index) => (
            <Cell key={index} fillOpacity={(row[highlightKey] ? 1 : 0.55) * dimmed(active, index)} />
          ))}
        </Bar>
      </BarChart>
    </Frame>
  )
}

/** Composition over time (§8.1): stacked bars with 2px gaps, rounded only on top, a total row in the tooltip. */
export function StackedBars({
  data,
  series,
  kind = "money",
  hidden = [],
  label,
}: {
  data: ChartRow[]
  series: ChartSeries[]
  kind?: ValueKind
  hidden?: string[]
  label: string
}) {
  const format = useValueFormatter(kind)
  const animate = useFirstDrawAnimation()
  const [active, handlers] = useActiveIndex()
  const shown = series.filter((item) => !hidden.includes(item.key))
  const totals = data.map((row) => shown.reduce((sum, item) => sum + Number(row[item.key] ?? 0), 0))
  const width = axisWidth(totals, format)
  return (
    <Frame series={shown} label={label}>
      <BarChart data={data} barCategoryGap="32%" margin={{ top: 8, right: 12, bottom: 0, left: 0 }} {...handlers}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={[0, "auto"]} />
        <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={(props) => <ChartTooltipContent active={props.active} payload={props.payload} label={props.label} series={shown} kind={kind} total />} />
        {shown.map((item, seriesIndex) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            stackId="stack"
            fill={item.color}
            radius={seriesIndex === shown.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            isAnimationActive={animate}
            animationDuration={500}
            {...BAR}
          >
            {data.map((_, index) => (
              <Cell key={index} fillOpacity={dimmed(active, index)} />
            ))}
          </Bar>
        ))}
      </BarChart>
    </Frame>
  )
}

/**
 * Positive vs negative around zero (§8.5): positive above in the positive mark, negative below in the negative mark,
 * a 1px zero line always drawn, values signed in the tooltip. Bars at least 2px tall so a small change still shows
 * (D13).
 */
export function DivergingBars({ data, valueKey = "value", kind = "percent", label }: { data: ChartRow[]; valueKey?: string; kind?: ValueKind; label: string }) {
  const format = useValueFormatter(kind, { sign: true })
  const animate = useFirstDrawAnimation()
  const [active, handlers] = useActiveIndex()
  const values = numbers(data, [valueKey])
  const width = axisWidth(values, format)
  const bound = niceStep(Math.max(...values.map(Math.abs), 0.1))
  return (
    <Frame series={[{ key: valueKey, label, color: polarityColors.positive, kind }]} label={label}>
      <BarChart data={data} barCategoryGap="32%" margin={{ top: 8, right: 12, bottom: 0, left: 0 }} {...handlers}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={[-bound, bound]} ticks={[-bound, -bound / 2, 0, bound / 2, bound]} />
        <ReferenceLine y={0} stroke={polarityColors.baseline} strokeWidth={1} />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(props) => <ChartTooltipContent active={props.active} payload={props.payload} label={props.label} series={[{ key: valueKey, label, color: polarityColor(Number(props.payload?.[0]?.value ?? 0)), kind }]} kind={kind} />}
        />
        <Bar dataKey={valueKey} name={label} minPointSize={2} maxBarSize={28} radius={[4, 4, 4, 4]} isAnimationActive={animate} animationDuration={500}>
          {data.map((row, index) => (
            <Cell key={index} fill={polarityColor(Number(row[valueKey] ?? 0))} fillOpacity={dimmed(active, index)} />
          ))}
        </Bar>
      </BarChart>
    </Frame>
  )
}

/** A plain area for small multiples and detail sheets (no axes beyond the ticks). */
export function MiniArea({ data, series, kind = "money", label }: { data: ChartRow[]; series: ChartSeries; kind?: ValueKind; label: string }) {
  const animate = useFirstDrawAnimation()
  const gradientId = React.useId().replace(/:/g, "")
  return (
    <Frame series={[series]} label={label}>
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={series.color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={series.color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Tooltip cursor={crosshair} content={(props) => <ChartTooltipContent active={props.active} payload={props.payload} label={props.label} series={[series]} kind={kind} />} />
        <Area type="monotone" dataKey={series.key} stroke={series.color} strokeWidth={2} fill={`url(#${gradientId})`} dot={false} isAnimationActive={animate} animationDuration={500} />
      </AreaChart>
    </Frame>
  )
}
