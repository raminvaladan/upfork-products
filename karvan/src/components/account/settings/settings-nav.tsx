"use client"

import { Lock, SlidersHorizontal, UserRound, UserX } from "lucide-react"
import { useTranslations } from "next-intl"

import { AccountPageHead } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { usePathname } from "@/lib/i18n/navigation"

const SECTIONS = [
  { id: "profile", Icon: UserRound },
  { id: "security", Icon: Lock },
  { id: "preferences", Icon: SlidersHorizontal },
  { id: "privacy", Icon: UserX },
] as const

/** §9.11's four parts as links, one page each, so each has its own address and the browser's Back works between them. */
export function SettingsNav() {
  const t = useTranslations("account.settings.nav")
  const pathname = usePathname()
  return (
    <>
      <AccountPageHead title={t("title")} lead={t("lead")} />
      <nav aria-label={t("label")} className="settings-nav">
        <ul>
          {SECTIONS.map(({ id, Icon }) => {
            const href = `/account/settings/${id}`
            const current = pathname === href
            return (
              <li key={id}>
                <IntentLink href={href as never} aria-current={current ? "page" : undefined} className="settings-link" data-settings-link={id}>
                  <Icon aria-hidden="true" className="size-4" />
                  {t(id)}
                </IntentLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}
