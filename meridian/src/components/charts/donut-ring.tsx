"use client"

import { Cell, Pie, PieChart, Tooltip } from "recharts"

import type { Part } from "@/components/charts/part-to-whole"
import { useFirstDrawAnimation } from "@/components/charts/chart-utils"
import { ChartContainer } from "@/components/ui/chart"

/** The Recharts ring of a Donut (part-to-whole.tsx), in its own chunk. */
export function DonutRing({ parts, size, label, active, onActive }: { parts: Part[]; size: number; label: string; active: number | null; onActive: (index: number | null) => void }) {
  const animate = useFirstDrawAnimation()
  const setActive = onActive
  return (
    <ChartContainer
      config={Object.fromEntries(parts.map((part) => [part.key, { label: part.label, color: part.color }]))}
      role="figure"
      aria-label={label}
      className="aspect-square size-full"
      initialDimension={{ width: size, height: size }}
    >
      <PieChart>
        <Tooltip content={() => null} />
        <Pie
          data={parts}
          dataKey="value"
          nameKey="label"
          innerRadius="68%"
          outerRadius="100%"
          paddingAngle={2}
          cornerRadius={4}
          stroke="var(--card)"
          strokeWidth={1}
          startAngle={90}
          endAngle={-270}
          isAnimationActive={animate}
          animationDuration={500}
          onMouseEnter={(_, index) => setActive(index)}
          onMouseLeave={() => setActive(null)}
        >
          {parts.map((part, index) => (
            <Cell key={part.key} fill={part.color} fillOpacity={active === null || active === index ? 1 : 0.45} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  )
}
