"use client";

import { Clock, Flame, Leaf, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Ready } from "@/components/domain/ready";
import { BadgeIcon, DietMarks } from "@/components/icons/diet";
import { DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { DishImage } from "@/components/media/dish-image";
import { Illustration } from "@/components/media/illustration";
import { Skeleton } from "@/components/ui/skeleton";
import { ACCENTS } from "@/features/settings/sections/appearance";
import { useFormat, useL } from "@/hooks/use-format";
import { usePathname, useRouter } from "@/i18n/navigation";
import { hhmmToMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Category, DiningTable, MenuItem, Promotion, Weekday } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { CartBar } from "./cart-sheet";
import { DishSheet } from "./dish-sheet";
import { FilterSheet } from "./filter-sheet";
import { useGuest } from "./guest-state";
import { Tracker } from "./tracker";

export function GuestMenu({ tableCode }: { tableCode: string }) {
  return (
    <div className="min-h-dvh bg-[#EFE6DA] dark:bg-[#0F0C0A]">
      <Ready fallback={<Skeleton className="mx-auto h-dvh max-w-md rounded-none" />}>
        <Screen tableCode={tableCode} />
      </Ready>
    </div>
  );
}

/** Open now? Uses today's ranges (an evening range may run past midnight). */
export function openState(hours: { day: number; ranges: { from: string; to: string }[] }[], now: number) {
  const d = new Date(now);
  const min = d.getHours() * 60 + d.getMinutes();
  const today = hours.find((h) => h.day === d.getDay())?.ranges ?? [];
  const yesterday = hours.find((h) => h.day === (d.getDay() + 6) % 7)?.ranges ?? [];
  for (const r of today) {
    const a = hhmmToMinutes(r.from);
    let b = hhmmToMinutes(r.to);
    if (b <= a) b += 24 * 60;
    if (min >= a && min < b) return { open: true, until: r.to };
  }
  for (const r of yesterday) {
    const a = hhmmToMinutes(r.from);
    const b = hhmmToMinutes(r.to);
    if (b <= a && min < b) return { open: true, until: r.to };
  }
  const next = today.map((r) => r.from).find((f) => hhmmToMinutes(f) > min);
  return { open: false, from: next ?? today[0]?.from };
}

function Screen({ tableCode }: { tableCode: string }) {
  const t = useTranslations("guest");
  const l = useL();
  const fmt = useFormat();
  const now = useNow(30_000);
  const tables = useDb((d) => d.tables);
  const settings = useDb((d) => d.settings);
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const promotions = useDb((d) => d.promotions);
  const reviews = useDb((d) => d.reviews);
  const hide = useGuest((s) => s.hide);
  const diet = useGuest((s) => s.diet);
  const table = useMemo(() => Object.values(tables).find((x) => x.id === tableCode || x.code.toLowerCase() === tableCode.toLowerCase()), [tables, tableCode]);
  const [dish, setDish] = useState<string | null>(null);
  const [filters, setFilters] = useState(false);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const accent = ACCENTS[settings.guestMenu.accent as keyof typeof ACCENTS] ?? ACCENTS.saffron;
  // Sheets render in a portal, so the accent goes on the document, not just this column.
  useEffect(() => {
    document.documentElement.style.setProperty("--guest", accent);
    return () => {
      document.documentElement.style.removeProperty("--guest");
    };
  }, [accent]);

  const cats = useMemo(() => Object.values(categories).filter((c) => c.active && c.channels.includes("qr")).sort((a, b) => a.sortOrder - b.sortOrder), [categories]);
  const visible = (it: MenuItem) =>
    it.active &&
    it.availability.status !== "hidden" &&
    it.visibility.includes("qr") &&
    !it.allergens.some((a) => hide.includes(a)) &&
    diet.every((dt) => it.diet.includes(dt) || (dt === "vegetarian" && it.diet.includes("vegan"))) &&
    (!q.trim() || `${it.name.en} ${it.name.fa} ${it.description.en} ${it.description.fa}`.toLowerCase().includes(q.trim().toLowerCase()));
  const byCat = useMemo(
    () => cats.map((c) => ({ c, list: Object.values(items).filter((it) => it.categoryId === c.id && visible(it)).sort((a, b) => a.sortOrder - b.sortOrder) })).filter((x) => x.list.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- visible reads hide, diet and q
    [cats, items, hide, diet, q],
  );
  const picks = useMemo(() => Object.values(items).filter((it) => it.badges.includes("chef") && visible(it) && it.availability.status === "available").slice(0, 6), [items, hide, diet, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const promos = useMemo(() => Object.values(promotions).filter((p) => p.active && p.kind !== "coupon" && p.channels.includes("qr")).slice(0, 3), [promotions]);
  const status = openState(settings.hours, now);
  const rating = useMemo(() => {
    const list = Object.values(reviews);
    return list.length ? { avg: list.reduce((a, r) => a + r.rating, 0) / list.length, n: list.length } : null;
  }, [reviews]);

  // Scroll-spy: the category whose title passed under the sticky bar.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.getAttribute("data-cat"));
      },
      { rootMargin: "-120px 0px -65% 0px" },
    );
    for (const el of Object.values(sectionRefs.current)) if (el) io.observe(el);
    return () => io.disconnect();
  }, [byCat]);

  if (!table)
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center bg-background p-8 text-center">
        <div>
          <Illustration name="empty-plate" size={170} className="mx-auto" />
          <p className="mt-4 font-display text-2xl font-semibold rtl:font-bold">{t("noTable")}</p>
          <p className="mt-1 text-muted-foreground">{t("noTableHint")}</p>
        </div>
      </div>
    );
  if (!settings.ordering.qrEnabled || (settings.ordering.qrTableIds && !settings.ordering.qrTableIds.includes(table.id)))
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center bg-background p-8 text-center">
        <div>
          <Illustration name="closed-sign" size={170} className="mx-auto" />
          <p className="mt-4 font-display text-2xl font-semibold rtl:font-bold">{t("qrOff")}</p>
          <p className="mt-1 text-muted-foreground">{t("qrOffHint")}</p>
        </div>
      </div>
    );

  const jump = (id: string) => sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="relative mx-auto min-h-dvh max-w-md bg-background pb-40 shadow-2xl">
      <Cover table={table} status={status} rating={rating} />

      <div className="sticky top-0 z-30 border-b bg-background/92 backdrop-blur-md">
        <div className="flex items-center gap-2 px-3 pt-2.5">
          {searching ? (
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-10 w-full rounded-full border bg-muted/50 ps-9 pe-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--guest)]" />
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setSearching(false);
                }} className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full hover:bg-muted" aria-label={t("closeSearch")}>
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <>
              <p className="min-w-0 flex-1 truncate font-display text-lg font-semibold rtl:font-bold">{l.t(settings.storeName)}</p>
              <button type="button" onClick={() => setSearching(true)} className="grid size-10 place-items-center rounded-full border" aria-label={t("search")}>
                <Search className="size-4" />
              </button>
            </>
          )}
          <button type="button" onClick={() => setFilters(true)} className={cn("relative grid size-10 place-items-center rounded-full border", (hide.length || diet.length) && "border-transparent bg-[var(--guest)] text-white")} aria-label={t("filtersLabel")}>
            <SlidersHorizontal className="size-4" />
            {hide.length + diet.length ? <span className="absolute -end-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background">{hide.length + diet.length}</span> : null}
          </button>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2.5" aria-label={t("categories")}>
          {byCat.map(({ c }) => (
            <CatChip key={c.id} c={c} on={active === c.id} onClick={() => jump(c.id)} />
          ))}
        </nav>
      </div>

      {!q && (picks.length || promos.length) ? (
        <section className="pt-4">
          <h2 className="mb-2 flex items-center gap-1.5 px-4 text-sm font-semibold">
            <Flame className="size-4 text-[var(--guest)]" />
            {t("featured")}
          </h2>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
            {promos.map((p) => (
              <PromoCard key={p.id} p={p} now={now} />
            ))}
            {picks.map((it) => (
              <button key={it.id} type="button" onClick={() => setDish(it.id)} className="relative h-44 w-40 shrink-0 snap-start overflow-hidden rounded-2xl text-start text-white shadow-md">
                <DishPhoto itemId={it.id} className="absolute inset-0 size-full object-cover" sizes="160px" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#2C1D15]">
                  <BadgeIcon badge="chef" className="size-3" />
                  {t("chefPick")}
                </span>
                <span className="absolute inset-x-2.5 bottom-2.5">
                  <span className="line-clamp-2 text-sm leading-tight font-semibold">{l.t(it.name)}</span>
                  <span className="mt-0.5 block text-xs font-semibold tabular-nums">{fmt.money(it.channelPrices?.qr?.amount ?? it.price.amount)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {byCat.length ? (
        byCat.map(({ c, list }) => (
          <section key={c.id} ref={(el) => void (sectionRefs.current[c.id] = el)} data-cat={c.id} className="scroll-mt-28 px-4 pt-6">
            <h2 className="mb-1 font-display text-xl font-semibold rtl:font-bold">{l.t(c.name)}</h2>
            {l.t(c.description) ? <p className="mb-3 text-sm text-muted-foreground">{l.t(c.description)}</p> : null}
            <ul className="divide-y">
              {list.map((it) => (
                <DishRow key={it.id} it={it} onOpen={() => setDish(it.id)} />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <div className="px-8 py-16 text-center">
          <Illustration name="magnifier" size={150} className="mx-auto" />
          <p className="mt-3 font-semibold">{t("nothing")}</p>
          <p className="text-sm text-muted-foreground">{t("nothingHint")}</p>
        </div>
      )}

      <p className="mt-10 px-6 text-center text-xs text-muted-foreground">
        {t("footer", { phone: fmt.digits(settings.phone) })}
      </p>

      <Tracker table={table} />
      <CartBar table={table} />
      <DishSheet itemId={dish} table={table} onClose={() => setDish(null)} />
      <FilterSheet open={filters} onClose={() => setFilters(false)} />
    </div>
  );
}

function Cover({ table, status, rating }: { table: DiningTable; status: ReturnType<typeof openState>; rating: { avg: number; n: number } | null }) {
  const t = useTranslations("guest");
  const hm = useHm();
  const l = useL();
  const fmt = useFormat();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const settings = useDb((d) => d.settings);
  return (
    <header className="relative h-64 overflow-hidden text-white">
      <DishPhoto itemId={settings.guestMenu.cover} className="absolute inset-0 size-full object-cover" sizes="448px" eager />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />
      <div className="absolute inset-x-4 top-4 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--guest)] px-3 py-1.5 text-sm font-bold shadow-lg">{t("table", { code: table.code })}</span>
        <div className="flex rounded-full bg-black/35 p-1 text-sm font-semibold backdrop-blur">
          {(["en", "fa"] as const).map((x) => (
            <button key={x} type="button" lang={x} onClick={() => router.replace(pathname, { locale: x })} aria-pressed={locale === x} className={cn("rounded-full px-3 py-1 transition-colors", locale === x ? "bg-white text-[#2C1D15]" : "text-white/85")}>
              {x === "en" ? "EN" : "فا"}
            </button>
          ))}
        </div>
      </div>
      <div className="absolute inset-x-4 bottom-4">
        <div className="flex items-center gap-2.5">
          <LogoMark size={44} />
          <div className="min-w-0">
            <h1 className="truncate font-display text-[1.65rem] leading-tight font-semibold rtl:font-bold">{l.t(settings.storeName)}</h1>
            <p className="truncate text-sm text-white/80">{l.t(settings.tagline)}</p>
          </div>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem]">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", status.open ? "bg-emerald-400" : "bg-rose-400")} />
            {status.open ? t("openUntil", { time: hm(status.until ?? "23:00") }) : status.from ? t("opensAt", { time: hm(status.from) }) : t("closedToday")}
          </span>
          {rating ? (
            <span className="inline-flex items-center gap-1">
              <Star className="size-3.5 fill-current text-amber-300" />
              {fmt.number(rating.avg, { maximumFractionDigits: 1 })}
              <span className="text-white/70">({fmt.integer(rating.n)})</span>
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 text-white/80">
            <Clock className="size-3.5" />
            {t("prep")}
          </span>
        </p>
      </div>
    </header>
  );
}

function CatChip({ c, on, onClick }: { c: Category; on: boolean; onClick: () => void }) {
  const l = useL();
  return (
    <button type="button" onClick={onClick} aria-current={on ? "true" : undefined} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border py-1 ps-1 pe-3 text-sm whitespace-nowrap transition-colors", on ? "border-transparent bg-[var(--guest)] font-semibold text-white" : "bg-card")}>
      <span className="size-7 overflow-hidden rounded-full bg-muted">{c.heroImageId && hasDishPhoto(c.heroImageId) ? <DishPhoto itemId={c.heroImageId} className="size-full object-cover" sizes="28px" /> : null}</span>
      {l.t(c.name)}
    </button>
  );
}

function DishRow({ it, onOpen }: { it: MenuItem; onOpen: () => void }) {
  const t = useTranslations("guest");
  const td = useTranslations("data.badge");
  const l = useL();
  const fmt = useFormat();
  const dietMarking = useDb((d) => d.settings.dietMarking);
  const out = it.availability.status === "86";
  const price = it.channelPrices?.qr?.amount ?? it.price.amount;
  return (
    <li>
      <button type="button" onClick={onOpen} disabled={out} className="flex w-full gap-3 py-3.5 text-start disabled:cursor-not-allowed">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className={cn("font-semibold", out && "text-muted-foreground")}>{l.t(it.name)}</span>
            <DietMarks diet={it.diet} style={dietMarking} max={2} />
          </span>
          <span className="mt-0.5 line-clamp-2 text-[0.8125rem] text-muted-foreground">{l.t(it.description)}</span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <span className={cn("font-semibold tabular-nums", out ? "text-muted-foreground line-through" : "text-[var(--guest)]")}>{fmt.money(price)}</span>
            {out ? <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">{t("soldOut")}</span> : null}
            {!out
              ? it.badges.slice(0, 1).map((b) => (
                  <span key={b} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                    <BadgeIcon badge={b} className="size-3" />
                    {td(b)}
                  </span>
                ))
              : null}
            {it.diet.includes("vegan") ? <Leaf className="size-3.5 text-emerald-600" aria-label="vegan" /> : null}
          </span>
        </span>
        <span className={cn("relative size-[6.5rem] shrink-0 overflow-hidden rounded-2xl bg-muted", out && "opacity-50 grayscale")}>
          {hasDishPhoto(it.id) ? <DishPhoto itemId={it.id} className="size-full object-cover" sizes="104px" /> : <DishImage itemId={it.id} size={104} />}
          {!out ? <span className="absolute end-1.5 bottom-1.5 grid size-8 place-items-center rounded-full bg-[var(--guest)] text-lg leading-none font-bold text-white shadow-lg">+</span> : null}
        </span>
      </button>
    </li>
  );
}

function PromoCard({ p, now }: { p: Promotion; now: number }) {
  const t = useTranslations("guest");
  const hm = useHm();
  const l = useL();
  const fmt = useFormat();
  const today = new Date(now).getDay();
  const window = p.schedule?.find((s) => s.days.includes(today as Weekday));
  const min = new Date(now).getHours() * 60 + new Date(now).getMinutes();
  const live = window && min >= hhmmToMinutes(window.from) && min < hhmmToMinutes(window.to);
  const left = live && window ? hhmmToMinutes(window.to) - min : 0;
  return (
    <div className="relative h-44 w-64 shrink-0 snap-start overflow-hidden rounded-2xl text-white shadow-md">
      {p.imageId ? <DishPhoto itemId={p.imageId} className="absolute inset-0 size-full object-cover" sizes="256px" /> : null}
      <span className="absolute inset-0 bg-gradient-to-t from-[#1B120D]/90 via-[#1B120D]/30 to-transparent" />
      <span className="absolute start-2.5 top-2.5 rounded-full bg-[var(--guest)] px-2.5 py-1 text-[11px] font-bold">{p.discount.type === "percent" && p.discount.value < 100 ? `−${fmt.percent(p.discount.value / 100)}` : t("deal")}</span>
      <span className="absolute inset-x-3 bottom-3">
        <span className="block font-display text-lg leading-tight font-semibold rtl:font-bold">{l.t(p.name)}</span>
        <span className="mt-0.5 block text-xs text-white/85">
          {live ? t("endsIn", { time: `${fmt.integer(Math.floor(left / 60))}:${fmt.digits(String(left % 60).padStart(2, "0"))}` }) : window ? t("startsAt", { time: hm(window.from) }) : l.t(p.description)}
        </span>
      </span>
    </div>
  );
}

/** "18:30" in the active digits. */
function useHm() {
  const fmt = useFormat();
  return (hm: string) => {
    const [h, m] = hm.split(":").map(Number);
    return fmt.time(new Date(2026, 0, 1, h, m));
  };
}
