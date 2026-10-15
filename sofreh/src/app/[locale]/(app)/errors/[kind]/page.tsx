import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ErrorPreview } from "@/features/system/errors-index";

const KINDS = ["403", "500", "crash"] as const;

export function generateStaticParams() {
  return KINDS.map((kind) => ({ kind }));
}

export default async function Page({ params }: { params: Promise<{ locale: string; kind: string }> }) {
  const { locale, kind } = await params;
  if (!KINDS.includes(kind as (typeof KINDS)[number])) notFound();
  setRequestLocale(locale);
  return <ErrorPreview kind={kind as (typeof KINDS)[number]} />;
}
