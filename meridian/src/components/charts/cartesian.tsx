"use client"

import dynamic from "next/dynamic"

import { ChartSkeleton, useChartHeight, type ChartSilhouette } from "@/components/charts/chart-card"

/**
 * The cartesian charts (§8.7), loaded on their own: Recharts is the heaviest library in the app, so it stays out of
 * each page's first-load JavaScript (cartesian-charts.tsx has the charts). The chunk is requested as soon as a page
 * that draws charts loads, so it arrives while the queries wait on their latency; until it has, a chart shows the
 * same silhouette, at the same height, as its loading ChartCard — nothing moves when it draws.
 */

export type { ChartRow, ChartSeries } from "@/components/charts/cartesian-charts"

const load = () => import("@/components/charts/cartesian-charts")
if (typeof window !== "undefined") void load()

function placeholder(kind: ChartSilhouette) {
  return function ChartLoading() {
    return <ChartSkeleton kind={kind} height={useChartHeight()} />
  }
}

export const TimeSeriesArea = dynamic(() => load().then((charts) => charts.TimeSeriesArea), { loading: placeholder("line") })
export const MultiLine = dynamic(() => load().then((charts) => charts.MultiLine), { loading: placeholder("line") })
export const GroupedBars = dynamic(() => load().then((charts) => charts.GroupedBars), { loading: placeholder("bars") })
export const TrendBars = dynamic(() => load().then((charts) => charts.TrendBars), { loading: placeholder("bars") })
export const StackedBars = dynamic(() => load().then((charts) => charts.StackedBars), { loading: placeholder("bars") })
export const DivergingBars = dynamic(() => load().then((charts) => charts.DivergingBars), { loading: placeholder("bars") })
export const MiniArea = dynamic(() => load().then((charts) => charts.MiniArea), { loading: placeholder("line") })
