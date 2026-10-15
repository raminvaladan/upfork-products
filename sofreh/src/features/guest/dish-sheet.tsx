"use client";

import { Clock, Flame, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AllergenIcon, DietMarks } from "@/components/icons/diet";
import { DishImage, DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Textarea } from "@/components/ui/textarea";
import { defaultSelection, firstInvalidGroup, groupsOf, priceFor, setOptionQty, toggleOption, toModifiers, unitWith, type Selection } from "@/features/pos/lib/lines";
import { ModifierGroupTiles } from "@/features/pos/sheet/modifier-group";
import { useFormat, useL } from "@/hooks/use-format";
import type { DiningTable } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useGuest } from "./guest-state";

export function DishSheet({ itemId, table, onClose }: { itemId: string | null; table: DiningTable; onClose: () => void }) {
  return (
    <Drawer open={!!itemId} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-h-[94dvh] max-w-md">{itemId ? <Body key={itemId} itemId={itemId} table={table} onClose={onClose} /> : null}</DrawerContent>
    </Drawer>
  );
}

function Body({ itemId, table, onClose }: { itemId: string; table: DiningTable; onClose: () => void }) {
  const t = useTranslations("guest.dish");
  const ta = useTranslations("data.allergen");
  const l = useL();
  const fmt = useFormat();
  const item = useDb((d) => d.items[itemId]);
  const groups = useDb((d) => d.modifierGroups);
  const dietMarking = useDb((d) => d.settings.dietMarking);
  const add = useGuest((s) => s.add);
  const [sel, setSel] = useState<Selection>(() => defaultSelection(item, groups));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [shake, setShake] = useState<string | null>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  if (!item) return null;
  const unit = unitWith(priceFor(item, "qr"), toModifiers(item, groups, sel));
  const invalid = firstInvalidGroup(item, groups, sel);

  const submit = () => {
    if (invalid) {
      setShake(invalid.id);
      refs.current[invalid.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => setShake(null), 450);
      return;
    }
    add(table.id, { itemId: item.id, sel, qty, note: note.trim() || undefined });
    toast.success(t("added", { count: qty, name: l.t(item.name) }));
    onClose();
  };

  return (
    <>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div className="relative mx-3 mt-2 aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
          {hasDishPhoto(item.id) ? <DishPhoto itemId={item.id} className="size-full object-cover" sizes="448px" eager /> : <div className="grid size-full place-items-center"><DishImage itemId={item.id} size={240} /></div>}
        </div>
        <div className="space-y-4 px-5 pt-4 pb-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <DrawerTitle className="font-display text-2xl leading-tight font-semibold rtl:font-bold">{l.t(item.name)}</DrawerTitle>
              <span className="pt-1 text-lg font-semibold text-[var(--guest)] tabular-nums">{fmt.money(priceFor(item, "qr"))}</span>
            </div>
            <DrawerDescription className="mt-1 text-[0.9375rem] text-muted-foreground">{l.t(item.description)}</DrawerDescription>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
              <DietMarks diet={item.diet} style={dietMarking} max={4} />
              {item.calories ? (
                <span className="inline-flex items-center gap-1">
                  <Flame className="size-3.5" />
                  {t("kcal", { count: fmt.integer(item.calories) })}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {t("prep", { count: fmt.integer(item.prepMinutes) })}
              </span>
            </p>
          </div>
          {item.allergens.length ? (
            <div className="rounded-2xl bg-chip-warning/50 p-3">
              <p className="mb-1.5 text-xs font-semibold">{t("allergens")}</p>
              <p className="flex flex-wrap gap-1.5">
                {item.allergens.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs">
                    <AllergenIcon allergen={a} className="size-3.5" />
                    {ta(a)}
                  </span>
                ))}
              </p>
            </div>
          ) : null}
          {groupsOf(item, groups).map((g) => (
            <ModifierGroupTiles
              key={g.id}
              ref={(el) => void (refs.current[g.id] = el)}
              group={g}
              sel={sel}
              shake={shake === g.id}
              invalid={shake === g.id}
              onToggle={(opt) => {
                const next = toggleOption(g, sel, opt);
                if (next) setSel(next);
              }}
              onQty={(opt, n) => setSel(setOptionQty(sel, g.id, opt, n))}
            />
          ))}
          <div>
            <label htmlFor="g-note" className="mb-1.5 block text-sm font-semibold">
              {t("note")}
            </label>
            <Textarea id="g-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("notePlaceholder")} />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center rounded-full border">
          <button type="button" className="grid size-11 place-items-center" onClick={() => setQty((x) => Math.max(1, x - 1))} aria-label={t("less")}>
            <Minus className="size-4" />
          </button>
          <span className="w-6 text-center font-semibold tabular-nums">{fmt.integer(qty)}</span>
          <button type="button" className="grid size-11 place-items-center" onClick={() => setQty((x) => Math.min(20, x + 1))} aria-label={t("more")}>
            <Plus className="size-4" />
          </button>
        </div>
        <button type="button" onClick={submit} className="flex h-12 flex-1 items-center justify-between rounded-full bg-[var(--guest)] px-5 font-semibold text-white shadow-lg transition-transform active:scale-[0.98]">
          <span>{t("add")}</span>
          <span className="tabular-nums">{fmt.money(unit * qty)}</span>
        </button>
      </div>
    </>
  );
}
