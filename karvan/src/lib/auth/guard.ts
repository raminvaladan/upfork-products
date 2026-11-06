import type { DemoRole } from "@/config/routes"

/**
 * Which parts of the site need someone signed in, by prefix (§14, PLAN P5b). One table, read by the catch-all for routes that
 * aren't built yet and by `RouteGuard` in the account and console layouts, so P6a and P7a inherit it by putting their pages
 * under `(account)/account` and `(admin)/admin`. A new private prefix is one row here, and `tests/unit/auth.spec.ts` fails until
 * every registry route whose access isn't public is covered.
 */
export const GUARDS: readonly { prefix: string; needs: Exclude<DemoRole, "guest"> }[] = [
  { prefix: "/account", needs: "traveler" },
  { prefix: "/onboarding", needs: "traveler" },
  { prefix: "/admin", needs: "admin" },
]

/** The role a path needs, or null for a public one. The path has no locale. */
export function guardFor(path: string): Exclude<DemoRole, "guest"> | null {
  const found = GUARDS.find(({ prefix }) => path === prefix || path.startsWith(`${prefix}/`))
  return found?.needs ?? null
}

/** An admin may open a traveler's pages (the console's "view as customer"), a traveler not the console. */
export function allows(role: DemoRole, needs: Exclude<DemoRole, "guest">): boolean {
  if (role === "admin") return true
  return role === "traveler" && needs === "traveler"
}

/**
 * Where signing in lands without a `next`: a traveler on My Karvan's overview since P6a, an admin on the home until the console exists: `tests/unit/auth.spec.ts` fails once
 * `account.overview` or `admin.dashboard` is `built` and this still says "/", so P6a and P7a change it with their pages.
 */
export const LANDING: Record<Exclude<DemoRole, "guest">, string> = { traveler: "/account", admin: "/" }
export const landingFor = (role: Exclude<DemoRole, "guest">) => LANDING[role]
