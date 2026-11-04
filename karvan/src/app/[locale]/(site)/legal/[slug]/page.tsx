import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { ArticleToc } from "@/components/site/editorial/article-toc"
import { PrintButton } from "@/components/site/editorial/print-button"
import { FailureGate } from "@/components/site/failure-gate"
import { IntentLink } from "@/components/site/intent-link"
import { siteConfig } from "@/config/site"
import { legalDocs, storageKeys } from "@/lib/content/legal"
import { THIRD_PARTIES } from "@/lib/content/legal/third-parties"
import type { LegalBlock, LegalSlug } from "@/lib/content/types"
import { addDays, demoToday } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { FREE_CANCELLATION_DAYS, refundTiers } from "@/lib/pricing"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export const revalidate = 86_400
export const dynamicParams = false

const SLUGS = Object.keys(legalDocs) as LegalSlug[]

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => SLUGS.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/legal/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  const doc = legalDocs[slug as LegalSlug]
  if (!doc) return {}
  return pageMeta({ locale, path: `/legal/${slug}`, title: doc.title[locale], description: doc.lead[locale] })
}

/** The four legal pages, one template. The refund, storage and third-party tables are drawn here from what the code holds, so the text can't drift from it (`tests/unit/legal.spec.ts`). A server component with one small island: the print button. */
export default async function LegalPage({ params }: PageProps<"/[locale]/legal/[slug]">) {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const doc = legalDocs[slug as LegalSlug]
  if (!doc) notFound()
  const t = await getTranslations("legal")
  const updated = addDays(demoToday(), -doc.updatedDaysAgo)
  const prefix = locale === "fa" ? "/fa" : ""
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(prefix || "/") },
            { "@type": "ListItem", position: 2, name: doc.title[locale], item: absolute(`${prefix}/legal/${slug}`) },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <article className="legal-page pb-16" data-legal-page={slug}>
          <header className="container-marketing dest-index-head">
            <nav aria-label={t("crumbLabel")} className="legal-screen-only text-[0.8125rem] text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <IntentLink href="/" className="underline-offset-4 hover:underline">
                    {t("crumbHome")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page">{doc.title[locale]}</li>
              </ol>
            </nav>
            <h1 className="type-display-lg article-title">{doc.title[locale]}</h1>
            <p className="type-body-lg article-dek text-muted-foreground">{doc.lead[locale]}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-sm text-muted-foreground" data-legal-updated="">
                {t("updated", { date: formatDay(locale, updated, "long") })}
              </p>
              <PrintButton label={t("print")} />
            </div>
          </header>
          <div className="container-marketing article-grid" data-has-toc="">
            <aside className="article-side legal-screen-only">
              <ArticleToc entries={doc.sections.map((section) => ({ id: section.id, text: section.title[locale] }))} label={t("toc")} />
            </aside>
            <div className="article-main" data-article-body="">
              <div className="longform">
                {doc.sections.map((section) => (
                  <section key={section.id} aria-labelledby={section.id}>
                    <h2 id={section.id}>{section.title[locale]}</h2>
                    {section.blocks.map((block, index) => (
                      <Block key={index} block={block} locale={locale} t={t} />
                    ))}
                  </section>
                ))}
              </div>
            </div>
          </div>
        </article>
      </FailureGate>
    </>
  )
}

function Block({ block, locale, t }: { block: LegalBlock; locale: Locale; t: Awaited<ReturnType<typeof getTranslations<"legal">>> }) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text[locale]}</p>
    case "list":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item.en}>{item[locale]}</li>
          ))}
        </ul>
      )
    case "note":
      return (
        <aside className="lf-tip" data-legal-note="">
          <p>{block.text[locale]}</p>
        </aside>
      )
    case "table":
      return block.table === "storage" ? (
        <StorageTable locale={locale} t={t} />
      ) : block.table === "refunds" ? (
        <RefundsTable locale={locale} t={t} />
      ) : (
        <ThirdPartiesTable locale={locale} t={t} />
      )
  }
}

function StorageTable({ locale, t }: { locale: Locale; t: Awaited<ReturnType<typeof getTranslations<"legal">>> }) {
  return (
    <div className="legal-table-box" tabIndex={0} role="group" aria-label={t("storage.caption")} data-legal-table="storage">
      <table className="legal-table">
        <caption className="sr-only">{t("storage.caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("storage.key")}</th>
            <th scope="col">{t("storage.where")}</th>
            <th scope="col">{t("storage.holds")}</th>
            <th scope="col">{t("storage.personal")}</th>
          </tr>
        </thead>
        <tbody>
          {storageKeys.map((row) => (
            <tr key={row.key}>
              <td dir="ltr" className="legal-key">
                <code>{row.key}</code>
              </td>
              <td>{row.where === "local" ? t("storage.local") : t("storage.session")}</td>
              <td>{row.holds[locale]}</td>
              <td>{row.personal ? t("storage.yes") : t("storage.no")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RefundsTable({ locale, t }: { locale: Locale; t: Awaited<ReturnType<typeof getTranslations<"legal">>> }) {
  const when = (fromDays: number, toDays: number | null) =>
    toDays === null ? t("refunds.moreThan", { days: formatNumber(locale, fromDays) }) : fromDays === 0 ? t("refunds.under", { days: formatNumber(locale, toDays + 1) }) : t("refunds.between", { from: formatNumber(locale, fromDays), to: formatNumber(locale, toDays) })
  const percent = (value: number) => t("refunds.percent", { value: formatNumber(locale, value) })
  const row = (free: boolean) =>
    refundTiers(free).map((tier) => (
      <tr key={`${free}-${tier.fromDays}`}>
        <td>{when(tier.fromDays, tier.toDays)}</td>
        <td>{percent(tier.refundPct)}</td>
      </tr>
    ))
  return (
    <div className="legal-table-box" tabIndex={0} role="group" aria-label={t("refunds.caption")} data-legal-table="refunds">
      <table className="legal-table">
        <caption className="sr-only">{t("refunds.caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("refunds.when")}</th>
            <th scope="col">{t("refunds.back")}</th>
          </tr>
        </thead>
        <tbody>{row(false)}</tbody>
        <tbody>
          <tr>
            <th scope="colgroup" colSpan={2}>
              {t("refunds.freeHead", { days: formatNumber(locale, FREE_CANCELLATION_DAYS) })}
            </th>
          </tr>
          {row(true)}
        </tbody>
      </table>
    </div>
  )
}

function ThirdPartiesTable({ locale, t }: { locale: Locale; t: Awaited<ReturnType<typeof getTranslations<"legal">>> }) {
  return (
    <div className="legal-table-box" tabIndex={0} role="group" aria-label={t("thirdParties.caption")} data-legal-table="third-parties">
      <table className="legal-table">
        <caption className="sr-only">{t("thirdParties.caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("thirdParties.host")}</th>
            <th scope="col">{t("thirdParties.what")}</th>
            <th scope="col">{t("thirdParties.when")}</th>
          </tr>
        </thead>
        <tbody>
          {THIRD_PARTIES.map((row) => (
            <tr key={row.host}>
              <td dir="ltr" className="legal-key">
                <code>{row.host}</code>
              </td>
              <td>{row.what[locale]}</td>
              <td>{row.when[locale]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
