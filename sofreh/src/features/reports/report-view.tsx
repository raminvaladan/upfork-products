"use client";

import { ArrowLeft } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { ComponentType } from "react";
import { Guard } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { useFormat } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { reportIcon, reportKey, type ReportSlug } from "./catalog";
import { ReportDataProvider, useReport } from "./report-data";
import { ReportSkeleton } from "./report-skeleton";
import { ReportToolbar } from "./toolbar";

const load = (fn: () => Promise<ComponentType>) => dynamic(fn, { ssr: false, loading: () => <ReportSkeleton bodyOnly /> });

const bodies: Record<ReportSlug, ComponentType> = {
  "sales-summary": load(() => import("./reports/sales-summary").then((m) => m.SalesSummaryReport)),
  "sales-by-time": load(() => import("./reports/sales-by-time").then((m) => m.SalesByTimeReport)),
  items: load(() => import("./reports/items").then((m) => m.ItemsReport)),
  channels: load(() => import("./reports/channels").then((m) => m.ChannelsReport)),
  payments: load(() => import("./reports/payments").then((m) => m.PaymentsReport)),
  discounts: load(() => import("./reports/discounts").then((m) => m.DiscountsReport)),
  taxes: load(() => import("./reports/taxes").then((m) => m.TaxesReport)),
  staff: load(() => import("./reports/staff").then((m) => m.StaffReport)),
  kitchen: load(() => import("./reports/kitchen").then((m) => m.KitchenReport)),
  tables: load(() => import("./reports/tables").then((m) => m.TablesReport)),
  customers: load(() => import("./reports/customers").then((m) => m.CustomersReport)),
  inventory: load(() => import("./reports/inventory").then((m) => m.InventoryReport)),
};

/** Reports that read stock and guests, not the order filter: they render even when no order matches. */
const ORDERLESS: ReportSlug[] = ["inventory", "payments"];

export function ReportView({ slug }: { slug: ReportSlug }) {
  return (
    <Ready fallback={<ReportSkeleton />}>
      <Guard resource="reports">
        <ReportDataProvider slug={slug}>
          <ReportPage />
        </ReportDataProvider>
      </Guard>
    </Ready>
  );
}

function ReportPage() {
  const t = useTranslations("reports");
  const fmt = useFormat();
  const { slug, rs, facts, filter, setFilter, ready } = useReport();
  const key = reportKey(slug);
  const name = t(`list.${key}.title`);
  usePageCrumb(name);
  const Icon = reportIcon[slug];
  const Body = bodies[slug];
  const filtered = !!(filter.channel || filter.branch);
  const range = `${fmt.date(rs.range.from, "medium")} – ${fmt.date(rs.range.to - 1, "medium")}`;
  return (
    <div className="pb-6">
      <PageHeader
        eyebrow={
          <Link href="/reports" className="inline-flex items-center gap-1 hover:text-foreground" data-print-hide>
            <ArrowLeft className="size-3.5 rtl:-scale-x-100" />
            {t("hub.title")}
          </Link>
        }
        title={
          <span className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground print:hidden">
              <Icon className="size-5" />
            </span>
            {name}
          </span>
        }
        description={t(`list.${key}.description`)}
      >
        <ReportToolbar name={name} />
        <p className="hidden text-sm text-muted-foreground print:block">{t("printRange", { range })}</p>
      </PageHeader>
      {!ready ? (
        <ReportSkeleton bodyOnly />
      ) : !facts.length && !ORDERLESS.includes(slug) ? (
        <div className="rounded-lg border bg-card">{filtered ? <NoResults onClear={() => setFilter({})} /> : <NoResults />}</div>
      ) : (
        <Body />
      )}
    </div>
  );
}
