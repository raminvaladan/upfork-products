"use client";

/* eslint-disable @next/next/no-img-element -- uploaded photos are data URLs */
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, Crop as CropIcon, GripVertical, ImagePlus, Sparkles, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { DishImage } from "@/components/media/dish-image";
import { DishPlaceholder } from "@/components/media/dish-placeholder";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { CategoryKey, MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Panel } from "../components/field";
import { isUpload } from "../components/item-thumb";
import { dishPrompt, readFile, renderCrop } from "../lib/image";
import { CropDialog } from "./crop-dialog";
import type { ItemForm } from "./schema";

const MAX = 6;

export function TabMedia({ item, isNew }: { item: MenuItem; isNew: boolean }) {
  const t = useTranslations("menu.editor.media");
  const { control, setValue } = useFormContext<ItemForm>();
  const [images, categoryId, description] = useWatch({ control, name: ["images", "categoryId", "description"] });
  const category = useDb((d) => d.categories[categoryId]);
  const [cropping, setCropping] = useState<{ src: string; index: number | null } | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const set = (next: string[]) => setValue("images", next, { shouldDirty: true });
  const uploads = images.filter(isUpload).length;

  const add = async (files: FileList | File[]) => {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return void toast.error(t("notImage"));
    const room = MAX - uploads;
    if (room <= 0) return void toast.error(t("full", { max: MAX }));
    const [first, ...rest] = list.slice(0, room);
    // The first photo opens the cropper; any others are centre-cropped straight away.
    const extra = await Promise.all(rest.map(async (f) => renderCrop(await readFile(f), { zoom: 1, x: 0, y: 0 })));
    if (extra.length) set([...images, ...extra]);
    setCropping({ src: await readFile(first), index: null });
  };

  const onDragEnd = ({ active, over: target }: DragEndEvent) => {
    if (!target || active.id === target.id) return;
    set(arrayMove(images, images.indexOf(String(active.id)), images.indexOf(String(target.id))));
  };

  const prompt = dishPrompt(description.en || item.name.en || "the dish", category?.angle ?? 45);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <Panel title={t("gallery.title")} description={t("gallery.body", { max: MAX })}>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void add(e.dataTransfer.files);
          }}
          className={cn("mb-4 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors", over ? "border-primary-ink bg-accent" : "border-border bg-muted/40")}
        >
          <span className="grid size-11 place-items-center rounded-full bg-card shadow-xs">
            <ImagePlus className="size-5 text-primary-ink" />
          </span>
          <p className="text-sm font-medium">{t("drop.title")}</p>
          <p className="text-xs text-muted-foreground">{t("drop.body")}</p>
          <Button type="button" variant="outline" size="sm" className="mt-1" onClick={() => input.current?.click()} disabled={uploads >= MAX}>
            {t("drop.browse")}
          </Button>
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
        {images.length ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={images} strategy={rectSortingStrategy}>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.map((src, i) => (
                  <Tile
                    key={src}
                    src={src}
                    itemId={isNew ? null : item.id}
                    categoryKey={category?.key}
                    primary={i === 0}
                    onPrimary={() => set([src, ...images.filter((x) => x !== src)])}
                    onCrop={() => setCropping({ src, index: i })}
                    onRemove={() => set(images.filter((x) => x !== src))}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        ) : (
          <p className="text-sm text-muted-foreground">{t("gallery.empty")}</p>
        )}
      </Panel>

      <div className="space-y-5">
        <Panel title={t("placeholder.title")} description={t("placeholder.body")}>
          <div className="flex items-center justify-center gap-6 rounded-lg py-3" style={{ background: `radial-gradient(70% 90% at 50% 50%, var(--plate-${category?.key ?? "grill"}) 0%, transparent 75%)` }}>
            <DishPlaceholder category={(category?.key ?? "grill") as CategoryKey} size={132} />
          </div>
        </Panel>
        <Panel
          title={t("ai.title")}
          description={t("ai.body")}
          actions={
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0}>
                  <Button type="button" size="sm" disabled>
                    <Sparkles />
                    {t("ai.generate")}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-64">{t("ai.disabled")}</TooltipContent>
            </Tooltip>
          }
        >
          <p className="mb-2 rounded-md bg-chip-warning px-3 py-2 text-xs text-chip-warning-foreground">{t("ai.howTo")}</p>
          <div className="relative rounded-md border bg-muted/50">
            <pre dir="ltr" className="max-h-44 overflow-y-auto p-3 pe-10 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-muted-foreground">{prompt}</pre>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="absolute end-1.5 top-1.5"
              aria-label={t("ai.copy")}
              onClick={() => {
                void navigator.clipboard?.writeText(prompt);
                toast.success(t("ai.copied"));
              }}
            >
              <Copy />
            </Button>
          </div>
        </Panel>
      </div>

      <CropDialog
        src={cropping?.src ?? null}
        onCancel={() => setCropping(null)}
        onDone={(out) => {
          const at = cropping?.index;
          set(at === null || at === undefined ? [...images, out] : images.map((x, k) => (k === at ? out : x)));
          setCropping(null);
        }}
      />
    </div>
  );
}

function Tile({ src, itemId, categoryKey, primary, onPrimary, onCrop, onRemove }: { src: string; itemId: string | null; categoryKey?: CategoryKey; primary: boolean; onPrimary: () => void; onCrop: () => void; onRemove: () => void }) {
  const t = useTranslations("menu.editor.media");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: src });
  const upload = isUpload(src);
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("group/tile relative overflow-hidden rounded-xl border bg-card shadow-xs", primary && "ring-2 ring-primary", isDragging && "z-10 shadow-lg")}>
      <div className="relative grid aspect-square place-items-center" style={upload ? undefined : { background: `radial-gradient(closest-side, var(--plate-${categoryKey ?? "grill"}) 0%, transparent 100%)` }}>
        {upload ? <img src={src} alt="" className="size-full object-cover" draggable={false} /> : itemId ? <DishImage itemId={itemId} size={120} plate={false} /> : <DishPlaceholder category={categoryKey ?? "grill"} size={120} />}
        <span className={cn("absolute start-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-xs", primary ? "bg-primary text-primary-foreground" : "bg-card/90 text-muted-foreground backdrop-blur")}>
          {primary ? t("primary") : upload ? t("photo") : t("drawn")}
        </span>
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t("reorder")} className="absolute end-2 top-2 grid size-7 cursor-grab touch-none place-items-center rounded-md bg-card/90 text-muted-foreground shadow-xs backdrop-blur active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
      </div>
      <div className="flex items-center justify-between gap-1 border-t px-1.5 py-1">
        <Button type="button" variant="ghost" size="icon-xs" disabled={primary} onClick={onPrimary} aria-label={t("setPrimary")} title={t("setPrimary")}>
          <Star />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" disabled={!upload} onClick={onCrop} aria-label={t("recrop")} title={t("recrop")}>
          <CropIcon />
        </Button>
        <Button type="button" variant="ghost" size="icon-xs" onClick={onRemove} aria-label={t("remove")} title={t("remove")} className="text-destructive-ink">
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}
