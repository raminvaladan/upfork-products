"use client";

import { useTranslations } from "next-intl";
import { AllergenIcon, DietIcon } from "@/components/icons/diet";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import type { Allergen, DietTag } from "@/mock/types";
import { useGuest } from "./guest-state";

const ALLERGENS: Allergen[] = ["gluten", "milk", "eggs", "nuts", "peanuts", "sesame", "soy", "fish", "crustaceans", "molluscs", "celery", "mustard", "sulphites", "lupin"];
const DIETS: DietTag[] = ["vegetarian", "vegan", "halal", "gluten_free"];

/** "Hide dishes with…" and "Only show…": applied at once, kept on this phone. */
export function FilterSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("guest.filters");
  const ta = useTranslations("data.allergen");
  const td = useTranslations("data.diet");
  const hide = useGuest((s) => s.hide);
  const diet = useGuest((s) => s.diet);
  const set = useGuest((s) => s.setFilters);
  const chip = (on: boolean) => cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm transition-colors", on ? "border-transparent bg-[var(--guest)] text-white" : "bg-card");
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-h-[88dvh] max-w-md">
        <div className="no-scrollbar space-y-5 overflow-y-auto px-5 pt-3 pb-4">
          <div>
            <DrawerTitle className="font-display text-xl font-semibold rtl:font-bold">{t("title")}</DrawerTitle>
            <DrawerDescription>{t("subtitle")}</DrawerDescription>
          </div>
          <section>
            <p className="mb-2 text-sm font-semibold">{t("hide")}</p>
            <div className="flex flex-wrap gap-1.5">
              {ALLERGENS.map((a) => (
                <button key={a} type="button" aria-pressed={hide.includes(a)} onClick={() => set({ hide: hide.includes(a) ? hide.filter((x) => x !== a) : [...hide, a] })} className={chip(hide.includes(a))}>
                  <AllergenIcon allergen={a} className="size-4" />
                  {ta(a)}
                </button>
              ))}
            </div>
          </section>
          <section>
            <p className="mb-2 text-sm font-semibold">{t("only")}</p>
            <div className="flex flex-wrap gap-1.5">
              {DIETS.map((d) => (
                <button key={d} type="button" aria-pressed={diet.includes(d)} onClick={() => set({ diet: diet.includes(d) ? diet.filter((x) => x !== d) : [...diet, d] })} className={chip(diet.includes(d))}>
                  <DietIcon diet={d} className="size-4" />
                  {td(d)}
                </button>
              ))}
            </div>
          </section>
          <p className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">{t("note")}</p>
        </div>
        <div className="flex gap-2 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => set({ hide: [], diet: [] })} className="h-12 flex-1 rounded-2xl border font-semibold">
            {t("clear")}
          </button>
          <button type="button" onClick={onClose} className="h-12 flex-[2] rounded-2xl bg-[var(--guest)] font-semibold text-white">
            {t("apply")}
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
