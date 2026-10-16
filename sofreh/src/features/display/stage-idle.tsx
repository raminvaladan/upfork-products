"use client";

import { ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { GirihPattern, LogoMark, Wordmark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { useDb } from "@/store/hooks";
import { Bi } from "./bi";
import { PromoCarousel } from "./promo-carousel";

/** Nothing on the register: a warm welcome on the espresso panel, and today's promotions. */
export function StageIdle() {
  const t = useTranslations("display");
  const l = useL();
  const locale = useLocale();
  const settings = useDb((d) => d.settings);
  return (
    <div className="grid min-h-svh md:h-full md:min-h-0 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-sidebar p-6 text-sidebar-foreground md:p-12">
        <GirihPattern className="absolute inset-0 -z-10 text-sidebar-foreground" opacity={0.07} id="cd-girih" />
        <div aria-hidden className="absolute -end-24 -bottom-24 -z-10 size-96 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--sidebar-primary)_30%,transparent),transparent)]" />
        <div className="flex items-center gap-3">
          <LogoMark size={52} />
          <Wordmark locale={locale} className="text-sidebar-foreground" />
        </div>
        <div>
          <Bi k="welcome" as="h1" className="font-display text-5xl leading-[1.05] font-semibold md:text-7xl" altClassName="mt-3 text-3xl text-sidebar-muted" />
          <p className="mt-6 font-display text-3xl font-semibold text-sidebar-primary md:mt-8 md:text-4xl">{l.t(settings.storeName)}</p>
          <p className="mt-2 text-xl text-sidebar-muted">{l.t(settings.tagline)}</p>
        </div>
        {site.demo.enabled ? (
          <div className="flex items-center gap-4 rounded-2xl bg-sidebar-accent/80 p-4 ring-1 ring-sidebar-border">
            <p className="flex-1 text-sm leading-relaxed text-sidebar-muted">{t("demoHint")}</p>
            <Button asChild variant="default" size="lg">
              <Link href="/pos" target="_blank" rel="noopener">
                {t("openPos")}
                <ExternalLink className="rtl:-scale-x-100" />
              </Link>
            </Button>
          </div>
        ) : (
          <span />
        )}
      </section>
      <section className="grid min-h-[30rem] place-items-center p-6 md:min-h-0 md:p-10">
        <PromoCarousel variant="hero" className="h-full w-full pb-8" interval={8000} />
      </section>
    </div>
  );
}
