"use client";

import { ArrowUpRight, Download, EyeOff, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, Fragment, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { SectionCard, type CardMenuItem } from "@/components/domain/section-card";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadCsv, type CsvRows } from "@/features/reports/ui/csv";
import { useRouter } from "@/i18n/navigation";
import { latency } from "@/mock/api/core";
import { cn } from "@/lib/utils";
import type { WidgetId } from "./layout";

type WidgetCtx = { id: WidgetId; hide: () => void; customizing: boolean };
const Ctx = createContext<WidgetCtx | null>(null);
export const WidgetProvider = Ctx.Provider;
export const useWidget = () => useContext(Ctx);

/**
 * A dashboard card: SectionCard with the widget ⋯ menu (Refresh, Open report, Export, Hide), a skeleton
 * while its data is on the way, and a quiet refresh that re-reads the card after the demo latency.
 */
export function WidgetCard({
  title,
  description,
  actions,
  report,
  csv,
  csvName,
  footer,
  footerHref,
  loading,
  skeleton,
  children,
  flush,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  report?: string;
  csv?: () => CsvRows;
  csvName?: string;
  footer?: ReactNode;
  footerHref?: string;
  loading?: boolean;
  skeleton?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string;
  bodyClassName?: string;
}) {
  const t = useTranslations("dashboard.card");
  const w = useWidget();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const menu: CardMenuItem[] = [
    {
      label: t("refresh"),
      icon: <RotateCw />,
      onSelect: () => {
        setRefreshing(true);
        setTimeout(() => {
          setRefreshing(false);
          setNonce((n) => n + 1);
        }, latency());
      },
    },
  ];
  if (report) menu.push({ label: t("openReport"), icon: <ArrowUpRight className="rtl:-scale-x-100" />, onSelect: () => router.push(`/reports/${report}`) });
  if (csv)
    menu.push({
      label: t("export"),
      icon: <Download />,
      onSelect: () => {
        const name = `sofreh-${csvName ?? w?.id ?? "export"}`;
        downloadCsv(name, csv());
        toast.success(t("exported", { name: `${name}.csv` }));
      },
    });
  if (w) menu.push({ label: t("hide"), icon: <EyeOff />, onSelect: w.hide });
  const busy = refreshing || loading;
  return (
    <SectionCard
      title={title}
      description={description}
      actions={busy ? undefined : actions}
      menu={w?.customizing ? undefined : menu}
      footer={footer}
      footerHref={footerHref}
      flush={flush}
      className={cn("h-full", className)}
      bodyClassName={cn("flex flex-col", bodyClassName)}
    >
      {busy ? (skeleton ?? <CardSkeleton />) : <Fragment key={nonce}>{children}</Fragment>}
    </SectionCard>
  );
}

export function CardSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("flex flex-1 flex-col gap-3", className)} aria-busy>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-2.5 w-2/5" />
          </div>
          <Skeleton className="h-3 w-12" />
        </div>
      ))}
    </div>
  );
}
