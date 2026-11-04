import { getLocale, getTranslations } from "next-intl/server"

import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { IntentLink } from "@/components/site/intent-link"
import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { JournalCardData } from "@/lib/site/journal"

/** A story's card, on the index, under an article and on a help page. A server component, so 18 of them cost no script. The whole card is one link; equal heights come from the grid. */
export async function JournalCard({ card, variant = "grid", priority }: { card: JournalCardData; variant?: "grid" | "feature"; priority?: boolean }) {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("home.journal")
  const feature = variant === "feature"
  return (
    <article className="journal-card group/story" data-feature={feature ? "" : undefined}>
      <KarvanImage id={card.photoId} alt={card.alt} ratio={feature ? "16 / 9" : "16 / 10"} priority={priority} sizes={feature ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"} className="rounded-media" imgClassName="journal-photo" />
      <div className="journal-card-words">
        <p className="flex items-center gap-2 text-xs">
          <span className="type-overline text-primary-text">{t(`category.${card.category}` as "category.guides")}</span>
          <span aria-hidden="true" className="size-0.5 rounded-full bg-muted-foreground" />
          <span className="text-muted-foreground">{t("minutes", { count: card.minutes })}</span>
        </p>
        <h2 className={feature ? "type-h1" : "type-h4"}>
          <IntentLink href={`/journal/${card.slug}`} className="journal-card-link">
            {card.title}
          </IntentLink>
        </h2>
        <p className={feature ? "type-body-lg text-muted-foreground" : "type-body-sm line-clamp-3 text-muted-foreground"}>{card.excerpt}</p>
        <p className="mt-auto flex items-center gap-2 pt-1 text-[0.8125rem] text-muted-foreground">
          <PersonAvatar seed={card.avatarSeed} name={card.author} size="sm" />
          <span className="min-w-0 truncate">{card.author}</span>
          <span aria-hidden="true" className="size-0.5 rounded-full bg-muted-foreground" />
          <time dateTime={card.publishedOn} className="whitespace-nowrap">
            {formatDay(locale, card.publishedOn)}
          </time>
        </p>
      </div>
    </article>
  )
}
