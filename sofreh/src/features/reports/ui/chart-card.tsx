"use client";

import { ChartColumnBig, Table2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useId, type ReactNode } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";

const VIEWS = ["chart", "table"] as const;

/**
 * A report chart with its text alternative: a description screen readers get with the chart, and a
 * "View as table" toggle (kept in the URL as ?<id>=table) that swaps the chart for the same numbers.
 */
export function ChartCard({
  id,
  title,
  description,
  summary,
  chart,
  table,
  actions,
  height = 280,
  className,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** One or two sentences that say what the chart shows, with its headline numbers. */
  summary: string;
  chart: ReactNode;
  table: ReactNode;
  actions?: ReactNode;
  height?: number;
  className?: string;
}) {
  const t = useTranslations("reports.chart");
  const [view, setView] = useQueryState(id, parseAsStringLiteral(VIEWS).withDefault("chart"));
  const descId = useId();
  return (
    <SectionCard
      title={title}
      description={description}
      className={cn("break-inside-avoid", className)}
      actions={
        <div className="flex items-center gap-2" data-print-hide>
          {actions}
          <Segmented
            size="sm"
            label={t("viewAs")}
            value={view}
            onChange={(v) => void setView(v === "chart" ? null : v)}
            options={[
              { value: "chart", label: <ChartColumnBig className="size-3.5" aria-label={t("chart")} /> },
              { value: "table", label: <Table2 className="size-3.5" aria-label={t("table")} /> },
            ]}
          />
        </div>
      }
    >
      <p id={descId} className="sr-only">
        {summary}
      </p>
      {view === "chart" ? (
        <figure role="img" aria-labelledby={descId} className="relative w-full" style={{ height }}>
          {chart}
        </figure>
      ) : (
        table
      )}
    </SectionCard>
  );
}
