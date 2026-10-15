"use client";

/** Zoom buttons with the live zoom level, and the status legend (with live counts) for the map. */
import { Maximize, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { TableShape } from "@/components/domain/table-shape";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { TableStatus } from "@/mock/types";
import { useDb } from "@/store/hooks";
import type { PanZoom } from "./use-pan-zoom";

export function ZoomControls({ pz, className }: { pz: PanZoom; className?: string }) {
  const t = useTranslations("floor.map");
  const fmt = useFormat();
  const [k, setK] = useState(pz.view.current.k);
  useEffect(() => pz.subscribe((v) => setK(v.k)), [pz]);
  const btn = (label: string, icon: ReactNode, onClick: () => void, kbd: string) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} onClick={onClick} className="rounded-none first:rounded-t-md last:rounded-b-md">
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left">
        {label} <span className="opacity-70">{kbd}</span>
      </TooltipContent>
    </Tooltip>
  );
  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)} data-nopan>
      <div className="flex flex-col overflow-hidden rounded-md border bg-card/95 shadow-sm backdrop-blur">
        {btn(t("zoomIn"), <Plus />, () => pz.zoomBy(1.25), "+")}
        <div className="h-px bg-border" />
        {btn(t("zoomOut"), <Minus />, () => pz.zoomBy(0.8), "−")}
        <div className="h-px bg-border" />
        {btn(t("fit"), <Maximize />, () => pz.fit(undefined, true), "0")}
      </div>
      <span className="rounded-full bg-card/90 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums shadow-xs" aria-live="off">
        {fmt.percent(k)}
      </span>
    </div>
  );
}

const LEGEND: TableStatus[] = ["available", "seated", "served", "bill_requested", "reserved", "cleaning", "out_of_service"];
/** Statuses folded into a legend entry. */
const GROUP: Partial<Record<TableStatus, TableStatus>> = { ordered: "seated", dessert: "served" };

function Swatch({ status }: { status: TableStatus }) {
  return (
    <svg width="16" height="16" viewBox="-3 -3 22 22" aria-hidden className="shrink-0">
      <TableShape shape="square" w={16} h={16} seats={0} status={status} idSuffix="-legend" />
    </svg>
  );
}

export function Legend({ inline, className }: { inline?: boolean; className?: string }) {
  const t = useTranslations("floor");
  const ts = useTranslations("data.tableStatus");
  const fmt = useFormat();
  const tables = useDb((d) => d.tables);
  const counts = useMemo(() => {
    const c: Partial<Record<TableStatus, number>> = {};
    for (const tb of Object.values(tables)) {
      if (tb.mergedInto) continue;
      const k = GROUP[tb.status] ?? tb.status;
      c[k] = (c[k] ?? 0) + 1;
    }
    return c;
  }, [tables]);
  const items = LEGEND.map((s) => (
    <li key={s} className="flex items-center gap-1.5 whitespace-nowrap">
      <Swatch status={s} />
      <span className="text-muted-foreground">{ts(s)}</span>
      <span className="font-semibold tabular-nums">{fmt.integer(counts[s] ?? 0)}</span>
    </li>
  ));
  if (inline) return <ul className={cn("flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs", className)} aria-label={t("legend.title")}>{items}</ul>;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={className}>
          <span className="flex -space-x-1 rtl:space-x-reverse">
            <Swatch status="available" />
            <Swatch status="seated" />
            <Swatch status="bill_requested" />
          </span>
          {t("legend.title")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-3">
        <p className="mb-2 text-xs font-semibold">{t("legend.title")}</p>
        <ul className="grid gap-2 text-xs [&>li]:justify-between">{items}</ul>
        <p className="mt-3 border-t pt-2 text-[11px] leading-snug text-muted-foreground">{t("legend.hint")}</p>
      </PopoverContent>
    </Popover>
  );
}
