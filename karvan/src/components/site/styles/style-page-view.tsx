import { BadgeCheck, Check, Star, X } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { ArrowNext } from "@/components/icons/directional"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { DestinationCard } from "@/components/site/cards/destination-card"
import { TourCard } from "@/components/site/cards/tour-card"
import { FailureGate } from "@/components/site/failure-gate"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { IntentLink } from "@/components/site/intent-link"
import { Money } from "@/components/site/money"
import { siteConfig } from "@/config/site"
import { bestMonthName, formatDay, formatDays, formatNumber, formatTimeAgo, monthOrder } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import type { StyleModuleData, StylePageData } from "@/lib/site/style-page.server"
import { cn } from "@/lib/utils"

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

/** A year as twelve cells, in the visitor's order and month names. */
function YearGrid({ rows, locale, label }: { rows: { slug: string; name: string; months: number[]; href: string }[]; locale: Locale; label: string }) {
  const order = monthOrder(locale)
  return (
    <div className="style-year-scroller" role="region" aria-label={label} tabIndex={0}>
      <table className="style-year">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <td />
            {order.map((month) => (
              <th key={month} scope="col" className="style-year-month">
                {bestMonthName(locale, month)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} data-year-row={row.slug}>
              <th scope="row" className="style-year-name">
                <IntentLink href={row.href as never} className="underline-offset-4 hover:underline">
                  {row.name}
                </IntentLink>
              </th>
              {order.map((month) => (
                <td key={month} className="style-year-cell" data-on={row.months.includes(month) ? "" : undefined}>
                  <span className="sr-only">{row.months.includes(month) ? "✓" : "–"}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

async function StyleModuleView({ module, locale }: { module: StyleModuleData; locale: Locale }) {
  const t = await getTranslations("styles.modules")
  const levels = await getTranslations("tours.filters.levels")
  switch (module.kind) {
    case "ladder":
      return (
        <ol className="style-ladder" data-style-module="ladder">
          {module.rows.map((row) => (
            <li key={row.slug} className="style-ladder-row">
              <span className="style-ladder-level" data-level={row.level} aria-hidden="true">
                {[1, 2, 3, 4, 5].map((step) => (
                  <span key={step} data-on={step <= row.level ? "" : undefined} />
                ))}
              </span>
              <IntentLink href={`/tours/${row.slug}`} className="min-w-0 flex-1 text-sm font-medium underline-offset-4 hover:underline">
                {row.title}
              </IntentLink>
              <span className="text-xs text-muted-foreground">{levels(`${row.level as 1}`)}</span>
              <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDays(locale, row.days)}</span>
              <Money cents={row.from} compact="toman" className="text-sm font-semibold whitespace-nowrap" />
            </li>
          ))}
        </ol>
      )
    case "guides":
      return (
        <ul className="style-guides" data-style-module="guides" data-count={module.rows.length}>
          {module.rows.map((guide) => (
            <li key={guide.id} className="style-guide">
              <div className="flex items-center gap-3">
                <PersonAvatar seed={guide.seed} name={guide.name} />
                <div className="min-w-0">
                  <p className="truncate font-medium">{guide.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t("guideYears", { count: guide.years })}
                    {" · "}
                    {guide.languages.map((code) => new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code).join(locale === "fa" ? "، " : ", ")}
                  </p>
                </div>
              </div>
              <p className="type-body-sm mt-2 text-muted-foreground">{guide.bio}</p>
            </li>
          ))}
        </ul>
      )
    case "seasons":
      return <YearGrid label={t("seasonsLabel")} locale={locale} rows={module.rows.map((row) => ({ ...row, href: `/destinations/${row.slug}` }))} />
    case "runs":
      return <YearGrid label={t("runsLabel")} locale={locale} rows={module.rows.map((row) => ({ ...row, href: `/tours/${row.slug}` }))} />
    case "for-two":
      return (
        <ol className="style-ladder" data-style-module="for-two">
          {module.rows.map((row) => (
            <li key={row.slug} className="style-ladder-row">
              <IntentLink href={`/tours/${row.slug}`} className="min-w-0 flex-1 text-sm font-medium underline-offset-4 hover:underline">
                {row.title}
              </IntentLink>
              <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDays(locale, row.days)}</span>
              <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDay(locale, row.date)}</span>
              <Money cents={row.total} compact="toman" className="text-sm font-semibold whitespace-nowrap" />
            </li>
          ))}
        </ol>
      )
    case "ages":
      return (
        <ol className="style-ladder" data-style-module="ages">
          {module.rows.map((row) => (
            <li key={row.slug} className="style-ladder-row">
              <span className="style-age" aria-hidden="true">
                {row.age === 0 ? t("anyAgeShort") : formatNumber(locale, row.age)}
              </span>
              <IntentLink href={`/tours/${row.slug}`} className="min-w-0 flex-1 text-sm font-medium underline-offset-4 hover:underline">
                {row.title}
              </IntentLink>
              <span className="text-xs text-muted-foreground">{row.age === 0 ? t("anyAge") : t("fromAge", { age: row.age })}</span>
              <span className="text-xs text-muted-foreground">{levels(`${row.level as 1}`)}</span>
              <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDays(locale, row.days)}</span>
            </li>
          ))}
        </ol>
      )
    case "rest":
    case "rooms":
      return module.rows.length > 0 ? (
        <ul className="style-stays" data-style-module={module.kind} data-count={module.rows.length}>
          {module.rows.map((stay) => (
            <li key={stay.id} className="style-stay">
              <KarvanImage id={stay.photoId} alt={stay.alt} sizes="(min-width: 1024px) 24vw, 90vw" ratio="4 / 3" className="rounded-t-card" />
              <div className="p-4">
                <p className="flex items-center gap-1 text-xs text-muted-foreground" aria-label={t("stars", { count: stay.stars })}>
                  {Array.from({ length: stay.stars }, (_, index) => (
                    <Star key={index} aria-hidden="true" className="size-3 fill-accent text-accent" />
                  ))}
                </p>
                <p className="mt-1 font-medium">{stay.name}</p>
                <p className="text-xs text-muted-foreground">{stay.place}</p>
                <p className="type-body-sm mt-1.5 line-clamp-3 text-muted-foreground">{stay.summary}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : null
  }
}

/** An editorial landing per style (§8.5): one shape, because a reader learns it once, and its own photograph, writing and evidence. A style with few tours has a shorter grid and a sentence that says how many, never padding. */
export async function StylePageView({ data, locale, now }: { data: StylePageData; locale: Locale; now: number }) {
  const t = await getTranslations("styles")
  const url = new URL(`${locale === "fa" ? "/fa" : ""}/travel-styles/${data.slug}`, siteConfig.url).toString()
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const few = data.tourCount <= data.tours.length
  return (
    <FailureGate href="/tours" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("breadcrumbHome"), item: home },
            { "@type": "ListItem", position: 2, name: data.name, item: url },
          ],
        }}
      />
      <HeaderOverPhoto />
      <section className="style-hero" data-style-hero={data.slug} aria-labelledby="style-name">
        <div className="dest-hero-media">
          <KarvanImage id={data.photoId} alt={data.alt} sizes="100vw" ratio="fill" priority className="absolute! inset-0" />
          <span aria-hidden="true" className="dest-hero-scrim" />
        </div>
        <div className="dest-hero-words container-marketing">
          <nav aria-label={t("breadcrumbLabel")} className="dest-hero-crumbs" data-hero-word="">
            <IntentLink href="/" className="underline-offset-4 hover:underline">
              {t("breadcrumbHome")}
            </IntentLink>
            <span aria-hidden="true" className="mx-1.5">
              /
            </span>
            <IntentLink href="/tours" className="underline-offset-4 hover:underline">
              {t("breadcrumbTours")}
            </IntentLink>
          </nav>
          <h1 id="style-name" className="dest-name" data-hero-word="" style={{ "--name-len": Array.from(data.name).length } as React.CSSProperties}>
            {data.name}
          </h1>
          <p className="dest-tagline" data-hero-word="">
            {data.tagline}
          </p>
        </div>
      </section>

      <div className="dest-page">
        <section className="container-marketing style-intro" aria-labelledby="style-expect">
          <p className="dest-lede">{data.lede}</p>
          <div>
            <h2 id="style-expect" className="type-h3">
              {t("expect")}
            </h2>
            <ul className="mt-3 flex flex-col gap-3">
              {data.expect.map((item) => (
                <li key={item.title} className="style-expect">
                  <p className="font-medium">{item.title}</p>
                  <p className="type-body-sm text-muted-foreground">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container-marketing" aria-labelledby="style-day">
          <Heading id="style-day" overline={t("dayOverline")} title={t("dayTitle", { name: data.name })} />
          <ol className="style-day" data-count={data.day.length}>
            {data.day.map((moment) => (
              <li key={moment.when} className="style-moment">
                <span aria-hidden="true" className="tour-section-dot style-moment-dot" />
                <p className="type-overline text-primary-text">{moment.when}</p>
                <p className="type-body-sm mt-1">{moment.what}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="style-tours" className="dest-tours" aria-labelledby="style-tours-title" data-style-tours={data.tourCount}>
          <div className="container-marketing">
            <Heading id="style-tours-title" overline={t("toursOverline")} title={t("toursTitle", { name: data.name })} lead={few ? t("toursFew", { count: data.tourCount }) : t("toursMany", { shown: data.tours.length, count: data.tourCount })} />
            <ul className="dest-tour-grid mt-6" data-count={Math.min(3, data.tours.length)}>
              {data.tours.map((tour) => (
                <li key={tour.id}>
                  <TourCard tour={tour} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw" />
                </li>
              ))}
            </ul>
            {few ? null : (
              <IntentLink href={`/tours?style=${data.slug}`} className="link-arrow mt-3">
                {t("toursAll", { count: data.tourCount, name: data.name })}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            )}
          </div>
        </section>

        <section className="container-marketing" aria-labelledby="style-module">
          <Heading id="style-module" overline={t("moduleOverline")} title={data.moduleTitle} lead={data.moduleLead} />
          <div className="mt-6">
            <StyleModuleView module={data.module} locale={locale} />
          </div>
        </section>

        <section className="container-marketing style-fit" aria-labelledby="style-fit-title">
          <div>
            <h2 id="style-fit-title" className="type-h2">
              {t("fitTitle")}
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {data.forYou.map((line) => (
                <li key={line} className="flex items-start gap-2 text-sm">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-text" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="type-h2">{t("notFitTitle")}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {data.notForYou.map((line) => (
                <li key={line} className="flex items-start gap-2 text-sm">
                  <X aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {data.places.length > 0 ? (
          <section className="container-marketing" aria-labelledby="style-places">
            <Heading id="style-places" overline={t("placesOverline")} title={t("placesTitle", { name: data.name })} />
            <ul className="style-places mt-6" data-count={data.places.length}>
              {data.places.map((place) => (
                <li key={place.slug}>
                  <DestinationCard destination={place} sizes="(min-width: 1024px) 23vw, 46vw" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {data.reviews.length > 0 ? (
          <section className="container-marketing" aria-labelledby="style-reviews" data-style-reviews={data.reviews.length}>
            <Heading id="style-reviews" overline={t("reviewsOverline")} title={t("reviewsTitle", { name: data.name })} lead={t("reviewsLead", { count: data.reviewCount })} />
            <ul className="style-reviews mt-6" data-count={data.reviews.length}>
              {data.reviews.map((review) => {
                const foreign = review.language !== locale
                return (
                  <li key={review.id}>
                    <article className="review-card flex h-full flex-col gap-2.5 p-4" lang={review.language} dir={review.language === "fa" ? "rtl" : "ltr"} data-style-review={review.id}>
                      <div className="flex items-center gap-0.5" role="img" aria-label={t("ratingLabel", { rating: formatNumber(locale, review.rating) })}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} aria-hidden="true" className={cn("size-3.5", star <= review.rating ? "fill-accent text-accent" : "text-border")} />
                        ))}
                      </div>
                      <p className="type-body-sm">{review.body}</p>
                      <footer className="mt-auto flex items-center gap-2.5 pt-1">
                        <PersonAvatar seed={review.seed} name={review.author} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <p className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] font-medium">
                            <span className="truncate">{review.author}</span>
                            <Flag code={review.country} className="shrink-0" />
                          </p>
                          <p lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} className="truncate text-xs text-muted-foreground">
                            {`${review.place} · ${formatTimeAgo(locale, review.createdAt, now)}`}
                          </p>
                        </div>
                      </footer>
                      <div lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} className="flex flex-wrap gap-1.5 empty:hidden">
                        {review.verified ? (
                          <span className="flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[0.6875rem] text-success-text">
                            <BadgeCheck aria-hidden="true" className="size-3" />
                            {t("verified")}
                          </span>
                        ) : null}
                        {foreign ? <span className="rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] text-muted-foreground">{t(review.language === "fa" ? "writtenFa" : "writtenEn")}</span> : null}
                      </div>
                    </article>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        <section className="container-marketing dest-faq" aria-labelledby="style-faq">
          <Heading id="style-faq" overline={t("faqOverline")} title={t("faqTitle")} />
          <div>
            {data.faqs.map((item) => (
              <details key={item.q} name="style-faq" className="faq-item">
                <summary className="faq-question">
                  <span>{item.q}</span>
                  <span aria-hidden="true" className="faq-plus" />
                </summary>
                <p className="type-body-sm pb-4 text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="container-marketing">
          <div className="dest-plan topo">
            <div className="min-w-0 flex-[1_1_16rem]">
              <h2 className="type-h3">{t("planTitle")}</h2>
              <p className="type-body-sm mt-1 text-muted-foreground">{t("planBody")}</p>
            </div>
            <IntentLink href={`/plan-a-trip?style=${data.slug}`} className="dest-plan-button">
              {t("planButton")}
              <ArrowNext aria-hidden="true" className="size-4" />
            </IntentLink>
          </div>
          <div className="mt-8">
            <p className="text-sm font-medium">{t("otherStyles")}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {data.next.map((other) => (
                <li key={other.slug}>
                  <IntentLink href={`/travel-styles/${other.slug}`} className="filter-chip">
                    {other.name}
                  </IntentLink>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </FailureGate>
  )
}
