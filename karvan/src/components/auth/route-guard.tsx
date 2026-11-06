"use client"

import { LockKeyhole, ShieldAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useSyncExternalStore, type ReactNode } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import type { DemoRole } from "@/config/routes"
import { allows } from "@/lib/auth/guard"
import { loginHref } from "@/lib/auth/next"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { useRoleStore } from "@/stores/shell"

const subscribe = (listener: () => void) => useRoleStore.persist.onFinishHydration(listener)
const hydratedNow = () => useRoleStore.persist.hasHydrated()

/** True once the session has been read from storage: before that, everyone looks like a guest, and nobody should be sent away yet. */
export function useSessionReady() {
  return useSyncExternalStore(subscribe, hydratedNow, () => false)
}

/**
 * The door for `/account/*`, `/onboarding` and `/admin/*` (`GUARDS` in `lib/auth/guard.ts`). A guest is sent to `/login?next=<this path>`
 * and comes back after signing in; a traveler at the console gets a designed answer, never a blank. Until the session has been read the
 * body is hidden by CSS from the boot script's `data-role`, so a signed-in visitor sees the page at once and a guest never sees it
 * flash. P6a and P7a: wrap your layout's children in `<RouteGuard needs="traveler">` or `"admin"`.
 */
export function RouteGuard({ needs, children }: { needs: Exclude<DemoRole, "guest">; children: ReactNode }) {
  const t = useTranslations("auth.guard")
  const ready = useSessionReady()
  const role = useRoleStore((state) => state.role)
  const signOut = useRoleStore((state) => state.signOut)
  const pathname = usePathname()
  const router = useRouter()
  const allowed = allows(role, needs)

  // A page with no shell (the 404) reads the session itself; reading it twice is harmless.
  useEffect(() => {
    if (!useRoleStore.persist.hasHydrated()) void useRoleStore.persist.rehydrate()
  }, [])

  useEffect(() => {
    if (!ready || role !== "guest") return
    router.replace(loginHref(`${pathname}${window.location.search}`) as never)
  }, [ready, role, pathname, router])

  if (ready && role === "traveler" && !allowed) {
    return (
      <div className="guard-answer" data-guard-answer="forbidden">
        <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent-text" aria-hidden="true">
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="type-h2">{t("forbiddenTitle")}</h1>
        <p className="type-body-md max-w-prose text-muted-foreground">{t("forbiddenBody")}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <IntentLink href="/" className={buttonVariants({ className: "h-11" })}>
            {t("home")}
          </IntentLink>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => {
              signOut()
              router.replace(loginHref(pathname) as never)
            }}
          >
            {t("asStaff")}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("demoHint")}</p>
      </div>
    )
  }

  return (
    <div data-guard={needs} data-guard-state={!ready ? "reading" : allowed ? "open" : "leaving"} className="contents">
      <div data-guard-wait="" className="guard-answer" role="status">
        <LockKeyhole aria-hidden="true" className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{t("checking")}</p>
      </div>
      <div data-guard-body="" className="contents">
        {children}
      </div>
    </div>
  )
}
