"use client";

import { ArrowLeft, CalendarPlus, Diff, Gift, Mail, Phone, Plus, Save, X } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { OrderStatusChip, ReservationStatusChip } from "@/components/domain/status-chip";
import { DishImage, DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { axisTick, rtlAxis } from "@/features/reports/ui/chart-tip";
import { ChannelLabel } from "@/features/orders/order-bits";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Customer } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { AllergyEditor } from "./allergy-editor";
import { TierBadge, useTagLabel } from "./guest-bits";
import { detailOf, summaries, tierProgress } from "./lib";
import { ReviewCard } from "./review-card";

const TABS = ["overview", "orders", "reservations", "loyalty", "notes", "reviews"] as const;

export function CustomerPage({ id }: { id: string }) {
  return (
    <Ready fallback={<Skeleton className="h-[32rem] w-full" />}>
      <Guard resource="customers">
        <Body id={id} />
      </Guard>
    </Ready>
  );
}

function Body({ id }: { id: string }) {
  const t = useTranslations("guests.profile");
  const tg = useTranslations("guests");
  const td = useTranslations("data.tier");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const { can } = useCan();
  const history = useHistory(true);
  const c = useDb((d) => d.customers[id]);
  const orders = useDb((d) => d.orders);
  const reservations = useDb((d) => d.reservations);
  const program = useDb((d) => d.settings.loyalty);
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("overview").withOptions({ history: "replace", scroll: false }));
  const s = useMemo(() => summaries(orders, reservations).get(id), [orders, reservations, id]);
  usePageCrumb(c ? l.name(c) : null);

  if (!c)
    return (
      <EmptyState
        illustration="magnifier"
        title={t("notFound")}
        action={
          <Button asChild variant="outline">
            <Link href="/customers">{t("back")}</Link>
          </Button>
        }
      />
    );
  const progress = tierProgress(program, c.tier, s?.spent ?? 0);
  const loading = history !== "ready";

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/customers">
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </Button>

      <header className="flex flex-wrap items-start gap-5">
        <PersonAvatar name={c.name} seed={c.id} size="xl" ring />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[1.75rem] leading-tight font-semibold rtl:font-bold">{l.name(c)}</h1>
            <TierBadge tier={c.tier} size="md" />
          </div>
          <p className="text-sm text-muted-foreground">
            {l.fa ? c.name : c.nameFa} · {t("since", { date: fmt.date(c.createdAt, "medium") })}
          </p>
          <TagEditor c={c} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={`tel:${c.phone.replace(/\s/g, "")}`}>
              <Phone />
              <span dir="ltr">{fmt.digits(c.phone)}</span>
            </a>
          </Button>
          {c.email ? (
            <Button variant="outline" size="sm" asChild>
              <a href={`mailto:${c.email}`}>
                <Mail />
                {t("email")}
              </a>
            </Button>
          ) : null}
          {can("reservations", "create") ? (
            <Button size="sm" asChild>
              <Link href={`/reservations?edit=new&customer=${c.id}`}>
                <CalendarPlus />
                {t("book")}
              </Link>
            </Button>
          ) : null}
        </div>
      </header>

      <section className="grid gap-px overflow-hidden rounded-lg border bg-border shadow-xs sm:grid-cols-[1.4fr_repeat(5,1fr)]">
        <div className="bg-card px-4 py-3">
          <p className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{progress.next ? t("toNext", { amount: fmt.money(progress.left, { compact: true }), tier: td(progress.next) }) : t("topTier")}</span>
            {progress.next ? <span className="tabular-nums">{fmt.percent(progress.pct)}</span> : null}
          </p>
          <Progress value={progress.pct * 100} className="mt-2 h-2" />
        </div>
        {(
          [
            ["ltv", s ? fmt.money(s.spent) : "—"],
            ["visits", fmt.integer(s?.visits ?? 0)],
            ["avg", s ? fmt.money(s.avg) : "—"],
            ["last", s?.last && now ? fmt.relative(s.last, now) : "—"],
            ["noShows", fmt.integer(s?.noShows ?? 0)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">{t(`kpi.${k}`)}</p>
            <p className={cn("text-lg font-semibold tabular-nums", k === "noShows" && (s?.noShows ?? 0) > 0 && "text-destructive")}>{loading && k !== "noShows" ? "…" : v}</p>
          </div>
        ))}
      </section>

      <Tabs value={tab} onValueChange={(v) => void setTab(v as (typeof TABS)[number])}>
        <div className="-mx-1 overflow-x-auto px-1">
          <TabsList>
            {TABS.map((k) => (
              <TabsTrigger key={k} value={k} className="px-3">
                {t(`tabs.${k}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="overview" className="mt-4">
          {loading ? <Skeleton className="h-64" /> : <Overview c={c} />}
        </TabsContent>
        <TabsContent value="orders" className="mt-4">
          <OrdersTab id={c.id} loading={loading} />
        </TabsContent>
        <TabsContent value="reservations" className="mt-4">
          <ReservationsTab id={c.id} />
        </TabsContent>
        <TabsContent value="loyalty" className="mt-4">
          <LoyaltyTab c={c} />
        </TabsContent>
        <TabsContent value="notes" className="mt-4">
          <NotesTab c={c} />
        </TabsContent>
        <TabsContent value="reviews" className="mt-4">
          <ReviewsTab id={c.id} loading={loading} />
        </TabsContent>
      </Tabs>
      <p className="sr-only">{tg("loading")}</p>
    </div>
  );
}

function TagEditor({ c }: { c: Customer }) {
  const t = useTranslations("guests.profile");
  const tagLabel = useTagLabel();
  const { can } = useCan();
  const [tag, setTag] = useState("");
  const [open, setOpen] = useState(false);
  const edit = can("customers", "edit");
  const save = (tags: string[]) => void api.customers.update(c.id, { tags });
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {c.tags.map((x) => (
        <span key={x} className="inline-flex h-7 items-center gap-1 rounded-full bg-muted ps-2.5 pe-1 text-xs font-medium">
          {tagLabel(x)}
          {edit ? (
            <button type="button" onClick={() => save(c.tags.filter((y) => y !== x))} className="grid size-5 place-items-center rounded-full hover:bg-foreground/10" aria-label={`${x} ×`}>
              <X className="size-3" />
            </button>
          ) : null}
        </span>
      ))}
      {edit ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" className="h-7 rounded-full border-dashed px-2.5 text-xs">
              <Plus className="size-3" />
              {t("addTag")}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-56">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const x = tag.trim();
                if (x && !c.tags.includes(x)) save([...c.tags, x]);
                setTag("");
                setOpen(false);
              }}
            >
              <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder={t("newTag")} className="h-8" autoFocus />
              <Button type="submit" size="sm">
                <Plus />
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}

function Overview({ c }: { c: Customer }) {
  const t = useTranslations("guests.profile");
  const fmt = useFormat();
  const l = useL();
  const rtl = useLocale() === "fa";
  const now = useNow(60_000);
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const tables = useDb((d) => d.tables);
  const d = useMemo(() => detailOf(orders, c.id, now), [orders, c.id, now]);
  const busiest = d.hours.indexOf(Math.max(...d.hours));
  const day = d.weekdays.indexOf(Math.max(...d.weekdays));
  const enough = d.hours.some((x) => x > 0);
  const axis = rtlAxis(rtl);
  const fav = d.dishes.filter((x) => items[x.itemId]).slice(0, 6);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="rounded-lg border bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold">{t("favourites")}</h3>
        {fav.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {fav.map((x) => (
              <li key={x.itemId} className="overflow-hidden rounded-lg border">
                <div className="relative aspect-[4/3] bg-muted">{hasDishPhoto(x.itemId) ? <DishPhoto itemId={x.itemId} sizes="200px" /> : <div className="grid size-full place-items-center"><DishImage itemId={x.itemId} size={72} /></div>}</div>
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-medium">{l.t(items[x.itemId].name)}</p>
                  <p className="text-xs text-muted-foreground">{t("times", { count: x.count })}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("none")}</p>
        )}
      </section>
      <div className="space-y-5">
        <section className="rounded-lg border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("frequency")}</h3>
          <ChartContainer config={{ visits: { color: "var(--chart-1)" } }} className="aspect-auto h-36 w-full">
            <BarChart data={d.months} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <XAxis dataKey="key" tickFormatter={(k: string) => fmt.date(new Date(`${k}-15`), "month").slice(0, 3)} tickLine={false} axisLine={false} tick={axisTick} {...axis.x} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} width={24} {...axis.y} />
              <Bar dataKey="visits" fill="var(--chart-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </section>
        <section className="rounded-lg border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">{t("habits")}</h3>
          {enough ? (
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("preferredTable")}</dt>
                <dd className="font-mono font-semibold" dir="ltr">
                  {d.tables[0] ? tables[d.tables[0].tableId]?.code : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("preferredTime")}</dt>
                <dd className="font-medium tabular-nums">
                  {fmt.hour(busiest)}–{fmt.hour((busiest + 1) % 24)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{t("preferredDay")}</dt>
                <dd className="font-medium">{fmt.date(new Date(2026, 9, 4 + day), "weekday")}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">{t("none")}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function OrdersTab({ id, loading }: { id: string; loading: boolean }) {
  const t = useTranslations("guests.profile");
  const fmt = useFormat();
  const orders = useDb((d) => d.orders);
  const list = useMemo(() => Object.values(orders).filter((o) => o.customerId === id && o.status !== "draft").sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [orders, id]);
  if (loading) return <Skeleton className="h-64" />;
  if (!list.length) return <p className="rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{t("noOrders")}</p>;
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {list.slice(0, 40).map((o) => (
        <li key={o.id}>
          <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-muted/50">
            <span className="w-16 font-mono text-sm font-semibold" dir="ltr">
              #{fmt.digits(o.number)}
            </span>
            <span className="w-28 text-sm text-muted-foreground tabular-nums">{fmt.date(o.createdAt, "medium")}</span>
            <ChannelLabel channel={o.channel} className="w-28 text-muted-foreground" />
            <span className="flex-1">
              <OrderStatusChip status={o.status} size="sm" />
            </span>
            <Money value={o.totals.total} className="font-semibold" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ReservationsTab({ id }: { id: string }) {
  const t = useTranslations("guests.profile");
  const tr = useTranslations("reservations");
  const fmt = useFormat();
  const reservations = useDb((d) => d.reservations);
  const tables = useDb((d) => d.tables);
  const list = useMemo(() => Object.values(reservations).filter((r) => r.customerId === id).sort((a, b) => b.startAt.localeCompare(a.startAt)), [reservations, id]);
  if (!list.length) return <p className="rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{t("noReservations")}</p>;
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {list.map((r) => (
        <li key={r.id}>
          <Link href={`/reservations?date=${r.startAt.slice(0, 10)}&rsv=${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-muted/50">
            <span className="w-36 text-sm tabular-nums">
              {fmt.date(r.startAt, "medium")} · {fmt.time(r.startAt)}
            </span>
            <span className="w-24 text-sm text-muted-foreground">{tr("party", { count: r.partySize })}</span>
            <span className="w-24 font-mono text-sm" dir="ltr">
              {r.tableIds.map((x) => tables[x]?.code).join(" + ")}
            </span>
            <span className="flex-1">
              <ReservationStatusChip status={r.status} size="sm" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function LoyaltyTab({ c }: { c: Customer }) {
  const t = useTranslations("guests.profile");
  const tg = useTranslations("guests");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const program = useDb((d) => d.settings.loyalty);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const redeem = async (rewardId: string) => {
    const r = program.rewards.find((x) => x.id === rewardId)!;
    try {
      await api.customers.redeem(c.id, rewardId);
      toast.success(t("redeemed", { reward: l.t(r.name), points: fmt.integer(r.points) }));
    } catch {
      toast.error(tg("failed"));
    }
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-5">
        <section className="rounded-lg border bg-card p-4">
          <p className="text-xs text-muted-foreground">{t("balance")}</p>
          <p className="font-display text-4xl font-semibold tabular-nums">{fmt.integer(c.points)}</p>
          <p className="text-sm text-muted-foreground">{t("worth", { amount: fmt.money(c.points * program.pointValue) })}</p>
          {can("loyalty", "edit") ? (
            <Popover>
              <PopoverTrigger asChild>
                <Button size="sm" variant="outline" className="mt-3">
                  <Diff />
                  {t("adjust")}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 space-y-2">
                <Input value={delta} onChange={(e) => setDelta(e.target.value)} inputMode="numeric" dir="ltr" placeholder="+50 / -20" />
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("adjustReasonPlaceholder")} aria-label={t("adjustReason")} />
                <Button
                  size="sm"
                  className="w-full"
                  disabled={!Number(delta) || !reason.trim()}
                  onClick={async () => {
                    await api.customers.points(c.id, Math.round(Number(delta)), { en: reason.trim(), fa: reason.trim() });
                    toast.success(t("adjusted"));
                    setDelta("");
                    setReason("");
                  }}
                >
                  {t("save")}
                </Button>
              </PopoverContent>
            </Popover>
          ) : null}
        </section>
        <section className="rounded-lg border bg-card">
          <h3 className="border-b px-4 py-2.5 text-sm font-semibold">{t("ledger")}</h3>
          <ul className="max-h-80 divide-y overflow-y-auto">
            {c.pointsLedger.slice(0, 40).map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className={cn("w-16 shrink-0 font-semibold tabular-nums", e.delta >= 0 ? "text-success-ink" : "text-destructive")}>
                  {e.delta >= 0 ? "+" : "−"}
                  {fmt.integer(Math.abs(e.delta))}
                </span>
                <span className="min-w-0 flex-1 truncate">{l.t(e.reason)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmt.date(e.at, "monthDay")}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="rounded-lg border bg-card p-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Gift className="size-4 text-muted-foreground" />
          {t("redeem")}
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {program.rewards
            .filter((r) => r.active)
            .map((r) => {
              const short = r.points - c.points;
              return (
                <li key={r.id} className={cn("overflow-hidden rounded-lg border", short > 0 && "opacity-60")}>
                  <div className="relative aspect-[16/9] bg-muted">{r.itemId && hasDishPhoto(r.itemId) ? <DishPhoto itemId={r.itemId} sizes="260px" /> : null}</div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{l.t(r.name)}</p>
                      <p className="text-xs font-semibold text-plum-ink">{t("points", { count: r.points })}</p>
                    </div>
                    {can("loyalty", "edit") ? (
                      <Button size="sm" disabled={short > 0} onClick={() => void redeem(r.id)} title={short > 0 ? t("notEnough", { count: short }) : undefined}>
                        <Gift />
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
        </ul>
      </section>
    </div>
  );
}

function NotesTab({ c }: { c: Customer }) {
  const t = useTranslations("guests.profile");
  const tg = useTranslations("guests");
  const l = useL();
  const { can } = useCan();
  const edit = can("customers", "edit");
  const [prefs, setPrefs] = useState(l.t(c.preferences) ?? "");
  const [notes, setNotes] = useState(c.notes ?? "");
  const [opt, setOpt] = useState(c.marketingOptIn);
  const save = async () => {
    try {
      await api.customers.update(c.id, { preferences: { ...(c.preferences ?? { en: prefs, fa: prefs }), [l.locale]: prefs } as Customer["preferences"], notes, marketingOptIn: opt });
      toast.success(t("saved"));
    } catch {
      toast.error(tg("failed"));
    }
  };
  return (
    <div className="max-w-2xl space-y-5">
      <section className="space-y-2">
        <Label>{t("allergies")}</Label>
        {c.allergies.length || edit ? <AllergyEditor value={c.allergies} onChange={(v) => void api.customers.allergies(c.id, v)} disabled={!edit} /> : <p className="text-sm text-muted-foreground">{t("noAllergies")}</p>}
      </section>
      <section className="space-y-1.5">
        <Label htmlFor="cu-prefs">{t("preferences")}</Label>
        <Textarea id="cu-prefs" rows={2} value={prefs} onChange={(e) => setPrefs(e.target.value)} placeholder={t("preferencesPlaceholder")} disabled={!edit} />
      </section>
      <section className="space-y-1.5">
        <Label htmlFor="cu-notes">{t("notes")}</Label>
        <Textarea id="cu-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("notesPlaceholder")} disabled={!edit} />
      </section>
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm">
        {t("optIn")}
        <Switch checked={opt} onCheckedChange={setOpt} disabled={!edit} />
      </label>
      {edit ? (
        <Button onClick={() => void save()}>
          <Save />
          {t("save")}
        </Button>
      ) : null}
    </div>
  );
}

function ReviewsTab({ id, loading }: { id: string; loading: boolean }) {
  const t = useTranslations("guests.profile");
  const reviews = useDb((d) => d.reviews);
  const list = useMemo(() => Object.values(reviews).filter((r) => r.customerId === id).sort((a, b) => b.at.localeCompare(a.at)), [reviews, id]);
  if (loading) return <Skeleton className="h-48" />;
  if (!list.length) return <p className="rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{t("noReviews")}</p>;
  return (
    <div className="grid max-w-3xl gap-3">
      {list.map((r) => (
        <ReviewCard key={r.id} r={r} showAuthor={false} />
      ))}
    </div>
  );
}
