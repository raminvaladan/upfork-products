"use client";

import { Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { OrderKot } from "@/components/print/kot";
import { PrintPreview } from "@/components/print/print-preview";
import { OrderReceipt } from "@/components/print/receipt";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { useFormat } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, SwitchRow, useDraft } from "../kit";

const KEYS = ["receipt"] as const;

export function ReceiptsSection() {
  const t = useTranslations("settings.receipts");
  const fmt = useFormat();
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const r = draft.receipt;
  const [view, setView] = useState<"receipt" | "kitchen">("receipt");
  const [printing, setPrinting] = useState(false);
  const orders = useDb((d) => d.orders);
  // A real paid dine-in order from today with a few lines (the most recent one).
  const sample = useMemo(
    () =>
      Object.values(orders)
        .filter((o) => o.status === "completed" && o.paymentIds.length && o.lines.filter((l) => !l.voided && l.sentAt).length >= 3 && o.channel === "dine_in")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0],
    [orders],
  );
  const set = <K extends keyof typeof r>(k: K, v: (typeof r)[K]) => update((x) => void (x.receipt[k] = v));
  const paper = r.paperWidth === 58 ? "58mm" : "80mm";
  const doc = sample ? view === "receipt" ? <OrderReceipt orderId={sample.id} receipt={r} /> : <OrderKot orderId={sample.id} scope="all" kot={r} /> : null;

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:gap-8">
      <div className="min-w-0">
        <SettingsCard title={t("paper")} description={t("paperHint")} wide>
          <Field label={t("width")}>
            <Segmented
              label={t("width")}
              value={String(r.paperWidth) as "58" | "80"}
              onChange={(v) => set("paperWidth", Number(v) as 58 | 80)}
              options={[
                { value: "58", label: "58 mm" },
                { value: "80", label: "80 mm" },
              ]}
            />
          </Field>
        </SettingsCard>
        <SettingsCard title={t("header")} description={t("headerHint")} wide>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("headerEn")} htmlFor="rc-h">
              <Textarea id="rc-h" rows={2} value={r.header.en} onChange={(e) => update((x) => void (x.receipt.header.en = e.target.value))} />
            </Field>
            <Field label={t("headerFa")} htmlFor="rc-h-fa">
              <Textarea id="rc-h-fa" rows={2} dir="rtl" lang="fa" value={r.header.fa} onChange={(e) => update((x) => void (x.receipt.header.fa = e.target.value))} />
            </Field>
            <Field label={t("footerEn")} htmlFor="rc-f">
              <Textarea id="rc-f" rows={2} value={r.footer.en} onChange={(e) => update((x) => void (x.receipt.footer.en = e.target.value))} />
            </Field>
            <Field label={t("footerFa")} htmlFor="rc-f-fa">
              <Textarea id="rc-f-fa" rows={2} dir="rtl" lang="fa" value={r.footer.fa} onChange={(e) => update((x) => void (x.receipt.footer.fa = e.target.value))} />
            </Field>
          </div>
        </SettingsCard>
        <SettingsCard title={t("content")} description={t("contentHint")} wide>
          <div className="grid gap-3 sm:grid-cols-2">
            <SwitchRow id="rc-logo" label={t("logo")} checked={r.showLogo} onChange={(v) => set("showLogo", v)} className="rounded-lg border px-3 py-2.5" />
            <SwitchRow id="rc-tax" label={t("taxBreakdown")} checked={r.showTaxBreakdown} onChange={(v) => set("showTaxBreakdown", v)} className="rounded-lg border px-3 py-2.5" />
            <SwitchRow id="rc-qr" label={t("qr")} checked={r.showQr} onChange={(v) => set("showQr", v)} className="rounded-lg border px-3 py-2.5" />
            <SwitchRow id="rc-bi" label={t("bilingual")} checked={r.bilingual} onChange={(v) => set("bilingual", v)} className="rounded-lg border px-3 py-2.5" />
          </div>
          <Field label={`${t("fontScale")} · ${fmt.percent(r.fontScale)}`}>
            <Slider value={[r.fontScale]} min={0.85} max={1.3} step={0.05} onValueChange={([v]) => set("fontScale", v)} className="max-w-xs" aria-label={t("fontScale")} />
          </Field>
        </SettingsCard>
        <SettingsCard title={t("kot")} description={t("kotHint")} wide>
          <div className="grid gap-3 sm:grid-cols-2">
            <SwitchRow id="rc-course" label={t("groupByCourse")} checked={r.kotGroupByCourse} onChange={(v) => set("kotGroupByCourse", v)} className="rounded-lg border px-3 py-2.5" />
            <SwitchRow id="rc-inv" label={t("invertAllergies")} checked={r.kotInvertAllergies} onChange={(v) => set("kotInvertAllergies", v)} className="rounded-lg border px-3 py-2.5" />
          </div>
          <Field label={`${t("kotFont")} · ${fmt.percent(r.kotFontScale)}`}>
            <Slider value={[r.kotFontScale]} min={0.85} max={1.5} step={0.05} onValueChange={([v]) => set("kotFontScale", v)} className="max-w-xs" aria-label={t("kotFont")} />
          </Field>
        </SettingsCard>
      </div>
      <aside className="py-7 xl:sticky xl:top-20 xl:self-start">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold rtl:font-bold">{t("preview")}</h2>
            <p className="text-sm text-muted-foreground">{t("previewHint")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setPrinting(true)} disabled={!sample}>
            <Printer />
            {t("testPrint")}
          </Button>
        </div>
        <Segmented
          label={t("preview")}
          size="sm"
          value={view}
          onChange={setView}
          options={[
            { value: "receipt", label: t("receipt") },
            { value: "kitchen", label: t("kitchen") },
          ]}
        />
        <div className="mt-3 max-h-[calc(100dvh-14rem)] overflow-auto rounded-2xl bg-[repeating-linear-gradient(135deg,var(--muted)_0_8px,transparent_8px_16px)] p-5">
          <div className="mx-auto bg-white text-[#1F1A16] shadow-xl transition-[width] duration-300" style={{ width: paper, colorScheme: "light" }}>
            {doc}
          </div>
        </div>
      </aside>
      {doc ? (
        <PrintPreview open={printing} onOpenChange={setPrinting} title={view === "receipt" ? t("receipt") : t("kitchen")} paper={paper}>
          {doc}
        </PrintPreview>
      ) : null}
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </div>
  );
}
