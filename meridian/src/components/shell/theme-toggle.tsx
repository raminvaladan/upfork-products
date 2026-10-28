"use client"

import { Moon, Sun } from "lucide-react"
import * as React from "react"

import { HeaderButton } from "@/components/shell/header-button"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"

/**
 * Light ↔ dark (§10.2). The `.dark` class picks the icon, so the right one shows from the first paint. Each click
 * remounts the icon with a short turn-and-fade animation: an animation, not a transition, because next-themes switches
 * off every transition while the theme changes. Reduced motion makes it instant (globals.css).
 */
export function ThemeToggle() {
  const { resolvedMode, setMode } = useThemeCustomizer()
  const [turns, setTurns] = React.useState(0)
  const next = resolvedMode === "dark" ? "light" : "dark"

  return (
    <HeaderButton
      label={next === "dark" ? "Dark mode" : "Light mode"}
      onClick={() => {
        setTurns((count) => count + 1)
        setMode(next)
      }}
      data-testid="theme-toggle"
    >
      <span
        key={turns}
        className={
          turns > 0 ? "flex animate-in duration-(--dur-slow) ease-out fade-in-0 zoom-in-50 spin-in-90" : "flex"
        }
      >
        <Sun strokeWidth={1.75} className="dark:hidden" />
        <Moon strokeWidth={1.75} className="hidden dark:block" />
      </span>
    </HeaderButton>
  )
}
