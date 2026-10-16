"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { CheckIcon, LockKeyholeIcon, MinusIcon, ShieldCheckIcon, SparklesIcon, TimerIcon, UsersIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"
import { PageFrame } from "@/components/shell/page-frame"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Slider } from "@/components/ui/slider"
import { TESTIMONIALS } from "@/config/people"
import { numberLocale } from "@/lib/format"
import { cn } from "@/lib/utils"

type Billing = "monthly" | "yearly"
type PlanId = "essential" | "pro" | "max" | "teamName" | "enterprise"

interface Plan {
  id: PlanId
  price: number
  blurb: string
  cta: "register" | "getStarted"
  features: string[]
  inherits?: PlanId
  highlight?: boolean
  seats?: { included: number; extra: number }
  sales?: boolean
}

const INDIVIDUAL: Plan[] = [
  { id: "essential", price: 0, blurb: "essentialBlurb", cta: "register", features: ["e1", "e2", "e3", "e4", "e5"] },
  { id: "pro", price: 49, blurb: "proBlurb", cta: "getStarted", features: ["p1", "p2", "p3", "p4", "p5", "p6"], inherits: "essential", highlight: true },
  { id: "max", price: 99, blurb: "maxBlurb", cta: "getStarted", features: ["m1", "m2", "m3", "m4", "m5"], inherits: "pro" },
]
const TEAMS: Plan[] = [
  { id: "teamName", price: 129, blurb: "teamBlurb", cta: "getStarted", features: ["t1", "t2", "t3", "t4", "t5"], seats: { included: 5, extra: 24 } },
  { id: "enterprise", price: 189, blurb: "enterpriseBlurb", cta: "getStarted", features: ["x1", "x2", "x3", "x4", "x5"], inherits: "teamName", seats: { included: 10, extra: 19 }, sales: true },
]

function useMoney() {
  const locale = useLocale()
  return React.useMemo(() => new Intl.NumberFormat(numberLocale(locale), { style: "currency", currency: "USD", maximumFractionDigits: 0 }), [locale])
}

/** The price slides to its new value when the billing period changes. */
function Price({ value }: { value: number }) {
  const money = useMoney()
  return (
    <span className="relative inline-flex h-12 items-end overflow-hidden" dir="ltr">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -24, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="font-display text-5xl leading-none tracking-tight tabular-nums">
          {money.format(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function PlanCard({ plan, billing }: { plan: Plan; billing: Billing }) {
  const t = useTranslations("upgrade")
  const money = useMoney()
  const [seats, setSeats] = React.useState(plan.seats ? plan.seats.included : 1)
  const base = billing === "yearly" ? Math.round(plan.price * 0.8) : plan.price
  const extra = plan.seats ? Math.max(0, seats - plan.seats.included) * (billing === "yearly" ? Math.round(plan.seats.extra * 0.8) : plan.seats.extra) : 0
  const monthly = base + extra
  const card = (
    <div className={cn("relative flex h-full flex-col rounded-[calc(var(--radius)*1.8-1px)] bg-card p-6", !plan.highlight && "border shadow-surface")}>
      {plan.highlight && (
        <span className="absolute -top-3 start-6 inline-flex h-6 items-center gap-1 rounded-full bg-foreground px-2.5 text-xs font-semibold text-background">
          <SparklesIcon className="size-3" />
          {t("mostPopular")}
        </span>
      )}
      <h3 className="text-lg font-semibold">{t(plan.id)}</h3>
      <p className="mt-1 min-h-10 text-sm text-muted-foreground">{t(plan.blurb as "proBlurb")}</p>
      <div className="mt-5 flex items-end gap-2">
        <Price value={monthly} />
        {plan.price > 0 && <span className="pb-1 text-sm text-muted-foreground">{t("perMonth")}</span>}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{plan.price === 0 ? t("free") : billing === "yearly" ? t("billedYearly", { amount: money.format(monthly * 12) }) : t("billedMonthly")}</p>
      {plan.seats && (
        <div className="mt-5 rounded-xl border bg-muted/40 p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 font-medium">
              <UsersIcon className="size-4 text-muted-foreground" />
              {t("seats")}
            </span>
            <span className="font-mono text-xs tabular-nums">{t("seatsValue", { count: seats, n: String(seats) })}</span>
          </div>
          <Slider className="mt-3" min={2} max={100} step={1} value={[seats]} onValueChange={(v) => setSeats(v[0])} aria-label={t("seats")} />
          <p className="mt-2 text-[11px] text-muted-foreground">{t("includes", { n: plan.seats.included, price: money.format(billing === "yearly" ? Math.round(plan.seats.extra * 0.8) : plan.seats.extra) })}</p>
        </div>
      )}
      <div className="mt-6 grid gap-2">
        <button
          type="button"
          onClick={() => toast.success(t("chosen", { plan: t(plan.id) }))}
          className={cn(
            "inline-flex h-10 items-center justify-center rounded-lg text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            plan.highlight ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border bg-card hover:bg-accent hover:text-accent-foreground"
          )}
        >
          {t(plan.cta)}
        </button>
        {plan.sales && (
          <button type="button" onClick={() => toast(t("contactSales"))} className="inline-flex h-10 items-center justify-center rounded-lg text-sm font-medium text-primary outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            {t("contactSales")}
          </button>
        )}
      </div>
      <ul className="mt-6 grid gap-2.5 border-t pt-5 text-sm">
        {plan.inherits && <li className="text-[13px] font-medium text-muted-foreground">{t("everythingIn", { plan: t(plan.inherits) })}</li>}
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{t(f as "p1")}</span>
          </li>
        ))}
      </ul>
    </div>
  )
  // Pro wears the aurora: a gradient border and a soft glow.
  return plan.highlight ? <div className="rounded-2xl bg-aurora p-px shadow-glow-iris">{card}</div> : card
}

const ROWS: [string, (string | boolean)[]][] = [
  ["rowMessages", ["vDaily50", "vUnlimited", "vUnlimited", "vUnlimited", "vUnlimited"]],
  ["rowModels", ["vFast", "vAdvanced", "vBest", "vAdvanced", "vBest"]],
  ["rowResearch", [false, "v100", "vUnlimited", "v100", "vUnlimited"]],
  ["rowImages", ["v10", "v200", "vUnlimited", "v200", "vUnlimited"]],
  ["rowCanvas", [false, true, true, true, true]],
  ["rowProjects", ["v3", "vUnlimited", "vUnlimited", "vUnlimited", "vUnlimited"]],
  ["rowContext", ["v128k", "v400k", "v1m", "v400k", "v1m"]],
  ["rowShared", [false, false, false, true, true]],
  ["rowSso", [false, false, false, "vGoogle", "vSaml"]],
  ["rowAudit", [false, false, false, false, true]],
  ["rowSupport", ["vCommunity", "vPriority", "vPriority", "vPriority", "vDedicated"]],
]

function Comparison() {
  const t = useTranslations("upgrade")
  const plans: PlanId[] = ["essential", "pro", "max", "teamName", "enterprise"]
  return (
    <section aria-labelledby="compare-title" className="mt-20">
      <h2 id="compare-title" className="font-display text-3xl tracking-tight">
        {t("compare")}
      </h2>
      <div className="mt-6 max-h-[70vh] overflow-auto rounded-xl border [scrollbar-width:thin]">
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
            <tr>
              <th scope="col" className="border-b px-4 py-3 text-start font-medium text-muted-foreground">
                {t("feature")}
              </th>
              {plans.map((p) => (
                <th key={p} scope="col" className={cn("border-b px-4 py-3 text-start font-semibold", p === "pro" && "text-primary")}>
                  {t(p)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, cells]) => (
              <tr key={label} className="even:bg-muted/40">
                <th scope="row" className="border-b px-4 py-3 text-start font-medium">
                  {t(label as "rowMessages")}
                </th>
                {cells.map((c, i) => (
                  <td key={i} className="border-b px-4 py-3 text-muted-foreground">
                    {c === true ? (
                      <CheckIcon className="size-4 text-primary" aria-label={t("yes")} />
                    ) : c === false ? (
                      <MinusIcon className="size-4 opacity-50" aria-label={t("no")} />
                    ) : (
                      <span className="text-foreground/85">{t(c as "vUnlimited")}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function PricingPage() {
  const t = useTranslations("upgrade")
  const [billing, setBilling] = React.useState<Billing>("monthly")
  const [tab, setTab] = React.useState<"individual" | "team">("individual")
  const plans = tab === "individual" ? INDIVIDUAL : TEAMS
  return (
    <PageFrame>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-aurora-soft opacity-60 dark:opacity-90" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-8 pb-20 sm:px-6">
        <header className="text-center">
          <h1 className="font-display text-[40px] leading-tight tracking-tight sm:text-[56px]">{t("title")}</h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">{t("subline")}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <div role="radiogroup" aria-label={t("monthly")} className="inline-flex rounded-full border bg-card p-1 shadow-surface">
              {(["monthly", "yearly"] as const).map((b) => (
                <button key={b} type="button" role="radio" aria-checked={billing === b} onClick={() => setBilling(b)} className={cn("inline-flex h-8 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", billing === b && "bg-foreground text-background")}>
                  {t(b)}
                  {b === "yearly" && <span className={cn("rounded-full px-1.5 text-[10px] font-semibold", billing === b ? "bg-background/20" : "bg-accent text-accent-foreground")}>{t("save")}</span>}
                </button>
              ))}
            </div>
            <div role="tablist" aria-label={t("individual")} className="inline-flex rounded-full border bg-card p-1 shadow-surface">
              {(["individual", "team"] as const).map((k) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-8 rounded-full px-4 text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring", tab === k && "bg-accent text-accent-foreground")}>
                  {t(k)}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Phones: a swipeable row. Wide screens: three (or two) columns. */}
        <div
          role="tabpanel"
          aria-label={t(tab)}
          className={cn(
            "-mx-4 mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-4 pb-4 [scrollbar-width:none] md:mx-0 md:grid md:overflow-visible md:px-0",
            tab === "individual" ? "md:grid-cols-3" : "md:mx-auto md:max-w-4xl md:grid-cols-2"
          )}
        >
          {plans.map((p) => (
            <div key={p.id} className="w-[85%] shrink-0 snap-center md:w-auto">
              <PlanCard plan={p} billing={billing} />
            </div>
          ))}
        </div>

        <Comparison />

        <section aria-labelledby="loved-title" className="mt-20">
          <h2 id="loved-title" className="font-display text-3xl tracking-tight">
            {t("lovedBy")}
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((p, i) => (
              <li key={p.id} className="flex flex-col rounded-2xl border bg-card p-6 shadow-surface">
                <p className="flex-1 text-[15px] leading-relaxed">“{t(`q${i + 1}` as "q1")}”</p>
                <div className="mt-5 flex items-center gap-3">
                  <Avatar className="size-10 ring-1 ring-border">
                    <AvatarImage src={p.avatar} alt="" />
                    <AvatarFallback>{p.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.role}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <ul aria-label={t("trust1")} className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-2xl border bg-muted/30 px-6 py-5 text-sm text-muted-foreground">
          {[
            [ShieldCheckIcon, "trust1"],
            [LockKeyholeIcon, "trust2"],
            [TimerIcon, "trust3"],
            [UsersIcon, "trust4"],
            [LockKeyholeIcon, "trust5"],
          ].map(([Icon, key]) => {
            const I = Icon as typeof ShieldCheckIcon
            return (
              <li key={key as string} className="flex items-center gap-2">
                <I className="size-4" />
                {t(key as "trust1")}
              </li>
            )
          })}
        </ul>

        <section aria-labelledby="faq-title" className="mx-auto mt-20 max-w-3xl">
          <h2 id="faq-title" className="font-display text-center text-3xl tracking-tight">
            {t("faqTitle")}
          </h2>
          <Accordion type="single" collapsible className="mt-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <AccordionItem key={n} value={`f${n}`}>
                <AccordionTrigger className="text-start text-[15px]">{t(`f${n}q` as "f1q")}</AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">{t(`f${n}a` as "f1a")}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
    </PageFrame>
  )
}
