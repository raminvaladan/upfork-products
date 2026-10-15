"use client";

import { Download, Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { DateRangePicker } from "@/components/domain/date-range";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHANNELS } from "@/features/analytics/breakdowns";
import { useL } from "@/hooks/use-format";
import type { Channel } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { CHANNEL_FILTER } from "./catalog";
import { useReport } from "./report-data";
import { ScheduleDialog } from "./schedule-dialog";
import { downloadCsv } from "./ui/csv";

const ALL = "all";

/** The shared report toolbar: range + compare, branch, channel, Export CSV, Print and Schedule email. */
export function ReportToolbar({ name }: { name: string }) {
  const t = useTranslations("reports.toolbar");
  const tc = useTranslations("data.channel");
  const l = useL();
  const { slug, rs, filter, setFilter, getExport } = useReport();
  const branches = useDb((d) => d.branches);

  const exportCsv = () => {
    const rows = getExport();
    if (!rows?.length) {
      toast(t("nothingToExport"));
      return;
    }
    const file = `sofreh-${slug}-${new Date(rs.range.from).toISOString().slice(0, 10)}`;
    downloadCsv(file, rows);
    toast.success(t("exported", { name: `${file}.csv` }));
  };

  return (
    <div className="flex flex-wrap items-center gap-2" data-print-hide>
      <DateRangePicker value={rs.value} onChange={rs.set} />
      <Select value={filter.branch ?? ALL} onValueChange={(v) => setFilter({ ...filter, branch: v === ALL ? null : v })}>
        <SelectTrigger size="sm" className="min-w-36" aria-label={t("branch")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t("allBranches")}</SelectItem>
          {Object.values(branches).map((b) => (
            <SelectItem key={b.id} value={b.id}>
              {l.t(b.name)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {CHANNEL_FILTER.includes(slug) ? (
        <Select value={filter.channel ?? ALL} onValueChange={(v) => setFilter({ ...filter, channel: v === ALL ? null : (v as Channel) })}>
          <SelectTrigger size="sm" className="min-w-32" aria-label={t("channel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("allChannels")}</SelectItem>
            {CHANNELS.map((c) => (
              <SelectItem key={c} value={c}>
                {tc(c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <div className="ms-auto flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download />
          <span className="hidden lg:inline">{t("export")}</span>
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer />
          <span className="hidden lg:inline">{t("print")}</span>
        </Button>
        <ScheduleDialog reportName={name} />
      </div>
    </div>
  );
}
