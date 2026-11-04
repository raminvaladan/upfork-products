import "server-only"

import { destinationsApi, stylesApi, toursApi } from "@/lib/api/catalog"
import { contentApi } from "@/lib/api/operations"
import { fillPath, sitemapRoutes, withLocale, type Params, type Route } from "@/config/routes"
import { siteConfig } from "@/config/site"
import { LOCALES, type Locale } from "@/lib/i18n/locales"

/**
 * The public URLs, from the registry and the book and nothing else, so a route that flips to `built` appears here by itself and one still `planned` isn't linked. `sitemapRoutes()` has already dropped fixtures, `noindex` pages and everything behind a sign-in. Addresses are absolute from one setting: `siteConfig.url`.
 */
export type SitemapEntry = { route: Route; path: string; params: Params; title?: { en: string; fa: string } }

export async function publicEntries(): Promise<SitemapEntry[]> {
  const [tours, destinations, styles, journal, help] = await Promise.all([toursApi.cards(), destinationsApi.cards(), stylesApi.list(), contentApi.journal(), contentApi.help()])
  const values: Record<string, { params: Params; title: { en: string; fa: string } }[]> = {
    "/tours/[slug]": tours.map((tour) => ({ params: { slug: tour.slug }, title: tour.title })),
    "/destinations/[slug]": destinations.map((place) => ({ params: { slug: place.slug }, title: place.name })),
    "/travel-styles/[slug]": styles.map((style) => ({ params: { slug: style.slug }, title: style.name })),
    "/journal/[slug]": journal.map((post) => ({ params: { slug: post.slug }, title: post.title })),
    "/help/[category]/[article]": help.articles.map((article) => ({ params: { category: article.category, article: article.slug }, title: article.title })),
  }
  return sitemapRoutes()
    .filter(({ route }) => route.status === "built")
    .flatMap(({ route, dynamic }) =>
      dynamic
        ? (values[route.path] ?? []).map((value) => ({ route, path: fillPath(route.path, value.params), params: value.params, title: value.title }))
        : [{ route, path: route.path, params: {} }],
    )
}

export const absoluteUrl = (path: string, locale: Locale) => new URL(withLocale(path, locale), siteConfig.url).toString()

export const alternatesOf = (path: string) => Object.fromEntries(LOCALES.map((locale) => [locale, absoluteUrl(path, locale)])) as Record<Locale, string>
