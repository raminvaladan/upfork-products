import { ArrowDown, MapPin, Star } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { ArrowNext } from "@/components/icons/directional"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { DestinationCard } from "@/components/site/cards/destination-card"
import { FailureGate } from "@/components/site/failure-gate"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { IntentLink } from "@/components/site/intent-link"
import { Money } from "@/components/site/money"
import { Rail } from "@/components/site/rail"
import { siteConfig } from "@/config/site"
import { formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import type { DestinationPageData } from "@/lib/site/destination-page"

import { BestTime } from "./best-time"
import { DestinationGallery } from "./destination-gallery"
import { DestinationMap } from "./destination-map"
import { DestinationTours } from "./destination-tours"
import { QuickFacts, SavePlace } from "./quick-facts"

/** A name fits one line at any width: the size comes from how many letters it has, so "Norwegian Fjords" and "Bali" both fill their row and neither breaks. Persian letters run wider than Instrument Serif's. */
const nameLength = (name: string) => Array.from(name).length

function Heading({ id, overline, title, lead }: { id: string; overline: string; title: string; lead?: string }) {
  return (
    <div className="flex max-w-3xl flex-col gap-2">
      <p className="type-overline text-primary-text">{overline}</p>
      <h2 id={id} className="type-display-lg">
        {title}
      </h2>
      {lead ? <p className="type-body-lg text-muted-foreground">{lead}</p> : null}
    </div>
  )
}

/** The second money page (§8.4): one shape for 31 places. A section with nothing to say isn't there at all, so a thin place is a shorter page, not a page with holes. */
export async function DestinationPageView({ data, locale }: { data: DestinationPageData; locale: Locale }) {
  const t = await getTranslations("destinations")
  const url = new URL(`${locale === "fa" ? "/fa" : ""}/destinations/${data.slug}`, siteConfig.url).toString()
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const index = new URL(`${locale === "fa" ? "/fa" : ""}/destinations`, siteConfig.url).toString()
  const tourCount = data.tours.length
  return (
    <FailureGate href="/destinations" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "TouristDestination",
              name: data.name,
              description: data.tagline,
              url,
              image: new URL(`/images/destinations/dest-${data.slug}-cover.webp`, siteConfig.url).toString(),
              geo: { "@type": "GeoCoordinates", latitude: data.lat, longitude: data.lng },
              containedInPlace: { "@type": "Country", name: data.country },
              includesAttraction: data.stops.map((stop) => ({ "@type": "TouristAttraction", name: stop.name, geo: { "@type": "GeoCoordinates", latitude: stop.lat, longitude: stop.lng } })),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: t("breadcrumb.home"), item: home },
                { "@type": "ListItem", position: 2, name: t("breadcrumb.destinations"), item: index },
                { "@type": "ListItem", position: 3, name: data.name, item: url },
              ],
            },
          ],
        }}
      />
      <HeaderOverPhoto />
      <section className="dest-hero" data-dest-hero={data.slug} aria-labelledby="dest-name">
        <div className="dest-hero-media">
          <KarvanImage id={`dest-${data.slug}-cover`} alt={data.coverAlt} sizes="100vw" ratio="fill" priority className="absolute! inset-0" />
          <span aria-hidden="true" className="dest-hero-scrim" />
        </div>
        <div className="dest-hero-words container-marketing">
          <nav aria-label={t("breadcrumb.label")} className="dest-hero-crumbs" data-hero-word="">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <IntentLink href="/" className="underline-offset-4 hover:underline">
                  {t("breadcrumb.home")}
                </IntentLink>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <IntentLink href="/destinations" className="underline-offset-4 hover:underline">
                  {t("breadcrumb.destinations")}
                </IntentLink>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <IntentLink href={`/destinations?region=${data.region}`} className="underline-offset-4 hover:underline">
                  {data.regionName}
                </IntentLink>
              </li>
            </ol>
          </nav>
          <h1 id="dest-name" className="dest-name" data-hero-word="" style={{ "--name-len": nameLength(data.name) } as React.CSSProperties}>
            {data.name}
          </h1>
          <p className="dest-tagline" data-hero-word="">
            {data.tagline}
          </p>
          <div className="dest-hero-row">
            <p className="flex items-center gap-1.5 text-sm font-medium" data-hero-word="">
              <Flag code={data.countryCode} className="text-[0.9375rem]" />
              {data.country}
            </p>
            {data.reviews > 0 ? (
              <p className="flex items-center gap-1 text-sm" data-hero-word="" aria-label={t("hero.rating", { rating: formatRating(locale, data.rating), count: data.reviews })}>
                <Star aria-hidden="true" className="size-4 fill-current" />
                {`${formatRating(locale, data.rating)} (${formatNumber(locale, data.reviews)})`}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2 sm:ms-auto">
              {tourCount > 0 ? (
                <a href="#dest-tours" className="dest-hero-cta">
                  {t("hero.tours", { count: tourCount })}
                  {data.from !== null ? (
                    <span className="font-normal">
                      {t("hero.from")} <Money cents={data.from} compact="toman" />
                    </span>
                  ) : null}
                  <ArrowDown aria-hidden="true" className="size-4" />
                </a>
              ) : null}
              <SavePlace slug={data.slug} name={data.name} />
            </div>
          </div>
        </div>
      </section>

      <div className="dest-page">
        <section className="container-marketing dest-intro" aria-labelledby="dest-about">
          <div className="min-w-0">
            <p className="type-overline text-primary-text">{t("intro.overline", { name: data.name })}</p>
            <h2 id="dest-about" className="sr-only">
              {t("intro.title", { name: data.name })}
            </h2>
            <p className="dest-lede mt-3">{data.description}</p>
          </div>
          <QuickFacts data={{ name: data.name, lat: data.lat, lng: data.lng, zone: data.timezone, offset: data.offset, currency: data.currency, currencyName: data.currencyName, language: data.language, visa: data.visa, money: data.money, day: data.day }} />
        </section>

        {data.gallery.length > 0 ? (
          <section className="container-marketing" aria-labelledby="dest-highlights">
            <Heading id="dest-highlights" overline={t("gallery.overline")} title={t("gallery.title", { name: data.name })} />
            <DestinationGallery photos={data.gallery} name={data.name} />
            {data.highlights.length > data.gallery.length ? (
              <ul className="dest-more-highlights">
                {data.highlights.slice(data.gallery.length).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section id="dest-tours" className="dest-tours" aria-labelledby="dest-tours-title">
          <div className="container-marketing">
            <Heading id="dest-tours-title" overline={t("tours.overline")} title={tourCount > 0 ? t("tours.title", { name: data.name }) : t("tours.noneTitle", { name: data.name })} lead={tourCount === 0 ? t("tours.noneBody") : undefined} />
            {tourCount > 0 ? <DestinationTours tours={data.tours} slug={data.slug} /> : null}
            {tourCount === 0 ? (
              <IntentLink href={`/plan-a-trip?dest=${data.slug}`} className="link-arrow mt-4">
                {t("tours.noneLink", { name: data.name })}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            ) : null}
          </div>
        </section>

        <section className="container-marketing" aria-labelledby="dest-best" id="dest-when">
          <Heading id="dest-best" overline={t("when.overline")} title={t("when.title", { name: data.name })} />
          <BestTime name={data.name} slug={data.slug} climate={data.climate} bestMonths={data.bestMonths} crowd={data.crowd} day={data.day} />
        </section>

        <section className="container-marketing dest-places" aria-labelledby="dest-where">
          <div className="min-w-0">
            <Heading id="dest-where" overline={t("where.overline")} title={t("where.title", { name: data.name })} />
            {data.experiences.length > 0 ? (
              <ul className="mt-6 flex flex-col gap-3">
                {data.experiences.map((extra) => (
                  <li key={extra.id} className="dest-experience">
                    <KarvanImage id={extra.photoId} alt={extra.alt} sizes="160px" ratio="1 / 1" className="size-24 shrink-0 rounded-control" />
                    <div className="min-w-0">
                      <p className="font-medium">{extra.name}</p>
                      <p className="type-body-sm text-muted-foreground">{extra.description}</p>
                      <p className="mt-1 text-sm">
                        {t("where.addOn")} <Money cents={extra.price} className="font-semibold" /> <span className="text-muted-foreground">{t(extra.unit === "per_person" ? "where.perPerson" : "where.perBooking")}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            <ol className="dest-stops">
              {data.stops.map((stop, position) => (
                <li key={stop.name} className="dest-stop">
                  <span aria-hidden="true" className="dest-stop-number">
                    {formatNumber(locale, position + 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium">{stop.name}</p>
                    <p className="type-body-sm text-muted-foreground">{stop.blurb}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <DestinationMap stops={data.stops} name={data.name} />
        </section>

        {data.stories.length > 0 ? (
          <section className="container-marketing" aria-labelledby="dest-guides">
            <Heading id="dest-guides" overline={t("guides.overline")} title={t("guides.title", { name: data.name })} />
            <ul className="dest-stories" data-count={data.stories.length}>
              {data.stories.map((story) => (
                <li key={story.slug}>
                  <article className="dest-story group/story">
                    <KarvanImage id={story.photoId} alt={story.alt} sizes="(min-width: 1024px) 33vw, 100vw" ratio="16 / 9" className="rounded-t-card" />
                    <div className="flex flex-1 flex-col gap-1.5 p-4">
                      <h3 className="type-h5">
                        <IntentLink href={`/journal/${story.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
                          {story.title}
                        </IntentLink>
                      </h3>
                      <p className="type-body-sm line-clamp-2 text-muted-foreground">{story.excerpt}</p>
                      <p className="mt-auto pt-1 text-xs text-muted-foreground">{t("guides.minutes", { count: story.minutes })}</p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {data.faqs.length > 0 ? (
          <section className="container-marketing dest-faq" aria-labelledby="dest-faq">
            <Heading id="dest-faq" overline={t("faq.overline")} title={t("faq.title", { name: data.name })} />
            <div>
              {data.faqs.map((item) => (
                <details key={item.id} name="dest-faq" className="faq-item">
                  <summary className="faq-question">
                    <span>{item.q}</span>
                    <span aria-hidden="true" className="faq-plus" />
                  </summary>
                  <p className="type-body-sm pb-4 text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {data.related.length > 0 ? (
          <section aria-labelledby="dest-related">
            <div className="container-marketing">
              <Heading id="dest-related" overline={t("related.overline")} title={t("related.title")} />
            </div>
            <Rail label={t("related.title")} className="mt-6">
              {data.related.map((place) => (
                <li key={place.slug} className="rail-item dest-related-item">
                  <DestinationCard destination={place} sizes="(min-width: 1024px) 22vw, 70vw" />
                </li>
              ))}
            </Rail>
          </section>
        ) : null}

        <section className="container-marketing">
          <div className="dest-plan topo">
            <MapPin aria-hidden="true" className="size-6 text-primary-text" />
            <div className="min-w-0 flex-[1_1_16rem]">
              <h2 className="type-h3">{t("plan.title", { name: data.name })}</h2>
              <p className="type-body-sm mt-1 text-muted-foreground">{t("plan.body")}</p>
            </div>
            <IntentLink href={`/plan-a-trip?dest=${data.slug}`} className="dest-plan-button">
              {t("plan.button")}
              <ArrowNext aria-hidden="true" className="size-4" />
            </IntentLink>
          </div>
        </section>
      </div>
    </FailureGate>
  )
}
