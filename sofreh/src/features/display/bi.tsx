"use client";

import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const faFont: CSSProperties = { fontFamily: '"Vazirmatn Variable", ui-sans-serif, sans-serif' };

/** The other language's text, isolated in its own direction (and in Vazirmatn when it is Persian). */
function Alt({ lang, children }: { lang: "en" | "fa"; children: string }) {
  return (
    <bdi lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} style={lang === "fa" ? faFont : undefined}>
      {children}
    </bdi>
  );
}

/**
 * A heading in the screen's language with the other language underneath, smaller: the guest at the counter
 * may read either. Messages live in pairs: `bi.<key>` (this locale) and `alt.<key>` (the other one).
 */
export function Bi({ k, className, altClassName, as: Tag = "p" }: { k: string; className?: string; altClassName?: string; as?: "p" | "h1" | "h2" | "h3" }) {
  const t = useTranslations("display");
  const altLang = t("altLang") as "en" | "fa";
  return (
    <div>
      <Tag className={className}>{t(`bi.${k}`)}</Tag>
      <p className={cn("text-muted-foreground", altClassName)}>
        <Alt lang={altLang}>{t(`alt.${k}`)}</Alt>
      </p>
    </div>
  );
}

/** A dish name in both languages (when they differ). */
export function BiName({ name, className, altClassName }: { name: { en: string; fa: string }; className?: string; altClassName?: string }) {
  const t = useTranslations("display");
  const altLang = t("altLang") as "en" | "fa";
  const main = altLang === "fa" ? name.en : name.fa || name.en;
  const alt = name[altLang];
  return (
    <span className="block min-w-0">
      <span className={cn("block", className)}>{main}</span>
      {alt && alt !== main ? (
        <span className={cn("block text-muted-foreground", altClassName)}>
          <Alt lang={altLang}>{alt}</Alt>
        </span>
      ) : null}
    </span>
  );
}
