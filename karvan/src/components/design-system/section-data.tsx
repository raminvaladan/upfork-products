"use client"

import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, RefreshCw, SearchX, Table2, TrendingUp } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { TravelIcon, type TravelIconName } from "@/components/icons/travel"
import { formatDate, formatNumber } from "@/lib/i18n/format"
import { directionOf, type Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import { Block, Ltr, Section } from "./primitives"

// All invented sample records. The real data layer arrives in P2a.
const ROWS = [
  { ref: "TRV-7K2QXM", traveler: "travelerA", tour: "tourA", status: "confirmed", days: 12, amount: 4280 },
  { ref: "TRV-3HF9WP", traveler: "travelerB", tour: "tourB", status: "pending", days: 26, amount: 1960 },
  { ref: "TRV-R8D4NZ", traveler: "travelerC", tour: "tourC", status: "paid", days: 41, amount: 7420 },
  { ref: "TRV-M2T6YB", traveler: "travelerD", tour: "tourA", status: "cancelled", days: 58, amount: 3150 },
  { ref: "TRV-Q5J7VA", traveler: "travelerE", tour: "tourD", status: "confirmed", days: 73, amount: 2640 },
] as const

const STATUS_VARIANT = { confirmed: "lapis", pending: "warning", paid: "success", cancelled: "destructive" } as const

type Sort = "asc" | "desc" | null

function SampleTable() {
  const t = useTranslations("designSystem.data")
  const locale = useLocale() as Locale
  const [selected, setSelected] = useState<string[]>([ROWS[0].ref])
  const [sort, setSort] = useState<Sort>(null)
  const [peek, setPeek] = useState<(typeof ROWS)[number] | null>(null)
  const today = new Date(2026, 10, 2)

  const rows = sort ? [...ROWS].sort((a, b) => (sort === "desc" ? b.amount - a.amount : a.amount - b.amount)) : ROWS
  const all = selected.length === ROWS.length
  const some = selected.length > 0 && !all
  const SortIcon = sort === "desc" ? ArrowDown : sort === "asc" ? ArrowUp : ArrowUpDown
  const dateOf = (days: number) => new Date(today.getTime() + days * 86_400_000)

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10">
              <Checkbox
                aria-label={t("table.selectAll")}
                checked={all}
                indeterminate={some}
                onCheckedChange={(checked) => setSelected(checked ? ROWS.map((row) => row.ref) : [])}
              />
            </TableHead>
            <TableHead>{t("table.ref")}</TableHead>
            <TableHead>{t("table.traveler")}</TableHead>
            <TableHead className="max-md:hidden">{t("table.tour")}</TableHead>
            <TableHead>{t("table.status")}</TableHead>
            <TableHead className="max-md:hidden">{t("table.departure")}</TableHead>
            <TableHead
              className="text-end"
              aria-sort={sort === "desc" ? "descending" : sort === "asc" ? "ascending" : "none"}
            >
              <Button
                variant="ghost"
                size="xs"
                className="-me-2 text-muted-foreground"
                // Numbers sort largest first on the first click (BUILD-RULES).
                onClick={() => setSort((current) => (current === "desc" ? "asc" : current === "asc" ? null : "desc"))}
              >
                {t("table.amount")}
                <SortIcon data-icon="inline-end" />
              </Button>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const isSelected = selected.includes(row.ref)
            return (
              <TableRow
                key={row.ref}
                data-state={isSelected ? "selected" : undefined}
                tabIndex={0}
                aria-label={t("table.open", { ref: row.ref })}
                className="cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                onClick={() => setPeek(row)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") setPeek(row)
                }}
              >
                <TableCell onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                  <Checkbox
                    aria-label={t("table.select", { ref: row.ref })}
                    checked={isSelected}
                    onCheckedChange={(checked) =>
                      setSelected((list) => (checked ? [...list, row.ref] : list.filter((ref) => ref !== row.ref)))
                    }
                  />
                </TableCell>
                <TableCell>
                  <Ltr className="font-mono text-xs">{row.ref}</Ltr>
                </TableCell>
                <TableCell>{t(`table.${row.traveler}`)}</TableCell>
                <TableCell className="max-md:hidden">{t(`table.${row.tour}`)}</TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[row.status]}>{t(`table.${row.status}`)}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground max-md:hidden">
                  {formatDate(locale, dateOf(row.days), { dateStyle: "medium" })}
                </TableCell>
                <TableCell className="text-end font-medium tabular-nums">
                  <Ltr>{`$${formatNumber(locale, row.amount)}`}</Ltr>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <Sheet open={peek !== null} onOpenChange={(open) => !open && setPeek(null)}>
        <SheetContent side="end">
          <SheetHeader>
            <SheetTitle className="type-h3">{peek ? t(`table.${peek.tour}`) : ""}</SheetTitle>
            <SheetDescription>{peek ? t(`table.${peek.traveler}`) : ""}</SheetDescription>
          </SheetHeader>
          {peek ? (
            <dl className="grid gap-3 px-6 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("table.ref")}</dt>
                <dd>
                  <Ltr className="font-mono">{peek.ref}</Ltr>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("table.status")}</dt>
                <dd>
                  <Badge variant={STATUS_VARIANT[peek.status]}>{t(`table.${peek.status}`)}</Badge>
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("table.departure")}</dt>
                <dd>{formatDate(locale, dateOf(peek.days), { dateStyle: "long" })}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t("table.amount")}</dt>
                <dd className="tabular-nums">
                  <Ltr>{`$${formatNumber(locale, peek.amount)}`}</Ltr>
                </dd>
              </div>
            </dl>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}

function TableSkeleton() {
  return (
    <div className="grid gap-px">
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="flex h-(--row-h) items-center gap-4 border-b px-3">
          <Skeleton className="size-5 rounded-[0.3125rem]" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-3 w-14" />
        </div>
      ))}
    </div>
  )
}

function TableBlock() {
  const t = useTranslations("designSystem.data")
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable")
  return (
    <div data-density={density} className="overflow-hidden rounded-card border bg-card shadow-xs">
      <Tabs defaultValue="data">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <TabsList>
            <TabsTrigger value="data">{t("views.data")}</TabsTrigger>
            <TabsTrigger value="loading">{t("views.loading")}</TabsTrigger>
            <TabsTrigger value="empty">{t("views.empty")}</TabsTrigger>
            <TabsTrigger value="error">{t("views.error")}</TabsTrigger>
          </TabsList>
          <ToggleGroup
            aria-label={t("density.label")}
            value={[density]}
            onValueChange={(value) => {
              if (value[0]) setDensity(value[0] as typeof density)
            }}
          >
            <ToggleGroupItem value="comfortable" size="sm">
              {t("density.comfortable")}
            </ToggleGroupItem>
            <ToggleGroupItem value="compact" size="sm">
              {t("density.compact")}
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <TabsContent value="data">
          <SampleTable />
          <div className="flex justify-center border-t p-3">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious href="#data" />
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink href="#data" isActive>
                    {t("pages.one")}
                  </PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationLink href="#data">{t("pages.two")}</PaginationLink>
                </PaginationItem>
                <PaginationItem>
                  <PaginationEllipsis />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext href="#data" />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </TabsContent>
        <TabsContent value="loading">
          <TableSkeleton />
        </TabsContent>
        <TabsContent value="empty">
          <div className="grid justify-items-center gap-3 p-12 text-center">
            <SearchX className="size-10 text-muted-foreground" strokeWidth={1.4} />
            <p className="type-h4">{t("views.emptyTitle")}</p>
            <p className="max-w-sm type-body-sm text-muted-foreground">{t("views.emptyBody")}</p>
            <Button variant="outline">{t("views.emptyAction")}</Button>
          </div>
        </TabsContent>
        <TabsContent value="error">
          <div className="grid justify-items-center gap-3 p-12 text-center">
            <AlertCircle className="size-10 text-destructive-text" strokeWidth={1.4} />
            <p className="type-h4">{t("views.errorTitle")}</p>
            <p className="max-w-sm type-body-sm text-muted-foreground">{t("views.errorBody")}</p>
            <Button variant="outline">
              <RefreshCw data-icon="inline-start" />
              {t("views.errorAction")}
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

const MONTHS = [0, 1, 2, 3, 4, 5, 6, 7]
const BOOKINGS = [186, 214, 203, 268, 312, 298, 356, 402]
const LAST_YEAR = [142, 168, 176, 190, 241, 233, 280, 311]
const REGIONS = [
  { id: "middleEast", value: 412 },
  { id: "asia", value: 368 },
  { id: "europe", value: 296 },
  { id: "africa", value: 184 },
  { id: "americas", value: 142 },
] as const
const STYLES = [
  { id: "cultural", value: 34 },
  { id: "adventure", value: 24 },
  { id: "beach", value: 16 },
  { id: "honeymoon", value: 12 },
  { id: "wildlife", value: 8 },
  { id: "family", value: 6 },
] as const

/** Every chart keeps a one-line summary for assistive tech and can turn into a table (brief §14). */
function ChartCard({
  title,
  summary,
  table,
  children,
}: {
  title: string
  summary: string
  table: { head: string[]; rows: (string | number)[][] }
  children: React.ReactNode
}) {
  const t = useTranslations("designSystem.data")
  const locale = useLocale() as Locale
  const [asTable, setAsTable] = useState(false)
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card border bg-card p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <h4 className="type-h5">{title}</h4>
          <p className="type-caption text-muted-foreground">{summary}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-pressed={asTable}
          aria-label={t("charts.asTable")}
          onClick={() => setAsTable((value) => !value)}
        >
          {asTable ? <TrendingUp /> : <Table2 />}
        </Button>
      </div>
      {asTable ? (
        <Table>
          <TableHeader>
            <TableRow>
              {table.head.map((cell) => (
                <TableHead key={cell}>{cell}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row) => (
              <TableRow key={String(row[0])}>
                {row.map((cell, index) => (
                  <TableCell key={index} className="tabular-nums">
                    {typeof cell === "number" ? formatNumber(locale, cell) : cell}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div role="img" aria-label={summary}>
          {children}
        </div>
      )}
    </li>
  )
}

function Charts() {
  const t = useTranslations("designSystem.data")
  const locale = useLocale() as Locale
  const rtl = directionOf(locale) === "rtl"
  const monthLabel = (month: number) => formatDate(locale, new Date(2026, month + 2, 15), { month: "short" })
  const num = (value: number) => formatNumber(locale, value)

  const trend = MONTHS.map((month, index) => ({
    month: monthLabel(month),
    bookings: BOOKINGS[index],
    lastYear: LAST_YEAR[index],
  }))
  const lineConfig = {
    bookings: { label: t("charts.thisYear"), color: "var(--chart-1)" },
    lastYear: { label: t("charts.lastYear"), color: "var(--chart-2)" },
  } satisfies ChartConfig
  const regions = REGIONS.map(({ id, value }) => ({ region: t(`charts.regions.${id}`), value }))
  const styles = STYLES.map(({ id, value }, index) => ({
    id,
    name: t(`charts.styles.${id}`),
    value,
    fill: `var(--chart-${index + 1})`,
  }))
  const pieConfig = Object.fromEntries(
    STYLES.map(({ id }, index) => [id, { label: t(`charts.styles.${id}`), color: `var(--chart-${index + 1})` }]),
  ) as ChartConfig

  return (
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <ChartCard
        title={t("charts.areaTitle")}
        summary={t("charts.areaSummary")}
        table={{ head: [t("charts.month"), t("charts.thisYear")], rows: trend.map((row) => [row.month, row.bookings]) }}
      >
        <ChartContainer config={lineConfig} className="aspect-auto h-64 w-full">
          <AreaChart data={trend} margin={{ top: 8, left: 4, right: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="ds-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="2 4" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} reversed={rtl} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              orientation={rtl ? "right" : "left"}
              width={36}
              tickFormatter={num}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              dataKey="bookings"
              type="monotone"
              stroke="var(--color-bookings)"
              strokeWidth={2}
              fill="url(#ds-area)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("charts.lineTitle")}
        summary={t("charts.lineSummary")}
        table={{
          head: [t("charts.month"), t("charts.thisYear"), t("charts.lastYear")],
          rows: trend.map((row) => [row.month, row.bookings, row.lastYear]),
        }}
      >
        <ChartContainer config={lineConfig} className="aspect-auto h-64 w-full">
          <LineChart data={trend} margin={{ top: 8, left: 4, right: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="2 4" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} reversed={rtl} tickMargin={8} />
            <YAxis
              tickLine={false}
              axisLine={false}
              orientation={rtl ? "right" : "left"}
              width={36}
              tickFormatter={num}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line
              dataKey="bookings"
              type="monotone"
              stroke="var(--color-bookings)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              dataKey="lastYear"
              type="monotone"
              stroke="var(--color-lastYear)"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("charts.barTitle")}
        summary={t("charts.barSummary")}
        table={{
          head: [t("charts.region"), t("charts.bookingsLabel")],
          rows: regions.map((row) => [row.region, row.value]),
        }}
      >
        <ChartContainer
          config={{ value: { label: t("charts.bookingsLabel"), color: "var(--chart-3)" } }}
          className="aspect-auto h-64 w-full"
        >
          <BarChart data={regions} margin={{ top: 8, left: 4, right: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="2 4" />
            <XAxis
              dataKey="region"
              tickLine={false}
              axisLine={false}
              reversed={rtl}
              tickMargin={8}
              interval={0}
              tick={{ fontSize: 11 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              orientation={rtl ? "right" : "left"}
              width={36}
              tickFormatter={num}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("charts.pieTitle")}
        summary={t("charts.pieSummary")}
        table={{ head: [t("charts.style"), t("charts.share")], rows: styles.map((row) => [row.name, row.value]) }}
      >
        <ChartContainer config={pieConfig} className="aspect-auto h-64 w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="id" hideLabel />} />
            <Pie
              data={styles}
              dataKey="value"
              nameKey="id"
              innerRadius={62}
              outerRadius={92}
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {styles.map((style) => (
                <Cell key={style.id} fill={style.fill} />
              ))}
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="id" className="flex-wrap" />} />
          </PieChart>
        </ChartContainer>
      </ChartCard>
    </ul>
  )
}

const SLIDES: { icon: TravelIconName; key: "one" | "two" | "three" | "four" | "five" }[] = [
  { icon: "iwan", key: "one" },
  { icon: "mountain", key: "two" },
  { icon: "palm", key: "three" },
  { icon: "balloon", key: "four" },
  { icon: "camel", key: "five" },
]

function SampleCarousel() {
  const t = useTranslations("designSystem.data")
  const locale = useLocale() as Locale
  return (
    <div className="px-12">
      <Carousel opts={{ direction: directionOf(locale), align: "start" }}>
        <CarouselContent>
          {SLIDES.map(({ icon, key }) => (
            <CarouselItem key={key} className="basis-full sm:basis-1/2 xl:basis-1/3">
              <div className={cn("grid h-44 content-between rounded-card border bg-card p-5")}>
                <TravelIcon name={icon} className="size-10 text-primary-text" />
                <p className="type-h4">{t(`carousel.${key}`)}</p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  )
}

export function SectionData() {
  const t = useTranslations("designSystem.data")
  const sections = useTranslations("designSystem.sections")
  return (
    <Section id="data" index={9} title={sections("data")} lede={t("lede")}>
      <Block title={t("tableTitle")} note={t("tableNote")}>
        <TableBlock />
      </Block>
      <Block title={t("chartsTitle")} note={t("chartsNote")}>
        <Charts />
      </Block>
      <Block title={t("carouselTitle")} note={t("carouselNote")}>
        <SampleCarousel />
      </Block>
    </Section>
  )
}
