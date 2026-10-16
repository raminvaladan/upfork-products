"use client";

import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { Ready } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { AuthInterior, KitchenPass, PromoScene, SofrehSpread } from "@/components/media/brand-scene";
import { DishPhoto } from "@/components/media/dish-image";
import { Illustration, illustrationNames } from "@/components/media/illustration";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import photos from "@/config/dish-photos.json";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";

export function ArtView() {
  return (
    <Ready fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Body />
    </Ready>
  );
}

function Body() {
  const t = useTranslations("ds.art");
  const fmt = useFormat();
  const l = useL();
  const items = useDb((d) => d.items);
  const entries = Object.entries(photos as Record<string, { photo: string; page: string; by: string }>);
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="space-y-6">
        <SectionCard title={t("illustrations")} description={t("illustrationsHint")} actions={<code className="rounded-md bg-muted px-2 py-1 font-mono text-xs max-sm:hidden" dir="ltr">{'<Illustration name="empty-plate" />'}</code>}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {illustrationNames.map((n) => (
              <li key={n} className="overflow-hidden rounded-2xl border">
                <div className="grid grid-cols-2">
                  <div className="grid place-items-center bg-card py-4" title={t("light")}>
                    <Illustration name={n} size={132} />
                  </div>
                  <div className="grid place-items-center bg-[#17120E] py-4" title={t("dark")}>
                    <Illustration name={n} size={132} />
                  </div>
                </div>
                <div className="border-t px-4 py-2.5">
                  <p className="flex items-center justify-between gap-2 text-sm font-semibold">
                    {t(`names.${n}`)}
                    <code className="font-mono text-[10.5px] font-normal text-muted-foreground">{n}</code>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("usedIn")}: {t(`uses.${n}`)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title={t("scenes")} description={t("scenesHint")}>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Scene title={t("spread")} hint={t("spreadHint")}>
              <SofrehSpread className="aspect-[16/10] rounded-2xl" />
            </Scene>
            <Scene title={t("auth")} hint={t("authHint")}>
              <AuthInterior className="aspect-[16/10] rounded-2xl lg:aspect-auto lg:h-[calc(100%-2.75rem)]" />
            </Scene>
            <Scene title={t("pass")} hint={t("passHint")}>
              <KitchenPass className="aspect-[16/7] rounded-2xl" />
            </Scene>
            <Scene title={t("promo")} hint={t("promoHint")}>
              <div className="grid grid-cols-2 gap-3">
                <PromoScene itemId="fresh-lemonade" title={t("promoTitle")} subtitle={t("promoSubtitle")} badge={t("promoBadge")} className="aspect-[4/5]" />
                <PromoScene itemId="pepperoni-hot-honey" title={t("promo2Title")} subtitle={t("promo2Subtitle")} className="aspect-[4/5]" />
              </div>
            </Scene>
          </div>
        </SectionCard>

        <SectionCard title={t("photos")} description={t("photosHint")} actions={<span className="text-sm text-muted-foreground tabular-nums">{t("count", { count: fmt.integer(entries.length) })}</span>}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {entries.map(([id, p]) => (
              <li key={id} className="group overflow-hidden rounded-xl border bg-card">
                <div className="aspect-[4/3] overflow-hidden">
                  <DishPhoto itemId={id} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" sizes="240px" />
                </div>
                <div className="px-2.5 py-2">
                  <p className="truncate text-[0.8125rem] font-medium">{items[id] ? l.t(items[id].name) : id}</p>
                  <a href={`https://unsplash.com/photos/${p.page}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                    {t("by", { name: `@${p.by}` })}
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </>
  );
}

function Scene({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <figure>
      {children}
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </figcaption>
    </figure>
  );
}
