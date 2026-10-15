"use client";

import { Clock3, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { DishBadges, DishCard } from "@/components/domain/dish-card";
import { DietMarks, SpiceLevel } from "@/components/icons/diet";
import { useFormat } from "@/hooks/use-format";
import type { MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { defaultSelection } from "../lib/modifiers";
import { EditorThumb } from "./editor-thumb";
import { fromForm, type ItemForm } from "./schema";

/** The dish as each surface will show it, from the unsaved form. */
export function TabPreview({ item }: { item: MenuItem }) {
  const t = useTranslations("menu.editor.preview");
  const { control } = useFormContext<ItemForm>();
  const values = useWatch({ control }) as ItemForm;
  const ingredients = useDb((d) => d.ingredients);
  const groups = useDb((d) => d.modifierGroups);
  const dietStyle = useDb((d) => d.settings.dietMarking);
  const preview = useMemo(() => fromForm(values, item, ingredients), [values, item, ingredients]);
  // The options a guest gets without choosing (each group's defaults).
  const defaults = useMemo(() => {
    const gs = preview.modifierGroupIds.map((id) => groups[id]).filter(Boolean);
    const sel = defaultSelection(gs);
    return gs.flatMap((g) => g.options.filter((o) => sel[g.id]?.[o.id]).map((o) => ({ name: o.name, delta: o.priceDelta.amount })));
  }, [preview.modifierGroupIds, groups]);

  return (
    <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
      <Frame title={t("pos")} hint={t("posHint")}>
        <div className="mx-auto w-[11.5rem]">
          <DishCard item={preview} dietStyle={dietStyle} lowStock={undefined} />
        </div>
      </Frame>
      <Frame title={t("guest")} hint={t("guestHint")}>
        <GuestCard item={preview} dietStyle={dietStyle} />
      </Frame>
      <Frame title={t("receipt")} hint={t("receiptHint")}>
        <ReceiptLine item={preview} defaults={defaults} />
      </Frame>
      <Frame title={t("kds")} hint={t("kdsHint")}>
        <KdsLine item={preview} defaults={defaults} />
      </Frame>
    </div>
  );
}

function Frame({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-lg border bg-muted/40 shadow-xs">
      <header className="border-b bg-card px-4 py-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </header>
      <div className="grid flex-1 place-items-center px-4 py-6">{children}</div>
    </section>
  );
}

function GuestCard({ item, dietStyle }: { item: MenuItem; dietStyle: "global" | "south_asia" }) {
  const t = useTranslations("menu.editor.preview");
  const fmt = useFormat();
  const lang = fmt.locale;
  const soldOut = item.availability.status !== "available";
  return (
    <article className="w-full max-w-xs overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="relative grid h-36 place-items-center" style={{ background: `radial-gradient(80% 90% at 50% 60%, var(--plate-${item.categoryId}) 0%, transparent 80%)` }}>
        <span className={soldOut ? "grayscale" : undefined}>
          <EditorThumb itemId={item.id} image={item.images[0]} categoryId={item.categoryId} size={128} plate={false} />
        </span>
        <DishBadges badges={item.badges} max={2} className="absolute start-3 top-3" />
      </div>
      <div className="space-y-1.5 px-4 pt-3 pb-4">
        <div className="flex items-start justify-between gap-3">
          <h4 className="font-display text-lg leading-snug font-semibold rtl:font-bold">{item.name[lang] || item.name.en || t("untitled")}</h4>
          <span className="mt-0.5 shrink-0 font-semibold tabular-nums">{fmt.money(item.channelPrices?.qr?.amount ?? item.price.amount)}</span>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.description[lang] || item.description.en || t("noDescription")}</p>
        <div className="flex items-center gap-2 pt-1">
          <DietMarks diet={item.diet} style={dietStyle} />
          <SpiceLevel level={item.spice} />
          <span className="ms-auto inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
            <Clock3 className="size-3" />
            {t("minutes", { n: fmt.integer(item.prepMinutes) })}
          </span>
        </div>
        {soldOut ? <p className="pt-1 text-xs font-semibold text-destructive-ink">{t("soldOut")}</p> : null}
      </div>
    </article>
  );
}

function ReceiptLine({ item, defaults }: { item: MenuItem; defaults: { name: { en: string; fa: string }; delta: number }[] }) {
  const t = useTranslations("menu.editor.preview");
  const fmt = useFormat();
  const bilingual = useDb((d) => d.settings.receipt.bilingual);
  const unit = item.price.amount + defaults.reduce((s, d) => s + d.delta, 0);
  const primary = item.name[fmt.locale] || item.name.en;
  const second = fmt.locale === "fa" ? item.name.en : item.name.fa;
  return (
    <div className="w-full max-w-[17rem] bg-[#FFFDF8] px-4 pt-4 pb-6 font-mono text-[12px] leading-relaxed text-[#1F1A16] shadow-sm [mask-image:linear-gradient(to_bottom,black_92%,transparent)]">
      <p className="mb-2 border-b border-dashed border-[#1F1A16]/30 pb-2 text-center text-[11px] tracking-widest uppercase">{t("receiptHead")}</p>
      <div className="flex justify-between gap-2">
        <span className="min-w-0">
          {fmt.integer(1)} × {primary || t("untitled")}
        </span>
        <span className="tabular-nums">{fmt.money(unit)}</span>
      </div>
      {bilingual && second ? <p className="ps-5 text-[11px] opacity-70">{second}</p> : null}
      {defaults.map((d, i) => (
        <div key={i} className="flex justify-between ps-5 text-[11px] opacity-80">
          <span>+ {d.name[fmt.locale] || d.name.en}</span>
          {d.delta ? <span className="tabular-nums">{fmt.money(d.delta)}</span> : null}
        </div>
      ))}
      <p className="mt-2 border-t border-dashed border-[#1F1A16]/30 pt-2 text-[10px] opacity-60">{t("taxClass", { cls: item.taxClassId })}</p>
    </div>
  );
}

function KdsLine({ item, defaults }: { item: MenuItem; defaults: { name: { en: string; fa: string }; delta: number }[] }) {
  const t = useTranslations("menu.editor.preview");
  const td = useTranslations("data");
  const fmt = useFormat();
  const station = useDb((d) => d.stations[item.stationId]);
  const name = item.name[fmt.locale] || item.name.en;
  return (
    <div className="w-full max-w-[17rem] rounded-xl border border-[#2A2A2F] bg-[#17171A] p-3 text-[#EDEDED] shadow-sm">
      <div className="mb-2 flex items-center justify-between text-[11px] text-[#9A9AA3]">
        <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold text-[#17171A]" style={{ background: station?.color ?? "#9A9AA3" }}>
          {station ? (fmt.locale === "fa" ? station.name.fa : station.code) : "—"}
        </span>
        <span>{td(`courseOne.${item.defaultCourse}`)}</span>
        <span className="tabular-nums">{t("minutes", { n: fmt.integer(item.prepMinutes) })}</span>
      </div>
      <p className="text-lg leading-tight font-bold">
        <span className="me-2 text-[#F5B54A] tabular-nums">{fmt.integer(1)}×</span>
        {name || t("untitled")}
      </p>
      {defaults.length ? (
        <ul className="mt-1.5 space-y-0.5 ps-7 text-sm text-[#C9C9CF]">
          {defaults.map((d, i) => (
            <li key={i}>– {d.name[fmt.locale] || d.name.en}</li>
          ))}
        </ul>
      ) : null}
      {item.allergens.length ? (
        <p className="mt-2 flex items-start gap-1.5 rounded-md bg-[#FF6B7F] px-2 py-1 text-[11px] font-bold text-[#17171A] uppercase">
          <TriangleAlert className="mt-px size-3.5 shrink-0" />
          {item.allergens.map((a) => td(`allergen.${a}`)).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
