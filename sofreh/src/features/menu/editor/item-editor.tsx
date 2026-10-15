"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { FormProvider, useForm, type FieldErrors } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/domain/empty-state";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import type { MenuItem } from "@/mock/types";
import { iso } from "@/lib/time";
import { getDb, simNow } from "@/store/db";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { menuApi } from "../api";
import { MenuPage } from "../components/page-shell";
import { useRun } from "../use-run";
import { EditorHeader } from "./editor-header";
import { blankItem, fromForm, itemSchema, toForm, type ItemForm } from "./schema";
import { TabAvailability } from "./tab-availability";
import { TabDetails } from "./tab-details";
import { TabMedia } from "./tab-media";
import { TabModifiers } from "./tab-modifiers";
import { TabPreview } from "./tab-preview";
import { TabPricing } from "./tab-pricing";
import { TabRecipe } from "./tab-recipe";
import { useUnsavedGuard } from "./use-unsaved-guard";

export const TABS = ["details", "pricing", "media", "modifiers", "recipe", "availability", "preview"] as const;
export type EditorTab = (typeof TABS)[number];

/** Which tab shows each field, so a failed save opens the tab with the first problem. */
const fieldTab: Record<string, EditorTab> = {
  name: "details",
  description: "details",
  sku: "details",
  categoryId: "details",
  stationId: "details",
  prepMinutes: "details",
  calories: "details",
  visibility: "details",
  price: "pricing",
  channelPrices: "pricing",
  manualCost: "pricing",
  recipe: "recipe",
  modifierOverrides: "modifiers",
  schedule: "availability",
  season: "availability",
};

function EditorSkeleton() {
  return (
    <div aria-hidden>
      <div className="mb-6 flex items-center gap-4 border-b pb-4">
        <Skeleton className="size-14 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="ms-auto h-9 w-40" />
      </div>
      <Skeleton className="mb-6 h-9 w-[32rem] max-w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-lg" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  );
}

export function ItemEditorView({ id }: { id: string }) {
  return (
    <MenuPage resource="menu" skeleton={<EditorSkeleton />}>
      <ExistingItem id={id} />
    </MenuPage>
  );
}

export function NewItemView() {
  return (
    <MenuPage resource="menu" action="create" skeleton={<EditorSkeleton />}>
      <NewItem />
    </MenuPage>
  );
}

function ExistingItem({ id }: { id: string }) {
  const t = useTranslations("menu.editor");
  const item = useDb((d) => d.items[id]);
  if (!item)
    return (
      <EmptyState
        illustration="empty-plate"
        size="lg"
        title={t("notFound.title")}
        description={t("notFound.body")}
        action={
          <Button asChild variant="outline">
            <Link href="/menu/items">
              <ArrowLeft className="rtl:-scale-x-100" />
              {t("back")}
            </Link>
          </Button>
        }
      />
    );
  return <ItemEditor item={item} isNew={false} />;
}

function NewItem() {
  const params = useSearchParams();
  const [item] = useState<MenuItem>(() => {
    const d = getDb();
    const cats = Object.values(d.categories).sort((a, b) => a.sortOrder - b.sortOrder);
    const cat = d.categories[params.get("category") ?? ""] ?? cats[0];
    const order = Math.max(-1, ...Object.values(d.items).filter((i) => i.categoryId === cat?.id).map((i) => i.sortOrder)) + 1;
    return blankItem(uid("it"), cat, d.settings.currency, iso(simNow()), order);
  });
  return <ItemEditor item={item} isNew />;
}

function ItemEditor({ item, isNew }: { item: MenuItem; isNew: boolean }) {
  const t = useTranslations("menu.editor");
  const tv = useTranslations("menu.validation");
  const l = useL();
  const run = useRun();
  const router = useRouter();
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("details").withOptions({ history: "replace" }));
  const form = useForm<ItemForm>({ resolver: zodResolver(itemSchema), defaultValues: toForm(item, getDb().ingredients), mode: "onTouched" });
  const { isDirty, isSubmitting, errors } = form.formState;
  const allowLeave = useUnsavedGuard(isDirty || (isNew && form.getValues("name.en") !== ""));
  usePageCrumb(isNew ? t("newTitle") : l.t(item.name));

  // Someone else changed this dish (another tab, an auto-86): show it, unless you are mid-edit.
  useEffect(() => {
    if (!isNew && !form.formState.isDirty) form.reset(toForm(item, getDb().ingredients));
  }, [item, isNew, form]);

  const errorTabs = new Set(Object.keys(errors).map((k) => fieldTab[k]).filter(Boolean));

  const onValid = async (v: ItemForm) => {
    const ingredients = getDb().ingredients;
    const next = fromForm(v, isNew ? item : (getDb().items[item.id] ?? item), ingredients);
    const ok = await run(menuApi.saveItem(next), t(isNew ? "created" : "saved", { name: l.t(next.name) }));
    if (!ok) return;
    form.reset(toForm(next, ingredients));
    if (isNew) {
      allowLeave();
      router.replace(`/menu/items/${next.id}`);
    }
  };
  const onInvalid = (errs: FieldErrors<ItemForm>) => {
    const first = Object.keys(errs).map((k) => fieldTab[k]).find(Boolean);
    if (first) void setTab(first);
    const msg = Object.values(errs).find((e) => e && typeof e === "object" && "message" in e && e.message)?.message;
    toast.error(t("fixErrors"), { description: typeof msg === "string" ? tv(msg) : undefined });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onValid, onInvalid)} noValidate>
        <EditorHeader item={item} isNew={isNew} dirty={isDirty} saving={isSubmitting} onDiscard={() => form.reset()} onLeave={allowLeave} />
        <Tabs value={tab} onValueChange={(v) => void setTab(v as EditorTab)} className="gap-6">
          <div className="no-scrollbar -mx-4 overflow-x-auto border-b px-4 md:-mx-6 md:px-6">
            <TabsList variant="line" className="h-10">
              {TABS.map((k) => (
                <TabsTrigger key={k} value={k} className="px-3">
                  {t(`tabs.${k}`)}
                  {errorTabs.has(k) ? <span className="size-1.5 rounded-full bg-destructive" aria-label={t("hasErrors")} /> : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value="details">
            <TabDetails />
          </TabsContent>
          <TabsContent value="pricing">
            <TabPricing item={item} />
          </TabsContent>
          <TabsContent value="media">
            <TabMedia item={item} isNew={isNew} />
          </TabsContent>
          <TabsContent value="modifiers">
            <TabModifiers item={item} />
          </TabsContent>
          <TabsContent value="recipe">
            <TabRecipe />
          </TabsContent>
          <TabsContent value="availability">
            <TabAvailability item={item} />
          </TabsContent>
          <TabsContent value="preview">
            <TabPreview item={item} />
          </TabsContent>
        </Tabs>
      </form>
    </FormProvider>
  );
}
