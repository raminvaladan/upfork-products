import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isReportSlug, REPORT_SLUGS, reportKey } from "@/features/reports/catalog";
import { ReportView } from "@/features/reports/report-view";

type Params = { params: Promise<{ locale: string; report: string }> };

export function generateStaticParams() {
  return REPORT_SLUGS.map((report) => ({ report }));
}

export async function generateMetadata({ params }: Params) {
  const { locale, report } = await params;
  if (!isReportSlug(report)) return {};
  const t = await getTranslations({ locale, namespace: "reports" });
  return { title: t(`list.${reportKey(report)}.title`) };
}

export default async function ReportPage({ params }: Params) {
  const { locale, report } = await params;
  setRequestLocale(locale);
  if (!isReportSlug(report)) notFound();
  return <ReportView slug={report} />;
}
