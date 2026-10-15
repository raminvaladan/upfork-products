"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Link2, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { ModifierOption } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { DecimalInput } from "../components/decimal-input";
import { IngredientPicker } from "../components/ingredient-picker";
import { MoneyInput } from "@/components/domain/money-input";

/** One option: names, price change, default, quantity, an ingredient it uses (for stock), drag to reorder. */
export function OptionRow({
  option,
  multi,
  invalid,
  onChange,
  onRemove,
}: {
  option: ModifierOption;
  multi: boolean;
  invalid: boolean;
  onChange: (o: ModifierOption) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("menu.modifiers.sheet");
  const tu = useTranslations("common.units");
  const fmt = useFormat();
  const l = useL();
  const ingredients = useDb((d) => d.ingredients);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: option.id });
  const link = option.recipe?.[0];
  const ing = link ? ingredients[link.ingredientId] : undefined;

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("rounded-lg border bg-card p-2.5 shadow-xs", isDragging && "z-10 shadow-lg")}>
      <div className="flex items-start gap-2">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t("reorder")} className="mt-1 grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_1fr_8.5rem]">
          <Input dir="ltr" value={option.name.en} placeholder={t("optionEn")} aria-label={t("optionEn")} aria-invalid={invalid && !option.name.en.trim()} onChange={(e) => onChange({ ...option, name: { ...option.name, en: e.target.value } })} className="h-8" />
          <Input dir="rtl" lang="fa" value={option.name.fa} placeholder={t("optionFa")} aria-label={t("optionFa")} aria-invalid={invalid && !option.name.fa.trim()} onChange={(e) => onChange({ ...option, name: { ...option.name, fa: e.target.value } })} className="h-8" />
          <MoneyInput size="sm" allowNegative value={option.priceDelta.amount} onChange={(v) => onChange({ ...option, priceDelta: { ...option.priceDelta, amount: v ?? 0 } })} aria-label={t("delta")} />
        </div>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={t("removeOption")} className="text-muted-foreground">
          <Trash2 />
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 ps-9 text-xs">
        <label className="flex items-center gap-1.5">
          <Checkbox checked={!!option.isDefault} onCheckedChange={(v) => onChange({ ...option, isDefault: !!v || undefined })} />
          {t("default")}
        </label>
        {multi ? (
          <label className="flex items-center gap-1.5">
            <Checkbox checked={!!option.allowQty} onCheckedChange={(v) => onChange({ ...option, allowQty: !!v || undefined })} />
            {t("allowQty")}
          </label>
        ) : null}
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors", ing ? "bg-chip-info text-chip-info-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Link2 className="size-3" />
              {ing && link ? t("linked", { qty: fmt.number(link.qty), unit: tu(link.unit), name: l.t(ing.name) }) : t("linkRecipe")}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 space-y-3">
            <p className="text-sm font-medium">{t("linkTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("linkBody")}</p>
            <IngredientPicker value={link?.ingredientId} onChange={(x) => onChange({ ...option, recipe: [{ ingredientId: x.id, qty: link?.qty ?? (x.unit === "pc" ? 1 : 0.05), unit: x.unit }] })} />
            {link ? (
              <div className="flex items-center gap-2">
                <DecimalInput value={link.qty} onChange={(v) => onChange({ ...option, recipe: [{ ...link, qty: v ?? 0 }] })} suffix={tu(link.unit)} className="flex-1" aria-label={t("linkQty")} />
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange({ ...option, recipe: undefined })} aria-label={t("unlink")}>
                  <X />
                </Button>
              </div>
            ) : null}
          </PopoverContent>
        </Popover>
      </div>
    </li>
  );
}
