"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Course, MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import type { useModifierState } from "./use-modifier-state";

const COURSES: Course[] = ["starter", "main", "dessert", "drink"];
const NOTES = ["noOnion", "sauceOnSide", "wellDone"] as const;

/** Special instructions with quick-note chips, the allergy flag, the course and the seat. */
export function SheetExtras({ item, m, guests, customerId }: { item: MenuItem; m: ReturnType<typeof useModifierState>; guests: number; customerId?: string }) {
  const t = useTranslations("pos.modifiers");
  const td = useTranslations("data");
  const l = useL();
  const fmt = useFormat();
  const customer = useDb((d) => (customerId ? d.customers[customerId] : undefined));
  const clash = customer?.allergies.filter((a) => item.allergens.includes(a.allergen)) ?? [];
  const allergyText = (names: string) => `${t("allergyNote")}: ${names}`;

  const toggleNote = (text: string) => {
    const parts = m.note
      .split(/[,،]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    const next = parts.includes(text) ? parts.filter((p) => p !== text) : [...parts, text];
    m.setNote(next.join(l.fa ? "، " : ", "));
  };
  const hasNote = (text: string) => m.note.includes(text);

  return (
    <div className="space-y-6">
      {clash.length ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-chip-danger p-3 text-chip-danger-foreground">
          <TriangleAlert className="size-5 shrink-0" />
          <p className="min-w-0 flex-1 text-sm font-medium">
            {t("customerAllergy", { name: l.name(customer), allergens: clash.map((a) => td(`allergen.${a.allergen}`)).join(l.fa ? "، " : ", ") })}
          </p>
          {!m.allergy ? (
            <Button
              size="lg"
              variant="destructive"
              onClick={() => {
                m.setAllergy(true);
                const text = allergyText(clash.map((a) => td(`allergen.${a.allergen}`)).join(l.fa ? "، " : ", "));
                if (!m.note.includes(text)) m.setNote(m.note ? `${m.note}${l.fa ? "، " : ", "}${text}` : text);
              }}
            >
              {t("flagIt")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <section className="space-y-2">
        <h3 className="text-[0.9375rem] font-semibold">{t("instructions")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {NOTES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={hasNote(t(`notes.${n}`))}
              onClick={() => toggleNote(t(`notes.${n}`))}
              className={cn("h-11 rounded-full border px-4 text-sm font-medium transition-colors", hasNote(t(`notes.${n}`)) ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card hover:bg-muted")}
            >
              {t(`notes.${n}`)}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={m.allergy}
            onClick={() => m.setAllergy(!m.allergy)}
            className={cn("inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors", m.allergy ? "border-destructive bg-destructive text-destructive-foreground" : "border-destructive/40 bg-card text-destructive-ink hover:bg-chip-danger")}
          >
            <TriangleAlert className="size-4" />
            {t("notes.allergy")}
          </button>
        </div>
        <Textarea value={m.note} onChange={(e) => m.setNote(e.target.value)} placeholder={t("instructionsPlaceholder")} className="min-h-20 text-base md:text-sm" maxLength={140} aria-label={t("instructions")} />
        {m.allergy ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-destructive-ink">
            <TriangleAlert className="size-3.5" />
            {t("allergyFlag")}
          </p>
        ) : null}
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-2">
          <h3 className="text-[0.9375rem] font-semibold">{t("course")}</h3>
          <Segmented<Course> label={t("course")} size="lg" fill value={m.course} onChange={m.setCourse} options={COURSES.map((c) => ({ value: c, label: td(`courseOne.${c}`) }))} />
        </section>
        {guests > 0 ? (
          <section className="space-y-2">
            <h3 className="text-[0.9375rem] font-semibold">{t("seat")}</h3>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("seat")}>
              {[undefined, ...Array.from({ length: Math.min(guests, 12) }, (_, i) => i + 1)].map((s) => (
                <button
                  key={s ?? "shared"}
                  type="button"
                  role="radio"
                  aria-checked={m.seat === s}
                  onClick={() => m.setSeat(s)}
                  className={cn("h-11 min-w-11 rounded-lg border px-3 text-sm font-semibold tabular-nums transition-colors", m.seat === s ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}
                >
                  {s === undefined ? t("shared") : fmt.integer(s)}
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
