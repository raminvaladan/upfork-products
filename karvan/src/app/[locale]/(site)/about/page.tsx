import { HeartHandshake, Leaf, Map, Scale, Sprout, Users, type LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"
import { preload } from "react-dom"

import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { PartnersMap } from "@/components/site/editorial/partners-map"
import { FailureGate } from "@/components/site/failure-gate"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { CountUpLite } from "@/components/site/home/count-up-lite"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { Wordmark } from "@/components/site/wordmarks"
import { siteConfig } from "@/config/site"
import { photoAlt } from "@/lib/api/photos.server"
import { aboutContent } from "@/lib/content/about"
import { formatNumber, formatYear } from "@/lib/format"
import { intlTag, type Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getAboutData } from "@/lib/site/company.server"

import "@/styles/sections.css"
import "@/styles/tours.css"
import "@/styles/discover.css"
import "@/styles/editorial.css"

/** The company's numbers come from the book, read once a day (DECISIONS P2a.1). */
export const revalidate = 86_400

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "about.meta" })
  return pageMeta({ locale, path: "/about", title: t("title"), description: t("description"), image: "/images/about/about-3.webp" })
}

const WORD = "kārvān"
const COMMITMENT_ICONS: LucideIcon[] = [Users, HeartHandshake, Sprout, Scale, Leaf]

/**
 * The template's signature page (§8.11), and nearly all of it is the server's HTML. The timeline's line draws from the page's own scroll with a view timeline and no script (`.about-route`), so it can't trap a wheel, can't be blank after a jump, and is simply whole under reduced motion. Only the count-ups and the map are islands.
 * `kārvān` is the one word in the template the serif's Latin file can't draw, so its accented face (globals.css) is fetched ahead on the English page and the hero never shows a substitute `ā`.
 */
export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  if (locale === "en") preload("/fonts/instrument-serif-latin-ext-400-italic.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" })
  const [data, messages, t] = await Promise.all([getAboutData(locale), getMessages(), getTranslations("about")])
  const content = aboutContent
  const tag = intlTag(locale)
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const heroTitle = content.hero.title[locale]
  // The word in italic as a word from elsewhere, in English only: Persian has no italic, and the word is its own.
  const titleParts = locale === "en" ? heroTitle.split(WORD) : null
  const stats = [
    { id: "travelers", value: data.numbers.travelers, fraction: 0, label: t("stats.travelers") },
    { id: "rating", value: data.numbers.rating, fraction: 1, label: t("stats.rating", { count: formatNumber(locale, data.numbers.reviews) }) },
    { id: "guides", value: data.numbers.guides, fraction: 0, label: t("stats.guides") },
    { id: "countries", value: data.numbers.countries, fraction: 0, label: t("stats.countries", { places: formatNumber(locale, data.numbers.destinations) }) },
  ]
  return (
    <LazyIntl messages={{ destinations: { ui: { map: messages.destinations.ui.map } }, about: { ui: messages.about.ui } }}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: t("meta.title"),
            description: content.hero.lead[locale],
            url: absolute(locale === "fa" ? "/fa/about" : "/about"),
            mainEntity: { "@type": "Organization", name: siteConfig.company.legalName[locale], url: siteConfig.url, foundingDate: String(data.founded) },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
              { "@type": "ListItem", position: 2, name: t("crumb"), item: absolute(locale === "fa" ? "/fa/about" : "/about") },
            ],
          },
        ]}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <HeaderOverPhoto />
        <div className="about-page" data-about-page="">
          <section className="dest-hero about-hero" aria-labelledby="about-title">
            <div className="dest-hero-media">
              <KarvanImage id="about-3" alt={photoAlt("about-3", locale)} ratio="fill" priority sizes="100vw" className="absolute! inset-0" imgClassName="about-hero-photo" />
              <div className="dest-hero-scrim" />
            </div>
            <div className="container-marketing dest-hero-words about-hero-words" data-about-words="">
              <nav aria-label={t("crumbLabel")} className="dest-hero-crumbs">
                <ol className="flex items-center gap-1.5">
                  <li>
                    <IntentLink href="/" className="underline-offset-4 hover:underline">
                      {t("crumbHome")}
                    </IntentLink>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page">{t("crumb")}</li>
                </ol>
              </nav>
              <h1 id="about-title" className="about-title" data-about-title="">
                {titleParts ? (
                  <>
                    {titleParts[0]}
                    <em data-about-word="">
                      {WORD}
                    </em>
                    {titleParts[1]}
                  </>
                ) : (
                  heroTitle
                )}
              </h1>
              <p className="about-lead">{content.hero.lead[locale]}</p>
            </div>
          </section>

          <section aria-labelledby="about-story" className="container-marketing about-story">
            <div className="about-story-words">
              <p className="type-overline text-primary-text">{t("storyOverline")}</p>
              <h2 id="about-story" className="type-h1 mt-2">
                {content.mission.title[locale]}
              </h2>
              <p className="type-body-lg mt-3 text-muted-foreground">{content.mission.body[locale]}</p>
              <div className="longform about-longform mt-6" data-drop-cap={locale === "en" ? "" : undefined}>
                {content.story.map((paragraph) => (
                  <p key={paragraph.en}>{paragraph[locale]}</p>
                ))}
              </div>
            </div>
            <figure className="about-story-figure">
              <KarvanImage id="about-6" alt={photoAlt("about-6", locale)} ratio="4 / 5" sizes="(min-width: 1024px) 40vw, 100vw" className="rounded-media" />
              <figcaption className="lf-caption">{t("storyCaption")}</figcaption>
            </figure>
          </section>

          <section aria-labelledby="about-values" className="about-values-band topo">
            <div className="container-marketing py-14 lg:py-20">
              <h2 id="about-values" className="type-h1 max-w-2xl">
                {t("valuesTitle")}
              </h2>
              <ol className="about-values mt-8">
                {content.values.map((value, index) => (
                  <li key={value.id} className="about-value">
                    <span aria-hidden="true" className="about-value-number">
                      {formatNumber(locale, index + 1)}
                    </span>
                    <h3 className="type-h4">{value.title[locale]}</h3>
                    <p className="type-body-sm text-muted-foreground">{value.body[locale]}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section aria-labelledby="about-road" className="container-marketing about-road">
            <h2 id="about-road" className="type-h1">
              {t("roadTitle")}
            </h2>
            <p className="type-body-lg mt-2 max-w-2xl text-muted-foreground">{t("roadLead")}</p>
            <ol className="about-route mt-10" data-about-route="">
              <li aria-hidden="true" className="about-route-track">
                <span className="about-route-drawn" data-route-drawn="" />
                <span className="about-route-carrier">
                  <span className="about-route-traveller" />
                </span>
              </li>
              {content.milestones.map((milestone) => (
                <li key={milestone.id} className="about-stop" data-about-stop={milestone.id}>
                  <span aria-hidden="true" className="about-stop-dot" />
                  <div className="about-stop-card">
                    <p className="about-stop-year">{formatYear(locale, data.thisYear - milestone.yearsAgo)}</p>
                    <h3 className="type-h4">{milestone.title[locale]}</h3>
                    <p className="type-body-sm text-muted-foreground">{milestone.body[locale]}</p>
                    <p className="about-stop-place">
                      <Map aria-hidden="true" className="size-3.5 shrink-0" />
                      {milestone.place[locale]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-label={t("statsLabel")} className="band-night about-stats">
            <dl className="container-marketing about-stats-grid">
              {stats.map((stat) => (
                <div key={stat.id} data-about-stat={stat.id}>
                  <dd className="about-stat-number">
                    <CountUpLite to={stat.value} locale={tag} fraction={stat.fraction} />
                  </dd>
                  <dt className="mt-1 text-sm text-night-muted">{stat.label}</dt>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="about-designers" className="container-marketing mt-14 lg:mt-20">
            <h2 id="about-designers" className="type-h1">
              {t("designersTitle")}
            </h2>
            <p className="type-body-lg mt-2 max-w-2xl text-muted-foreground">{t("designersLead")}</p>
            <ul className="about-designers mt-8">
              {data.designers.map((person) => (
                <li key={person.id} className="about-designer" data-designer={person.id}>
                  <div className="flex items-center gap-3">
                    <PersonAvatar seed={person.seed} name={person.name} className="size-16" />
                    <div className="min-w-0">
                      <h3 className="type-h5">{person.name}</h3>
                      <p className="text-sm text-muted-foreground">{person.title}</p>
                    </div>
                  </div>
                  <p className="type-body-sm">{person.note}</p>
                  <dl className="about-designer-facts">
                    <div>
                      <dt>{t("designerPlaces")}</dt>
                      <dd>{person.places.length > 0 ? person.places.join(locale === "fa" ? "، " : ", ") : t("designerAll")}</dd>
                    </div>
                    <div>
                      <dt>{t("designerLanguages")}</dt>
                      <dd>{person.languages.join(locale === "fa" ? "، " : ", ")}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="about-partners" className="container-marketing mt-14 lg:mt-20">
            <h2 id="about-partners" className="type-h1">
              {t("partnersTitle")}
            </h2>
            <p className="type-body-lg mt-2 max-w-2xl text-muted-foreground">{t("partnersLead")}</p>
            <PartnersMap places={data.partners} />
          </section>

          <section aria-labelledby="about-commitments" className="about-commitments-band mt-14 lg:mt-20">
            <div className="container-marketing about-commitments">
              <div>
                <h2 id="about-commitments" className="type-h1">
                  {t("commitmentsTitle")}
                </h2>
                <p className="type-body-lg mt-2 text-muted-foreground">{t("commitmentsLead")}</p>
                <KarvanImage id="about-4" alt={photoAlt("about-4", locale)} ratio="4 / 3" sizes="(min-width: 1024px) 34vw, 100vw" className="mt-6 rounded-media" />
              </div>
              <ul className="flex flex-col">
                {content.commitments.map((commitment, index) => {
                  const Icon = COMMITMENT_ICONS[index % COMMITMENT_ICONS.length] as LucideIcon
                  return (
                    <li key={commitment.id} className="about-commitment">
                      <span className="help-category-icon">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="type-h5">{commitment.title[locale]}</h3>
                        <p className="type-body-sm mt-1">{commitment.body[locale]}</p>
                        <p className="mt-1.5 text-[0.8125rem] text-muted-foreground">{commitment.detail[locale]}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>

          <section aria-labelledby="press-heading" id="press" className="container-marketing mt-14 scroll-mt-24 lg:mt-20">
            <h2 id="press-heading" className="type-h1">
              {t("pressTitle")}
            </h2>
            <ul className="about-press mt-8">
              {content.press.map((quote) => (
                <li key={quote.id} className="about-press-card" data-press={quote.outlet}>
                  <figure className="flex h-full flex-col gap-4">
                    <figcaption className="text-muted-foreground">
                      <Wordmark name={quote.outlet} />
                    </figcaption>
                    <blockquote className="type-body-md lf-quoted">{quote.quote[locale]}</blockquote>
                  </figure>
                </li>
              ))}
            </ul>
            <h3 className="type-h3 mt-12">{t("awardsTitle")}</h3>
            <ul className="about-awards mt-5">
              {content.awards.map((award) => (
                <li key={award.id} className="about-award" data-award={award.id}>
                  <p className="about-award-year">{formatYear(locale, data.thisYear - award.yearsAgo)}</p>
                  <h4 className="font-medium">{award.name[locale]}</h4>
                  <p className="text-sm text-muted-foreground">{award.from[locale]}</p>
                  <p className="text-[0.8125rem] text-muted-foreground">{award.note[locale]}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="container-marketing mt-14 pb-16 lg:mt-20">
            <div className="dest-plan topo" data-about-careers="">
              <div className="flex-[1_1_16rem]">
                <h2 className="type-h3">{t("careersTitle")}</h2>
                <p className="type-body-md mt-1">{t("careersBody")}</p>
              </div>
              <IntentLink href="/careers" className="dest-plan-button">
                {t("careersButton")}
              </IntentLink>
            </div>
          </div>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
