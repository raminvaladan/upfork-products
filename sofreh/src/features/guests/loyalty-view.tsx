"use client";

import { Gift, Plus, Save } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Bar, BarChart, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { MoneyInput } from "@/components/domain/money-input";
import { Ready } from "@/components/domain/ready";
import { DishImage, DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { axisTick, ChartTip, rtlAxis } from "@/features/reports/ui/chart-tip";
import { useFormat, useL } from "@/hooks/use-format";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { LoyaltyProgram } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { TierBadge } from "./guest-bits";

export function LoyaltyView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="loyalty">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("guests.loyalty");
  const tg = useTranslations("guests");
  const fmt = useFormat();
  const l = useL();
  const rtl = useLocale() === "fa";
  const now = useNow(60_000);
  const { can } = useCan();
  const edit = can("loyalty", "edit");
  const program = useDb((d) => d.settings.loyalty);
  const customers = useDb((d) => d.customers);
  // Points history (visits and redemptions) arrives with the 120-day history.
  const loading = useHistory(true) !== "ready";
  const currency = useDb((d) => d.settings.currency);
  const [draft, setDraft] = useState<Pick<LoyaltyProgram, "enabled" | "earnRate" | "pointValue" | "tiers">>({ enabled: program.enabled, earnRate: program.earnRate, pointValue: program.pointValue, tiers: program.tiers });
  const [adding, setAdding] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify({ enabled: program.enabled, earnRate: program.earnRate, pointValue: program.pointValue, tiers: program.tiers });

  const stats = useMemo(() => {
    const list = Object.values(customers);
    const members = list.filter((c) => c.points > 0 || c.pointsLedger.length).length;
    const outstanding = list.reduce((s, c) => s + c.points, 0);
    let redemptions = 0;
    const weeks = 12;
    const start = now - weeks * 7 * DAY;
    const weekly = Array.from({ length: weeks }, (_, i) => ({ at: start + i * 7 * DAY, earned: 0, spent: 0 }));
    for (const c of list)
      for (const e of c.pointsLedger) {
        const at = new Date(e.at).getTime();
        if (e.delta < 0 && now - at <= 90 * DAY) redemptions++;
        const i = Math.floor((at - start) / (7 * DAY));
        if (i < 0 || i >= weeks) continue;
        if (e.delta >= 0) weekly[i].earned += e.delta;
        else weekly[i].spent += -e.delta;
      }
    const byTier = new Map(list.reduce((m, c) => m.set(c.tier, (m.get(c.tier) ?? 0) + 1), new Map<string, number>()));
    return { members, outstanding, redemptions, weekly, byTier };
  }, [customers, now]);
  const axis = rtlAxis(rtl);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          edit && dirty ? (
            <Button
              onClick={async () => {
                try {
                  await api.loyalty.update(draft);
                  toast.success(t("saved"));
                } catch {
                  toast.error(tg("failed"));
                }
              }}
            >
              <Save />
              {tg("profile.save")}
            </Button>
          ) : null
        }
      />
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border shadow-xs md:grid-cols-4">
        {(
          [
            ["members", fmt.integer(stats.members)],
            ["outstanding", fmt.integer(stats.outstanding)],
            ["liability", fmt.money(stats.outstanding * program.pointValue, { compact: true })],
            ["redemptions", loading ? "…" : fmt.integer(stats.redemptions)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{t(`stats.${k}`)}</dt>
            <dd className="text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold rtl:font-bold">{t("tiers")}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {draft.tiers.map((tier, i) => (
                <li key={tier.tier} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs", tier.tier === "saffron" && "border-plum/40 bg-gradient-to-b from-chip-plum/40 to-card")}>
                  <div className="flex items-center justify-between gap-2">
                    <TierBadge tier={tier.tier} size="md" />
                    <span className="text-xs text-muted-foreground">{t("members", { count: stats.byTier.get(tier.tier) ?? 0 })}</span>
                  </div>
                  {edit && i > 0 ? (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">{t("thresholdLabel")}</Label>
                      <MoneyInput size="sm" value={tier.threshold} onChange={(v) => setDraft((d) => ({ ...d, tiers: d.tiers.map((x, k) => (k === i ? { ...x, threshold: v ?? 0 } : x)) }))} />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t("threshold", { amount: fmt.money(tier.threshold, { compact: true }) })}</p>
                  )}
                  <ul className="space-y-1 text-sm">
                    {tier.perks.map((p, k) => (
                      <li key={k} className="flex gap-2">
                        <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                        {l.t(p)}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold rtl:font-bold">{t("rewards")}</h2>
              {edit ? (
                <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
                  <Plus />
                  {t("addReward")}
                </Button>
              ) : null}
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {program.rewards.map((r) => (
                <li key={r.id} className={cn("overflow-hidden rounded-xl border bg-card shadow-xs", !r.active && "opacity-60")}>
                  <div className="relative aspect-[16/10] bg-muted">
                    {r.itemId && hasDishPhoto(r.itemId) ? <DishPhoto itemId={r.itemId} sizes="(min-width: 1024px) 280px, 45vw" /> : r.itemId ? <div className="grid size-full place-items-center"><DishImage itemId={r.itemId} size={96} /></div> : <div className="grid size-full place-items-center"><Gift className="size-10 text-muted-foreground" /></div>}
                    <span className="absolute end-2 top-2 rounded-full bg-plum px-2.5 py-1 text-xs font-bold text-white shadow-sm">{tg("profile.points", { count: r.points })}</span>
                  </div>
                  <div className="space-y-2 p-3">
                    <p className="font-medium">{l.t(r.name)}</p>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{t("redeemedCount", { count: r.redeemed })}</span>
                      {edit ? (
                        <label className="flex items-center gap-2">
                          {t("active")}
                          <Switch checked={r.active} onCheckedChange={(v) => void api.loyalty.reward(r.id, { active: v })} />
                        </label>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border bg-card p-4">
            <h2 className="font-display text-lg font-semibold rtl:font-bold">{t("program")}</h2>
            <label className="flex items-center justify-between gap-3 text-sm">
              {t("enabled")}
              <Switch checked={draft.enabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, enabled: v }))} disabled={!edit} />
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="ly-earn">{t("earnRate", { unit: currency === "IRT" || currency === "IRR" ? "1,000" : "1" })}</Label>
              <Input id="ly-earn" type="number" min={0} step={0.25} dir="ltr" value={draft.earnRate} onChange={(e) => setDraft((d) => ({ ...d, earnRate: Number(e.target.value) || 0 }))} disabled={!edit} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("pointValue")}</Label>
              <MoneyInput value={draft.pointValue} onChange={(v) => setDraft((d) => ({ ...d, pointValue: v ?? 0 }))} disabled={!edit} />
            </div>
          </section>
          <section className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">{t("chart")}</h2>
            {loading ? <Skeleton className="h-48 w-full" /> : <ChartContainer config={{ earned: { color: "var(--chart-2)" }, spent: { color: "var(--plum)" } }} className="aspect-auto h-48 w-full">
              <BarChart data={stats.weekly} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="at" tickFormatter={(v: number) => fmt.date(v, "monthDay")} tickLine={false} axisLine={false} tick={axisTick} minTickGap={20} {...axis.x} />
                <YAxis tickLine={false} axisLine={false} tick={axisTick} width={40} tickFormatter={(v: number) => fmt.compact(v)} {...axis.y} />
                <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={(p) => <ChartTip {...p} title={(label) => fmt.date(Number(label), "medium")} rows={(pl) => (pl ?? []).map((x) => ({ key: String(x.dataKey), name: t(x.dataKey === "earned" ? "earned" : "spent"), value: fmt.integer(Number(x.value)), color: x.dataKey === "earned" ? "var(--chart-2)" : "var(--plum)" }))} />} />
                <Bar dataKey="earned" fill="var(--chart-2)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="spent" fill="var(--plum)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>}
          </section>
        </div>
      </div>
      <AddReward open={adding} onOpenChange={setAdding} />
    </>
  );
}

function AddReward({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("guests.loyalty");
  const tg = useTranslations("guests");
  const l = useL();
  const items = useDb((d) => d.items);
  const [itemId, setItemId] = useState("");
  const [points, setPoints] = useState("300");
  const item = items[itemId];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("addReward")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("rewardDish")}</Label>
            <Select value={itemId} onValueChange={setItemId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(items).map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    <DishImage itemId={i.id} size={20} />
                    {l.t(i.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rw-points">{t("rewardPoints")}</Label>
            <Input id="rw-points" type="number" min={1} dir="ltr" value={points} onChange={(e) => setPoints(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!item || !(Number(points) > 0)}
            onClick={async () => {
              try {
                await api.loyalty.addReward({ name: { en: `Free ${item!.name.en}`, fa: `${item!.name.fa} رایگان` }, itemId, points: Math.round(Number(points)) });
                onOpenChange(false);
                setItemId("");
              } catch {
                toast.error(tg("failed"));
              }
            }}
          >
            <Plus />
            {t("addReward")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
