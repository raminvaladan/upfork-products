"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { MenuItem, ModifierGroup } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Panel } from "../components/field";
import { ModifierSheetPreview, type PreviewGroup } from "../components/modifier-sheet-preview";
import { ruleFor, type RuleOverride } from "../lib/modifiers";
import type { ItemForm } from "./schema";

export function TabModifiers({ item }: { item: MenuItem }) {
  const t = useTranslations("menu.editor.modifiers");
  const l = useL();
  const { control, setValue } = useFormContext<ItemForm>();
  const [ids, overrides, name, price, image] = useWatch({ control, name: ["modifierGroupIds", "modifierOverrides", "name", "price", "images.0"] });
  const groups = useDb((d) => d.modifierGroups);
  const [open, setOpen] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const setIds = (next: string[]) => setValue("modifierGroupIds", next, { shouldDirty: true });
  const setOverride = (gid: string, o: RuleOverride | null) => {
    const next = { ...overrides };
    if (o && Object.keys(o).length) next[gid] = o;
    else delete next[gid];
    setValue("modifierOverrides", next, { shouldDirty: true, shouldValidate: true });
  };

  const attached = ids.map((id) => groups[id]).filter(Boolean) as ModifierGroup[];
  const available = Object.values(groups).filter((g) => !ids.includes(g.id));
  const preview = useMemo<PreviewGroup[]>(() => attached.filter((g) => g.active).map((g) => ({ ...g, override: overrides[g.id] })), [attached, overrides]);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <Panel
        title={t("title")}
        description={t("body")}
        actions={
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                <Plus />
                {t("attach")}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <Command filter={(value, search) => (value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
                <CommandInput placeholder={t("search")} />
                <CommandList>
                  <CommandEmpty>{t("noMatch")}</CommandEmpty>
                  <CommandGroup>
                    {available.map((g) => (
                      <CommandItem
                        key={g.id}
                        value={`${g.name.en} ${g.name.fa} ${g.options.map((o) => `${o.name.en} ${o.name.fa}`).join(" ")}`}
                        onSelect={() => {
                          setIds([...ids, g.id]);
                          setOpen(false);
                        }}
                        className="flex-col items-start gap-0.5"
                      >
                        <span className="font-medium">{l.t(g.name)}</span>
                        <span className="line-clamp-1 text-xs text-muted-foreground">{g.options.map((o) => l.t(o.name)).join(l.fa ? "، " : ", ")}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        }
      >
        {attached.length ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }: DragEndEvent) => {
              if (over && active.id !== over.id) setIds(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
            }}
          >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <ul className="space-y-2.5">
                {attached.map((g) => (
                  <GroupRow key={g.id} group={g} override={overrides[g.id]} onOverride={(o) => setOverride(g.id, o)} onRemove={() => (setIds(ids.filter((x) => x !== g.id)), setOverride(g.id, null))} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        ) : (
          <div className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("none")}</div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          {t("manage")}{" "}
          <Link href="/menu/modifiers" className="font-medium text-primary-ink hover:underline">
            {t("manageLink")}
          </Link>
        </p>
      </Panel>
      <div className="xl:sticky xl:top-40 xl:self-start">
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("preview")}</p>
        <ModifierSheetPreview groups={preview} dish={{ id: item.id, name, price: price ?? 0, image }} className="max-h-[70vh]" />
      </div>
    </div>
  );
}

function GroupRow({ group, override, onOverride, onRemove }: { group: ModifierGroup; override?: RuleOverride; onOverride: (o: RuleOverride | null) => void; onRemove: () => void }) {
  const t = useTranslations("menu.editor.modifiers");
  const ts = useTranslations("menu.modifiers");
  const fmt = useFormat();
  const l = useL();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: group.id });
  const rule = ruleFor(group, override);
  const patch = (p: RuleOverride) => {
    const next: RuleOverride = { ...override, ...p };
    // Keep only what differs from the group's own rule.
    if (next.required === group.required) delete next.required;
    if (next.min === group.min) delete next.min;
    if (next.max === group.max) delete next.max;
    onOverride(next);
  };
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("rounded-lg border bg-card p-3 shadow-xs", isDragging && "z-10 shadow-lg", !group.active && "opacity-60")}>
      <div className="flex items-start gap-2">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t("reorder")} className="mt-0.5 grid size-7 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            {l.t(group.name)}
            <span className="rounded-full bg-chip-neutral px-2 py-px text-[11px] font-medium text-chip-neutral-foreground">{ts(`selection.${group.selection}`)}</span>
            {!group.active ? <span className="rounded-full bg-chip-warning px-2 py-px text-[11px] text-chip-warning-foreground">{ts("status.inactive")}</span> : null}
            {override ? <span className="rounded-full bg-chip-plum px-2 py-px text-[11px] text-chip-plum-foreground">{t("overridden")}</span> : null}
          </p>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{group.options.map((o) => l.t(o.name)).join(l.fa ? "، " : ", ")}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-xs font-medium">
              <Switch size="sm" checked={rule.required} onCheckedChange={(v) => patch({ required: v, min: v ? Math.max(1, rule.min) : 0 })} />
              {ts("required")}
            </label>
            {group.selection === "multi" ? (
              <>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {ts("min")}
                  <NumberStepper size="sm" value={rule.min} min={rule.required ? 1 : 0} max={rule.max} onChange={(v) => patch({ min: v })} label={ts("min")} />
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {ts("max")}
                  <NumberStepper size="sm" value={rule.max} min={Math.max(1, rule.min)} max={group.options.length} onChange={(v) => patch({ max: v })} label={ts("max")} />
                </span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">{ts("singleRule", { n: fmt.integer(1) })}</span>
            )}
            {override ? (
              <Button type="button" variant="ghost" size="xs" onClick={() => onOverride(null)}>
                <RotateCcw />
                {t("reset")}
              </Button>
            ) : null}
          </div>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={t("detach", { name: l.t(group.name) })}>
          <X />
        </Button>
      </div>
    </li>
  );
}
