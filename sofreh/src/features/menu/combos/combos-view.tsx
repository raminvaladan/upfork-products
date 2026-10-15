"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import type { Combo } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { menuApi } from "../api";
import { CardGridSkeleton, HeaderSkeleton, MenuPage } from "../components/page-shell";
import { quoteCombo } from "../lib/combo";
import { useRun } from "../use-run";
import { ComboBuilder } from "./combo-builder";
import { ComboCard } from "./combo-card";

export function CombosView() {
  return (
    <MenuPage
      resource="menu"
      skeleton={
        <>
          <HeaderSkeleton actions={1} />
          <CardGridSkeleton count={4} className="grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]" height="h-80" />
        </>
      }
    >
      <CombosBody />
    </MenuPage>
  );
}

function CombosBody() {
  const t = useTranslations("menu.combos");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const { can } = useCan();
  const combos = useDb((d) => d.combos);
  const items = useDb((d) => d.items);
  const [editing, setEditing] = useState<{ combo: Combo; isNew: boolean } | null>(null);
  const list = useMemo(() => Object.values(combos).sort((a, b) => Number(b.active) - Number(a.active) || a.name.en.localeCompare(b.name.en)), [combos]);
  const avgSaving = useMemo(() => {
    const qs = list.filter((c) => c.active).map((c) => quoteCombo(c, items).savingsPct);
    return qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : 0;
  }, [list, items]);

  const create = () =>
    setEditing({
      isNew: true,
      combo: { id: uid("combo"), name: { en: "", fa: "" }, description: { en: "", fa: "" }, imageIds: [], slots: [], pricing: { type: "percent_off", value: 15 }, channels: ["dine_in", "takeaway", "delivery", "qr"], active: true },
    });
  const save = (c: Combo) => run(menuApi.saveCombo(c), t(editing?.isNew ? "created" : "saved", { name: l.t(c.name) }));
  const remove = async (c: Combo) => {
    setEditing(null);
    await run(menuApi.deleteCombo(c.id), t("deleted", { name: l.t(c.name) }), () => void menuApi.restore("combos", c));
  };

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={list.length ? t("descriptionStats", { active: fmt.integer(list.filter((c) => c.active).length), saving: fmt.percent(avgSaving) }) : t("description")}
        actions={
          can("menu", "create") ? (
            <Button data-page-new onClick={create}>
              <Plus />
              {t("new")}
            </Button>
          ) : null
        }
      />
      {list.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
          {list.map((c) => (
            <ComboCard key={c.id} combo={c} canEdit={can("menu", "edit")} onOpen={() => setEditing({ combo: c, isNew: false })} onToggle={(on) => void run(menuApi.setComboActive(c.id, on), t(on ? "resumed" : "pausedToast", { name: l.t(c.name) }))} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border bg-card">
          <EmptyState illustration="empty-tray" title={t("empty.title")} description={t("empty.body")} action={can("menu", "create") ? <Button onClick={create}>{t("new")}</Button> : undefined} />
        </div>
      )}
      <ComboBuilder combo={editing?.combo ?? null} isNew={!!editing?.isNew} onClose={() => setEditing(null)} onSave={save} onDelete={(c) => void remove(c)} />
    </div>
  );
}
