"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { BadgeIcon, FoodGlyph } from "@/components/icons/diet";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Allergen, Badge, DietTag } from "@/mock/types";
import { ALLERGENS, BADGES, DIETS } from "../items/items-filters";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
        on ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function BadgePicker({ value, onChange }: { value: Badge[]; onChange: (v: Badge[]) => void }) {
  const t = useTranslations("data.badge");
  return (
    <div className="flex flex-wrap gap-2">
      {BADGES.map((b) => (
        <Chip key={b} on={value.includes(b)} onClick={() => onChange(toggle(value, b))}>
          <BadgeIcon badge={b} className="size-3.5" />
          {t(b)}
        </Chip>
      ))}
    </div>
  );
}

export function DietPicker({ value, onChange }: { value: DietTag[]; onChange: (v: DietTag[]) => void }) {
  const t = useTranslations("data.diet");
  return (
    <div className="flex flex-wrap gap-2">
      {DIETS.map((d) => (
        <Chip key={d} on={value.includes(d)} onClick={() => onChange(toggle(value, d))}>
          {d !== "halal" ? <FoodGlyph name={d} className="size-3.5" /> : null}
          {t(d)}
        </Chip>
      ))}
    </div>
  );
}

/** 0–3 chillies, as a row of buttons. */
export function SpicePicker({ value, onChange }: { value: 0 | 1 | 2 | 3; onChange: (v: 0 | 1 | 2 | 3) => void }) {
  const t = useTranslations("data.spice");
  return (
    <div className="inline-flex rounded-lg border bg-muted/50 p-0.5" role="radiogroup" aria-label={t("0")}>
      {([0, 1, 2, 3] as const).map((lvl) => (
        <button
          key={lvl}
          type="button"
          role="radio"
          aria-checked={value === lvl}
          onClick={() => onChange(lvl)}
          title={t(String(lvl))}
          className={cn("flex h-8 items-center gap-1 rounded-md px-3 text-xs font-medium transition-colors", value === lvl ? "bg-card text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground hover:text-foreground")}
        >
          {lvl === 0 ? (
            t("0")
          ) : (
            <span className="flex text-destructive-ink">
              {Array.from({ length: lvl }, (_, i) => (
                <svg key={i} viewBox="0 0 24 24" className="-ms-1 size-3.5 first:ms-0" fill="currentColor" aria-hidden>
                  <path d="M16 3c-1 0-1.5 1-1.5 2 0 .6.2 1 .5 1.4C12 7 9 10 7 14c-1.6 3.2-3 4.6-4 5 3 1.5 9 .5 12.5-3.5 2.5-3 3-6.5 2.5-8.5.4-.4.7-1 .5-1.8-.2-1-1.2-1.7-2.5-2.2Z" />
                </svg>
              ))}
            </span>
          )}
          <span className="sr-only">{t(String(lvl))}</span>
        </button>
      ))}
    </div>
  );
}

/** The EU-14 allergens as tiles; a ticked tile reads "contains". */
export function AllergenGrid({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTranslations("data.allergen");
  const tm = useTranslations("menu.editor.details.allergens");
  const l = useL();
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {ALLERGENS.map((a: Allergen) => {
          const on = value.includes(a);
          return (
            <button
              key={a}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(toggle(value, a))}
              className={cn(
                "relative flex flex-col items-center gap-1.5 rounded-lg border px-2 pt-3 pb-2.5 text-center text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
                on ? "border-destructive/40 bg-chip-danger text-chip-danger-foreground" : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {on ? <Check className="absolute end-1.5 top-1.5 size-3" strokeWidth={3} /> : null}
              <FoodGlyph name={a} className="size-5" />
              <span className="leading-tight">{t(a)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{value.length ? tm("contains", { list: value.map((a) => t(a)).join(l.fa ? "، " : ", ") }) : tm("none")}</p>
    </div>
  );
}
