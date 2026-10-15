"use client";

import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

export function Footer() {
  const t = useTranslations("shell.footer");
  const fmt = useFormat();
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 900);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground md:px-6" data-print-hide>
      <p className="flex items-center gap-2">
        <span>© {fmt.digits("2026")} {fmt.locale === "fa" ? site.nameFa : site.name} · v{fmt.digits(site.version)}</span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-success" />
          {t("status")}
        </span>
      </p>
      <p className="hidden sm:block">{t("shortcutsHint")}</p>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label={t("backToTop")}
        className={cn(
          "fixed end-6 bottom-6 z-30 grid size-10 place-items-center rounded-full border bg-card text-foreground shadow-lg transition-[opacity,transform] duration-200",
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
        )}
      >
        <ArrowUp className="size-4" />
      </button>
    </footer>
  );
}
