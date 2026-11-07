"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

import type { DataTable as DataTableComponent } from "@/components/data-table/data-table"

/**
 * What a card draws with a heavy library waits until the card comes near the screen: Recharts (about 150 KB) and the DataTable (TanStack
 * Table and Virtual, nuqs). On a phone the first view is the key figures, so neither loads until the reader scrolls. `size` is the
 * drawing's own box, held empty until it arrives, so nothing below it moves (P7a's weight and CLS, PROGRESS).
 */
export function Near({
  children,
  size,
  ahead = "320px 0px",
}: {
  children: ReactNode
  size: CSSProperties
  ahead?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element || near) return
    const observer = new IntersectionObserver(
      (entries) => {
        // Every change since the last delivery (docs/LESSONS.md, P4c.32).
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: ahead },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ahead, near])
  return (
    <div ref={box} style={near ? undefined : size} data-near={near ? "drawn" : "waiting"}>
      {near ? children : null}
    </div>
  )
}

const kit = () => import("@/components/charts/kit/charts")
export const LazyComboChart = dynamic(() => kit().then((module) => module.ComboChart), {
  ssr: false,
  loading: () => <div style={{ blockSize: 280 }} />,
})
export const LazyDonutChart = dynamic(() => kit().then((module) => module.DonutChart), {
  ssr: false,
  loading: () => <div style={{ inlineSize: 180, blockSize: 180 }} />,
})
export const LazyDataTable = dynamic(
  () => import("@/components/data-table/data-table").then((module) => module.DataTable),
  {
    ssr: false,
    loading: () => <div style={{ blockSize: "20rem" }} />,
  },
) as unknown as typeof DataTableComponent
