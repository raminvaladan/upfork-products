"use client";

import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { ApiError, mutate } from "@/mock/api";
import { setStationSla } from "@/store/actions/kds";
import { useDb } from "@/store/hooks";
import { slaTable, type SlaTable } from "./model";
import { useKdsPrefs } from "./use-kds-prefs";

const scales = [0.9, 1, 1.15, 1.3] as const;

/** Screen settings (this device) and the station SLA thresholds (shared, for everyone). */
export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("kds.settings");
  const { theme, sound, scale, columns, set } = useKdsPrefs();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description")}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-4 pt-5">
          <Row label={t("theme")} hint={t("themeHint")}>
            <Segmented
              label={t("theme")}
              fill
              size="lg"
              value={theme}
              onChange={(v) => set({ theme: v })}
              options={[
                { value: "midnight", label: t("themeMidnight") },
                { value: "preset", label: t("themePreset") },
              ]}
            />
          </Row>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="kds-sound" className="flex-col items-start gap-1">
              <span>{t("sound")}</span>
              <span className="text-muted-foreground text-xs font-normal">{t("soundHint")}</span>
            </Label>
            <Switch id="kds-sound" checked={sound} onCheckedChange={(v) => set({ sound: v })} />
          </div>
          <Row label={t("scale")} hint={t("scaleHint")}>
            <Segmented
              label={t("scale")}
              fill
              size="lg"
              value={String(scale)}
              onChange={(v) => set({ scale: Number(v) })}
              options={scales.map((s, i) => ({ value: String(s), label: t(`scales.${i}`) }))}
            />
          </Row>
          <Row label={t("columns")} hint={t("columnsHint")}>
            <Segmented
              label={t("columns")}
              fill
              size="lg"
              value={String(columns)}
              onChange={(v) => set({ columns: Number(v) })}
              options={[0, 2, 3, 4, 5, 6].map((c) => ({ value: String(c), label: c ? String(c) : t("auto") }))}
            />
          </Row>
          <SlaEditor />
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

function SlaEditor() {
  const t = useTranslations("kds.settings");
  const tc = useTranslations("common");
  const l = useL();
  const fmt = useFormat();
  const { can } = useCan();
  const allowed = can("kitchen", "approve") || can("settings", "edit");
  const stations = useDb((d) => d.stations);
  const kitchenSla = useDb((d) => d.settings.kitchenSla);
  const [draft, setDraft] = useState<SlaTable>(() => slaTable(stations, kitchenSla));
  const [saving, setSaving] = useState(false);
  const saved = slaTable(stations, kitchenSla);
  const list = Object.values(stations);
  const dirty = list.some((s) => draft[s.id]?.warn !== saved[s.id]?.warn || draft[s.id]?.late !== saved[s.id]?.late);
  const save = async () => {
    setSaving(true);
    try {
      const changed = list.filter(
        (s) => draft[s.id].warn !== saved[s.id].warn || draft[s.id].late !== saved[s.id].late,
      );
      await mutate("kds.sla", (d) => {
        for (const s of changed) setStationSla(d, s.id, draft[s.id].warn, draft[s.id].late);
      });
      toast.success(t("slaSaved"));
    } catch (e) {
      if (e instanceof ApiError) toast.error(tc("demo.rolledBack"), { description: tc("demo.rolledBackHint") });
      else throw e;
    } finally {
      setSaving(false);
    }
  };
  const minutes = (v: number) => t("min", { n: fmt.integer(v) });
  return (
    <section className="space-y-3 border-t pt-5" aria-labelledby="kds-sla">
      <div>
        <h3 id="kds-sla" className="text-sm font-semibold">
          {t("sla")}
        </h3>
        <p className="text-muted-foreground text-xs">{t("slaHint")}</p>
      </div>
      {!allowed ? (
        <p className="bg-muted text-muted-foreground flex items-center gap-2 rounded-md px-3 py-2 text-xs">
          <Lock className="size-3.5" />
          {t("slaLocked")}
        </p>
      ) : null}
      <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-2">
        <span />
        <span className="text-warning-ink text-center text-xs font-medium">{t("warn")}</span>
        <span className="text-destructive-ink text-center text-xs font-medium">{t("late")}</span>
        {list.map((s) => (
          <SlaRow
            key={s.id}
            name={l.t(s.name)}
            value={draft[s.id]}
            disabled={!allowed}
            format={minutes}
            onChange={(v) => setDraft((d) => ({ ...d, [s.id]: v }))}
            labels={{ warn: `${l.t(s.name)} · ${t("warn")}`, late: `${l.t(s.name)} · ${t("late")}` }}
          />
        ))}
      </div>
      <SheetFooter className="bg-popover sticky bottom-0 -mx-4 flex-row justify-end gap-2 border-t px-4 py-3">
        <Button variant="ghost" disabled={!dirty || saving} onClick={() => setDraft(saved)}>
          {tc("actions.reset")}
        </Button>
        <Button disabled={!dirty || saving || !allowed} onClick={save}>
          {saving ? tc("states.saving") : tc("actions.saveChanges")}
        </Button>
      </SheetFooter>
    </section>
  );
}

function SlaRow({
  name,
  value,
  disabled,
  format,
  onChange,
  labels,
}: {
  name: string;
  value: { warn: number; late: number };
  disabled: boolean;
  format: (v: number) => string;
  onChange: (v: { warn: number; late: number }) => void;
  labels: { warn: string; late: string };
}) {
  return (
    <>
      <span className="truncate text-sm">{name}</span>
      <fieldset disabled={disabled} className="contents">
        <NumberStepper
          size="md"
          label={labels.warn}
          value={value.warn}
          min={1}
          max={value.late - 1}
          onChange={(w) => onChange({ ...value, warn: w })}
          format={format}
          className="[&_output]:min-w-16"
        />
        <NumberStepper
          size="md"
          label={labels.late}
          value={value.late}
          min={value.warn + 1}
          max={90}
          onChange={(l) => onChange({ ...value, late: l })}
          format={format}
          className="[&_output]:min-w-16"
        />
      </fieldset>
    </>
  );
}
