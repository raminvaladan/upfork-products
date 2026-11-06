import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { DestinationExplorer } from "@/components/site/home/destination-explorer"
import { HomeHero } from "@/components/site/home/home-hero"
import { DealsBento, DiscoveryStrip, SectionHeading } from "@/components/site/home/home-sections-a"
import { HowItWorks, SignatureExperience, TravelStyles, WhyKarvan } from "@/components/site/home/home-sections-b"
import { AppCta, FaqSection, JournalPreview, OffersCoupons, PressMarquee, ReviewWall } from "@/components/site/home/home-sections-c"
import { ForYou } from "@/components/site/home/for-you"
import { TourRail } from "@/components/site/home/tour-rail"
import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail"
import { IntentLink } from "@/components/site/intent-link"
import { ArrowNext } from "@/components/icons/directional"
import { photoAlt } from "@/lib/api/photos.server"
import { siteConfig } from "@/config/site"
import { toUtcMs } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { ogImage } from "@/lib/seo/page-meta"
import { getHomeData } from "@/lib/site/home-data.server"
import { getShellData } from "@/lib/site/shell-data.server"

import "@/styles/sections.css"
import "@/styles/home.css"

/** A public page with book data (DECISIONS P2a.1). The first thing a visitor's browser does with it is nothing: no book is fetched (P2a.3). */
export const revalidate = 86_400

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale: raw } = await params
  const locale = raw as Locale
  const t = await getTranslations({ locale, namespace: "home.meta" })
  const name = siteConfig.name[locale]
  const title = `${name}: ${siteConfig.tagline[locale]}`
  return {
    // A complete title: the layout's template would add the name a second time.
    title: { absolute: title },
    description: t("description"),
    alternates: { canonical: locale === "fa" ? "/fa" : "/", languages: { en: "/", fa: "/fa", "x-default": "/" } },
    openGraph: { title, description: t("description"), type: "website", siteName: name, locale: locale === "fa" ? "fa_IR" : "en_US", images: [{ url: ogImage(siteConfig.tagline[locale], locale), width: 1200, height: 630 }] },
  }
}

/** §8.1: the home page. Everything is computed on the server and passed down in one language. Rhythm: the sections change shape and width on purpose, and only a photograph or an object on the page ever changes the colour behind them. */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale: raw } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, shell, t, messages] = await Promise.all([getHomeData(locale), getShellData(locale), getTranslations("home"), getMessages()])
  const forYouMessages = messages.home.forYou
  const url = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "TravelAgency", "@id": `${url}#organization`, name: siteConfig.name[locale], url, telephone: siteConfig.company.phone, email: siteConfig.company.email, address: siteConfig.company.address[locale], aggregateRating: { "@type": "AggregateRating", ratingValue: data.why.rating, reviewCount: data.why.reviews } },
            { "@type": "WebSite", url, name: siteConfig.name[locale], inLanguage: locale, potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${new URL(locale === "fa" ? "/fa/tours" : "/tours", siteConfig.url).toString()}?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
          ],
        }}
      />
      <HomeHero data={data} />
      <DiscoveryStrip data={data.discovery} styles={shell.styles} />
      <div className="container-marketing flex flex-col gap-10 empty:hidden has-[[data-recent-rail]]:pt-10 has-[[data-for-you]]:pt-10">
        {/* Its own few strings: the band is a client part, and the home's other words are drawn on the server. */}
        <NextIntlClientProvider messages={{ home: { forYou: forYouMessages } }}>
          <ForYou />
        </NextIntlClientProvider>
        <RecentlyViewedRail />
      </div>
      <DealsBento tiles={data.dealTiles} today={data.today} />

      <section aria-labelledby="home-destinations" className="section-y">
        <div className="container-marketing">
          <SectionHeading
            id="home-destinations"
            overline={t("destinations.overline")}
            title={t("destinations.title")}
            subtitle={t("destinations.subtitle", { places: shell.totals.destinations, countries: shell.totals.countries })}
            className="rise"
            action={
              <IntentLink href="/destinations" className="link-arrow">
                {t("destinations.all")}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            }
          />
          <div className="mt-8 sm:mt-10">
            <DestinationExplorer bestMonths={data.bestMonths} />
          </div>
        </div>
      </section>

      <section aria-labelledby="home-tours" className="overflow-hidden pb-16 sm:pb-24">
        <div className="container-marketing mb-6">
          <SectionHeading
            id="home-tours"
            overline={t("tours.overline")}
            title={t("tours.title")}
            className="rise"
            action={
              <IntentLink href="/tours" className="link-arrow">
                {t("tours.all", { count: shell.totals.tours })}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            }
          />
        </div>
        <TourRail tours={data.rail.tours} tabs={data.rail.tabs} />
      </section>

      <WhyKarvan data={data.why} photoAlt={photoAlt("about-3", locale)} />
      <HowItWorks sample={data.sample} />
      <TravelStyles styles={shell.styles} />
      <SignatureExperience data={data.signature} />
      <OffersCoupons coupons={data.coupons} />
      <ReviewWall data={data.reviews} now={toUtcMs(data.today)} />
      <JournalPreview stories={data.stories} />
      <FaqSection groups={data.faq} />
      <AppCta data={data.app} />
      <PressMarquee />
    </>
  )
}
