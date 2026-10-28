"use client"

import { Eye, EyeOff } from "lucide-react"

import { HeaderButton } from "@/components/shell/header-button"
import { usePrivacy } from "@/components/theme/privacy-provider"
import { useModKey } from "@/hooks/use-platform"

/** Privacy mode (§10.2): hides every <Money> on screen. Also ⌘. / Ctrl+. anywhere. */
export function PrivacyToggle() {
  const { hidden, toggle } = usePrivacy()
  const mod = useModKey()
  return (
    <HeaderButton
      label={hidden ? "Show amounts" : "Hide amounts"}
      shortcut={[mod, "."]}
      aria-pressed={hidden}
      onClick={toggle}
      data-testid="privacy-toggle"
      className={hidden ? "text-foreground" : undefined}
    >
      {hidden ? <EyeOff strokeWidth={1.75} /> : <Eye strokeWidth={1.75} />}
    </HeaderButton>
  )
}
