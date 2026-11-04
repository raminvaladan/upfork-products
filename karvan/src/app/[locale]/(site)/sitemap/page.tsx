import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { IntentLink } from "@/components/site/intent-link"
import { FailureGate } from "@/components/site/failure-gate"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { publicEntries, type SitemapEntry } from "@/lib/site/sitemap-data.server"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export const revalidate = 86_400

export async function generateMetadata({ params }: PageProps<"/[locale]/sitemap">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "sitemap.meta" })
  return pageMeta({ locale, path: "/sitemap", title: t("title"), description: t("description") })
}

/** A page's first path segment decides its group, so a new route lands somewhere sensible by itself; one nobody has grouped goes under "More". */
const GROUPS: { id: string; first: readonly string[] }[] = [
  { id: "travel", first: ["", "tours", "deals", "plan-a-trip", "compare", "track-booking"] },
  { id: "destinations", first: ["destinations"] },
  { id: "styles", first: ["travel-styles"] },
  { id: "journal", first: ["journal"] },
  { id: "help", first: ["help", "contact"] },
  { id: "company", first: ["about", "careers", "partners", "gift-cards"] },
  { id: "legal", first: ["legal", "credits", "sitemap"] },
]

const firstOf = (entry: SitemapEntry) => entry.route.path.split("/")[1] ?? ""

/** The human sitemap reads the same list as `sitemap.xml`: public, indexable and built. Dynamic pages are listed under their parent, with each page's own title. A server component, and no script of its own. */
export default async function SitemapPage({ params }: PageProps<"/[locale]/sitemap">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [entries, t, routes] = await Promise.all([publicEntries(), getTranslations("sitemap"), getTranslations("routes")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const label = (entry: SitemapEntry) => entry.title?.[locale] ?? routes(entry.route.labelKey.replace("routes.", "") as "siteHome")
  const grouped = GROUPS.map((group) => ({ id: group.id, entries: entries.filter((entry) => group.first.includes(firstOf(entry))) }))
  const more = entries.filter((entry) => !GROUPS.some((group) => group.first.includes(firstOf(entry))))
  const all = [...grouped, ...(more.length > 0 ? [{ id: "more", entries: more }] : [])].filter((group) => group.entries.length > 0)
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
            { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/sitemap" : "/sitemap") },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-sitemap-page="">
          <PageHead title={t("heading")} lead={t("lead", { count: formatNumber(locale, entries.length) })} />
          <div className="container-marketing sitemap-groups mt-8">
            {all.map((group) => (
              <section key={group.id} aria-labelledby={`sitemap-${group.id}`} data-sitemap-group={group.id}>
                <h2 id={`sitemap-${group.id}`} className="type-h3">
                  {t(`groups.${group.id}` as "groups.travel")} <span className="text-sm font-normal text-muted-foreground">{formatNumber(locale, group.entries.length)}</span>
                </h2>
                <ul className="sitemap-list mt-3">
                  {group.entries.map((entry) => (
                    <li key={entry.path}>
                      <IntentLink href={entry.path} className="sitemap-link" data-sitemap-link={entry.path}>
                        {label(entry)}
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </FailureGate>
    </>
  )
}
