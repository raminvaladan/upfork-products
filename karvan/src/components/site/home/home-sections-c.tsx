import { BadgeCheck, Bell, CalendarClock, Compass, MessageCircle, MessageCircleQuestion, Phone, Search, Star, Ticket, UserRound, WifiOff } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { BrandMark } from "@/components/icons/marks"
import { ArrowNext } from "@/components/icons/directional"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { TicketCoupon } from "@/components/site/cards/ticket-coupon"
import { FooterQr } from "@/components/site/footer/footer-bits"
import { IntentLink } from "@/components/site/intent-link"
import { siteConfig } from "@/config/site"
import { formatDay, formatNumber, formatRating, formatTimeAgo } from "@/lib/format"
import { JsonLd } from "@/lib/seo/json-ld"
import type { Locale } from "@/lib/i18n/locales"
import type { HomeData } from "@/lib/site/home-data.server"
import { cn } from "@/lib/utils"

import { SectionHeading } from "./home-sections-a"
import { FaqSearch, ReviewFilter } from "./home-islands"
import { StoryPlayer } from "./story-player"

const COUPON_TONES = ["primary", "accent", "lapis", "highlight"] as const

/** §8.1 row 10. */
export function OffersCoupons({ coupons }: { coupons: HomeData["coupons"] }) {
  const t = useTranslations("home.offers")
  return (
    <section aria-labelledby="home-offers" className="section-y container-marketing">
      <SectionHeading id="home-offers" overline={t("overline")} title={t("title")} subtitle={t("subtitle")} align="center" className="rise mx-auto" />
      <ul className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
        {coupons.slice(0, 4).map((coupon, index) => (
          <li key={coupon.code} className="rise min-w-0">
            <TicketCoupon coupon={coupon} tone={COUPON_TONES[index % COUPON_TONES.length]} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Five rows of ink: a distribution has to be readable in grayscale too, so each bar has its count. */
function RatingSummary({ summary }: { summary: HomeData["reviews"]["summary"] }) {
  const t = useTranslations("home.reviews")
  const locale = useLocale() as Locale
  const most = Math.max(...summary.distribution)
  return (
    <div className="flex flex-col gap-5" data-rating-summary="">
      <div className="flex items-end gap-4">
        <p className="font-display text-7xl leading-none font-(--display-weight) tracking-(--display-tracking)">{formatRating(locale, summary.average)}</p>
        <div className="flex flex-col gap-1 pb-1">
          <span className="flex" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} className={cn("size-4", star <= Math.round(summary.average) ? "fill-accent text-accent" : "text-border")} />
            ))}
          </span>
          <p className="text-sm text-muted-foreground">{t("count", { count: summary.count })}</p>
        </div>
      </div>
      <dl className="flex flex-col gap-1.5">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = summary.distribution[stars - 1] as number
          return (
            <div key={stars} className="grid grid-cols-[1.25rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-[0.8125rem]">
              <dt className="flex items-center justify-center" aria-label={t("stars", { count: stars })}>
                {formatNumber(locale, stars)}
              </dt>
              <dd className="contents">
                <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(count / most) * 100}%` }} />
                </span>
                <span className="text-end text-muted-foreground">{formatNumber(locale, count)}</span>
              </dd>
            </div>
          )
        })}
      </dl>
      <p className="flex items-start gap-2 text-[0.8125rem] leading-snug text-muted-foreground">
        <BadgeCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-text" />
        {t("verifiedNote")}
      </p>
      <IntentLink href="/tours" className="link-arrow self-start">
        {t("browse")}
        <ArrowNext aria-hidden="true" className="size-4" />
      </IntentLink>
    </div>
  )
}

/**
 * §8.1 row 11, §12 row 13. The wall is plain HTML in CSS columns and the filter is a little script that arrives as it comes near (home-islands), so the wall's cost is its words. Every review is shown in the language it was written in, marked
 * with `lang` and its own direction, and a tag says which language it is when it isn't the page's. A review without a booking in the book isn't called verified. The book has no video files, so a "video review" is an honest photo story (DECISIONS P4a.6).
 */
export function ReviewWall({ data, now }: { data: HomeData["reviews"]; now: number }) {
  const t = useTranslations("home.reviews")
  const locale = useLocale() as Locale
  return (
    <section aria-labelledby="home-reviews" className="section-y container-marketing">
      <div className="reviews-layout">
        <div className="reviews-side">
          <SectionHeading id="home-reviews" overline={t("overline")} title={t("title")} className="rise" />
          <div className="rise mt-7">
            <RatingSummary summary={data.summary} />
          </div>
        </div>
        <ReviewFilter className="min-w-0">
          <div role="group" aria-label={t("filter")} className="mb-5 flex flex-wrap gap-2" data-review-chips="">
            <button type="button" aria-pressed="true" data-place="" className="filter-chip">
              {t("all")}
            </button>
            {data.places.map((place) => (
              <button key={place.slug} type="button" aria-pressed="false" data-place={place.slug} className="filter-chip">
                {place.name}
              </button>
            ))}
          </div>
          <ul tabIndex={0} aria-label={t("wall")} className="review-wall outline-none focus-visible:ring-3 focus-visible:ring-ring/50" data-review-wall="">
            {data.cards.map((review) => {
              const foreign = review.language !== locale
              return (
                <li key={review.id} data-place={review.placeSlug} className="review-card-item">
                  <article className="review-card" lang={review.language} dir={review.language === "fa" ? "rtl" : "ltr"}>
                    {review.story ? (
                      <StoryPlayer photos={review.photos} labels={{ play: t("storyPlay", { place: review.place }), pause: t("storyPause"), tag: t("storyTag", { count: review.photos.length }) }} />
                    ) : review.photos.length > 0 ? (
                      <KarvanImage id={review.photos[0] as string} alt="" sizes="(min-width: 1280px) 22vw, (min-width: 640px) 44vw, 90vw" ratio="4 / 3" className="rounded-t-card" />
                    ) : null}
                    <div className="flex flex-1 flex-col gap-2.5 p-4">
                      <div className="flex items-center gap-0.5" role="img" aria-label={t("ratingLabel", { rating: formatNumber(locale, review.rating) })}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} aria-hidden="true" className={cn("size-3.5", star <= review.rating ? "fill-accent text-accent" : "text-border")} />
                        ))}
                      </div>
                      <p className="type-body-sm">{review.body}</p>
                      <footer className="mt-auto flex items-center gap-2.5 pt-1">
                        <PersonAvatar seed={review.avatarSeed} name={review.author} size="sm" />
                        <div className="flex min-w-0 flex-col">
                          <p className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] font-medium">
                            <span className="truncate">{review.author}</span>
                            <Flag code={review.country} className="shrink-0" />
                          </p>
                          <p lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} className="truncate text-xs text-muted-foreground">
                            {review.place}
                            {" · "}
                            {formatTimeAgo(locale, review.createdAt, now)}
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
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
        </ReviewFilter>
      </div>
    </section>
  )
}

/** §8.1 row 12. A magazine's contents page: one big story, three in a column with their pictures small. */
export function JournalPreview({ stories }: { stories: HomeData["stories"] }) {
  const t = useTranslations("home.journal")
  const locale = useLocale() as Locale
  const [feature, ...rest] = stories
  if (!feature) return null
  return (
    <section aria-labelledby="home-journal" className="container-marketing pb-16 sm:pb-24">
      <SectionHeading
        id="home-journal"
        overline={t("overline")}
        title={t("title")}
        className="rise"
        action={
          <IntentLink href="/journal" className="link-arrow">
            {t("all")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </IntentLink>
        }
      />
      <div className="mt-8 grid grid-cols-1 gap-8 sm:mt-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <article className="rise group/story relative flex min-w-0 flex-col gap-4">
          <KarvanImage id={feature.photoId} alt={feature.alt} sizes="(min-width: 1024px) 56vw, 100vw" ratio="16 / 10" className="rounded-media" imgClassName="journal-photo" />
          <div className="flex flex-col gap-2">
            <JournalMeta category={t(`category.${feature.category}`)} minutes={t("minutes", { count: feature.minutes })} />
            <h3 className="type-h2">
              <IntentLink href={`/journal/${feature.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-media focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
                {feature.title}
              </IntentLink>
            </h3>
            <p className="type-body-md max-w-2xl text-muted-foreground">{feature.excerpt}</p>
            <JournalByline name={feature.author} seed={feature.avatarSeed} date={formatDay(locale, feature.publishedOn)} />
          </div>
        </article>
        <ul className="flex min-w-0 flex-col justify-between gap-6">
          {rest.map((story) => (
            <li key={story.slug} className="rise">
              <article className="group/story relative grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:gap-5">
                <KarvanImage id={story.photoId} alt="" sizes="160px" ratio="1 / 1" className="rounded-card" imgClassName="journal-photo" />
                <div className="flex min-w-0 flex-col justify-center gap-1.5">
                  <JournalMeta category={t(`category.${story.category}`)} minutes={t("minutes", { count: story.minutes })} />
                  <h3 className="type-h4 line-clamp-3">
                    <IntentLink href={`/journal/${story.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
                      {story.title}
                    </IntentLink>
                  </h3>
                  <JournalByline name={story.author} seed={story.avatarSeed} date={formatDay(locale, story.publishedOn)} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const JournalMeta = ({ category, minutes }: { category: string; minutes: string }) => (
  <p className="flex items-center gap-2 text-xs">
    <span className="type-overline text-primary-text">{category}</span>
    <span aria-hidden="true" className="size-0.5 rounded-full bg-muted-foreground" />
    <span className="text-muted-foreground">{minutes}</span>
  </p>
)

const JournalByline = ({ name, seed, date }: { name: string; seed: string; date: string }) => (
  <p className="flex items-center gap-2 pt-0.5 text-xs text-muted-foreground">
    <PersonAvatar seed={seed} name={name} size="sm" className="size-6" />
    <span className="truncate">
      {name} · {date}
    </span>
  </p>
)

/**
 * §8.1 row 13. `<details name>` is the accordion: exclusive, keyboard-ready, find-in-page-ready, with no script at all. Search and the category chips arrive as they come near and work on the HTML (home-islands), so the answers
 * are in the document once for a search engine and a reader, and aren't props too. No result is its own state, with the way out in it.
 */
export function FaqSection({ groups }: { groups: HomeData["faq"] }) {
  const t = useTranslations("home.faq")
  const { phone } = siteConfig.company
  return (
    <section aria-labelledby="home-faq" className="section-y container-marketing">
      {/* The first question of each topic. All 20 cost 4.3 to 5.3 KB gzip of the document, because the script's text is in the HTML and again in the RSC payload (docs/LESSONS.md, P4a.22). */}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: groups.flatMap((group) => group.items.slice(0, 1)).map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) }} />
      <FaqSearch className="faq-layout">
        <div className="faq-side">
          <SectionHeading id="home-faq" overline={t("overline")} title={t("title")} className="rise" />
          <div className="relative mt-6">
            <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
            <input type="search" data-faq-input="" aria-label={t("search")} placeholder={t("placeholder")} className="h-12 w-full rounded-control border border-input bg-card ps-11 pe-4 text-base outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 sm:text-sm" />
          </div>
          <div role="group" aria-label={t("categories")} className="mt-3 flex flex-wrap gap-2" data-faq-chips="">
            <button type="button" aria-pressed="true" data-topic="" className="filter-chip">
              {t("allTopics")}
            </button>
            {groups.map((group) => (
              <button key={group.topic} type="button" aria-pressed="false" data-topic={group.topic} className="filter-chip">
                {t(`topic.${group.topic}`)}
              </button>
            ))}
          </div>
          <aside className="help-card mt-6 max-lg:hidden">
            <HelpCard phone={phone} />
          </aside>
        </div>
        <div className="min-w-0">
          <p role="status" aria-live="polite" data-faq-status="" className="sr-only" />
          <div data-faq-groups="" className="flex flex-col gap-8">
            {groups.map((group) => (
              <section key={group.topic} data-faq-group={group.topic} aria-labelledby={`faq-${group.topic}`}>
                <h3 id={`faq-${group.topic}`} className="type-overline mb-1 text-muted-foreground">
                  {t(`topic.${group.topic}`)}
                </h3>
                {group.items.map((item) => (
                  <details key={item.id} name="home-faq" data-faq-item="" className="faq-item">
                    <summary className="faq-question">
                      <span>{item.question}</span>
                      <span aria-hidden="true" className="faq-plus" />
                    </summary>
                    <p className="type-body-md pb-5 text-muted-foreground">{item.answer}</p>
                  </details>
                ))}
              </section>
            ))}
          </div>
          <div data-faq-empty="" hidden className="flex flex-col items-start gap-3 rounded-card bg-muted p-6">
            <MessageCircleQuestion aria-hidden="true" className="size-7 text-muted-foreground" />
            <p className="type-h4">{t("emptyTitle")}</p>
            <p className="type-body-sm text-muted-foreground">{t("emptyBody")}</p>
            <button type="button" data-faq-clear="" className="filter-chip">
              {t("clear")}
            </button>
          </div>
          <aside className="help-card mt-8 lg:hidden">
            <HelpCard phone={phone} />
          </aside>
        </div>
      </FaqSearch>
    </section>
  )
}

function HelpCard({ phone }: { phone: string }) {
  const t = useTranslations("home.faq")
  return (
    <>
      <p className="type-h4">{t("helpTitle")}</p>
      <p className="type-body-sm text-muted-foreground">{t("helpBody")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <IntentLink href="/contact" className="help-card-button">
          {t("helpContact")}
          <ArrowNext aria-hidden="true" className="size-4" />
        </IntentLink>
        <a href={`tel:${phone.replace(/\s/g, "")}`} dir="ltr" className="help-card-button help-card-button-quiet">
          <Phone aria-hidden="true" className="size-4" />
          {phone}
        </a>
      </div>
    </>
  )
}

/** §8.1 row 14, B11: a phone drawn in code, showing a real trip from the book, until P8 replaces it with captures of the real pages. An object on the page with rounded corners, so the night doesn't end in a seam across the page. */
export function AppCta({ data }: { data: HomeData["app"] }) {
  const t = useTranslations("home.app")
  const locale = useLocale() as Locale
  const bullets = [
    { icon: <WifiOff aria-hidden="true" className="size-4" />, text: t("offline") },
    { icon: <Bell aria-hidden="true" className="size-4" />, text: t("live") },
    { icon: <Ticket aria-hidden="true" className="size-4" />, text: t("tickets") },
  ]
  return (
    <section aria-labelledby="home-app" className="container-marketing">
      <div className="app-band band-night grain">
        <div className="relative z-2 flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="type-overline text-night-primary">{t("overline")}</p>
            <h2 id="home-app" className="type-display-lg">
              {t("title")}
            </h2>
            <p className="type-body-lg text-night-muted">{t("subtitle")}</p>
          </div>
          <ul className="flex flex-col gap-2.5">
            {bullets.map((bullet) => (
              <li key={bullet.text} className="flex items-center gap-2.5 text-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-night-foreground/10 text-night-primary">{bullet.icon}</span>
                {bullet.text}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-5">
            <div className="rounded-control bg-night-foreground p-2 max-sm:hidden">
              <FooterQr label={t("qr")} />
            </div>
            <div className="flex flex-col gap-2">
              <a href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" className="store-badge">
                <BrandMark name="apple" className="size-5" />
                <span className="flex flex-col text-start leading-tight">
                  <span className="text-[0.6875rem] text-night-muted">{t("appStoreSmall")}</span>
                  <span className="text-sm font-medium">{t("appStore")}</span>
                </span>
              </a>
              <a href="https://play.google.com/store" target="_blank" rel="noreferrer" className="store-badge">
                <span aria-hidden="true" className="ms-0.5 size-0 border-y-[0.5rem] border-s-[0.8125rem] border-y-transparent border-s-current" />
                <span className="flex flex-col text-start leading-tight">
                  <span className="text-[0.6875rem] text-night-muted">{t("playSmall")}</span>
                  <span className="text-sm font-medium">{t("play")}</span>
                </span>
              </a>
            </div>
          </div>
        </div>
        <div className="app-devices" aria-hidden="true">
          <div className="app-phone app-phone-back">
            <div className="app-screen" data-theme-screen="">
              <div className="flex items-center justify-between p-3 pt-7 text-[0.6875rem] text-muted-foreground">
                <span>{t("screenTicket")}</span>
                <Ticket className="size-3.5" />
              </div>
              <div className="mx-3 flex flex-1 flex-col gap-2 rounded-2xl bg-card p-3">
                <p className="line-clamp-3 text-xs leading-snug font-semibold">{data.trip}</p>
                <p className="text-[0.6875rem] text-muted-foreground">{formatDay(locale, data.start)}</p>
                <div className="my-1 border-t-2 border-dashed border-border" />
                <p className="font-mono text-xs" dir="ltr">
                  {"TRV-K7M4QZ"}
                </p>
                <div className="app-barcode mt-auto" />
              </div>
              <div className="h-5" />
            </div>
          </div>
          <div className="app-phone app-phone-front">
            <div className="app-screen" data-theme-screen="">
              <div className="relative h-[42%] shrink-0 overflow-hidden">
                <KarvanImage id={data.photoId} alt="" sizes="240px" ratio="fill" scrim="bottom" className="absolute! inset-0" />
                <div className="absolute inset-x-3 bottom-3 flex flex-col gap-0.5 text-night-foreground">
                  <p className="text-[0.6875rem]">{t("screenHello", { name: data.traveler })}</p>
                  <p className="text-sm leading-snug font-semibold">{t("screenCountdown", { count: data.daysOut, place: data.place })}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <p className="flex items-center gap-1.5 rounded-xl bg-primary-soft px-2.5 py-1.5 text-[0.6875rem] text-primary-soft-foreground">
                  <CalendarClock className="size-3.5 shrink-0" />
                  {t("screenUpdate")}
                </p>
                {data.days.map((day) => (
                  <div key={day.day} className="flex items-center gap-2 border-b border-border pb-2 last:border-b-0">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[0.625rem] font-semibold">{formatNumber(locale, day.day)}</span>
                    <span className="truncate text-[0.6875rem]">{day.title}</span>
                  </div>
                ))}
                <div className="mt-auto flex items-center justify-around pt-1 text-muted-foreground">
                  <Compass className="size-4 text-night-primary" />
                  <Ticket className="size-4" />
                  <MessageCircle className="size-4" />
                  <UserRound className="size-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** §8.1 row 15. Invented names only (BUILD-RULES): no real publication or partner. Each has its own setting, as wordmarks do, in the fonts the template already ships. */
const WORDMARKS = [
  { name: "Tessera Journal", className: "font-display text-2xl" },
  { name: "NORTHWAY MONTHLY", className: "text-sm font-semibold tracking-[0.2em]" },
  { name: "Orrin & Vale", className: "font-display text-[1.625rem] italic" },
  { name: "the longitude letter", className: "font-mono text-sm" },
  { name: "KESTREL", className: "text-xl font-bold tracking-[0.12em]" },
  { name: "Dunmore Gazette", className: "font-display text-2xl" },
  { name: "Atlas Lantern", className: "text-lg font-light tracking-wide" },
  { name: "SABLEWIND", className: "font-mono text-base font-medium tracking-[0.18em]" },
] as const

export function PressMarquee() {
  const t = useTranslations("home.press")
  return (
    <section aria-labelledby="home-press" className="press-band pt-16 pb-20 sm:pt-20 sm:pb-24">
      <h2 id="home-press" className="type-overline text-center text-muted-foreground">
        {t("title")}
      </h2>
      <div className="press-marquee mt-6">
        <label className="press-pause">
          <input type="checkbox" className="peer sr-only" aria-label={t("pause")} />
          <span aria-hidden="true" className="press-pause-icon" />
        </label>
        <div className="fade-inline overflow-hidden">
          <div className="marquee">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1 ? "true" : undefined} className="flex shrink-0 items-center">
                {WORDMARKS.map((mark) => (
                  <li key={mark.name} lang="en" className={cn("px-8 whitespace-nowrap text-muted-foreground sm:px-12", mark.className)}>
                    {mark.name}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

