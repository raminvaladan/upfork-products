import {
  Banknote,
  BedDouble,
  CalendarRange,
  Check,
  Clock3,
  CreditCard,
  Globe2,
  HeartPulse,
  Languages,
  Luggage,
  MapPin,
  Phone,
  RefreshCcw,
  ShieldCheck,
  Shield,
  Star,
  Stamp,
  TicketCheck,
  Users,
  Utensils,
  Wifi,
  X,
  Handshake,
  Baby,
  UserRound,
} from "lucide-react"
import { getTranslations } from "next-intl/server"
import type { ReactNode } from "react"

import { ClimateChart } from "@/components/charts/climate-chart"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { TourCard } from "@/components/site/cards/tour-card"
import { IntentLink } from "@/components/site/intent-link"
import { Rail } from "@/components/site/rail"
import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail"
import { siteConfig } from "@/config/site"
import { formatDays, formatNights, formatNumber, formatRating, bestMonthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { BALANCE_DUE_DAYS, DEPOSIT_PCT } from "@/lib/pricing"
import { JsonLd } from "@/lib/seo/json-ld"
import type { TourPageData } from "@/lib/site/tour-page"

import { ActivityMeter } from "../activity-meter"
import { BookingBar } from "./booking-bar"
import { BookingPanel } from "./booking-panel"
import { BookingProvider } from "./booking-store"
import { CancellationTimeline } from "./cancellation-timeline"
import { DatesPrices } from "./dates-prices"
import { ExtrasGrid } from "./extras-grid"
import { TourGallery } from "./gallery"
import { Itinerary } from "./itinerary"
import { TourQuestions } from "./questions"
import { TourReviews } from "./reviews"
import { SectionNav } from "./section-nav"
import { TourFailureGate } from "./tour-failure-gate"

/** A section with its stop on the route down the page: the dot sits on the line that draws as you scroll (`.tour-main`). */
function Section({
  id,
  overline,
  title,
  lead,
  children,
  wide,
}: {
  id: string
  overline: string
  title: string
  lead?: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="tour-section"
      data-tour-section={id}
      data-wide={wide ? "" : undefined}
    >
      <span aria-hidden="true" className="tour-section-dot" />
      <p className="text-primary-text overline">{overline}</p>
      <h2 id={`${id}-title`} tabIndex={-1} className="mt-1 type-h2 outline-none">
        {title}
      </h2>
      {lead ? <p className="type-body mt-2 max-w-[62ch] text-muted-foreground">{lead}</p> : null}
      <div className="mt-6">{children}</div>
    </section>
  )
}

function Fact({
  icon,
  label,
  value,
  children,
}: {
  icon: ReactNode
  label: string
  value?: string
  children?: ReactNode
}) {
  return (
    <div className="tour-fact">
      <span aria-hidden="true" className="tour-fact-icon">
        {icon}
      </span>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value ?? children}</dd>
    </div>
  )
}

const AMENITY_ICON = "size-3.5 shrink-0 text-muted-foreground"

/** The money page (§8.3), one component so a fixture can show it with any book. Nothing in it is an accordion by default: it has a shape, a route that draws down the page, and a section for each thing you'd ask. */
export async function TourPageView({ data, locale }: { data: TourPageData; locale: Locale }) {
  const t = await getTranslations("tour")
  const f = await getTranslations("tours.filters")
  const route = data.itinerary.flatMap((day) => day.stops)
  // One wide and four, or three equal: the counts that leave no hole in a row of three.
  const highlights = data.highlights.slice(0, data.highlights.length >= 5 ? 5 : 3)
  const nav = [
    { id: "overview", label: t("nav.overview") },
    { id: "itinerary", label: t("nav.itinerary") },
    { id: "dates", label: t("nav.dates") },
    ...(data.stays.length > 0 ? [{ id: "stays", label: t("nav.stays") }] : []),
    { id: "inclusions", label: t("nav.inclusions") },
    { id: "reviews", label: t("nav.reviews") },
    { id: "faqs", label: t("nav.faqs") },
    { id: "know", label: t("nav.know") },
    { id: "policies", label: t("nav.policies") },
  ]
  const stamps = [
    data.signature ? { key: "signature", tone: "highlight", label: t("badges.signature") } : null,
    data.bestSeller ? { key: "best", tone: "primary", label: t("badges.bestSeller") } : null,
    data.groupType === "small_group" ? { key: "small", tone: "lapis", label: t("badges.smallGroup") } : null,
    data.booking.freeCancellation ? { key: "free", tone: "accent", label: t("badges.freeCancellation") } : null,
  ].filter(Boolean) as { key: string; tone: string; label: string }[]
  const languages = data.languages
    .map((code) => new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code)
    .join(locale === "fa" ? "، " : ", ")
  const url = new URL(`${locale === "fa" ? "/fa" : ""}/tours/${data.slug}`, siteConfig.url).toString()
  const prices = data.departures.map((departure) => (departure.sale ?? departure.price) / 100)
  const open = data.departures.some((departure) => departure.seats > 0)
  const routeLabel = t("itinerary.routeLabel", { start: data.startCity, end: data.endCity })
  const pdfFacts = [
    { label: t("facts.duration"), value: formatDays(locale, data.days) },
    {
      label: t("facts.group"),
      value: t("facts.groupValue", {
        min: formatNumber(locale, data.minGroup),
        max: formatNumber(locale, data.maxGroup),
      }),
    },
    { label: t("facts.route"), value: `${data.startCity} – ${data.endCity}` },
    { label: t("facts.activity"), value: f(`levels.${data.level as 1}`) },
  ]
  return (
    <BookingProvider facts={data.booking} departures={data.departures} extras={data.extras} day={data.day}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: t("breadcrumb.home"),
                  item: new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString(),
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: t("breadcrumb.tours"),
                  item: new URL(locale === "fa" ? "/fa/tours" : "/tours", siteConfig.url).toString(),
                },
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
                itemListElement: data.itinerary.map((day) => ({
                  "@type": "ListItem",
                  position: day.day,
                  name: day.title,
                })),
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
              ...(data.summaryReviews.count > 0
                ? {
                    aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue: data.summaryReviews.average,
                      reviewCount: data.summaryReviews.count,
                      bestRating: 5,
                    },
                  }
                : {}),
            },
          ],
        }}
      />
      <div className="tour-page" data-tour-page={data.slug}>
        <TourFailureGate>
          <div className="container-marketing pt-5 sm:pt-6">
            <nav aria-label={t("breadcrumb.label")} className="mb-3 text-[0.8125rem] text-muted-foreground">
              <ol className="flex min-w-0 items-center gap-1.5">
                <li className="shrink-0">
                  <IntentLink href="/" className="underline-offset-2 hover:underline">
                    {t("breadcrumb.home")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li className="shrink-0">
                  <IntentLink href="/tours" className="underline-offset-2 hover:underline">
                    {t("breadcrumb.tours")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="truncate">
                  {data.title}
                </li>
              </ol>
            </nav>
            <TourGallery
              tourId={data.id}
              slug={data.slug}
              name={data.title}
              photos={data.photos}
              alts={data.photoAlts}
              route={route}
              routeLabel={routeLabel}
            />
          </div>

          <SectionNav items={nav} label={t("nav.label")} />

          <div className="tour-columns container-marketing">
            <div className="tour-main" data-tour-main="">
              <section
                id="overview"
                aria-labelledby="tour-title"
                className="tour-section tour-overview"
                data-tour-section="overview"
              >
                <span aria-hidden="true" className="tour-section-dot" />
                {stamps.length ? (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {stamps.map((stamp, index) => (
                      <span
                        key={stamp.key}
                        data-tone={stamp.tone}
                        className="tour-stamp"
                        style={{ rotate: index % 2 === 0 ? "-1.5deg" : "1deg" }}
                      >
                        {stamp.label}
                      </span>
                    ))}
                  </div>
                ) : null}
                <h1 id="tour-title" tabIndex={-1} className="type-h1 outline-none">
                  {data.title}
                </h1>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Flag code={data.countryCode} className="text-[0.875rem]" />
                    {data.places.length > 1
                      ? data.places.join(locale === "fa" ? "، " : ", ")
                      : `${data.place}, ${data.country}`}
                  </span>
                  {data.summaryReviews.count > 0 ? (
                    <a
                      href="#reviews"
                      className="flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                      data-rating-anchor=""
                    >
                      <Star aria-hidden="true" className="size-4 fill-accent text-accent" />
                      {formatRating(locale, data.summaryReviews.average)}
                      <span className="font-normal text-muted-foreground">
                        {t("reviews.count", { count: data.summaryReviews.count })}
                      </span>
                    </a>
                  ) : null}
                </p>
                <p className="type-lead mt-4 max-w-[62ch]">{data.summary}</p>
                <dl className="tour-facts" data-key-facts="">
                  <Fact
                    icon={<Clock3 />}
                    label={t("facts.duration")}
                    value={`${formatDays(locale, data.days)}${data.days > 1 ? ` · ${formatNights(locale, data.days - 1)}` : ""}`}
                  />
                  <Fact
                    icon={<Users />}
                    label={t("facts.group")}
                    value={
                      f(`groups.${data.groupType}`) +
                      ` · ${t("facts.groupValue", { min: formatNumber(locale, data.minGroup), max: formatNumber(locale, data.maxGroup) })}`
                    }
                  />
                  <Fact
                    icon={data.ageMin > 0 ? <UserRound /> : <Baby />}
                    label={t("facts.age")}
                    value={
                      data.ageMin > 0
                        ? t("facts.ageFrom", { age: formatNumber(locale, data.ageMin) })
                        : t("facts.ageAny")
                    }
                  />
                  <Fact icon={<ActivityMeter level={data.level} large />} label={t("facts.activity")}>
                    {f(`levels.${data.level as 1}`)}
                  </Fact>
                  <Fact icon={<Languages />} label={t("facts.language")} value={languages} />
                  <Fact
                    icon={<MapPin />}
                    label={t("facts.route")}
                    value={data.startCity === data.endCity ? data.startCity : `${data.startCity} – ${data.endCity}`}
                  />
                  <Fact
                    icon={<BedDouble />}
                    label={t("facts.stay")}
                    value={data.stays.length ? f(`stays.${data.accommodation}`) : t("facts.noNights")}
                  />
                  <Fact
                    icon={<Utensils />}
                    label={t("facts.meals")}
                    value={data.meals ? t("facts.mealsCount", { count: data.meals }) : t("facts.noMeals")}
                  />
                </dl>
                {data.designer ? (
                  <figure className="designer-note topo" data-designer-note="">
                    <blockquote className="designer-note-text">{data.designer.note}</blockquote>
                    <figcaption className="mt-4 flex items-center gap-3">
                      <PersonAvatar seed={data.designer.seed} name={data.designer.name} className="size-11" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{data.designer.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t("designer", { role: data.designer.role })}
                        </span>
                      </span>
                    </figcaption>
                  </figure>
                ) : null}
                <h2 className="mt-10 type-h3">{t("highlightsTitle")}</h2>
                <ul className="tour-highlights" data-highlights={highlights.length}>
                  {highlights.map((item, index) => (
                    <li key={`${item.photoId}-${index}`} className="tour-highlight">
                      <KarvanImage
                        id={item.photoId}
                        alt={item.alt}
                        sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 92vw"
                        ratio="fill"
                        className="absolute inset-0"
                        scrim="bottom"
                      >
                        <span className="tour-highlight-text">{item.text}</span>
                      </KarvanImage>
                    </li>
                  ))}
                </ul>
              </section>

              <Section
                id="itinerary"
                overline={t("itinerary.overline", { days: formatNumber(locale, data.itinerary.length) })}
                title={t("itinerary.title")}
                lead={t("itinerary.lead")}
              >
                <Itinerary
                  days={data.itinerary}
                  extras={data.extras}
                  routeLabel={routeLabel}
                  pdf={{
                    slug: data.slug,
                    title: data.title,
                    summary: data.summary,
                    coverPhotoId: data.photos[0] as string,
                    facts: pdfFacts,
                    inclusions: data.inclusions,
                    exclusions: data.exclusions,
                    freeCancellation: data.booking.freeCancellation,
                  }}
                />
              </Section>

              <Section id="dates" overline={t("dates.overline")} title={t("dates.title")} lead={t("dates.lead")}>
                <DatesPrices />
              </Section>

              {data.stays.length > 0 ? (
                <Section id="stays" overline={t("stays.overline")} title={t("stays.title")}>
                  <ul className="tour-stays" data-stays="">
                    {data.stays.map((stay) => (
                      <li key={`${stay.id}-${stay.fromDay}`} className="tour-stay">
                        <div className="tour-stay-photo">
                          <KarvanImage
                            id={stay.photos[0] as string}
                            alt={stay.alt}
                            sizes="(min-width: 1024px) 26vw, (min-width: 640px) 40vw, 92vw"
                            ratio="fill"
                            className="absolute inset-0"
                          />
                        </div>
                        <div className="min-w-0 p-4">
                          <p className="text-xs font-medium text-primary-text">
                            {stay.fromDay === stay.toDay
                              ? t("stays.night", { day: formatNumber(locale, stay.fromDay) })
                              : t("stays.nights", {
                                  from: formatNumber(locale, stay.fromDay),
                                  to: formatNumber(locale, stay.toDay),
                                })}
                          </p>
                          <h3 className="mt-0.5 type-h5">{stay.name}</h3>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-muted-foreground">
                            <span
                              role="img"
                              aria-label={t("stays.stars", { count: stay.stars })}
                              dir="ltr"
                              className="text-accent"
                            >
                              {"★".repeat(stay.stars)}
                            </span>
                            <span>{t(`stays.types.${stay.type as "hotel"}`)}</span>
                            <span>{stay.place}</span>
                          </p>
                          <p className="mt-2 type-body-sm text-muted-foreground">{stay.summary}</p>
                          <p className="mt-2 text-[0.8125rem]">
                            <span className="text-muted-foreground">{t("stays.room")}</span> {stay.rooms[0]}
                          </p>
                          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {stay.amenities.slice(0, 5).map((amenity) => (
                              <li key={amenity} className="flex items-center gap-1">
                                <Check aria-hidden="true" className={AMENITY_ICON} />
                                {t(`stays.amenities.${amenity as "wifi"}`)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              <Section id="inclusions" overline={t("inclusions.overline")} title={t("inclusions.title")}>
                <div className="tour-checklists" data-inclusions="">
                  <div>
                    <h3 className="type-h5">{t("inclusions.included")}</h3>
                    <ul className="mt-3 flex flex-col gap-2">
                      {data.inclusions.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm">
                          <span aria-hidden="true" className="tour-check tour-check-yes">
                            <Check className="size-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="type-h5">{t("inclusions.excluded")}</h3>
                    <ul className="mt-3 flex flex-col gap-2">
                      {data.exclusions.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                          <span aria-hidden="true" className="tour-check tour-check-no">
                            <X className="size-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {data.extras.length > 0 ? (
                  <>
                    <h3 className="mt-8 type-h4">{t("inclusions.extras")}</h3>
                    <ExtrasGrid />
                  </>
                ) : null}
              </Section>

              <Section id="reviews" overline={t("reviews.overline")} title={t("reviews.title")}>
                <TourReviews slug={data.slug} summary={data.summaryReviews} first={data.reviews} chips={data.chips} />
              </Section>

              <Section id="faqs" overline={t("questions.overline")} title={t("questions.title")}>
                <TourQuestions tourId={data.id} title={data.title} questions={data.questions} />
              </Section>

              <Section id="know" overline={t("know.overline")} title={t("know.title")} lead={t("know.lead")}>
                <ClimateChart
                  climate={data.know.climate}
                  locale={locale}
                  bestMonths={data.know.bestMonths}
                  labels={{
                    title: t("know.climateTitle", { place: data.know.climatePlace }),
                    high: t("know.high"),
                    low: t("know.low"),
                    rain: t("know.rain"),
                    best: t("know.bestMonths"),
                    degrees: (value) => t("know.degrees", { value }),
                    rainValue: (value) => t("know.rainValue", { value }),
                  }}
                />
                <p className="mt-2 text-[0.8125rem] text-muted-foreground">
                  {t("know.bestLine", {
                    months: data.know.bestMonths
                      .map((month) => bestMonthName(locale, month))
                      .join(locale === "fa" ? "، " : ", "),
                  })}
                </p>
                <div className="tour-know" data-know="">
                  <details open className="tour-know-item">
                    <summary>
                      <Stamp aria-hidden="true" />
                      {t("know.visa")}
                    </summary>
                    <p>{data.know.visa}</p>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <HeartPulse aria-hidden="true" />
                      {t("know.health")}
                    </summary>
                    <p>{data.know.health}</p>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Banknote aria-hidden="true" />
                      {t("know.money", { currency: data.know.currency })}
                    </summary>
                    <p>{data.know.money}</p>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Wifi aria-hidden="true" />
                      {t("know.connectivity")}
                    </summary>
                    <p>{data.know.connectivity}</p>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Luggage aria-hidden="true" />
                      {t("know.packing")}
                    </summary>
                    <ul>
                      {data.know.packing.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Handshake aria-hidden="true" />
                      {t("know.customs")}
                    </summary>
                    <ul>
                      {data.know.customs.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Phone aria-hidden="true" />
                      {t("know.emergency")}
                    </summary>
                    <p>{t("know.emergencyBody", { phone: siteConfig.company.phone })}</p>
                  </details>
                  <details className="tour-know-item">
                    <summary>
                      <Globe2 aria-hidden="true" />
                      {t("know.basics")}
                    </summary>
                    <p>
                      {t("know.basicsBody", {
                        language: data.know.language,
                        timezone: data.know.timezone.replaceAll("_", " "),
                      })}
                    </p>
                  </details>
                </div>
              </Section>

              <Section id="policies" overline={t("policies.overline")} title={t("policies.title")}>
                <CancellationTimeline freeCancellation={data.booking.freeCancellation} />
                <dl className="tour-policies" data-policies="">
                  <div>
                    <dt>
                      <TicketCheck aria-hidden="true" />
                      {t("policies.confirmation")}
                    </dt>
                    <dd>{data.booking.instant ? t("policies.confirmationInstant") : t("policies.confirmationDesk")}</dd>
                  </div>
                  <div>
                    <dt>
                      <CreditCard aria-hidden="true" />
                      {t("policies.payment")}
                    </dt>
                    <dd>
                      {t("policies.paymentBody", {
                        deposit: formatNumber(locale, DEPOSIT_PCT),
                        days: formatNumber(locale, BALANCE_DUE_DAYS),
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <RefreshCcw aria-hidden="true" />
                      {t("policies.changes")}
                    </dt>
                    <dd>{t("policies.changesBody")}</dd>
                  </div>
                  <div>
                    <dt>
                      <Shield aria-hidden="true" />
                      {t("policies.insurance")}
                    </dt>
                    <dd>{t("policies.insuranceBody")}</dd>
                  </div>
                  <div>
                    <dt>
                      <ShieldCheck aria-hidden="true" />
                      {t("policies.weCancel")}
                    </dt>
                    <dd>{t("policies.weCancelBody")}</dd>
                  </div>
                  <div>
                    <dt>
                      <CalendarRange aria-hidden="true" />
                      {t("policies.refundTime")}
                    </dt>
                    <dd>{t("policies.refundTimeBody")}</dd>
                  </div>
                </dl>
              </Section>
            </div>
            <aside aria-label={t("booking.label")} className="tour-aside max-lg:hidden" data-tour-aside="">
              <div className="booking-stick" data-booking-stick="">
                <BookingPanel />
              </div>
            </aside>
          </div>

          <div className="tour-after" data-tour-after="">
            {data.similar.length > 0 ? (
              <section aria-labelledby="tour-similar" className="tour-rail-section" data-rail="similar">
                <div className="container-marketing mb-5">
                  <h2 id="tour-similar" className="type-h3">
                    {t("rails.similar")}
                  </h2>
                </div>
                <Rail label={t("rails.similar")}>
                  {data.similar.map((tour) => (
                    <li key={tour.id} className="rail-item tour-rail-item">
                      <TourCard tour={tour} />
                    </li>
                  ))}
                </Rail>
              </section>
            ) : null}
            {data.alsoBooked.length > 0 ? (
              <section aria-labelledby="tour-also" className="tour-rail-section" data-rail="also">
                <div className="container-marketing mb-5">
                  <h2 id="tour-also" className="type-h3">
                    {t("rails.also")}
                  </h2>
                </div>
                <Rail label={t("rails.also")}>
                  {data.alsoBooked.map((tour) => (
                    <li key={tour.id} className="rail-item tour-rail-item">
                      <TourCard tour={tour} />
                    </li>
                  ))}
                </Rail>
              </section>
            ) : null}
            <div className="container-marketing empty:hidden has-[[data-recent-rail]]:pb-14">
              <RecentlyViewedRail exclude={data.id} />
            </div>
          </div>
          <BookingBar />
        </TourFailureGate>
      </div>
    </BookingProvider>
  )
}
