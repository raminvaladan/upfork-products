import { createNavigation } from "next-intl/navigation"

import { routing } from "./routing"

/** Locale-aware Link, redirect and hooks. Pages use these, never next/link or next/navigation's own. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
