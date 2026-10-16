"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { CheckIcon, LanguagesIcon } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/config/locales"
import { HeaderButton } from "./header-button"

/** Native names with a check on the active one; Persian and Arabic switch the whole layout to right-to-left. */
export function useSetLocale() {
  const router = useRouter()
  const [, startTransition] = React.useTransition()
  return (id: Locale) => {
    const l = LOCALES.find((x) => x.id === id)!
    document.cookie = `${LOCALE_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.lang = id
    document.documentElement.dir = l.dir
    startTransition(() => router.refresh())
  }
}

export function LanguageMenu() {
  const t = useTranslations("shell")
  const locale = useLocale()
  const setLocale = useSetLocale()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <HeaderButton label={t("language")}>
          <LanguagesIcon />
        </HeaderButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{t("language")}</DropdownMenuLabel>
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l.id} lang={l.id} dir={l.dir} onSelect={() => l.id !== locale && setLocale(l.id)} aria-checked={l.id === locale} role="menuitemradio">
            <span className="flex-1">{l.name}</span>
            {l.id === locale && <CheckIcon className="text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
