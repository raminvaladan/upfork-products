"use client"

import * as React from "react"

import { StatusBadge } from "@/components/kit/status-badge"
import { contrastRatio, parseColor, toHex } from "@/lib/contrast"
import { formatNumber } from "@/lib/format"

/**
 * Token values and contrast ratios measured in the browser, from the variables <html> resolves right now (mode,
 * preset). They re-measure whenever the customizer changes <html>'s class or data attributes.
 */

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true })
  return () => observer.disconnect()
}

function themeSignature() {
  const root = document.documentElement
  return `${root.className}|${root.dataset.preset}|${root.style.colorScheme}`
}

/** Null on the server and during hydration; a string that changes with the theme afterwards. */
function useThemeSignature() {
  return React.useSyncExternalStore(subscribeToTheme, themeSignature, () => null)
}

function readToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

export function TokenValue({ name }: { name: string }) {
  const signature = useThemeSignature()
  const value = React.useMemo(() => (signature === null ? null : readToken(name)), [signature, name])
  const color = value ? parseColor(value) : null
  return (
    <span className="font-mono text-caption font-normal text-muted-foreground">
      {/* hex for reading: after the CSS build, browsers report the tokens in CIE Lab (docs/LESSONS.md 1.2) */}
      {value === null ? "…" : color ? toHex(color) : value}
    </span>
  )
}

type Pair = { fg: string; bg: string; use: string; min?: number }

export function ContrastTable({ pairs }: { pairs: readonly Pair[] }) {
  const signature = useThemeSignature()
  const rows = React.useMemo(() => {
    if (signature === null) return null
    return pairs.map((pair) => {
      const fg = parseColor(readToken(`--${pair.fg}`))
      const bg = parseColor(readToken(`--${pair.bg}`))
      return { ...pair, ratio: fg && bg ? contrastRatio(fg, bg) : null }
    })
  }, [signature, pairs])

  return (
    <div className="overflow-hidden rounded-lg border">
      <table className="w-full text-small">
        <thead>
          <tr className="bg-muted/60 text-left text-caption text-muted-foreground">
            <th className="px-3 py-2 font-medium">Text on surface</th>
            <th className="hidden px-3 py-2 font-medium md:table-cell">Used for</th>
            <th className="px-3 py-2 text-right font-medium">Ratio</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? pairs.map((pair) => ({ ...pair, ratio: null }))).map((row) => {
            const min = row.min ?? 4.5
            return (
              <tr key={`${row.fg}/${row.bg}`} className="border-t">
                <td className="px-3 py-2">
                  <span className="block font-mono text-caption font-normal">{row.fg}</span>
                  <span className="block font-mono text-caption font-normal text-muted-foreground">on {row.bg}</span>
                </td>
                <td className="hidden px-3 py-2 text-muted-foreground md:table-cell">{row.use}</td>
                <td className="px-3 py-2 text-right">
                  {row.ratio === null ? (
                    <span className="text-muted-foreground">…</span>
                  ) : (
                    <span className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                      <span className="tabular-nums">{formatNumber(row.ratio, { decimals: 2 })}:1</span>
                      <StatusBadge
                        status={row.ratio >= min ? "completed" : "failed"}
                        label={row.ratio >= min ? (min === 3 ? "≥ 3:1" : "AA") : "Below"}
                      />
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
