"use client";

import { ArrowLeft, Copy, Loader2, MoreHorizontal, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useCan } from "@/components/domain/can";
import { Ltr } from "@/components/domain/money";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import type { MenuItem } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { uid } from "@/store/persist";
import { menuApi } from "../api";
import { useRun } from "../use-run";
import { EditorThumb } from "./editor-thumb";
import type { ItemForm } from "./schema";

/** Sticky under the top bar: the dish, its on-menu switch, and Save / Discard. */
export function EditorHeader({ item, isNew, dirty, saving, onDiscard, onLeave }: { item: MenuItem; isNew: boolean; dirty: boolean; saving: boolean; onDiscard: () => void; onLeave: () => void }) {
  const t = useTranslations("menu.editor");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const router = useRouter();
  const { can } = useCan();
  const now = useNow(60_000);
  const { control } = useFormContext<ItemForm>();
  const [name, image, categoryId, sku] = useWatch({ control, name: ["name", "images.0", "categoryId", "sku"] });
  const category = useDb((d) => d.categories[categoryId]);
  const title = l.t(name) || (isNew ? t("newTitle") : t("untitled"));

  const duplicate = async () => {
    const src = getDb().items[item.id];
    if (!src) return;
    const copy: MenuItem = { ...structuredClone(src), id: uid("it"), sku: `${src.sku}-2`, name: { en: `${src.name.en} (copy)`, fa: `${src.name.fa} (کپی)` }, active: false, priceHistory: [], sortOrder: src.sortOrder + 1 };
    const ok = await run(menuApi.saveItem(copy), t("duplicated", { name: l.t(src.name) }));
    if (ok) router.push(`/menu/items/${copy.id}`);
  };
  const remove = async () => {
    const before = getDb().items[item.id];
    if (!before) return;
    onLeave();
    const ok = await run(menuApi.deleteItems([item.id]), t("deleted", { name: l.t(before.name) }), () => void menuApi.restoreItems([before]));
    if (ok) router.push("/menu/items");
  };

  return (
    <div className="sticky top-16 z-30 -mx-4 -mt-6 mb-4 border-b bg-background/90 px-4 pt-4 pb-3 backdrop-blur-xl md:-mx-6 md:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button asChild variant="ghost" size="icon-sm" aria-label={t("back")} className="-ms-1.5">
          <Link href="/menu/items">
            <ArrowLeft className="rtl:-scale-x-100" />
          </Link>
        </Button>
        <EditorThumb itemId={item.id} image={image} categoryId={categoryId} size={52} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl leading-tight font-semibold sm:text-2xl rtl:font-bold">{title}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {category ? <span>{l.t(category.name)}</span> : null}
            {sku ? (
              <>
                <span aria-hidden>·</span>
                <Ltr mono>{sku}</Ltr>
              </>
            ) : null}
            {!isNew && now ? (
              <>
                <span aria-hidden>·</span>
                <span>{t("updated", { when: fmt.relative(item.updatedAt, now) })}</span>
              </>
            ) : null}
            {dirty ? <span className="rounded-full bg-chip-warning px-2 py-px font-medium text-chip-warning-foreground">{t("unsavedChip")}</span> : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <label className="me-1 flex items-center gap-2 text-sm font-medium">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                {field.value ? t("onMenu") : t("offMenu")}
              </label>
            )}
          />
          {!isNew ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon" aria-label={t("more")}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {can("menu", "create") ? (
                  <DropdownMenuItem onSelect={() => void duplicate()}>
                    <Copy />
                    {t("duplicate")}
                  </DropdownMenuItem>
                ) : null}
                {can("menu", "delete") ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => void remove()}>
                      <Trash2 />
                      {t("delete")}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <Button type="button" variant="outline" disabled={!dirty || saving} onClick={onDiscard}>
            {t("discard")}
          </Button>
          <Button type="submit" disabled={(!dirty && !isNew) || saving || !can("menu", "edit")}>
            {saving ? <Loader2 className="animate-spin" /> : null}
            {isNew ? t("create") : t("save")}
          </Button>
        </div>
      </div>
    </div>
  );
}
