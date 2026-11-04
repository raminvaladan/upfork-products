import { ExternalLink } from "lucide-react"
import { getMessages, getTranslations } from "next-intl/server"
import { getImageProps } from "next/image"

import { CreditsFilter } from "@/components/site/editorial/credits-filter"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { photoAlt } from "@/lib/api/photos.server"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import type { CreditsData } from "@/lib/photo-credits"
import { JsonLd } from "@/lib/seo/json-ld"

const FAMILY_ORDER = ["CC BY-SA", "CC BY", "CC0", "Public domain"]

/**
 * How the licences' obligations are met: every photographer, licence, link and change. All of it is the server's HTML, so it's reachable with no script and by a crawler; the filter only hides rows, and a hidden lazy picture isn't fetched. Thumbnails take one size and no `srcset`: 280 long attributes would be most of the document.
 */
export async function CreditsView({ locale, data }: { locale: Locale; data: CreditsData }) {
  const [messages, t] = await Promise.all([getMessages(), getTranslations("credits")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  // These three come from the image build in English, so the page has its own words for them in each language; a new one still shows.
  const otherText = (name: string) => (name.startsWith("Avatars") ? t("othersText.avatars") : name.startsWith("Brand") ? t("othersText.brands") : name.startsWith("Illustrations") ? t("othersText.drawings") : null)
  const placeholders = data.mode === "placeholders"
  const families = FAMILY_ORDER.filter((id) => data.counts[id]).map((id) => ({ id, label: id === "Public domain" ? t("publicDomain") : id, count: data.counts[id] as number }))
  const thumb = (slot: string) => {
    const photo = resolvePhoto(slot)
    const { props } = getImageProps({ src: photo.src, alt: "", width: 160, height: 120, quality: 60, sizes: "160px" })
    return { src: props.src, dominant: photo.dominant, position: `${photo.focal[0]}% ${photo.focal[1]}%` }
  }
  return (
    <LazyIntl messages={{ credits: { ui: messages.credits.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
            { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/credits" : "/credits") },
          ],
        }}
      />
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: ".credit-row{display:grid!important}" }} />
      </noscript>
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-credits-page="" data-mode={data.mode}>
          <PageHead title={t("heading")} lead={t("lead", { photos: formatNumber(locale, data.photos.length) })} />
          <div className="container-marketing mt-6">
            {placeholders ? (
              <p role="status" className="lf-tip mb-6" data-credits-placeholders="">
                {t("placeholders")}
              </p>
            ) : null}
            <p className="type-body-md mb-6 max-w-3xl text-muted-foreground">{t("explain")}</p>
            <CreditsFilter families={families} total={data.photos.length}>
              <ul className="credits-list" data-credits-list="">
                {data.photos.map((photo) => {
                  const slot = photo.slots[0] as string
                  const image = thumb(slot)
                  const alt = photoAlt(slot, locale)
                  return (
                    <li key={photo.key} className="credit-row" data-credit={photo.key} data-family={photo.family}>
                      <span className="credit-thumb" style={{ backgroundColor: image.dominant ?? undefined }}>
                        {placeholders ? null : (
                          // eslint-disable-next-line @next/next/no-img-element -- getImageProps with one fixed size: see the comment above
                          <img src={image.src} alt={alt} width={160} height={120} loading="lazy" decoding="async" style={{ objectPosition: image.position }} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="credit-title">
                          <a href={photo.pageUrl} target="_blank" rel="noreferrer" dir="auto">
                            {photo.title.replace(/\.[a-z]+$/i, "").replace(/_/g, " ")}
                            <ExternalLink aria-hidden="true" className="ms-1 inline size-3 opacity-60" />
                          </a>
                        </p>
                        <p className="credit-line">
                          <span className="credit-label">{t("by")}</span>{" "}
                          <bdi>
                            {photo.authorUrl ? (
                              <a href={photo.authorUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                                {photo.author}
                              </a>
                            ) : (
                              photo.author
                            )}
                          </bdi>
                        </p>
                        <p className="credit-line">
                          <span className="credit-label">{t("licence")}</span>{" "}
                          <bdi>
                            {photo.licenceUrl ? (
                              <a href={photo.licenceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2" data-credit-licence="">
                                {photo.licence === "Public domain" ? t("publicDomain") : photo.licence}
                              </a>
                            ) : photo.licence === "Public domain" ? (
                              t("publicDomain")
                            ) : (
                              photo.licence
                            )}
                          </bdi>
                        </p>
                        <p className="credit-line" data-credit-changes="">
                          <span className="credit-label">{t("changes")}</span> {photo.changes === "Resized, cropped and recompressed to WebP" ? t("changesText") : photo.changes === "Resized and recompressed to WebP; cropped to fit where shown" ? t("changesFit") : photo.changes}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </CreditsFilter>

            <section aria-labelledby="credits-others" className="mt-14">
              <h2 id="credits-others" className="type-h2">
                {t("othersTitle")}
              </h2>
              <ul className="credits-others mt-6">
                {data.others.map((other) => (
                  <li key={other.name} className="about-value" data-credit-other="">
                    <h3 className="type-h5">
                      <a href={other.url} target="_blank" rel="noreferrer" dir="auto" className="underline-offset-4 hover:underline">
                        {other.name}
                      </a>
                    </h3>
                    <p className="type-body-sm text-muted-foreground">{otherText(other.name) ?? other.what}</p>
                    <p className="mt-auto text-[0.8125rem]">
                      <a href={other.licenceUrl} target="_blank" rel="noreferrer" dir="auto" className="underline underline-offset-2">
                        {other.licence}
                      </a>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
