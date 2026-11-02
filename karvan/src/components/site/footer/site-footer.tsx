import { ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck, Star } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { getImageProps } from "next/image"

import { Logo } from "@/components/brand/logo"
import { BrandMark, type BrandMarkName } from "@/components/icons/marks"
import { buttonVariants } from "@/components/ui/button"
import { siteConfig } from "@/config/site"
import { photoAlt } from "@/lib/api/photos.server"
import { demoToday } from "@/lib/clock"
import { formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { Link } from "@/lib/i18n/navigation"
import { resolvePhoto } from "@/lib/mock/photos"
import type { ShellData } from "@/lib/site/shell-data"
import { cn } from "@/lib/utils"

import { FooterControls, FooterQr, Newsletter } from "./footer-bits"

type FooterLink = { href: string; label: string }
type Column = { id: string; title: string; links: FooterLink[] }

const SOCIALS: { name: BrandMarkName; href: string; label: string }[] = [
  { name: "instagram", href: siteConfig.social.instagram, label: "Instagram" },
  { name: "youtube", href: siteConfig.social.youtube, label: "YouTube" },
  { name: "tiktok", href: siteConfig.social.tiktok, label: "TikTok" },
  { name: "x", href: siteConfig.social.x, label: "X" },
  { name: "pinterest", href: siteConfig.social.pinterest, label: "Pinterest" },
  { name: "whatsapp", href: siteConfig.social.whatsapp, label: "WhatsApp" },
]

/** A footer link: `prefetch={false}` keeps a screenful of 40 links from fetching 40 routes (lesson 8.1). A click still navigates client-side. */
function FooterAnchor({ link }: { link: FooterLink }) {
  return (
    <Link href={link.href} prefetch={false} className="flex min-h-9 items-center text-sm text-night-muted transition-colors duration-150 hover:text-night-foreground max-md:min-h-11">
      {link.label}
    </Link>
  )
}

/**
 * The night footer (§7.5), six parts. A server component: its 40-odd links, its text and its photo cost no JavaScript at all. The islands
 * are the newsletter form, the QR code (on approach) and the language button. One list per column: a `<details>` on a phone, forced open and
 * without its summary from 768 up (`.footer-column` in shell.css), so a screenful of links isn't written twice into the document.
 */
export async function SiteFooter({ data }: { data: ShellData }) {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("footer")
  const year = demoToday().slice(0, 4)
  const { company } = siteConfig
  const topDestinations = [...data.destinations].sort((a, b) => b.tours - a.tours).slice(0, 8)

  const columns: Column[] = [
    {
      id: "destinations",
      title: t("columns.destinations"),
      links: [...topDestinations.map((item) => ({ href: `/destinations/${item.slug}`, label: item.name })), { href: "/destinations", label: t("links.allDestinations") }],
    },
    { id: "styles", title: t("columns.styles"), links: data.styles.map((style) => ({ href: `/travel-styles/${style.slug}`, label: style.name })) },
    {
      id: "company",
      title: t("columns.company"),
      links: [
        { href: "/about", label: t("links.about") },
        { href: "/careers", label: t("links.careers") },
        { href: "/about#press", label: t("links.press") },
        { href: "/partners", label: t("links.partners") },
        { href: "/gift-cards", label: t("links.gift") },
        { href: "/journal", label: t("links.journal") },
      ],
    },
    {
      id: "support",
      title: t("columns.support"),
      links: [
        { href: "/help", label: t("links.help") },
        { href: "/track-booking", label: t("links.track") },
        { href: "/contact", label: t("links.contact") },
        { href: "/legal/booking-conditions", label: t("links.bookingConditions") },
        { href: "/help/booking/travel-insurance", label: t("links.insurance") },
      ],
    },
    {
      id: "account",
      title: t("columns.account"),
      links: [
        { href: "/login", label: t("links.signIn") },
        { href: "/account/trips", label: t("links.trips") },
        { href: "/account/wishlist", label: t("links.wishlist") },
        { href: "/account/rewards", label: t("links.rewards") },
      ],
    },
  ]

  const desk = resolvePhoto("about-1")
  const { props: deskImage } = getImageProps({ src: desk.src, alt: photoAlt("about-1", locale), width: desk.width, height: desk.height, sizes: "(min-width: 1024px) 50vw, 100vw", quality: 70 })

  return (
    <footer className="site-footer band-night girih relative overflow-hidden" data-site-footer="">
      {/* 1. The band: the desk fades into the night through a mask, so there's no edge where they meet, in either direction. */}
      <section className="relative isolate">
        <div aria-hidden="true" className="footer-photo absolute inset-y-0 end-0 -z-10 w-full lg:w-3/5" style={{ backgroundColor: desk.dominant ?? undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- getImageProps: a plain img with next/image's srcset, and no client code */}
          <img {...deskImage} loading="lazy" decoding="async" className="size-full object-cover opacity-70" style={{ objectPosition: `${desk.focal[0]}% ${desk.focal[1]}%` }} />
        </div>
        {/* The route line: dots across the band's lower edge, fading out at both ends. It runs along the reading direction. */}
        <svg aria-hidden="true" viewBox="0 0 1200 80" preserveAspectRatio="none" className="footer-route mirror-rtl pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full text-night-primary">
          <path d="M0 62C180 18 320 74 520 46S860 8 1200 36" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="0.1 9" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="container-marketing py-14 lg:py-20">
          <div className="flex max-w-xl flex-col gap-5">
            <h2 className="type-h1">{t("cta.title")}</h2>
            <p className="type-body-lg text-night-muted">{t("cta.body")}</p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/plan-a-trip" prefetch={false} className={buttonVariants({ variant: "accent", size: "lg" })}>
                {t("cta.plan")}
              </Link>
              <Link href="/contact" prefetch={false} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-night-border text-night-foreground hover:bg-night-card")}>
                {t("cta.call")}
              </Link>
            </div>
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-night-muted">
              <li>
                <a href={`tel:${company.phone.replace(/\s/g, "")}`} className="flex min-h-11 items-center gap-2 transition-colors duration-150 hover:text-night-foreground">
                  <Phone aria-hidden="true" className="size-4" />
                  <span dir="ltr">{company.phone}</span>
                </a>
              </li>
              <li>
                <a href={siteConfig.social.whatsapp} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 transition-colors duration-150 hover:text-night-foreground">
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {t("whatsapp")}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Clock aria-hidden="true" className="size-4" />
                {t("cta.response")}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className="container-marketing relative z-1">
        {/* 2. Newsletter. */}
        <section className="grid gap-6 border-b border-night-border pt-6 pb-10 lg:grid-cols-2 lg:gap-12" aria-labelledby="footer-newsletter">
          <div>
            <h2 id="footer-newsletter" className="type-h3">
              {t("newsletter.title")}
            </h2>
            <p className="mt-2 max-w-md text-sm text-night-muted">{t("newsletter.body")}</p>
          </div>
          <Newsletter />
        </section>

        {/* 3. Link grid: five columns on a wide screen, accordions on a phone. */}
        <nav aria-label={t("linksLabel")} className="border-b border-night-border py-10">
          <div className="grid gap-x-8 md:grid-cols-3 md:gap-y-8 lg:grid-cols-5">
            {columns.map((column) => (
              <details key={column.id} className="footer-column group border-b border-night-border last:border-b-0 md:border-b-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 text-base font-medium [&::-webkit-details-marker]:hidden">
                  {column.title}
                  <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <h3 className="footer-column-title type-overline mb-3 hidden text-night-foreground">{column.title}</h3>
                <ul className="pb-3 md:pb-0">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </nav>

        {/* 4. Contact and trust, 5. App. */}
        <section className="grid gap-8 border-b border-night-border py-10 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="flex flex-col gap-3">
            <Logo variant="inverted" locale={locale} size={1.75} />
            <address className="flex flex-col gap-1 text-sm text-night-muted not-italic">
              <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(company.address.en)}`} target="_blank" rel="noreferrer" className="flex min-h-9 items-start gap-2 transition-colors duration-150 hover:text-night-foreground max-md:min-h-11">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {company.address[locale]}
              </a>
              <a href={`tel:${company.phone.replace(/\s/g, "")}`} className="flex min-h-9 items-center gap-2 transition-colors duration-150 hover:text-night-foreground max-md:min-h-11">
                <Phone aria-hidden="true" className="size-4 shrink-0" />
                <span dir="ltr">{company.phone}</span>
              </a>
              <a href={`mailto:${company.email}`} className="flex min-h-9 items-center gap-2 transition-colors duration-150 hover:text-night-foreground max-md:min-h-11">
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                <span dir="ltr">{company.email}</span>
              </a>
              <span className="flex min-h-9 items-center gap-2">
                <Clock aria-hidden="true" className="size-4 shrink-0" />
                {t("hours")}
              </span>
            </address>
          </div>
          <ul className="flex flex-col gap-2.5 text-sm text-night-muted">
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-night-primary" />
              {t("trust.licence", { number: company.tursabLicense })}
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-night-primary" />
              {t("trust.member")}
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-night-primary" />
              {t("trust.payment")}
            </li>
            <li className="flex items-start gap-2" data-footer-rating="">
              <Star aria-hidden="true" className="mt-0.5 size-4 shrink-0 fill-accent text-accent" />
              {t("trust.rating", { rating: formatRating(locale, data.totals.rating), count: formatNumber(locale, data.totals.reviews) })}
            </li>
          </ul>
          <div className="flex items-center gap-4">
            <FooterQr label={t("app.qr")} />
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-sm font-medium">{t("app.title")}</p>
              <a href="https://www.apple.com/app-store/" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-sm text-night-muted transition-colors duration-150 hover:text-night-foreground">
                <BrandMark name="apple" className="size-4" />
                {t("app.appStore")}
              </a>
              <a href="https://play.google.com/store" target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-sm text-night-muted transition-colors duration-150 hover:text-night-foreground">
                <span aria-hidden="true" className="size-0 border-y-[0.4375rem] border-s-[0.6875rem] border-y-transparent border-s-current" />
                {t("app.play")}
              </a>
            </div>
          </div>
        </section>

        {/* 6. Bottom bar. */}
        <section className="flex flex-col gap-3 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-night-muted">{t("copyright", { year: formatNumber(locale, Number(year), { useGrouping: false }), company: company.legalName[locale] })}</p>
            <ul className="flex flex-wrap gap-x-3 text-xs text-night-muted">
              {[
                { href: "/legal/terms", label: t("legal.terms") },
                { href: "/legal/privacy", label: t("legal.privacy") },
                { href: "/legal/cookies", label: t("legal.cookies") },
                { href: "/legal/booking-conditions", label: t("legal.booking") },
                { href: "/sitemap", label: t("legal.sitemap") },
                { href: "/credits", label: t("legal.credits") },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} prefetch={false} className="flex min-h-9 items-center transition-colors duration-150 hover:text-night-foreground max-md:min-h-11">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <FooterControls />
          <ul className="flex flex-wrap items-center gap-0.5">
            {SOCIALS.map((social) => (
              <li key={social.name} className="group/social relative">
                <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} className="grid size-11 place-items-center rounded-control text-night-muted transition-colors duration-150 hover:bg-night-card hover:text-night-foreground">
                  <BrandMark name={social.name} className="size-4.5" />
                </a>
                <span aria-hidden="true" className="pointer-events-none absolute start-1/2 bottom-full mb-1 hidden -translate-x-1/2 rounded-md bg-night-card px-2 py-1 text-xs whitespace-nowrap text-night-foreground shadow-md group-focus-within/social:block group-hover/social:block rtl:translate-x-1/2">
                  {social.label}
                </span>
              </li>
            ))}
            <li>
              <a href="#main-content" className="ms-1 flex min-h-11 items-center rounded-control px-2 text-[0.8125rem] whitespace-nowrap text-night-muted transition-colors duration-150 hover:bg-night-card hover:text-night-foreground">
                {t("backToTop")}
              </a>
            </li>
          </ul>
        </section>
      </div>
    </footer>
  )
}
