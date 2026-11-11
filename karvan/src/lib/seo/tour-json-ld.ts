import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import type { TourPageData } from "@/lib/site/tour-page"

/**
 * A tour page's structured data (§14: BreadcrumbList, TouristTrip with its AggregateOffer and AggregateRating), as one function: the page
 * prints it, and the tour builder's SEO step (P7c) shows the same object for the draft, so the preview is what the page would print.
 */
export type TourLdInput = Pick<TourPageData, "slug" | "title" | "summary" | "coverSrc" | "styles" | "departures"> & {
  itinerary: readonly Pick<TourPageData["itinerary"][number], "day" | "title">[]
  summaryReviews: Pick<TourPageData["summaryReviews"], "count" | "average">
}

export const tourUrl = (slug: string, locale: Locale) => new URL(`${locale === "fa" ? "/fa" : ""}/tours/${slug}`, siteConfig.url).toString()

export function tourJsonLd(data: TourLdInput, locale: Locale, crumbs: { home: string; tours: string }) {
  const url = tourUrl(data.slug, locale)
  const prices = data.departures.map((departure) => (departure.sale ?? departure.price) / 100)
  const open = data.departures.some((departure) => departure.seats > 0)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: crumbs.home, item: new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString() },
          { "@type": "ListItem", position: 2, name: crumbs.tours, item: new URL(locale === "fa" ? "/fa/tours" : "/tours", siteConfig.url).toString() },
          { "@type": "ListItem", position: 3, name: data.title, item: url },
        ],
      },
      {
        "@type": "TouristTrip",
        name: data.title,
        description: data.summary,
        url,
        inLanguage: locale,
        image: new URL(data.coverSrc, siteConfig.url).toString(),
        touristType: data.styles,
        provider: { "@type": "TravelAgency", name: siteConfig.name[locale], url: siteConfig.url },
        itinerary: {
          "@type": "ItemList",
          numberOfItems: data.itinerary.length,
          itemListElement: data.itinerary.map((day) => ({ "@type": "ListItem", position: day.day, name: day.title })),
        },
        ...(prices.length
          ? {
              offers: {
                "@type": "AggregateOffer",
                priceCurrency: "USD",
                lowPrice: Math.min(...prices),
                highPrice: Math.max(...prices),
                offerCount: data.departures.length,
                availability: open ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
                url,
              },
            }
          : {}),
        ...(data.summaryReviews.count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: data.summaryReviews.average, reviewCount: data.summaryReviews.count, bestRating: 5 } } : {}),
      },
    ],
  }
}

/** The head a tour page prints (its route's \`generateMetadata\`): the title through the layout's template, and the same words for sharing. */
export function tourHead(seo: { title: string; description: string }, slug: string, locale: Locale, coverSrc: string) {
  const path = `/tours/${slug}`
  return {
    title: seo.title,
    documentTitle: `${seo.title} · ${siteConfig.name[locale]}`,
    description: seo.description,
    canonical: locale === "fa" ? `/fa${path}` : path,
    url: tourUrl(slug, locale),
    siteName: siteConfig.name[locale],
    image: coverSrc,
  }
}
