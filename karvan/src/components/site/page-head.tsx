import { getTranslations } from "next-intl/server"

import { IntentLink } from "@/components/site/intent-link"

/** The top of a page with no photograph: where you are, its name, and a sentence. The crumb says what the small overline would have said, and is a way back. */
export async function PageHead({ title, lead, size = "xl" }: { title: string; lead?: string; size?: "xl" | "lg" }) {
  const t = await getTranslations("destinations.breadcrumb")
  return (
    <header className="container-marketing dest-index-head">
      <nav aria-label={t("label")} className="text-[0.8125rem] text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <IntentLink href="/" className="underline-offset-4 hover:underline">
              {t("home")}
            </IntentLink>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <h1 className={size === "xl" ? "type-display-xl" : "type-display-lg"}>{title}</h1>
      {lead ? <p className="type-body-lg max-w-2xl text-muted-foreground">{lead}</p> : null}
    </header>
  )
}
