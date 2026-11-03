"use client"

import type { CSSProperties } from "react"

/**
 * Two native range inputs, one over the other: the browser gives them the arrow keys, Home and End, touch, a screen reader's value, and mirroring in RTL, with no code. Only the
 * thumbs take the pointer (`.range-slider`), so whichever is nearer can be grabbed. A thumb can't pass the other; they stop one step apart.
 */
export function RangeSlider({
  min,
  max,
  step,
  value,
  onChange,
  labels,
}: {
  min: number
  max: number
  step: number
  value: [number, number]
  onChange: (next: [number, number]) => void
  labels: { min: string; max: string; minText: string; maxText: string }
}) {
  const span = Math.max(1, max - min)
  const [low, high] = value
  const style = {
    "--from": `${((low - min) / span) * 100}%`,
    "--to": `${((high - min) / span) * 100}%`,
  } as CSSProperties
  return (
    <div className="range-slider" style={style}>
      <span className="range-slider-track" aria-hidden="true" />
      <input
        type="range"
        aria-label={labels.min}
        aria-valuetext={labels.minText}
        min={min}
        max={max}
        step={step}
        value={low}
        onChange={(event) => onChange([Math.min(Number(event.target.value), high - step), high])}
      />
      <input
        type="range"
        aria-label={labels.max}
        aria-valuetext={labels.maxText}
        min={min}
        max={max}
        step={step}
        value={high}
        onChange={(event) => onChange([low, Math.max(Number(event.target.value), low + step)])}
      />
    </div>
  )
}
