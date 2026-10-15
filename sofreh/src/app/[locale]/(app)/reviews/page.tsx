import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReviewsView } from "@/features/guests/reviews-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guests" });
  return { title: t("reviews.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ReviewsView />;
}
