"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/mock/types";
import { menuApi } from "../api";
import { MoneyInput } from "@/components/domain/money-input";
import { useRun } from "../use-run";

/** The price, editable in place: click, type, Enter (Esc cancels). Saved with an Undo toast. */
export function InlinePrice({ item, disabled, className }: { item: MenuItem; disabled?: boolean; className?: string }) {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<number | undefined>(item.price.amount);

  const commit = () => {
    setEditing(false);
    const before = item.price.amount;
    if (draft === undefined || draft === before) return;
    void run(menuApi.setPrices({ [item.id]: draft }), t("priceSaved", { name: l.t(item.name), price: fmt.money(draft) }), () => void menuApi.setPrices({ [item.id]: before }));
  };

  if (editing)
    return (
      <MoneyInput
        autoFocus
        size="sm"
        value={draft}
        onChange={setDraft}
        aria-label={t("editPrice", { name: l.t(item.name) })}
        className={cn("h-7 w-28 px-2", className)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(item.price.amount);
            setEditing(false);
          }
        }}
      />
    );
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        setDraft(item.price.amount);
        setEditing(true);
      }}
      aria-label={t("editPrice", { name: l.t(item.name) })}
      className={cn("group/price -mx-1 inline-flex h-7 items-center gap-1 rounded-md px-1 font-semibold tabular-nums transition-colors enabled:hover:bg-muted disabled:cursor-default", className)}
    >
      {fmt.money(item.price.amount)}
      {!disabled ? <Pencil className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover/price:opacity-100 group-focus-visible/price:opacity-100" /> : null}
    </button>
  );
}
