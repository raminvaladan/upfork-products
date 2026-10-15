"use client";

import { Armchair, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { usePosUi } from "../state";
import { useDraft } from "../use-pos";

/** A pill button of the top bar (≥ 48 px, touch first). */
export function TopChip({ icon, children, active, className, label, ...rest }: Omit<ComponentProps<"button">, "children"> & { icon: ReactNode; children: ReactNode; active?: boolean; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      className={cn(
        "inline-flex h-12 max-w-56 min-w-0 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-primary/35 disabled:opacity-50",
        active ? "border-primary-ink/35 bg-accent text-accent-foreground" : "bg-card",
        className,
      )}
    >
      {icon}
      <span className="min-w-0 truncate">{children}</span>
      <ChevronDown className="size-3.5 shrink-0 opacity-60" />
    </button>
  );
}

/** "T-04 · 4 guests" → the table picker. Only for dine-in tickets. */
export function TableChip({ className }: { className?: string }) {
  const t = useTranslations("pos");
  const fmt = useFormat();
  const draft = useDraft();
  const tables = useDb((d) => d.tables);
  const set = usePosUi((s) => s.set);
  if (draft.channel !== "dine_in") return null;
  const codes = draft.tableIds.map((id) => tables[id]?.code ?? id).join(" + ");
  return (
    <TopChip
      className={className}
      icon={<Armchair className="size-4 shrink-0 text-muted-foreground" />}
      active={!!codes}
      onClick={() => set({ panel: "tables" })}
    >
      {codes ? t("topbar.tableGuests", { table: fmt.digits(codes), guests: draft.guests }) : draft.orderId ? t("ticket.counter") : t("topbar.chooseTable")}
    </TopChip>
  );
}
