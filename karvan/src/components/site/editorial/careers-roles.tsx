"use client"

import { ArrowUpRight } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"

import { Illustration } from "@/components/media/illustrations"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useUrlFilters } from "@/lib/site/use-url-filters"

import type { RoleView } from "./role-drawer"

const RoleDrawer = dynamic(() => import("./role-drawer").then((module) => module.RoleDrawer), { ssr: false })
const preloadDrawer = () => {
  void import("./role-drawer")
}

const KEYS = ["team", "where", "role"] as const

/**
 * The open roles, with filters, and a drawer with its own address so a role can be shared: `/careers?role=<slug>`. Opening pushes a history entry, so Back closes it and Esc goes through the same door. A link straight to a role opens it after hydration, on the page it belongs to. Focus goes back to the row that opened it, or to the list's heading when a link did.
 */
export function CareersRoles({ roles, afterApplying }: { roles: readonly RoleView[]; afterApplying: string }) {
  const t = useTranslations("careers.ui")
  const locale = useLocale() as Locale
  const [filters, set] = useUrlFilters(KEYS, { team: null, where: null, role: null })
  const [ever, setEver] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  // Whether this page pushed the entry the drawer is on: if it did, closing goes back, and if a link opened it, closing replaces.
  const pushed = useRef(false)
  const opener = useRef<HTMLElement | null>(null)

  const open = roles.find((role) => role.slug === filters.role) ?? null
  useEffect(() => {
    if (open) queueMicrotask(() => setEver(true))
  }, [open])

  const teams = useMemo(() => [...new Set(roles.map((role) => role.team))], [roles])
  const places = useMemo(() => [...new Set(roles.map((role) => role.where))], [roles])
  const shown = roles.filter((role) => (!filters.team || role.team === filters.team) && (!filters.where || role.where === filters.where))

  const close = () => {
    if (pushed.current) {
      pushed.current = false
      window.history.back()
    } else set({ role: null }, "replace")
  }

  return (
    <div data-careers-roles="">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
        <div role="group" aria-label={t("filterTeam")} className="flex flex-wrap gap-2" data-role-teams="">
          <button type="button" aria-pressed={!filters.team} className="filter-chip" onClick={() => set({ team: null })}>
            {t("allTeams")}
          </button>
          {teams.map((team) => (
            <button key={team} type="button" aria-pressed={filters.team === team} data-team={team} className="filter-chip" onClick={() => set({ team: filters.team === team ? null : team })}>
              {t(`teams.${team}`)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("filterWhere")} className="flex flex-wrap gap-2" data-role-places="">
          {places.map((where) => (
            <button key={where} type="button" aria-pressed={filters.where === where} data-where={where} className="filter-chip" onClick={() => set({ where: filters.where === where ? null : where })}>
              {t(`where.${where}`)}
            </button>
          ))}
        </div>
      </div>
      <h3 ref={heading} tabIndex={-1} role="status" aria-live="polite" className="mt-5 text-sm font-normal text-muted-foreground outline-none" data-role-count="">
        {t("count", { count: shown.length, shown: formatNumber(locale, shown.length) })}
      </h3>
      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center" data-roles-empty="">
          <Illustration name="suitcase" className="size-24" />
          <p className="type-h4">{t("emptyTitle")}</p>
          <p className="type-body-md max-w-prose text-muted-foreground">{t("emptyBody")}</p>
          <Button type="button" className="h-11" onClick={() => set({ team: null, where: null })}>
            {t("clear")}
          </Button>
        </div>
      ) : (
        <ul className="careers-list mt-2">
          {shown.map((role) => (
            <li key={role.slug}>
              <a
                href={`?role=${role.slug}`}
                className="careers-row"
                data-role-row={role.slug}
                onPointerEnter={preloadDrawer}
                onFocus={preloadDrawer}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return
                  event.preventDefault()
                  opener.current = event.currentTarget
                  pushed.current = true
                  set({ role: role.slug })
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="type-h5 block">{role.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{role.summary}</span>
                </span>
                <span className="careers-row-facts">
                  <span>{t(`teams.${role.team}`)}</span>
                  <span>{t(`where.${role.where}`)}</span>
                  <span>{t(`kinds.${role.kind}`)}</span>
                </span>
                <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {ever ? (
        <RoleDrawer
          role={open}
          afterApplying={afterApplying}
          onClose={close}
          returnFocus={() => {
            // The row may have been filtered out meanwhile: the list's heading always exists.
            const target = opener.current && opener.current.isConnected ? opener.current : heading.current
            opener.current = null
            return target
          }}
        />
      ) : null}
    </div>
  )
}
