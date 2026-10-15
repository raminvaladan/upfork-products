"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import type { ModifierGroup } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { Counter, Field } from "../components/field";
import { ItemThumb } from "../components/item-thumb";
import { ModifierSheetPreview } from "../components/modifier-sheet-preview";
import { ruleIssues } from "../lib/modifiers";
import { OptionRow } from "./option-row";

type Props = { group: ModifierGroup | null; isNew: boolean; onClose: () => void; onSave: (g: ModifierGroup) => Promise<boolean>; onDelete: (g: ModifierGroup) => void };

export function ModifierSheet(props: Props) {
  return (
    <Sheet open={!!props.group} onOpenChange={(o) => !o && props.onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-5xl">{props.group ? <Body key={props.group.id} {...props} group={props.group} /> : null}</SheetContent>
    </Sheet>
  );
}

function Body({ group, isNew, onClose, onSave, onDelete }: Props & { group: ModifierGroup }) {
  const t = useTranslations("menu.modifiers");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const l = useL();
  const [g, setG] = useState<ModifierGroup>(group);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const items = useDb((d) => d.items);
  const usedBy = Object.values(items).filter((i) => i.modifierGroupIds.includes(group.id));
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const set = (p: Partial<ModifierGroup>) => setG((x) => ({ ...x, ...p }));

  const setSelection = (selection: ModifierGroup["selection"]) => set(selection === "single" ? { selection, max: 1, min: g.required ? 1 : 0, options: g.options.map((o) => ({ ...o, allowQty: undefined })) } : { selection, max: Math.max(g.max, 2) });
  const setRequired = (required: boolean) => set({ required, min: required ? Math.max(1, g.min) : 0 });

  const issues = ruleIssues({ selection: g.selection, required: g.required, min: g.min, max: g.max, optionCount: g.options.length });
  const namesMissing = !g.name.en.trim() || !g.name.fa.trim();
  const optionNamesMissing = g.options.some((o) => !o.name.en.trim() || !o.name.fa.trim());
  const tooManyDefaults = g.selection === "single" && g.options.filter((o) => o.isDefault).length > 1;
  const valid = !issues.length && !namesMissing && !optionNamesMissing && !tooManyDefaults;
  const currency = useDb((d) => d.settings.currency);

  const save = async () => {
    setTried(true);
    if (!valid) return;
    setSaving(true);
    const ok = await onSave({ ...g, name: { en: g.name.en.trim(), fa: g.name.fa.trim() }, options: g.options.map((o) => ({ ...o, name: { en: o.name.en.trim(), fa: o.name.fa.trim() } })) });
    setSaving(false);
    if (ok) onClose();
  };

  const sample = usedBy[0];
  return (
    <>
      <SheetHeader className="border-b px-6 py-4">
        <SheetTitle className="text-lg">{isNew ? t("sheet.newTitle") : t("sheet.title", { name: l.t(group.name) })}</SheetTitle>
        <SheetDescription>{t("sheet.body")}</SheetDescription>
      </SheetHeader>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_22rem] lg:overflow-hidden">
        <div className="space-y-6 px-6 py-5 lg:overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("sheet.nameEn")} end={<Counter value={g.name.en} max={40} />} error={tried && !g.name.en.trim() ? "nameEnRequired" : undefined}>
              <Input dir="ltr" value={g.name.en} onChange={(e) => set({ name: { ...g.name, en: e.target.value } })} aria-invalid={tried && !g.name.en.trim()} />
            </Field>
            <Field label={t("sheet.nameFa")} end={<Counter value={g.name.fa} max={40} />} error={tried && !g.name.fa.trim() ? "nameFaRequired" : undefined}>
              <Input dir="rtl" lang="fa" value={g.name.fa} onChange={(e) => set({ name: { ...g.name, fa: e.target.value } })} aria-invalid={tried && !g.name.fa.trim()} />
            </Field>
          </div>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <Field label={t("sheet.selection")}>
              <Segmented label={t("sheet.selection")} value={g.selection} onChange={setSelection} options={[{ value: "single", label: t("selection.single") }, { value: "multi", label: t("selection.multi") }]} />
            </Field>
            <label className="flex h-9 items-center gap-2 text-sm font-medium">
              <Switch checked={g.required} onCheckedChange={setRequired} />
              {t("required")}
            </label>
            <Field label={t("min")}>
              <NumberStepper size="sm" value={g.min} min={g.required ? 1 : 0} max={Math.max(0, g.options.length)} onChange={(v) => set({ min: v })} label={t("min")} />
            </Field>
            <Field label={t("max")}>
              <NumberStepper size="sm" value={g.max} min={1} max={g.selection === "single" ? 1 : Math.max(1, g.options.length)} onChange={(v) => set({ max: v })} label={t("max")} />
            </Field>
          </div>
          {issues.length || (tried && (optionNamesMissing || tooManyDefaults)) ? (
            <ul className="space-y-1 rounded-lg bg-chip-danger px-4 py-3 text-sm text-chip-danger-foreground" role="alert">
              {issues.map((i) => (
                <li key={i} className="flex items-center gap-2">
                  <TriangleAlert className="size-4 shrink-0" />
                  {t(`issues.${i}`)}
                </li>
              ))}
              {tried && optionNamesMissing ? (
                <li className="flex items-center gap-2">
                  <TriangleAlert className="size-4 shrink-0" />
                  {t("issues.optionNames")}
                </li>
              ) : null}
              {tooManyDefaults ? (
                <li className="flex items-center gap-2">
                  <TriangleAlert className="size-4 shrink-0" />
                  {t("issues.oneDefault")}
                </li>
              ) : null}
            </ul>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t("sheet.options", { count: g.options.length, n: fmt.integer(g.options.length) })}</h3>
              <Button type="button" variant="outline" size="sm" onClick={() => set({ options: [...g.options, { id: uid("opt"), name: { en: "", fa: "" }, priceDelta: { amount: 0, currency } }] })}>
                <Plus />
                {t("sheet.addOption")}
              </Button>
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active, over }: DragEndEvent) => {
                if (!over || active.id === over.id) return;
                const ids = g.options.map((o) => o.id);
                set({ options: arrayMove(g.options, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))) });
              }}
            >
              <SortableContext items={g.options.map((o) => o.id)} strategy={verticalListSortingStrategy}>
                <ul className="space-y-2">
                  {g.options.map((o, i) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      multi={g.selection === "multi"}
                      invalid={tried}
                      onChange={(next) => set({ options: g.options.map((x, k) => (k === i ? next : g.selection === "single" && next.isDefault && x.isDefault ? { ...x, isDefault: undefined } : x)) })}
                      onRemove={() => set({ options: g.options.filter((_, k) => k !== i) })}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold">{t("sheet.usedBy", { count: usedBy.length, n: fmt.integer(usedBy.length) })}</h3>
            {usedBy.length ? (
              <div className="flex flex-wrap gap-1.5">
                {usedBy.map((i) => (
                  <span key={i.id} className="inline-flex items-center gap-1.5 rounded-full border bg-card py-0.5 ps-0.5 pe-2.5 text-xs">
                    <ItemThumb itemId={i.id} size={22} plate={false} />
                    {l.t(i.name)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("sheet.unused")}</p>
            )}
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
            <span>
              <span className="block text-sm font-medium">{t("sheet.active")}</span>
              <span className="text-xs text-muted-foreground">{t("sheet.activeHint")}</span>
            </span>
            <Switch checked={g.active} onCheckedChange={(v) => set({ active: v })} />
          </label>
        </div>
        <aside className="border-t bg-muted/40 px-5 py-5 lg:overflow-y-auto lg:border-s lg:border-t-0">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("sheet.preview")}</p>
          <ModifierSheetPreview groups={[g]} dish={sample ? { id: sample.id, name: sample.name, price: sample.price.amount } : undefined} />
          <p className="mt-3 text-xs text-muted-foreground">{sample ? t("sheet.previewWith", { name: l.t(sample.name) }) : t("sheet.previewAlone")}</p>
        </aside>
      </div>
      <SheetFooter className="flex-row items-center gap-2 border-t bg-card px-6 py-3">
        {!isNew ? (
          <Button type="button" variant="ghost" className="me-auto text-destructive-ink" onClick={() => onDelete(group)}>
            <Trash2 />
            {tc("delete")}
          </Button>
        ) : (
          <span className="me-auto" />
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          {tc("cancel")}
        </Button>
        <Button type="button" onClick={() => void save()} disabled={saving || (tried && !valid)}>
          {isNew ? tc("create") : tc("saveChanges")}
        </Button>
      </SheetFooter>
    </>
  );
}
