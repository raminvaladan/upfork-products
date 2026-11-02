"use client"

import { Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { openPanel, preloadPanel } from "@/components/site/panels/open"
import type { Locale } from "@/lib/i18n/locales"
import { useShellUi } from "@/stores/shell-ui"

/**
 * The search console, folded into the bar (§7.2): once the page's console has scrolled away, the nav fades out and this pill takes
 * its place, and a click opens the same console in a sheet. It's absent on any page without a console.
 */
export function HeaderCompactSearch() {
  const t = useTranslations("shell.compactSearch")
  const locale = useLocale() as Locale
  const away = useShellUi((state) => state.consoleAway)
  return (
    <div data-away={away || undefined} className="pointer-events-none! absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 data-away:opacity-100 max-xl:hidden">
      <button
        type="button"
        tabIndex={away ? undefined : -1}
        aria-hidden={away ? undefined : true}
        data-away={away || undefined}
        className="flex h-11 items-center gap-3 rounded-full border border-[color-mix(in_oklab,currentColor_16%,transparent)] ps-4 pe-1.5 text-sm shadow-xs transition-[background-color] duration-150 hover:bg-(--header-hover) data-away:pointer-events-auto"
        onPointerEnter={() => preloadPanel("searchSheet", locale)}
        onClick={() => void openPanel("searchSheet", locale)}
      >
        <span className="font-medium">{t("where")}</span>
        <span aria-hidden="true" className="h-4 w-px bg-[color-mix(in_oklab,currentColor_18%,transparent)]" />
        <span className="opacity-75">{t("when")}</span>
        <span aria-hidden="true" className="h-4 w-px bg-[color-mix(in_oklab,currentColor_18%,transparent)]" />
        <span className="opacity-75">{t("who")}</span>
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
          <Search aria-hidden="true" className="size-4" />
        </span>
      </button>
    </div>
  )
}
