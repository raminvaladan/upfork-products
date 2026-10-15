import { setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/shell/page-header";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PageHeader title="Good evening, Sara" description="Thursday, 15 October · Golnar · Riverside" />;
}
