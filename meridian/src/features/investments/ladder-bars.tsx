"use client"

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"

import { useChartHeight } from "@/components/charts/chart-card"
import { ChartValue } from "@/components/charts/chart-parts"
import { axisTick, axisWidth, gridProps, useFirstDrawAnimation, useValueFormatter } from "@/components/charts/chart-utils"
import { ChartContainer } from "@/components/ui/chart"
import { chartSlots } from "@/lib/colors"

/** A year of the maturity ladder: the principal coming back and the securities behind it. */
export type Rung = { label: string; amount: number; names: string[] }

/** The Bonds page's maturity ladder bars (Recharts), in their own chunk (bonds-overview.tsx loads them). */
export function LadderBars({ rows }: { rows: Rung[] }) {
  const height = useChartHeight()
  const format = useValueFormatter("money")
  const animate = useFirstDrawAnimation()
  const width = axisWidth(rows.map((row) => row.amount), format)
  return (
    <ChartContainer
      config={{ amount: { label: "Principal", color: chartSlots[0] } }}
      role="figure"
      aria-label="Maturity ladder"
      className="aspect-auto w-full [&_.recharts-surface]:overflow-visible"
      style={{ height }}
      initialDimension={{ width: 640, height }}
    >
      <BarChart data={rows} barCategoryGap="32%" margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} interval={0} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={[0, "auto"]} />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(props) => {
            const rung = props.active ? (props.payload?.[0]?.payload as Rung | undefined) : undefined
            if (!rung) return null
            return (
              <div className="flex min-w-48 flex-col gap-1.5 rounded-lg border bg-popover p-3 shadow-md">
                <span className="text-caption text-muted-foreground">Maturing in {rung.label}</span>
                <span className="flex items-baseline justify-between gap-4 text-small">
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-sm" style={{ background: chartSlots[0] }} />
                    Principal
                  </span>
                  <ChartValue value={rung.amount} kind="money" className="font-medium text-foreground" />
                </span>
                {rung.names.length > 0 ? (
                  <ul className="flex flex-col gap-0.5 border-t pt-1.5 text-caption text-muted-foreground">
                    {rung.names.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-caption text-muted-foreground">Nothing matures this year</span>
                )}
              </div>
            )
          }}
        />
        <Bar dataKey="amount" name="Principal" fill={chartSlots[0]} radius={[4, 4, 0, 0]} maxBarSize={28} minPointSize={0} isAnimationActive={animate} animationDuration={500} />
      </BarChart>
    </ChartContainer>
  )
}
