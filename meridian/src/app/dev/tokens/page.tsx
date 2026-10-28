import { addDays } from "date-fns"
import { CircleCheck, Info, OctagonAlert, TriangleAlert } from "lucide-react"
import type { Metadata } from "next"

import { Delta } from "@/components/kit/delta"
import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { presetInfo, presets } from "@/lib/appearance"
import {
  benchmarkColors,
  budgetColors,
  chartChrome,
  chartSlotNames,
  chartSlots,
  flowColors,
  heatColor,
  ordinalColors,
  polarityColor,
  polarityColors,
  sequentialSteps,
  statusMarkColors,
} from "@/lib/colors"
import { today } from "@/lib/data/clock"
import {
  formatDate,
  formatIban,
  formatNumber,
  formatPercent,
  formatPrice,
  formatQuantity,
  maskAccount,
  maskCard,
  maskEmail,
} from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { siteConfig } from "@/lib/site-config"
import { statusTones, statusesByTone, type StatusTone } from "@/lib/status"
import { cn } from "@/lib/utils"

import { AppearanceControls } from "./_components/appearance-controls"
import { ContrastTable, TokenValue } from "./_components/live-tokens"

export const metadata: Metadata = { title: "Design tokens" }

// ---------------------------------------------------------------------------------------------------------------
// Page furniture

function Section({
  title,
  description,
  className,
  children,
}: {
  title: string
  description?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn("rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight", className)}>
      <header className="mb-4 flex flex-col gap-0.5">
        <h2 className="text-card-title">{title}</h2>
        {description && <p className="text-small text-muted-foreground">{description}</p>}
      </header>
      {children}
    </section>
  )
}

function Swatch({
  token,
  use,
  kind = "fill",
  on = "card",
}: {
  token: string
  use: string
  kind?: "fill" | "text"
  /** the surface a text token is shown on */
  on?: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {kind === "fill" ? (
        <span
          aria-hidden
          className="size-10 shrink-0 rounded-md ring-1 ring-border ring-inset"
          style={{ background: `var(--${token})` }}
        />
      ) : (
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-md text-h2 ring-1 ring-border ring-inset"
          style={{ color: `var(--${token})`, background: `var(--${on})` }}
        >
          Aa
        </span>
      )}
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-mono text-small">--{token}</span>
        <TokenValue name={`--${token}`} />
        <span className="truncate text-caption font-normal text-muted-foreground">{use}</span>
      </div>
    </div>
  )
}

const swatchGrid = "grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3"

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b py-2.5 last:border-b-0">
      <span className="text-small text-muted-foreground">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------------------------
// Data for the samples (invented; deterministic)

const contrastPairs = [
  { fg: "foreground", bg: "card", use: "Body text, values" },
  { fg: "muted-foreground", bg: "card", use: "Labels, captions" },
  { fg: "muted-foreground", bg: "muted", use: "Table header, wells" },
  { fg: "muted-foreground", bg: "background", use: "Page captions" },
  { fg: "sidebar-foreground", bg: "sidebar", use: "Navigation" },
  { fg: "primary-foreground", bg: "primary", use: "Primary button" },
  { fg: "primary-soft-foreground", bg: "primary-soft", use: "Selected, current page" },
  { fg: "gold-foreground", bg: "gold-soft", use: "Primary / Default chip" },
  { fg: "positive-text", bg: "positive-soft", use: "Gain chip, delta" },
  { fg: "negative-text", bg: "negative-soft", use: "Loss chip, delta" },
  { fg: "warning-text", bg: "warning-soft", use: "Pending chip, alert" },
  { fg: "info-text", bg: "info-soft", use: "Info chip, alert" },
  { fg: "positive-text", bg: "card", use: "Inflows, gains" },
  { fg: "negative-text", bg: "card", use: "Losses, overdue" },
  { fg: "chart-axis", bg: "card", use: "Chart tick labels" },
  { fg: "destructive-foreground", bg: "destructive", use: "Confirm-dialog delete" },
  { fg: "ring", bg: "background", use: "Focus ring (non-text)", min: 3 },
] as const

const toneLabels: Record<StatusTone, string> = {
  positive: "Positive",
  warning: "Warning",
  negative: "Negative",
  info: "Info",
  neutral: "Neutral",
  gold: "Gold — distinction",
  primary: "Primary — direction & automation",
  outline: "Outline",
}

const typeScale = [
  { token: "display", spec: "40/44 · 600 · −0.03em", sample: "$1,284,509" },
  { token: "h1", spec: "24/32 · 600 · −0.02em", sample: "Finance overview" },
  { token: "h2", spec: "18/26 · 600 · −0.015em", sample: "Cash position" },
  { token: "card-title", spec: "15/22 · 600 · −0.01em", sample: "Upcoming bills" },
  { token: "kpi", spec: "26/32 · 600 · −0.02em", sample: "$336,420" },
  { token: "body", spec: "14/20 · 400", sample: "Payments scheduled for this week." },
  { token: "body-strong", spec: "14/20 · 500", sample: "Northwind Logistics" },
  { token: "small", spec: "13/18 · 400", sample: "Settled to Operating account" },
  { token: "caption", spec: "12/16 · 500 · 0.01em", sample: "Last 12 months" },
  { token: "overline", spec: "11/16 · 600 · 0.06em · uppercase", sample: "Grouped header" },
] as const

const typeClass: Record<(typeof typeScale)[number]["token"], string> = {
  display: "text-display",
  h1: "text-h1",
  h2: "text-h2",
  "card-title": "text-card-title",
  kpi: "text-kpi",
  body: "text-body",
  "body-strong": "text-body-strong",
  small: "text-small",
  caption: "text-caption",
  overline: "text-overline uppercase",
}

const allocation = [
  { label: "Cash", share: 34 },
  { label: "Equities", share: 24 },
  { label: "Bonds", share: 16 },
  { label: "Funds", share: 12 },
  { label: "Crypto", share: 8 },
  { label: "Other", share: 6 },
]

const flows = [
  { month: "May", inflow: 64, outflow: 48 },
  { month: "Jun", inflow: 58, outflow: 52 },
  { month: "Jul", inflow: 72, outflow: 50 },
  { month: "Aug", inflow: 69, outflow: 61 },
  { month: "Sep", inflow: 80, outflow: 57 },
  { month: "Oct", inflow: 76, outflow: 63 },
]

const growth = [
  { label: "Q1", value: 6.2 },
  { label: "Q2", value: -3.4 },
  { label: "Q3", value: 4.1 },
  { label: "Q4", value: -1.8 },
  { label: "Q5", value: 7.5 },
  { label: "Q6", value: 2.6 },
]

// Donut arcs: each slice starts where the previous ones end; 2 units shorter for the surface gap (§8.6).
const donutRadius = 40
const circumference = 2 * Math.PI * donutRadius
const donutArcs = allocation.map((part, index) => ({
  ...part,
  length: (part.share / 100) * circumference,
  start: (allocation.slice(0, index).reduce((sum, p) => sum + p.share, 0) / 100) * circumference,
  color: index < 5 ? chartSlots[index] : chartChrome.other,
}))

const ratings = ["AAA", "AA", "A", "BBB", "BB"] as const
const ratingShares = [38, 27, 18, 11, 6]

// A deterministic 7 × 26 intensity grid (half a year of days) for the heatmap sample.
const heat = Array.from({ length: 7 }, (_, day) =>
  Array.from({ length: 26 }, (_, week) => {
    const raw = (day * 37 + week * 23 + ((day * week) % 5) * 11) % 13
    return raw < 2 ? 0 : raw / 12
  }),
)

// ---------------------------------------------------------------------------------------------------------------

export default function TokensPage() {
  const now = today()
  const alerts = [
    { tone: "positive", Icon: CircleCheck, text: "Payroll batch approved and scheduled for Friday." },
    { tone: "warning", Icon: TriangleAlert, text: "Travel budget at 78% with 9 days left." },
    { tone: "negative", Icon: OctagonAlert, text: "Fleet loan instalment is 4 days overdue." },
    { tone: "info", Icon: Info, text: "Bank sync runs every 30 minutes." },
  ] as const
  const alertClass = {
    positive: "border-positive/25 bg-positive-soft text-positive-text",
    warning: "border-warning/25 bg-warning-soft text-warning-text",
    negative: "border-negative/25 bg-negative-soft text-negative-text",
    info: "border-info/25 bg-info-soft text-info-text",
  } as const


  return (
    <div className="min-h-svh p-2">
      <main className="rounded-2xl border bg-background shadow-xs dark:shadow-none">
        <div className="mx-auto flex max-w-content flex-col gap-4 px-4 py-6 md:px-6 md:py-8 xl:gap-5">
          <header className="flex flex-col gap-1 pb-2">
            <p className="text-caption text-muted-foreground">Development · {siteConfig.name} design system</p>
            <h1 className="text-h1">Design tokens</h1>
            <p className="max-w-3xl text-small text-muted-foreground">
              Every colour token, status chip, delta and chart colour, measured live in the current mode and preset.
              This page exists in development only; a production build answers 404.
            </p>
          </header>

          <Section title="Appearance" description="The Theme Customizer's state, saved to localStorage and a cookie.">
            <AppearanceControls />
          </Section>

          {/* Surfaces & text */}
          <Section title="Surfaces & text" description="Ink neutrals: about 85–90% of every screen.">
            <div className={swatchGrid}>
              <Swatch token="background" use="Page, inset panel" />
              <Swatch token="card" use="Cards" />
              <Swatch token="popover" use="Menus, dialogs" />
              <Swatch token="muted" use="Wells, table header, skeleton" />
              <Swatch token="accent" use="Hover wash" />
              <Swatch token="secondary" use="Secondary surfaces" />
              <Swatch token="sidebar" use="Shell behind the panel" />
              <Swatch token="sidebar-accent" use="Nav hover" />
              <Swatch token="border" use="Borders, dividers" />
              <Swatch token="input" use="Input borders" />
              <Swatch token="foreground" use="Text, values" kind="text" />
              <Swatch token="muted-foreground" use="Labels, captions" kind="text" />
              <Swatch token="sidebar-foreground" use="Navigation labels" kind="text" />
              <Swatch token="accent-foreground" use="Text on hover wash" kind="text" on="accent" />
              <Swatch token="chart-axis" use="Tick labels" kind="text" />
            </div>
          </Section>

          <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
            {/* Brand */}
            <Section title="Brand & accent" description="Sapphire for action and selection; gold, rarely, for distinction.">
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Swatch token="primary" use="One primary action per region" />
                <Swatch token="primary-foreground" use="Text on primary" kind="text" on="primary" />
                <Swatch token="primary-soft" use="Selected, current page" />
                <Swatch token="primary-soft-foreground" use="Text on soft; dark links" kind="text" on="primary-soft" />
                <Swatch token="ring" use="Focus ring" />
                <Swatch token="hero-tint" use="Aurora glow (top right)" />
                <Swatch token="gold" use="Star, milestone, thin rule" />
                <Swatch token="gold-soft" use="Gold chip background" />
                <Swatch token="gold-foreground" use="Gold chip text" kind="text" on="gold-soft" />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t pt-4">
                <Button>Approve batch</Button>
                <Button variant="outline">Export</Button>
                <Button variant="ghost">Cancel</Button>
                {/* shadcn's link variant (text-primary, text-sm) given a Meridian type token: checks the cn alias */}
                <Button variant="link" size="sm" className="px-0 text-caption dark:text-primary-soft-foreground" data-testid="cn-alias-check">
                  View all
                </Button>
                <span className="inline-flex h-8 items-center rounded-md bg-card px-3 text-small ring-2 ring-ring ring-offset-2 ring-offset-background">
                  Focus ring
                </span>
                <span className="inline-flex size-8 items-center justify-center rounded-md bg-primary-soft text-small text-primary-soft-foreground tabular-nums">
                  3
                </span>
              </div>
              <div id="presets" className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
                {presets.map((preset) => (
                  <div key={preset} data-preset={preset} className="flex flex-col gap-2 rounded-lg border p-3">
                    <div className="flex gap-1">
                      <span aria-hidden className="h-6 flex-1 rounded-sm bg-primary" />
                      <span aria-hidden className="h-6 flex-1 rounded-sm bg-primary-soft" />
                      <span aria-hidden className="h-6 w-2 rounded-sm bg-ring" />
                    </div>
                    <span className="text-caption">{presetInfo[preset].label}</span>
                    <span className="text-caption font-normal text-muted-foreground">{presetInfo[preset].mood}</span>
                  </div>
                ))}
              </div>
            </Section>

            {/* Semantic */}
            <Section title="Semantic" description="Only where meaning exists: gain/loss, attention, information.">
              <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                {(["positive", "negative", "warning", "info"] as const).map((tone) => (
                  <div key={tone} className="contents">
                    <Swatch token={tone} use="Mark: fills, icons, lines" />
                    <Swatch token={`${tone}-text`} use="Numbers, labels" kind="text" />
                    <Swatch token={`${tone}-soft`} use="Chip, alert background" />
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-col gap-2 border-t pt-4">
                {alerts.map(({ tone, Icon, text }) => (
                  <div
                    key={tone}
                    className={cn("flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-small", alertClass[tone])}
                  >
                    <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.75} />
                    {text}
                  </div>
                ))}
              </div>
            </Section>
          </div>

          <Section
            title="Text contrast, measured"
            description="WCAG 2.2 ratios of the token pairs in the current mode and preset (AA text ≥ 4.5:1). scripts/check-contrast.mjs checks every mode and preset at build time."
          >
            <ContrastTable pairs={contrastPairs} />
          </Section>

          <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
            {/* Status chips */}
            <Section title="Status chips" description="lib/status.ts · <StatusBadge>: soft pill, icon and label.">
              <div className="flex flex-col gap-3">
                {statusTones.map((tone) => (
                  <div key={tone} className="flex flex-col gap-1.5">
                    <span className="text-caption text-muted-foreground">{toneLabels[tone]}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {statusesByTone(tone).map((status) => (
                        <StatusBadge key={status} status={status} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* Deltas */}
            <Section
              title="Deltas"
              description="lib/intent.ts · <Delta>: the arrow shows the sign, the colour shows whether it is good."
            >
              <Row label="Income · higher is better">
                <Delta value={12.2} intent={intentOf("income")} suffix="vs last month" />
              </Row>
              <Row label="Expenses · lower is better (D6)">
                <Delta value={-8.4} intent={intentOf("expenses")} suffix="vs last month" />
              </Row>
              <Row label="Expenses rising">
                <Delta value={5.1} intent={intentOf("expenses")} suffix="vs last month" />
              </Row>
              <Row label="Net worth falling">
                <Delta value={-2.3} intent={intentOf("netWorth")} suffix="vs last quarter" />
              </Row>
              <Row label="P&L · amount">
                <Delta value={1240.5} format="money" intent={intentOf("pnl")} suffix="today" />
              </Row>
              <Row label="Open positions · neutral count">
                <Delta value={3} format="number" intent={intentOf("openPositions")} suffix="this week" />
              </Row>
              <Row label="Utilisation rising · lower is better">
                <Delta value={4} intent={intentOf("utilisation")} suffix="vs last month" />
              </Row>
              <Row label="Interest cost falling">
                <Delta value={-0.6} intent={intentOf("interestCost")} suffix="vs last year" />
              </Row>
              <Row label="Yield · two decimals">
                <Delta value={0.35} decimals={2} intent={intentOf("yield")} suffix="vs last quarter" />
              </Row>
              <Row label="Days overdue · count">
                <Delta value={2} format="number" intent={intentOf("daysOverdue")} suffix="vs last week" />
              </Row>
              <Row label="Revenue · rounds to zero">
                <Delta value={0.04} intent={intentOf("revenue")} suffix="vs last month" />
              </Row>
            </Section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
            {/* Money */}
            <Section title="Money & numbers" description="lib/format.ts · <Money>. Privacy mode blurs every amount in place.">
              <div className="mb-3 flex flex-col gap-1">
                <span className="text-caption text-muted-foreground">Display · symbol and cents muted</span>
                <Money value={1_284_509.42} size="display" />
              </div>
              <Row label="KPI, compact (full value in the tooltip)">
                <Money value={1_120_400} compact size="kpi" />
              </Row>
              <Row label="KPI">
                <Money value={336_420.5} size="kpi" />
              </Row>
              <Row label="Inflow">
                <Money value={2_400} sign tone="positive" />
              </Row>
              <Row label="Ordinary outflow (not red)">
                <Money value={-1_250.8} />
              </Row>
              <Row label="Loss">
                <Money value={-4_210} tone="negative" />
              </Row>
              <Row label="Entity in EUR">
                <Money value={48_210} currency="EUR" />
              </Row>
              <Row label="Price ≥ 1 · 0.01–1 · below 0.01 (D18)">
                <span className="flex flex-wrap justify-end gap-x-3 font-mono text-small">
                  <span>{formatPrice(64_210.55)}</span>
                  <span>{formatPrice(0.4521)}</span>
                  <span>{formatPrice(0.0000121)}</span>
                  <span>{formatPrice(0.0000121, { subscript: true })}</span>
                </span>
              </Row>
              <Row label="Percent · signed">
                <span className="tabular-nums">
                  {formatPercent(12.2)} · {formatPercent(-8.4, { sign: true })} · {formatPercent(3.25, { sign: true, decimals: 2 })}
                </span>
              </Row>
              <Row label="Quantity · compact count">
                <span className="tabular-nums">
                  {formatQuantity(0.0425)} · {formatQuantity(1.5)} · {formatQuantity(0.00001234)} ·{" "}
                  {formatNumber(12_400, { compact: true })}
                </span>
              </Row>
            </Section>

            {/* Dates & identifiers */}
            <Section title="Dates & identifiers" description={`One date style app-wide (D24). Today: ${formatDate(now)}.`}>
              <Row label="Short · medium">
                {formatDate(addDays(now, 3), "short")} · {formatDate(addDays(now, 3), "medium")}
              </Row>
              <Row label="Relative · today, tomorrow">
                {formatDate(now, "relative")} · {formatDate(addDays(now, 1), "relative")}
              </Row>
              <Row label="Relative · upcoming">{formatDate(addDays(now, 4), "relative")}</Row>
              <Row label="Relative · past">{formatDate(addDays(now, -3), "relative")}</Row>
              <Row label="Relative · due date in the past">
                <span className="text-negative-text">{formatDate(addDays(now, -3), "relative", { past: "overdue" })}</span>
              </Row>
              <Row label="Relative · far away (falls back)">{formatDate(addDays(now, 45), "relative")}</Row>
              <Row label="Account">
                <span className="font-mono text-small text-muted-foreground">{maskAccount("00418827415")}</span>
              </Row>
              <Row label="Card">
                <span className="font-mono text-small text-muted-foreground">{maskCard("5100 0000 0000 7310")}</span>
              </Row>
              <Row label="E-mail">
                <span className="font-mono text-small text-muted-foreground">
                  {maskEmail(`finance@${siteConfig.emailDomain}`)}
                </span>
              </Row>
              <Row label="IBAN">
                <span className="font-mono text-small text-muted-foreground">{formatIban("GB47MRDN40217713558062")}</span>
              </Row>
            </Section>
          </div>

          {/* Typography */}
          <Section title="Typography" description="Geist Sans for UI, Geist Mono for identifiers, tabular figures everywhere.">
            <div className="flex flex-col">
              {typeScale.map(({ token, spec, sample }) => (
                <div
                  key={token}
                  className="grid grid-cols-1 items-baseline gap-1 border-b py-3 last:border-b-0 md:grid-cols-[10rem_14rem_1fr] md:gap-4"
                >
                  <span className="font-mono text-small">text-{token}</span>
                  <span className="text-caption font-normal text-muted-foreground">{spec}</span>
                  <span className={cn("min-w-0 truncate", typeClass[token])}>{sample}</span>
                </div>
              ))}
            </div>
          </Section>

          {/* Radii, elevation, density */}
          <Section title="Radii, elevation & density" description="Cards 16px, controls 10px, chips round; density follows the customizer.">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="flex flex-wrap items-end gap-3">
                {(
                  [
                    ["rounded-sm", "6"],
                    ["rounded-md", "10"],
                    ["rounded-lg", "12"],
                    ["rounded-xl", "16"],
                    ["rounded-2xl", "20"],
                    ["rounded-full", "chip"],
                  ] as const
                ).map(([radius, px]) => (
                  <div key={radius} className="flex flex-col items-center gap-1.5">
                    <span aria-hidden className={cn("size-12 border bg-muted", radius)} />
                    <span className="text-caption font-normal text-muted-foreground">{px}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-background p-3">
                {(["shadow-xs", "shadow-sm", "shadow-md", "shadow-lg"] as const).map((shadow) => (
                  <div
                    key={shadow}
                    className={cn("flex h-14 items-center justify-center rounded-lg border bg-card text-caption", shadow)}
                  >
                    {shadow}
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <div className="overflow-hidden rounded-lg border">
                  {["h-row · table row", "Row height follows density"].map((text) => (
                    <div key={text} className="flex h-row items-center border-b px-3 text-small last:border-b-0">
                      {text}
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-dashed p-card">
                  <div className="rounded-md bg-muted px-3 py-2 text-caption text-muted-foreground">p-card · card padding</div>
                </div>
              </div>
            </div>
          </Section>

          {/* Chart palette */}
          <Section
            title="Chart palette"
            description="lib/colors.ts: categorical slots in fixed order, never cycled; a seventh category folds into Other."
          >
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
              {chartSlots.map((slot, index) => (
                <Swatch key={slot} token={`chart-${index + 1}`} use={`Slot ${index + 1} · ${chartSlotNames[index]}`} />
              ))}
              <Swatch token="chart-other" use="Other · always neutral" />
              <Swatch token="chart-grid" use="Horizontal grid" />
            </div>

            <div className="mt-6 grid gap-6 border-t pt-5 lg:grid-cols-3">
              {/* Part-to-whole: donut + 100% bar */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Part-to-whole · donut and 100% bar</span>
                <div className="flex items-center gap-5">
                  <svg viewBox="0 0 100 100" className="size-28 shrink-0 -rotate-90" role="img" aria-label="Allocation donut">
                    {donutArcs.map((arc) => (
                      <circle
                        key={arc.label}
                        cx="50"
                        cy="50"
                        r={donutRadius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="15"
                        strokeDasharray={`${Math.max(arc.length - 2, 0)} ${circumference}`}
                        strokeDashoffset={-arc.start}
                      />
                    ))}
                  </svg>
                  <ul className="flex flex-col gap-1">
                    {allocation.map((part, index) => (
                      <li key={part.label} className="flex items-center gap-2 text-caption">
                        <span
                          aria-hidden
                          className="size-2 rounded-sm"
                          style={{ background: index < 5 ? chartSlots[index] : chartChrome.other }}
                        />
                        <span className="w-16 font-normal">{part.label}</span>
                        <span className="text-muted-foreground tabular-nums">{formatPercent(part.share, { decimals: 0 })}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                  {allocation.map((part, index) => (
                    <span
                      key={part.label}
                      style={{ flexGrow: part.share, background: index < 5 ? chartSlots[index] : chartChrome.other }}
                    />
                  ))}
                </div>
              </div>

              {/* Inflow / outflow and budget vs actual */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Inflow (slot 1) vs outflow (slot 2) · budget ghost</span>
                <div className="flex h-28 items-end gap-3 border-b border-chart-grid">
                  {flows.map((flow) => (
                    <div key={flow.month} className="flex h-full flex-1 items-end justify-center gap-0.5">
                      <span className="w-2.5 rounded-t-sm" style={{ height: `${flow.inflow}%`, background: flowColors.inflow }} />
                      <span className="w-2.5 rounded-t-sm" style={{ height: `${flow.outflow}%`, background: flowColors.outflow }} />
                    </div>
                  ))}
                </div>
                <div className="flex justify-between text-caption font-normal text-chart-axis">
                  {flows.map((flow) => (
                    <span key={flow.month} className="flex-1 text-center">
                      {flow.month}
                    </span>
                  ))}
                </div>
                <div className="flex items-end gap-4">
                  {[72, 104, 88].map((actual, index) => (
                    <div key={index} className="relative h-12 w-8">
                      <span
                        className="absolute inset-x-0 bottom-0 h-10 rounded-t-sm border border-dashed"
                        style={{
                          background: `color-mix(in oklch, ${budgetColors.budget} ${budgetColors.budgetOpacity * 100}%, transparent)`,
                          borderColor: budgetColors.budget,
                        }}
                      />
                      <span
                        className="absolute inset-x-1.5 bottom-0 rounded-t-sm"
                        style={{ height: `${(actual / 100) * 2.5}rem`, background: budgetColors.actual }}
                      />
                    </div>
                  ))}
                  <span className="text-caption font-normal text-muted-foreground">Budget (ghost) vs actual</span>
                </div>
              </div>

              {/* Benchmarks */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Portfolio (slot 1) vs benchmarks (slots 3, 4)</span>
                <svg viewBox="0 0 240 112" className="h-28 w-full" preserveAspectRatio="none" role="img" aria-label="Benchmark lines">
                  {[28, 56, 84].map((y) => (
                    <line key={y} x1="0" x2="240" y1={y} y2={y} stroke={chartChrome.grid} strokeDasharray="3 4" />
                  ))}
                  <polyline
                    points="0,92 40,80 80,84 120,62 160,58 200,40 240,30"
                    fill="none"
                    stroke={benchmarkColors.benchmarks[0]}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points="0,96 40,90 80,92 120,78 160,74 200,66 240,58"
                    fill="none"
                    stroke={benchmarkColors.benchmarks[1]}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points="0,88 40,70 80,74 120,50 160,44 200,26 240,14"
                    fill="none"
                    stroke={benchmarkColors.portfolio}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption font-normal">
                  {(
                    [
                      ["Portfolio", benchmarkColors.portfolio],
                      ["Index A", benchmarkColors.benchmarks[0]],
                      ["Index B", benchmarkColors.benchmarks[1]],
                    ] as const
                  ).map(([label, color]) => (
                    <span key={label} className="flex items-center gap-1.5">
                      <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: color }} />
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 border-t pt-5 lg:grid-cols-3">
              {/* Sequential */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Sequential · seq-1 … seq-7 (dark mode flips the anchor)</span>
                <div className="flex gap-0.5 overflow-hidden rounded-md">
                  {sequentialSteps.map((step, index) => (
                    <span key={step} className="flex h-8 flex-1 items-end p-1 text-caption font-normal text-muted-foreground" style={{ background: step }}>
                      <span className="sr-only">seq-{index + 1}</span>
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-26 gap-0.5" aria-label="Heatmap sample" role="img">
                  {heat.flatMap((row, day) =>
                    row.map((value, week) => (
                      <span key={`${day}-${week}`} className="aspect-square rounded-xs" style={{ background: heatColor(value) }} />
                    )),
                  )}
                </div>
                <div className="flex items-center justify-end gap-1 text-caption font-normal text-muted-foreground">
                  Less
                  {[0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((share) => (
                    <span key={share} aria-hidden className="size-2.5 rounded-xs" style={{ background: heatColor(share) }} />
                  ))}
                  More
                </div>
              </div>

              {/* Ordinal */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Ordinal · credit ratings AAA → BB (D22)</span>
                <div className="flex flex-col gap-2">
                  {ratings.map((rating, index) => (
                    <div key={rating} className="flex items-center gap-3 text-caption">
                      <span className="w-9 font-mono font-normal">{rating}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${(ratingShares[index] / ratingShares[0]) * 100}%`, background: ordinalColors(ratings.length)[index] }}
                        />
                      </span>
                      <span className="w-9 text-right font-normal text-muted-foreground tabular-nums">
                        {formatPercent(ratingShares[index], { decimals: 0 })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Polarity */}
              <div className="flex flex-col gap-3">
                <span className="text-caption text-muted-foreground">Polarity · growth around a zero baseline (D11)</span>
                <div className="relative flex h-32 items-stretch gap-3">
                  <span aria-hidden className="absolute inset-x-0 top-1/2 h-px" style={{ background: polarityColors.baseline }} />
                  {growth.map((bar) => (
                    <div key={bar.label} className="flex flex-1 flex-col">
                      <div className="flex flex-1 flex-col items-center justify-end">
                        {bar.value > 0 && (
                          <>
                            <span className="mb-0.5 text-caption font-normal text-positive-text tabular-nums">
                              {formatPercent(bar.value, { sign: true })}
                            </span>
                            <span className="w-full max-w-7 rounded-t-sm" style={{ height: `${bar.value * 9}%`, background: polarityColor(bar.value) }} />
                          </>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col items-center">
                        {bar.value < 0 && (
                          <>
                            <span className="w-full max-w-7 rounded-b-sm" style={{ height: `${-bar.value * 9}%`, background: polarityColor(bar.value) }} />
                            <span className="mt-0.5 text-caption font-normal text-negative-text tabular-nums">
                              {formatPercent(bar.value, { sign: true })}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption font-normal">
                  {(
                    [
                      ["On time", statusMarkColors.positive],
                      ["Due soon", statusMarkColors.warning],
                      ["Overdue", statusMarkColors.negative],
                      ["Processing", statusMarkColors.info],
                    ] as const
                  ).map(([label, color]) => (
                    <span key={label} className="flex items-center gap-1.5">
                      <span aria-hidden className="size-2 rounded-sm" style={{ background: color }} />
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          {/* Signature surface */}
          <Section title="Signature surface" description="surface-hero: one card per page, the page's headline number (§6.2).">
            <div className="flex flex-col gap-2 rounded-xl border p-card surface-hero md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-1.5">
                <span aria-hidden className="h-0.5 w-8 rounded-full bg-gold" />
                <span className="text-caption text-muted-foreground">Net worth · all entities</span>
                <Money value={4_826_310.58} size="display" />
                <Delta value={3.6} intent={intentOf("netWorth")} suffix="vs last quarter" />
              </div>
              <StatusBadge status="on-track" label="On track for FY target" />
            </div>
          </Section>
        </div>
      </main>
    </div>
  )
}
