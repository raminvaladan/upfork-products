import { getTranslations, setRequestLocale } from "next-intl/server";
import { ItemEditorView } from "@/features/menu/editor/item-editor";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "menu" });
  return { title: t("editor.title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <ItemEditorView id={id} />;
}
