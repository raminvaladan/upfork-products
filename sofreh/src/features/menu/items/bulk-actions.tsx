"use client";

import { ArrowRightLeft, Ban, CircleCheck, CircleOff, ListPlus, Percent, Power, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useFormat, useL } from "@/hooks/use-format";
import type { MenuItem } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb } from "@/store/hooks";
import { menuApi } from "../api";
import { useSortedCategories } from "../selectors";
import { useRun } from "../use-run";
import { PriceAdjustDialog } from "./price-adjust-dialog";

/** The bulk actions for selected dishes: status and 86, move, reprice, attach options, delete — each with Undo. */
export function BulkActions({ ids, clear }: { ids: string[]; clear: () => void }) {
  const t = useTranslations("menu.bulk");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const categories = useSortedCategories();
  const groups = useDb((d) => d.modifierGroups);
  const [pricing, setPricing] = useState(false);
  const n = fmt.integer(ids.length);
  const snapshot = () => ids.map((id) => getDb().items[id]).filter(Boolean) as MenuItem[];

  const setActive = (active: boolean) => {
    const before = snapshot();
    void run(menuApi.setActive(ids, active), t(active ? "activated" : "deactivated", { count: ids.length, n }), () => void menuApi.restoreItems(before));
  };
  const set86 = (on: boolean) => {
    const before = snapshot();
    void run(menuApi.set86(ids, on), t(on ? "eightySixed" : "backOnSale", { count: ids.length, n }), () => void menuApi.restoreItems(before));
  };
  const move = (categoryId: string) => {
    const before = snapshot();
    void run(menuApi.move(ids, categoryId), t("moved", { count: ids.length, n, category: l.t(categories.find((c) => c.id === categoryId)?.name) }), () => void menuApi.restoreItems(before));
  };
  const attach = (groupId: string) => {
    const before = snapshot();
    void run(menuApi.attachGroup(ids, groupId), t("attached", { count: ids.length, n, group: l.t(groups[groupId]?.name) }), () => void menuApi.restoreItems(before));
  };
  const remove = async () => {
    const before = snapshot();
    const ok = await run(menuApi.deleteItems(ids), t("deleted", { count: ids.length, n }), () => void menuApi.restoreItems(before));
    if (ok) clear();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <Power />
            {t("status")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="top">
          <DropdownMenuItem onSelect={() => setActive(true)}>
            <CircleCheck />
            {t("activate")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setActive(false)}>
            <CircleOff />
            {t("deactivate")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => set86(true)}>
            <Ban />
            {t("eightySix")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => set86(false)}>
            <CircleCheck />
            {t("unEightySix")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <ArrowRightLeft />
            {t("move")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="top">
          <DropdownMenuLabel className="text-xs text-muted-foreground">{t("moveTo")}</DropdownMenuLabel>
          {categories.map((c) => (
            <DropdownMenuItem key={c.id} onSelect={() => move(c.id)}>
              <Icon name={c.icon} />
              {l.t(c.name)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="sm" onClick={() => setPricing(true)}>
        <Percent />
        {t("price")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <ListPlus />
            {t("options")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" side="top" className="max-h-80 overflow-y-auto">
          <DropdownMenuLabel className="text-xs text-muted-foreground">{t("attachGroup")}</DropdownMenuLabel>
          {Object.values(groups)
            .sort((a, b) => l.t(a.name).localeCompare(l.t(b.name)))
            .map((g) => (
              <DropdownMenuItem key={g.id} onSelect={() => attach(g.id)}>
                <span className="flex-1">{l.t(g.name)}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{t("optionCount", { count: g.options.length, n: fmt.integer(g.options.length) })}</span>
              </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="sm" onClick={() => void remove()} className="hover:!bg-destructive/80">
        <Trash2 />
        {t("delete")}
      </Button>
      <PriceAdjustDialog open={pricing} onOpenChange={setPricing} ids={ids} />
    </>
  );
}

/** The floating bar for the grid view (the table brings its own). */
export function FloatingBulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  const t = useTranslations("common");
  return (
    <AnimatePresence>
      {count > 0 ? (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border bg-foreground px-3 py-2 text-background shadow-lg"
          role="toolbar"
        >
          <span className="ps-1 text-sm font-medium whitespace-nowrap tabular-nums">{t("table.selected", { count })}</span>
          <span className="h-5 w-px bg-background/20" />
          <div className="flex flex-wrap items-center gap-1.5 [&_button]:text-background [&_button:hover]:bg-background/10">
            {children}
            <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label={t("actions.clear")}>
              <X />
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
