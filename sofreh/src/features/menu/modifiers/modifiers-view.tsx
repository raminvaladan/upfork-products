"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Check, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCan } from "@/components/domain/can";
import { DataTable } from "@/components/data-table/data-table";
import { SearchInput } from "@/components/data-table/toolbar";
import { EmptyState, NoResults } from "@/components/domain/empty-state";
import { StatusChip } from "@/components/domain/status-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { matchScore } from "@/lib/search";
import type { ModifierGroup } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { parseAsString, useQueryState } from "nuqs";
import { menuApi } from "../api";
import { HeaderSkeleton, MenuPage } from "../components/page-shell";
import { useGroupUsage } from "../selectors";
import { useRun } from "../use-run";
import { ModifierSheet } from "./modifier-sheet";

export function ModifiersView() {
  return (
    <MenuPage
      resource="menu"
      skeleton={
        <>
          <HeaderSkeleton actions={1} />
          <Skeleton className="h-[28rem] rounded-lg" />
        </>
      }
    >
      <ModifiersBody />
    </MenuPage>
  );
}

function ModifiersBody() {
  const t = useTranslations("menu.modifiers");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const { can } = useCan();
  const canEdit = can("menu", "edit");
  const groups = useDb((d) => d.modifierGroups);
  const currency = useDb((d) => d.settings.currency);
  const usage = useGroupUsage();
  const [q, setQ] = useQueryState("q", parseAsString.withDefault("").withOptions({ history: "replace" }));
  const [editing, setEditing] = useState<{ group: ModifierGroup; isNew: boolean } | null>(null);
  const rows = useMemo(
    () =>
      Object.values(groups)
        .filter((g) => !q || matchScore(`${g.name.en} ${g.name.fa} ${g.options.map((o) => `${o.name.en} ${o.name.fa}`).join(" ")}`, q))
        .sort((a, b) => (usage[b.id] ?? 0) - (usage[a.id] ?? 0) || a.name.en.localeCompare(b.name.en)),
    [groups, q, usage],
  );

  const create = () =>
    setEditing({
      isNew: true,
      group: { id: uid("mg"), name: { en: "", fa: "" }, selection: "single", required: false, min: 0, max: 1, active: true, options: [{ id: uid("opt"), name: { en: "", fa: "" }, priceDelta: { amount: 0, currency }, isDefault: true }] },
    });
  const save = (g: ModifierGroup) => run(menuApi.saveGroup(g), t(editing?.isNew ? "created" : "saved", { name: l.t(g.name) }));
  const remove = async (g: ModifierGroup) => {
    setEditing(null);
    let usedBy: string[] = [];
    await run(
      menuApi.deleteGroup(g.id).then((ids) => (usedBy = ids)),
      t("deleted", { name: l.t(g.name) }),
      () => void menuApi.restoreGroup(g, usedBy),
    );
  };

  const columns = useMemo<ColumnDef<ModifierGroup, unknown>[]>(
    () => [
      {
        id: "name",
        accessorFn: (g) => l.t(g.name),
        header: t("col.name"),
        meta: { label: t("col.name"), sticky: true },
        cell: ({ row: { original: g } }) => (
          <div className="py-1">
            <p className="font-medium">{l.t(g.name)}</p>
            <p className="text-xs text-muted-foreground">{l.fa ? g.name.en : g.name.fa}</p>
          </div>
        ),
      },
      {
        id: "selection",
        accessorFn: (g) => g.selection,
        header: t("col.selection"),
        meta: { label: t("col.selection") },
        cell: ({ row: { original: g } }) => (
          <StatusChip tone={g.selection === "single" ? "info" : "plum"} size="sm" dot>
            {t(`selection.${g.selection}`)}
          </StatusChip>
        ),
      },
      {
        id: "required",
        accessorFn: (g) => (g.required ? 1 : 0),
        header: t("col.required"),
        meta: { label: t("col.required"), align: "center" },
        cell: ({ row: { original: g } }) => (g.required ? <Check className="mx-auto size-4 text-success-ink" aria-label={t("required")} /> : <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label={t("optional")} />),
      },
      { id: "minmax", accessorFn: (g) => g.max, header: t("col.minMax"), meta: { label: t("col.minMax"), align: "center" }, cell: ({ row: { original: g } }) => <span className="tabular-nums">{`${fmt.integer(g.min)}–${fmt.integer(g.max)}`}</span> },
      {
        id: "options",
        accessorFn: (g) => g.options.length,
        header: t("col.options"),
        meta: { label: t("col.options"), className: "max-w-80" },
        cell: ({ row: { original: g } }) => (
          <div className="min-w-0">
            <span className="me-2 font-medium tabular-nums">{fmt.integer(g.options.length)}</span>
            <span className="line-clamp-1 text-xs text-muted-foreground">
              {g.options
                .slice(0, 4)
                .map((o) => `${l.t(o.name)}${o.priceDelta.amount ? ` ${fmt.money(o.priceDelta.amount, { sign: true })}` : ""}`)
                .join(l.fa ? "، " : ", ")}
              {g.options.length > 4 ? "…" : ""}
            </span>
          </div>
        ),
      },
      { id: "used", accessorFn: (g) => usage[g.id] ?? 0, header: t("col.usedBy"), meta: { label: t("col.usedBy"), align: "end" }, cell: ({ getValue }) => <span className="text-muted-foreground tabular-nums">{t("dishes", { count: getValue() as number, n: fmt.integer(getValue() as number) })}</span> },
      {
        id: "status",
        accessorFn: (g) => (g.active ? 1 : 0),
        header: t("col.status"),
        meta: { label: t("col.status") },
        cell: ({ row: { original: g } }) => (
          <span className="flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
            <Switch size="sm" checked={g.active} disabled={!canEdit} onCheckedChange={(v) => void run(menuApi.setGroupActive(g.id, v), t(v ? "activated" : "deactivated", { name: l.t(g.name) }))} aria-label={t("toggle", { name: l.t(g.name) })} />
            <StatusChip tone={g.active ? "success" : "neutral"} size="sm">
              {g.active ? t("status.active") : t("status.inactive")}
            </StatusChip>
          </span>
        ),
      },
    ],
    [t, l, fmt, usage, canEdit, run],
  );

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("menu", "create") ? (
            <Button data-page-new onClick={create}>
              <Plus />
              {t("new")}
            </Button>
          ) : null
        }
      />
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(g) => g.id}
        onRowClick={(g) => setEditing({ group: g, isNew: false })}
        pageSizes={null}
        storageKey="menu-modifiers"
        toolbar={() => (
          <div className="flex items-center justify-between gap-3">
            <SearchInput value={q} onChange={(v) => void setQ(v)} placeholder={t("search")} />
            <span className="text-sm text-muted-foreground tabular-nums">{t("count", { count: rows.length, n: fmt.integer(rows.length) })}</span>
          </div>
        )}
        empty={Object.keys(groups).length ? <NoResults onClear={() => void setQ("")} /> : <EmptyState illustration="empty-tray" title={t("empty.title")} description={t("empty.body")} />}
      />
      <ModifierSheet group={editing?.group ?? null} isNew={!!editing?.isNew} onClose={() => setEditing(null)} onSave={save} onDelete={(g) => void remove(g)} />
    </div>
  );
}
