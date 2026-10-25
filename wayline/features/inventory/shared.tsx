"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronsUpDown,
  PackagePlus,
  ShoppingCart,
  SlidersHorizontal,
  Undo2,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ProductGlyph } from "@/components/system/product-glyph"
import { FAMILY_CLASS } from "@/components/system/status-badge"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat, type Formatter } from "@/lib/format"
import { allStockRows } from "@/lib/data/selectors/metrics"
import { stockKey } from "@/lib/data/indexes"
import type { Family } from "@/lib/domain/status"
import type { AdjustmentReason, LedgerEntry, LedgerType } from "@/lib/domain/types"
import { cn } from "@/lib/utils"

// ── Ledger movement types ──────────────────────────────────────────────────────────────────────────────────
export const LEDGER_META: Record<LedgerType, { label: string; icon: LucideIcon; family: Family; plural: string }> = {
  receipt: { label: "Receipt", plural: "Receipts", icon: PackagePlus, family: "success" },
  sale: { label: "Sale", plural: "Sales", icon: ShoppingCart, family: "info" },
  transfer_out: { label: "Transfer out", plural: "Transfers out", icon: ArrowUpRight, family: "planned" },
  transfer_in: { label: "Transfer in", plural: "Transfers in", icon: ArrowDownLeft, family: "planned" },
  adjustment: { label: "Adjustment", plural: "Adjustments", icon: SlidersHorizontal, family: "warning" },
  return: { label: "Return", plural: "Returns", icon: Undo2, family: "success" },
  opening: { label: "Opening", plural: "Opening balances", icon: BookOpen, family: "neutral" },
}

export const LEDGER_TYPES: LedgerType[] = ["receipt", "sale", "transfer_in", "transfer_out", "adjustment", "return", "opening"]

/** "Adjustment +" / "Adjustment −" so the sign reads without colour. */
export function movementLabel(e: Pick<LedgerEntry, "type" | "qty">) {
  if (e.type === "adjustment") return e.qty >= 0 ? "Adjustment +" : "Adjustment −"
  return LEDGER_META[e.type].label
}

export function MovementType({ entry, className }: { entry: Pick<LedgerEntry, "type" | "qty">; className?: string }) {
  const m = LEDGER_META[entry.type]
  const Icon = m.icon
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-[7px]", FAMILY_CLASS[m.family].bg, FAMILY_CLASS[m.family].text)}>
        <Icon className="size-3.5" aria-hidden />
      </span>
      {movementLabel(entry)}
    </span>
  )
}

// ── Adjustment reasons ─────────────────────────────────────────────────────────────────────────────────────
export const REASON_META: Record<AdjustmentReason, { label: string; hint: string; sign: -1 | 0 | 1 }> = {
  damaged: { label: "Damaged", hint: "Broken or crushed goods written off", sign: -1 },
  expired: { label: "Expired", hint: "Past best-before or shelf life", sign: -1 },
  shrinkage: { label: "Shrinkage", hint: "Unexplained loss after a count", sign: -1 },
  cycle_count: { label: "Cycle count", hint: "Correction from a bin count, either way", sign: 0 },
  found: { label: "Found", hint: "Units found in the wrong bin", sign: 1 },
  return_to_stock: { label: "Return to stock", hint: "Customer return inspected and restocked", sign: 1 },
}
export const REASONS: AdjustmentReason[] = ["damaged", "expired", "shrinkage", "cycle_count", "found", "return_to_stock"]

// ── Numbers ────────────────────────────────────────────────────────────────────────────────────────────────
/** Signed quantity: + in success, − in critical, with the sign always written. */
export function SignedQty({ qty, unit, className, format }: { qty: number; unit?: string; className?: string; format?: (v: number) => string }) {
  const f = useFormat()
  const fmt = format ?? f.number
  return (
    <span className={cn("num font-medium whitespace-nowrap", qty > 0 ? "text-success-fg" : qty < 0 ? "text-critical-fg" : "text-muted-foreground", className)}>
      {qty > 0 ? "+" : qty < 0 ? "−" : ""}
      {fmt(Math.abs(qty))}
      {unit && <span className="ms-1 font-normal text-faint-foreground">{unit}</span>}
    </span>
  )
}

/** Signed money with the sign written out. */
export const signedMoney = (f: Formatter, v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f.money(Math.abs(v))}`

/** Days of cover, or "No recent sales" when nothing sold in 30 days. */
export const coverLabel = (f: Formatter, days: number) => (Number.isFinite(days) ? `${f.number1(days)} d` : "No sales")

// ── Controls ───────────────────────────────────────────────────────────────────────────────────────────────
/** Small segmented radio group (Table / Grid, 30D / 60D, Units / Value). */
export function Segmented<T extends string>({ value, onChange, options, label, size = "md" }: { value: T; onChange: (v: T) => void; options: Array<{ value: T; label: string; icon?: LucideIcon }>; label: string; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex shrink-0 rounded-[10px] border bg-surface p-0.5" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex items-center gap-1.5 rounded-[8px] font-medium text-muted-foreground transition-colors hover:text-foreground",
            size === "sm" ? "num h-6 px-2 text-[11.5px]" : "h-8 px-2.5 text-[13px]",
            value === o.value && "bg-accent text-foreground",
          )}
        >
          {o.icon && <o.icon className="size-4" />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * A button the role may not be allowed to use: disabled (not hidden) with the reason in a tooltip. With `href`
 * it renders a real link when allowed.
 */
export function CanButton({ allowed, reason, href, children, ...props }: Omit<React.ComponentProps<typeof Button>, "asChild"> & { allowed: boolean; reason: string; href?: string }) {
  if (allowed)
    return href ? (
      <Button {...props} asChild>
        <Link href={href}>{children}</Link>
      </Button>
    ) : (
      <Button {...props}>{children}</Button>
    )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex rounded-md">
          <Button {...props} disabled onClick={undefined}>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{reason}</TooltipContent>
    </Tooltip>
  )
}

// ── Receiving ring ─────────────────────────────────────────────────────────────────────────────────────────
/** Received vs remaining. 0% is an empty ring (track only); the label always carries the numbers. */
export function ReceivedRing({ received, ordered, size = 112, stroke = 10 }: { received: number; ordered: number; size?: number; stroke?: number }) {
  const f = useFormat()
  const ratio = ordered ? Math.max(0, Math.min(1, received / ordered)) : 0
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const family: Family = ratio >= 1 ? "success" : ratio > 0 ? "warning" : "neutral"
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${f.number(received)} of ${f.number(ordered)} units received, ${f.number(Math.max(0, ordered - received))} remaining`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={1} strokeDasharray="3 4" />
        {ratio > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={FAMILY_CLASS[family].line}
            strokeWidth={stroke}
            strokeLinecap={ratio >= 1 ? "butt" : "round"}
            strokeDasharray={`${c * ratio} ${c}`}
            className="transition-[stroke-dasharray] duration-700 ease-[var(--ease)]"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="num text-[20px] leading-6 font-semibold">{f.percent0(ratio)}</span>
        <span className="text-[11px] text-muted-foreground">received</span>
      </div>
    </div>
  )
}

// ── SKU picker ─────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Searchable SKU picker that shows available stock per warehouse, highlighting `warehouse` (where the line
 * will be picked or received).
 */
export function SkuPicker({
  id,
  value,
  onChange,
  warehouse,
  exclude = [],
  filter,
  invalid,
  placeholder = "Choose a product",
}: {
  id?: string
  value: string
  onChange: (sku: string) => void
  warehouse?: string
  exclude?: string[]
  filter?: (sku: string) => boolean
  invalid?: boolean
  placeholder?: string
}) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [open, setOpen] = useState(false)
  const rows = allStockRows(db, now)
  const byKey = useMemo(() => new Map(rows.map((r) => [stockKey(r.level.sku, r.level.warehouse), r])), [rows])
  const products = useMemo(() => db.products.filter((p) => !exclude.includes(p.sku) || p.sku === value).filter((p) => !filter || filter(p.sku)), [db.products, exclude, filter, value])
  const current = db.products.find((p) => p.sku === value)
  const whs = db.warehouses
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} aria-invalid={invalid || undefined} className={cn("h-auto min-h-10 w-full justify-start gap-2.5 px-2.5 py-1.5 text-start font-normal", invalid && "border-critical-line")}>
          {current ? (
            <>
              <ProductGlyph icon={current.icon} category={current.category} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{current.name}</span>
                <span className="num block text-[11.5px] text-muted-foreground">
                  {current.sku}
                  {warehouse && byKey.get(stockKey(current.sku, warehouse)) ? ` · ${f.number(byKey.get(stockKey(current.sku, warehouse))!.available)} available at ${whs.find((w) => w.code === warehouse)?.short}` : ""}
                </span>
              </span>
            </>
          ) : (
            <span className="flex-1 text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(560px,calc(100vw-32px))] p-0" align="start">
        <Command
          filter={(v, search) => {
            const s = search.toLowerCase()
            return v.toLowerCase().includes(s) ? 1 : 0
          }}
        >
          <CommandInput placeholder="Search name, SKU or barcode" />
          <div className="hidden grid-cols-[minmax(0,1fr)_repeat(4,56px)] gap-1 border-b px-3 py-1.5 text-[11px] text-muted-foreground sm:grid">
            <span>Product</span>
            {whs.map((w) => (
              <span key={w.code} className={cn("text-end", w.code === warehouse && "font-semibold text-foreground")}>
                {w.short}
              </span>
            ))}
          </div>
          <CommandList className="max-h-80">
            <CommandEmpty>No product matches.</CommandEmpty>
            <CommandGroup>
              {products.map((p) => (
                <CommandItem
                  key={p.sku}
                  value={`${p.sku} ${p.name} ${p.barcode}`}
                  onSelect={() => {
                    onChange(p.sku)
                    setOpen(false)
                  }}
                  className="grid grid-cols-[minmax(0,1fr)] gap-1 sm:grid-cols-[minmax(0,1fr)_repeat(4,56px)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <ProductGlyph icon={p.icon} category={p.category} size={26} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px]">{p.name}</span>
                      <span className="num block text-[11px] text-muted-foreground">{p.sku}</span>
                    </span>
                    {p.sku === value && <Check className="ms-auto size-4 text-signal-ink" />}
                  </span>
                  {whs.map((w) => {
                    const r = byKey.get(stockKey(p.sku, w.code))
                    const a = r?.available ?? 0
                    return (
                      <span key={w.code} className={cn("num hidden text-end text-[12px] sm:block", a <= 0 ? "text-critical-fg" : r && r.health === "low" ? "text-warning-fg" : "text-muted-foreground", w.code === warehouse && "font-semibold")}>
                        {f.number(a)}
                      </span>
                    )
                  })}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <p className="border-t px-3 py-1.5 text-[11.5px] text-faint-foreground">Available units per warehouse (on hand − reserved)</p>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** Reads `?lines=SKU:WH:QTY,…` style params into rows. */
export function parseLinesParam(raw: string | null): Array<{ sku: string; wh: string; qty: number }> {
  if (!raw) return []
  return raw
    .split(",")
    .map((part) => {
      const [sku, wh, qty] = part.split(":")
      return { sku: (sku ?? "").trim().toUpperCase(), wh: (wh ?? "").trim().toUpperCase(), qty: Math.max(0, Math.round(Number(qty) || 0)) }
    })
    .filter((l) => l.sku)
}
