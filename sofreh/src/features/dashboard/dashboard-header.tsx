"use client";

import { ChevronDown, Download, FileSpreadsheet, LayoutGrid, Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { DateRangePicker } from "@/components/domain/date-range";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { useCompareLabel } from "@/features/analytics/use-compare-label";
import { downloadCsv } from "@/features/reports/ui/csv";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { currentStaff } from "@/store/selectors";
import { useDashboard } from "./dashboard-data";

export type DayPart = "morning" | "afternoon" | "evening" | "night";
/** The greeting follows the restaurant's clock, not the viewer's. */
export const dayPart = (hour: number): DayPart => (hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : hour >= 17 && hour < 22 ? "evening" : "night");

export function DashboardHeader({ customizing, onCustomize }: { customizing: boolean; onCustomize: () => void }) {
  const t = useTranslations("dashboard");
  const f = useFigures();
  const l = useL();
  const { rs, sum, cmpSum } = useDashboard();
  const vs = useCompareLabel(rs);
  const me = useDb((d) => currentStaff(d));
  const branch = useDb((d) => d.branches.riverside ?? Object.values(d.branches)[0]);
  const first = l.name(me).split(" ")[0];
  const part = dayPart(new Date(rs.now).getHours());

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      [t("export.metric"), t("export.value"), vs || t("export.comparison"), t("export.change")],
      ...(
        [
          ["net", sum.net, cmpSum?.net, true],
          ["orders", sum.orders, cmpSum?.orders, false],
          ["ticket", sum.avgTicket, cmpSum?.avgTicket, true],
          ["covers", sum.covers, cmpSum?.covers, false],
          ["kitchen", sum.avgPrep, cmpSum?.avgPrep, false],
        ] as const
      ).map(([k, v, c, money]) => [t(`kpi.${k}.label`), money ? f.csvMoney(v) : Math.round(v * 10) / 10, c === undefined ? "" : money ? f.csvMoney(c) : Math.round(c * 10) / 10, c ? (((v - c) / c) * 100).toFixed(1) : ""]),
    ];
    const name = `sofreh-dashboard-${new Date(rs.range.from).toISOString().slice(0, 10)}`;
    downloadCsv(name, rows);
    toast.success(t("card.exported", { name: `${name}.csv` }));
  };

  return (
    <PageHeader
      eyebrow={
        rs.now ? (
          <span className="tabular-nums">
            {f.fmt.date(rs.now, "full")} · {l.t(branch?.name)}
          </span>
        ) : (
          <Skeleton className="h-4 w-56" />
        )
      }
      title={me ? t(`greeting.${part}`, { name: first }) : <Skeleton className="h-9 w-64" />}
      actions={
        <div className="flex flex-wrap items-center gap-2" data-print-hide>
          <DateRangePicker value={rs.value} onChange={rs.set} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download />
                <span className="hidden sm:inline">{t("export.label")}</span>
                <ChevronDown className="opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={exportCsv}>
                <FileSpreadsheet />
                {t("export.csv")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 50)}>
                <Printer />
                {t("export.print")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant={customizing ? "default" : "outline"} size="sm" onClick={onCustomize} aria-pressed={customizing}>
            <LayoutGrid />
            <span className="hidden sm:inline">{customizing ? t("customize.done") : t("customize.label")}</span>
          </Button>
        </div>
      }
    />
  );
}
