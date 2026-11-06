"use client"

import { lazy, Suspense, type ReactNode } from "react"

import { guardFor } from "@/lib/auth/guard"
import { usePathname } from "@/lib/i18n/navigation"

/** Loaded only for a private prefix: the 404's client parts ride in every page's first load, and the guard would add about 2.6 KB gzipped. */
const RouteGuard = lazy(() => import("@/components/auth/route-guard").then((module) => ({ default: module.RouteGuard })))

/**
 * The 404 for an address under a private prefix whose page isn't built yet (`/account/…`, `/admin/…`): the guard answers first, so a guest
 * is sent to sign in as they will be once the page exists, and a traveler at the console sees the same designed answer. Signed in with the
 * right role, the honest answer is still this 404. Until the guard's code arrives, its own markup hides the page for anyone the boot script
 * didn't mark as signed in, so nothing flashes.
 */
export function GuardedNotFound({ children }: { children: ReactNode }) {
  const needs = guardFor(usePathname())
  if (!needs) return children
  return (
    <Suspense
      fallback={
        <div data-guard={needs} data-guard-state="reading" className="contents">
          <div data-guard-body="" className="contents">
            {children}
          </div>
        </div>
      }
    >
      <RouteGuard needs={needs}>{children}</RouteGuard>
    </Suspense>
  )
}
