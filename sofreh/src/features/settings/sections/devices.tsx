"use client";

import { ChefHat, ExternalLink, MonitorSmartphone, Printer, ReceiptText, Vault, Wine } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { StatusChip } from "@/components/domain/status-chip";
import { PrintPreview } from "@/components/print/print-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import type { Settings } from "@/mock/types";
import { slaFor } from "@/store/selectors";
import { useDb, useNow } from "@/store/hooks";
import { SaveBar, SettingsCard, useDraft } from "../kit";

const KEYS = ["devices"] as const;
type PrinterT = Settings["devices"]["printers"][number];
const kindIcon = { receipt: ReceiptText, kitchen: ChefHat, bar: Wine } as const;
const statusTone = { online: "success", offline: "danger", paper_low: "warning" } as const;

export function DevicesSection() {
  const t = useTranslations("settings.devices");
  const l = useL();
  const stations = useDb((d) => d.stations);
  const categories = useDb((d) => d.categories);
  const registers = useDb((d) => d.registers);
  const settings = useDb((d) => d.settings);
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const dv = draft.devices;
  const [testing, setTesting] = useState<PrinterT | null>(null);
  const printerOf = (stationId: string) => dv.printers.find((p) => p.stationIds.includes(stationId));
  const route = (stationId: string, printerId: string) =>
    update((x) => {
      for (const p of x.devices.printers) p.stationIds = p.stationIds.filter((s) => s !== stationId);
      if (printerId !== "none") x.devices.printers.find((p) => p.id === printerId)?.stationIds.push(stationId);
    });

  return (
    <>
      <SettingsCard title={t("printers")} description={t("printersHint")} flush wide>
        <ul className="divide-y">
          {dv.printers.map((p, i) => {
            const Ico = kindIcon[p.kind];
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                  <Ico className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Input value={p.name} onChange={(e) => update((x) => void (x.devices.printers[i].name = e.target.value))} className="h-8 max-w-56 font-medium" aria-label={t("name")} />
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    {t(`kind.${p.kind}`)}
                    {p.stationIds.map((s) =>
                      stations[s] ? (
                        <span key={s} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5">
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: stations[s].color }} />
                          {l.t(stations[s].name)}
                        </span>
                      ) : null,
                    )}
                  </p>
                </div>
                <StatusChip tone={statusTone[p.status]} dot pulse={p.status === "online"} size="sm">
                  {t(`status.${p.status}`)}
                </StatusChip>
                <Button variant="outline" size="sm" onClick={() => setTesting(p)} disabled={p.status === "offline"}>
                  <Printer />
                  {t("test")}
                </Button>
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("routing")} description={t("routingHint")} flush wide>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="px-5 py-2.5 text-start font-medium">{t("station")}</th>
              <th className="px-3 py-2.5 text-start font-medium" />
              <th className="px-5 py-2.5 text-start font-medium">{t("printer")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {Object.values(stations).map((st) => {
              const cats = Object.values(categories).filter((c) => c.defaultStationId === st.id).length;
              const p = printerOf(st.id);
              return (
                <tr key={st.id}>
                  <td className="px-5 py-2.5">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                      {l.t(st.name)}
                      <span className="font-mono text-[11px] text-muted-foreground">{st.code}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{t("categories", { count: cats })}</td>
                  <td className="px-5 py-2">
                    <Select value={p?.id ?? "none"} onValueChange={(v) => route(st.id, v)}>
                      <SelectTrigger className="h-8 w-56">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t("screenOnly")}</SelectItem>
                        {dv.printers.map((x) => {
                          const Ico = kindIcon[x.kind];
                          return (
                            <SelectItem key={x.id} value={x.id}>
                              <Ico />
                              {x.name}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </SettingsCard>

      <SettingsCard title={t("kds")} description={t("kdsHint")} flush wide>
        <ul className="divide-y">
          {dv.kdsScreens.map((k, i) => {
            const sla = slaFor({ stations, settings }, k.stationId);
            return (
              <li key={k.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1B1612] text-[#F2B13C]">
                  <MonitorSmartphone className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{k.name}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">{t("sla", { warn: sla.warn, late: sla.late })}</p>
                </div>
                <Select value={k.stationId} onValueChange={(v) => update((x) => void (x.devices.kdsScreens[i].stationId = v))}>
                  <SelectTrigger className="h-8 w-40" aria-label={t("station")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(stations).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {l.t(s.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Segmented
                  size="sm"
                  label={k.name}
                  value={k.theme}
                  onChange={(v) => update((x) => void (x.devices.kdsScreens[i].theme = v))}
                  options={[
                    { value: "midnight", label: t("theme.midnight") },
                    { value: "saffron", label: t("theme.saffron") },
                  ]}
                />
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/kds?station=${k.stationId}`} target="_blank">
                    {t("open")}
                    <ExternalLink />
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("displays")} description={t("displaysHint")} flush wide>
        <ul className="divide-y">
          {dv.displays.map((c, i) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                <MonitorSmartphone className="size-5" />
              </span>
              <p className="min-w-0 flex-1 font-medium">{c.name}</p>
              <RegisterSelect value={c.registerId} registers={registers} onChange={(v) => update((x) => void (x.devices.displays[i].registerId = v))} />
              <Button variant="ghost" size="sm" asChild>
                <Link href="/display/customer" target="_blank">
                  {t("open")}
                  <ExternalLink />
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("drawers")} description={t("drawersHint")} flush wide>
        <ul className="divide-y">
          {(dv.drawers ?? []).map((c, i) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                <Vault className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{c.name}</p>
                <p className="text-xs text-muted-foreground">{t("via", { printer: dv.printers.find((p) => p.id === c.printerId)?.name ?? "—" })}</p>
              </div>
              <RegisterSelect value={c.registerId} registers={registers} onChange={(v) => update((x) => void (x.devices.drawers![i].registerId = v))} />
              <Select value={c.printerId} onValueChange={(v) => update((x) => void (x.devices.drawers![i].printerId = v))}>
                <SelectTrigger className="h-8 w-44" aria-label={t("printer")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dv.printers.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </li>
          ))}
        </ul>
      </SettingsCard>

      {testing ? (
        <PrintPreview open={!!testing} onOpenChange={(o) => !o && setTesting(null)} title={t("testTitle", { name: testing.name })} paper="80mm">
          <TestPage printer={testing} />
        </PrintPreview>
      ) : null}
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}

function RegisterSelect({ value, registers, onChange }: { value: string; registers: Record<string, { id: string; name: { en: string; fa: string } }>; onChange: (v: string) => void }) {
  const t = useTranslations("settings.devices");
  const l = useL();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 w-44" aria-label={t("register")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.values(registers).map((r) => (
          <SelectItem key={r.id} value={r.id}>
            {l.t(r.name)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** What comes out of the printer on "Test print": the name, the time, both scripts and a bar pattern. */
function TestPage({ printer }: { printer: PrinterT }) {
  const t = useTranslations("settings.devices");
  const fmt = useFormat();
  const now = useNow(60_000);
  const store = useDb((d) => d.settings.storeName);
  return (
    <div className="px-[4mm] py-[5mm] text-center font-mono text-[11px] leading-[1.5]">
      <LogoMark size={34} className="mx-auto mb-1" />
      <p className="font-display text-[1.3em] font-semibold">{store.en}</p>
      <p dir="rtl">{store.fa}</p>
      <div className="my-2 border-t border-dashed border-black" />
      <p className="text-[1.4em] font-bold tracking-widest">TEST · تست</p>
      <p>{printer.name}</p>
      <p>{t(`kind.${printer.kind}`)}</p>
      <p>{fmt.dateTime(now)}</p>
      <div className="my-2 border-t border-dashed border-black" />
      <p>{t("testLine", { name: printer.name })}</p>
      <p>ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789</p>
      <p dir="rtl">ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی ۰۱۲۳۴۵۶۷۸۹</p>
      <div className="mx-auto mt-3 flex h-10 w-48 items-stretch justify-center gap-[2px]" aria-hidden>
        {Array.from({ length: 38 }, (_, i) => (
          <span key={i} className="bg-black" style={{ width: [1, 2, 1, 3, 1, 2][i % 6] }} />
        ))}
      </div>
    </div>
  );
}
