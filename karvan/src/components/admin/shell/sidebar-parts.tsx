"use client"

import { Building2, Check, ChevronsUpDown } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { useShellData } from "@/components/site/shell-context"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { siteConfig } from "@/config/site"
import { avatarSrc } from "@/lib/account/avatar"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/**
 * The workspace at the top (§10.1, "Karvan Journeys — Istanbul office"): the company's offices from `siteConfig.company.offices`. The demo
 * keeps one book for both, and choosing the other office says so rather than pretending its numbers changed.
 */
export function WorkspaceSwitcher({ folded }: { folded: boolean }) {
  const t = useTranslations("admin.shell.workspace")
  const locale = useLocale() as Locale
  const offices = siteConfig.company.offices
  const [current, setCurrent] = useState<string>(offices[0].id)
  const office = offices.find((item) => item.id === current) ?? offices[0]
  const company = siteConfig.company.shortName[locale]
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn("console-workspace", folded && "is-folded")}
        aria-label={folded ? t("label", { company, office: office.name[locale] }) : undefined}
        data-console-workspace=""
      >
        <span className="console-workspace-mark" aria-hidden="true">
          <Building2 className="size-4.5" />
        </span>
        {/* Named by what it shows, with the rest for a screen reader: an aria-label that didn't hold the two visible lines as one string was
            axe's label-content-name-mismatch, serious (P7b). Folded, the lines are hidden and the sr-only words still name it. */}
        <span className="console-nav-label min-w-0 flex-1 text-start">
          <span className="sr-only">{t("prefix")} </span>
          <span className="block truncate text-sm font-semibold">{company}</span>
          <span className="sr-only">{locale === "fa" ? "، " : ", "}</span>
          <span className="block truncate text-xs text-muted-foreground">{office.name[locale]}</span>
          <span className="sr-only">{t("suffix")}</span>
        </span>
        <ChevronsUpDown aria-hidden="true" className="console-nav-label size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-72" data-console-workspace-menu="">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
          {offices.map((item) => (
            <DropdownMenuItem
              key={item.id}
              className="min-h-11 gap-2.5"
              onClick={() => {
                if (item.id === current) return
                setCurrent(item.id)
                toast(t("switched", { office: item.name[locale] }), { description: t("oneBook") })
              }}
              data-workspace-option={item.id}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-control bg-muted" aria-hidden="true">
                <Building2 className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{company}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.name[locale]}</span>
              </span>
              {item.id === current ? <Check aria-label={t("current")} className="size-4 text-primary-text" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <p className="px-2 py-1.5 text-xs leading-snug text-muted-foreground">{t("oneBook")}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Who is signed in, with their role: the demo's owner from the shell's data. The avatar menu in the top bar is where they sign out. */
export function UserCard({ folded }: { folded: boolean }) {
  const t = useTranslations("admin.shell")
  const { people } = useShellData()
  return (
    <div className={cn("console-user", folded && "is-folded")} data-console-user="">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarSrc(null, people.admin.seed)} alt="" width={32} height={32} className="size-8 shrink-0 rounded-full bg-muted" />
      <span className="console-nav-label min-w-0 flex-1">
        <span className="block truncate text-[0.8125rem] font-semibold">{people.admin.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{t("role")}</span>
      </span>
      {folded ? <span className="sr-only">{`${people.admin.name}, ${t("role")}`}</span> : null}
    </div>
  )
}
