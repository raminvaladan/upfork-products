"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { channelIcon } from "@/features/orders/order-bits";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel } from "@/mock/types";
import { slaFor } from "@/store/selectors";
import { useDb } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, SwitchRow, useDraft } from "../kit";

const KEYS = ["ordering"] as const;
const CHANNELS: Channel[] = ["dine_in", "takeaway", "delivery", "qr"];
const RING = ["var(--chart-1)", "var(--chart-2)", "var(--chart-4)", "var(--chart-3)", "var(--chart-5)"];

export function OrderingSection() {
  const t = useTranslations("settings.ordering");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const stations = useDb((d) => d.stations);
  const settings = useDb((d) => d.settings);
  const tables = useDb((d) => d.tables);
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const o = draft.ordering;
  const baseSla = useMemo(() => Object.fromEntries(Object.values(stations).map((s) => [s.id, slaFor({ stations, settings }, s.id)])), [stations, settings]);
  const [sla, setSla] = useState(baseSla);
  const slaDirty = JSON.stringify(sla) !== JSON.stringify(baseSla);
  const tableList = useMemo(() => Object.values(tables).filter((x) => !x.mergedInto).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })), [tables]);
  const qrIds = o.qrTableIds ?? tableList.map((x) => x.id);
  const maxKm = Math.max(1, ...o.deliveryZones.map((z) => z.radiusKm));

  return (
    <>
      <SettingsCard title={t("channels")} description={t("channelsHint")} flush>
        <ul className="divide-y">
          {CHANNELS.map((c) => {
            const Ico = channelIcon[c];
            return (
              <li key={c} className="flex items-center gap-4 px-5 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                  <Ico className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{tc(c)}</p>
                  <p className="text-xs text-muted-foreground">{t(`channel.${c}`)}</p>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {t("autoAccept")}
                  <Switch checked={o.autoAccept[c]} onCheckedChange={(v) => update((x) => void (x.ordering.autoAccept[c] = v))} aria-label={`${t("autoAccept")} — ${tc(c)}`} />
                </label>
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("qr")} description={t("qrHint")}>
        <SwitchRow id="or-qr" label={t("qrEnabled")} checked={o.qrEnabled} onChange={(v) => update((x) => void (x.ordering.qrEnabled = v))} />
        {o.qrEnabled ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {(["qrApproval", "payAtTable", "callWaiter"] as const).map((k) => (
                <SwitchRow key={k} id={`or-${k}`} label={t(k)} checked={o[k]} onChange={(v) => update((x) => void (x.ordering[k] = v))} className="rounded-lg border px-3 py-2.5" />
              ))}
            </div>
            <Field label={t("qrTables")} hint={t("qrCount", { count: fmt.integer(qrIds.length), total: fmt.integer(tableList.length) })}>
              <div className="mb-2 flex gap-2">
                <Button size="xs" variant="outline" onClick={() => update((x) => void (x.ordering.qrTableIds = undefined))}>
                  {t("qrAll")}
                </Button>
                <Button size="xs" variant="outline" onClick={() => update((x) => void (x.ordering.qrTableIds = []))}>
                  {t("qrNone")}
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tableList.map((tb) => {
                  const on = qrIds.includes(tb.id);
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => update((x) => void (x.ordering.qrTableIds = on ? qrIds.filter((y) => y !== tb.id) : [...qrIds, tb.id]))}
                      className={cn("h-8 min-w-12 rounded-lg border px-2 font-mono text-xs font-semibold transition-colors", on ? "border-primary/40 bg-primary/15 text-primary-ink" : "border-dashed text-muted-foreground hover:bg-muted")}
                    >
                      {tb.code}
                    </button>
                  );
                })}
              </div>
            </Field>
          </>
        ) : null}
      </SettingsCard>

      <SettingsCard title={t("kitchen")} description={t("kitchenHint")} flush>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="px-5 py-2.5 text-start font-medium">{t("station")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("warn")}</th>
              <th className="px-5 py-2.5 text-start font-medium">{t("late")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {Object.values(stations).map((st) => (
              <tr key={st.id}>
                <td className="px-5 py-2.5">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                    {l.t(st.name)}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <NumberStepper size="sm" value={sla[st.id].warn} min={1} max={sla[st.id].late - 1} onChange={(warn) => setSla({ ...sla, [st.id]: { ...sla[st.id], warn } })} />
                </td>
                <td className="px-5 py-2">
                  <NumberStepper size="sm" value={sla[st.id].late} min={sla[st.id].warn + 1} max={60} onChange={(late) => setSla({ ...sla, [st.id]: { ...sla[st.id], late } })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="space-y-3 border-t p-5">
          <Field label={t("firing")}>
            <Segmented
              label={t("firing")}
              value={o.courseFiring}
              onChange={(v) => update((x) => void (x.ordering.courseFiring = v))}
              options={[
                { value: "manual", label: t("manual") },
                { value: "auto", label: t("auto") },
              ]}
            />
          </Field>
          {o.courseFiring === "auto" ? (
            <Field label={t("timer")}>
              <NumberStepper value={o.courseTimerMin ?? 12} min={3} max={45} onChange={(v) => update((x) => void (x.ordering.courseTimerMin = v))} />
            </Field>
          ) : null}
        </div>
      </SettingsCard>

      <SettingsCard title={t("delivery")} description={t("deliveryHint")} flush>
        <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_13rem]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">{t("zone")}</th>
                  <th className="px-2 py-2.5 text-start font-medium">{t("radius")}</th>
                  <th className="px-2 py-2.5 text-start font-medium">{t("fee")}</th>
                  <th className="px-2 py-2.5 text-start font-medium">{t("minOrder")}</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {o.deliveryZones.map((z, i) => (
                  <tr key={z.id}>
                    <td className="px-5 py-2">
                      <span className="flex items-center gap-2">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: RING[i % RING.length] }} />
                        <Input className="h-8" value={l.t(z.name)} onChange={(e) => update((x) => void (x.ordering.deliveryZones[i].name[l.fa ? "fa" : "en"] = e.target.value))} aria-label={t("zone")} />
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="relative w-20">
                        <Input type="number" className="h-8 pe-8 tabular-nums" min={0.5} step={0.5} value={z.radiusKm} onChange={(e) => update((x) => void (x.ordering.deliveryZones[i].radiusKm = Math.max(0.5, Number(e.target.value) || 0.5)))} aria-label={t("radius")} />
                        <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">km</span>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <MoneyInput size="sm" className="w-28" value={z.fee} onChange={(v) => update((x) => void (x.ordering.deliveryZones[i].fee = v ?? 0))} aria-label={t("fee")} />
                    </td>
                    <td className="px-2 py-2">
                      <MoneyInput size="sm" className="w-28" value={z.minOrder} onChange={(v) => update((x) => void (x.ordering.deliveryZones[i].minOrder = v ?? 0))} aria-label={t("minOrder")} />
                    </td>
                    <td className="px-2 py-2">
                      <Button variant="ghost" size="icon-sm" onClick={() => update((x) => void x.ordering.deliveryZones.splice(i, 1))} disabled={o.deliveryZones.length === 1} aria-label={t("zone")}>
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t px-5 py-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  update((x) => {
                    const last = x.ordering.deliveryZones.at(-1);
                    const r = (last?.radiusKm ?? 0) + 3;
                    x.ordering.deliveryZones.push({ id: `dz-${Date.now().toString(36)}`, name: { en: `${last?.radiusKm ?? 0}–${r} km`, fa: `${last?.radiusKm ?? 0} تا ${r} کیلومتر` }, radiusKm: r, fee: Math.round((last?.fee ?? 0) * 1.5), minOrder: Math.round((last?.minOrder ?? 0) * 1.3) });
                  })
                }
              >
                <Plus />
                {t("addZone")}
              </Button>
            </div>
          </div>
          <div className="grid place-items-center border-t p-4 md:border-t-0 md:border-s">
            <svg viewBox="-100 -100 200 200" className="size-44" role="img" aria-label={t("delivery")}>
              {[...o.deliveryZones]
                .map((z, i) => ({ z, i }))
                .sort((a, b) => b.z.radiusKm - a.z.radiusKm)
                .map(({ z, i }) => (
                  <circle key={z.id} r={(z.radiusKm / maxKm) * 92} fill={`color-mix(in oklab, ${RING[i % RING.length]} 16%, transparent)`} stroke={RING[i % RING.length]} strokeWidth="1.5" strokeDasharray="4 3" />
                ))}
              {o.deliveryZones.map((z) => (
                <text key={z.id} x={(z.radiusKm / maxKm) * 92 * 0.7} y={-(z.radiusKm / maxKm) * 92 * 0.7} fontSize="9" fill="var(--muted-foreground)" textAnchor="middle">
                  {fmt.number(z.radiusKm)}
                  <tspan dx="1">km</tspan>
                  <title>{`${l.t(z.name)} · ${fmt.money(z.fee)}`}</title>
                </text>
              ))}
              <circle r="7" fill="var(--primary)" />
              <circle r="3" fill="var(--primary-foreground)" />
            </svg>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title={t("extras")}>
        <Field label={t("packaging")} hint={t("packagingHint")}>
          <MoneyInput className="w-40" value={o.packagingFee} onChange={(v) => update((x) => void (x.ordering.packagingFee = v ?? 0))} />
        </Field>
        <SwitchRow id="or-sched" label={t("scheduled")} hint={t("scheduledHint")} checked={o.scheduledOrders} onChange={(v) => update((x) => void (x.ordering.scheduledOrders = v))} />
      </SettingsCard>
      <SaveBar
        dirty={dirty || slaDirty}
        onDiscard={() => {
          reset();
          setSla(baseSla);
        }}
        patch={() => draft}
        sla={() => sla}
      />
    </>
  );
}
