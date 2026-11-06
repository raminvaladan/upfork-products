"use client"

import { AlertTriangle, ExternalLink, Palette, RotateCcw, Search, ShieldAlert } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { IntentLink } from "@/components/site/intent-link"
import { openPanel, type PanelProps } from "@/components/site/panels/open"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { accessibleTo, exampleHref, groupedRoutes, LOCALES, splitLocale, toLabelKey, type DemoRole, type Route, type RouteGroup } from "@/config/routes"
import { PRESET_IDS } from "@/config/theme"
import { siteConfig } from "@/config/site"
import { configureNetwork, networkOptions } from "@/lib/api/client"
import { useDemoDataIsPersistent } from "@/lib/api/hooks"
import { resetDemoData } from "@/lib/api/operations"
import { checkPersistence } from "@/lib/api/overlay-store"
import { localeInfo, type Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"
import { useRoleStore } from "@/stores/shell"
import { useThemeStore } from "@/stores/theme"

const ROLES: DemoRole[] = ["guest", "traveler", "admin"]
const GROUP_KEYS: Record<RouteGroup, "site" | "booking" | "auth" | "account" | "admin" | "system"> = { Site: "site", Booking: "booking", Auth: "auth", Account: "account", Admin: "admin", System: "system" }

function Segmented<T extends string>({ label, options, value, onChange, optionLabel }: { label: string; options: readonly T[]; value: T; onChange: (next: T) => void; optionLabel: (option: T) => string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-muted p-1">
      {options.map((option) => (
        <button key={option} type="button" role="radio" aria-checked={option === value} onClick={() => onChange(option)} className="min-h-9 rounded-md px-2 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-xs">
          {optionLabel(option)}
        </button>
      ))}
    </div>
  )
}

/**
 * The floating pill's sheet (§4, §12 row 66), only when NEXT_PUBLIC_DEMO_MODE=true: every route in the registry, grouped, so a buyer can
 * walk the whole template; the role, preset and language switches; reset; the error-state switch; and the one "Get Karvan" link. The
 * real header stays a clean travel site. None of this code loads unless someone opens it, and the registry arrives with it.
 */
export function DemoNavigator({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("demo")
  const label = useTranslations() as unknown as (key: string) => string
  const locale = useLocale() as Locale
  const router = useRouter()
  const pathname = usePathname()
  const role = useRoleStore((state) => state.role)
  const setRole = useRoleStore((state) => state.setRole)
  const preset = useThemeStore((state) => state.preset)
  const setPreset = useThemeStore((state) => state.setPreset)
  const resolved = useThemeStore((state) => state.resolved)
  const persistent = useDemoDataIsPersistent()
  const [query, setQuery] = useState("")
  const [errors, setErrors] = useState(() => networkOptions().errorRate > 0)

  useEffect(() => {
    if (open) checkPersistence()
  }, [open])

  const needle = query.trim().toLocaleLowerCase()
  const groups = groupedRoutes()
    .map(({ group, routes }) => ({
      group,
      routes: routes.filter((route) => !needle || route.path.toLocaleLowerCase().includes(needle) || label(toLabelKey(route.id)).toLocaleLowerCase().includes(needle)),
    }))
    .filter(({ routes }) => routes.length > 0)
  const total = groups.reduce((sum, { routes }) => sum + routes.length, 0)

  const rowHref = (route: Route) => {
    const href = exampleHref(route, "en")
    return href ? splitLocale(href).path : undefined
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="start" data-demo-navigator="" data-lenis-prevent="" className="gap-0 data-[side=start]:w-full data-[side=start]:sm:max-w-md">
        <SheetHeader className="border-b pe-14">
          <SheetTitle>{t("title")}</SheetTitle>
          <SheetDescription>{t("description", { count: total })}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <section className="flex flex-col gap-3 border-b p-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("role")}</span>
              <Segmented
                label={t("role")}
                options={ROLES}
                value={role}
                optionLabel={(option) => t(`roles.${option}`)}
                // The session store moves <html>'s data-role itself, so the header changes at once and the boot script agrees on the next load.
                onChange={(next) => setRole(next)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("language")}</span>
              <Segmented
                label={t("language")}
                options={LOCALES}
                value={locale}
                optionLabel={(option) => localeInfo(option).label}
                onChange={(next) => {
                  if (next !== locale) router.replace(`${pathname}${window.location.search}`, { locale: next, scroll: false })
                }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{t("preset")}</span>
              <div role="radiogroup" aria-label={t("preset")} className="grid grid-cols-3 gap-1.5">
                {PRESET_IDS.map((id) => (
                  <button key={id} type="button" role="radio" aria-checked={id === preset} data-preset={id} onClick={() => setPreset(id)} className={cn(resolved === "dark" && "dark", "flex min-h-11 items-center gap-2 rounded-control border bg-background px-2 text-[0.8125rem] text-foreground transition-colors duration-150 aria-checked:border-primary aria-checked:ring-1 aria-checked:ring-primary")}>
                    <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full bg-primary" />
                    <span className="truncate">{t(`presets.${id}`)}</span>
                  </button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="justify-start"
                onClick={() => {
                  onOpenChange(false)
                  void openPanel("customizer", locale)
                }}
              >
                <Palette aria-hidden="true" />
                {t("customize")}
              </Button>
            </div>
            <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="block font-medium">{t("errors")}</span>
                <span className="block text-xs text-muted-foreground">{t("errorsDetail")}</span>
              </span>
              <Switch
                checked={errors}
                data-demo-errors=""
                onCheckedChange={(checked) => {
                  setErrors(checked)
                  configureNetwork({ errorRate: checked ? 1 : 0 })
                }}
              />
            </label>
            {/* The page a thrown error lands on, shown without throwing (DECISIONS B8, P5b). */}
            <IntentLink href="/500" onClick={() => onOpenChange(false)} className="-mt-2 self-start text-[0.8125rem] text-primary-text underline-offset-4 hover:underline" data-demo-error-page="">
              {t("errorPage")}
            </IntentLink>
            <div className="flex flex-col gap-2">
              {persistent ? null : (
                <p role="status" data-demo-not-persistent="" className="flex items-start gap-2 rounded-control bg-warning-soft p-2.5 text-xs leading-snug text-warning-text">
                  <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {t("notPersistent")}
                </p>
              )}
              <AlertDialog>
                <AlertDialogTrigger render={<Button variant="outline" size="sm" className="w-full" data-demo-reset="" />}>
                  <RotateCcw aria-hidden="true" />
                  {t("reset")}
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("resetTitle")}</AlertDialogTitle>
                    <AlertDialogDescription>{t("resetBody")}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      data-demo-reset-confirm=""
                      onClick={() => {
                        resetDemoData()
                        toast.success(t("resetDone"))
                      }}
                    >
                      {t("resetConfirm")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <a href={siteConfig.links.get} target="_blank" rel="noreferrer" data-get-karvan="" className={cn(buttonVariants({ size: "sm" }), "w-full")}>
                {t("get")}
                <ExternalLink aria-hidden="true" />
              </a>
            </div>
          </section>

          <section className="p-4">
            <div className="relative mb-3">
              <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("search")} placeholder={t("search")} className="ps-9" />
            </div>
            {groups.map(({ group, routes }) => (
              <div key={group} className="mb-4" data-demo-group={group}>
                <h3 className="type-overline mb-1 text-muted-foreground">
                  {t(`groups.${GROUP_KEYS[group]}`)} <span className="tabular-nums">{`(${routes.length})`}</span>
                </h3>
                <ul className="flex flex-col">
                  {routes.map((route) => {
                    const href = rowHref(route)
                    const allowed = accessibleTo(role, route)
                    const inner = (
                      <>
                        <span className="min-w-0 flex-1 truncate">{label(toLabelKey(route.id))}</span>
                        {allowed ? null : <ShieldAlert aria-label={t("needsRole")} className="size-3.5 shrink-0 text-warning-text" />}
                        <span dir="ltr" className="max-w-[45%] truncate text-[0.6875rem] text-muted-foreground">
                          {route.path}
                        </span>
                      </>
                    )
                    return (
                      <li key={route.id} data-route-status={route.status}>
                        {href && route.kind !== "handler" ? (
                          <IntentLink href={href} onClick={() => onOpenChange(false)} className="flex min-h-10 items-center gap-2 rounded-control px-2 text-sm transition-colors duration-150 hover:bg-muted">
                            {inner}
                          </IntentLink>
                        ) : (
                          <a href={href ?? route.path} className="flex min-h-10 items-center gap-2 rounded-control px-2 text-sm transition-colors duration-150 hover:bg-muted">
                            {inner}
                          </a>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
            {total === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("noRoutes")}</p> : null}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
