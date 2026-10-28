"use client"

import { usePathname, useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { usePrivacy } from "@/components/theme/privacy-provider"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { jumpTargets } from "@/lib/navigation"
import { rememberPage } from "@/lib/recent-pages"

/**
 * The shell's overlays (one open at a time) and its global keyboard shortcuts (§10.1–§10.3):
 * ⌘K / Ctrl+K palette · ⌘. / Ctrl+. privacy · ? shortcuts · G then F/C/N/T/B/A/E/I jumps.
 * ⌘B / Ctrl+B (sidebar) belongs to the SidebarProvider.
 */

export type ShellOverlay = "palette" | "notifications" | "customizer" | "assistant" | "shortcuts" | "changelog"

type ShellContextValue = {
  overlay: ShellOverlay | null
  isOpen: (name: ShellOverlay) => boolean
  /** Opens one overlay and closes any other. The assistant can start with a question already asked. */
  open: (name: ShellOverlay, options?: { prompt?: string }) => void
  close: () => void
  setOpen: (name: ShellOverlay, open: boolean) => void
  assistantPrompt: string | null
}

const ShellContext = React.createContext<ShellContextValue | null>(null)

/** Inputs, editors and open menus keep their keys: single-letter shortcuts never fire while one has focus. */
export function ownsKeys(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target.closest("input, textarea, select, [role=menu], [role=listbox], [role=dialog]")) return true
  return false
}

const JUMP_WINDOW_MS = 1200

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [overlay, setOverlay] = React.useState<ShellOverlay | null>(null)
  const [assistantPrompt, setAssistantPrompt] = React.useState<string | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const workspaceHref = useWorkspaceHref()
  const privacy = usePrivacy()

  React.useEffect(() => rememberPage(pathname), [pathname])

  const value = React.useMemo<ShellContextValue>(
    () => ({
      overlay,
      isOpen: (name) => overlay === name,
      open: (name, options) => {
        if (name === "assistant") setAssistantPrompt(options?.prompt ?? null)
        setOverlay(name)
      },
      close: () => setOverlay(null),
      setOpen: (name, open) => setOverlay((current) => (open ? name : current === name ? null : current)),
      assistantPrompt,
    }),
    [overlay, assistantPrompt],
  )

  // Latest values for the one listener below, so it is attached once.
  const latest = React.useRef({ overlay, privacy, router, workspaceHref })
  React.useEffect(() => {
    latest.current = { overlay, privacy, router, workspaceHref }
  })

  React.useEffect(() => {
    let jumpStartedAt = 0

    function onKeyDown(event: KeyboardEvent) {
      if (event.isComposing) return
      const { overlay, privacy, router, workspaceHref } = latest.current
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      // Checked before defaultPrevented: inside the palette, cmdk's vim bindings take Ctrl+K ("previous item") and
      // prevent its default, so Ctrl+K could open the palette but never close it.
      if (mod && !event.altKey && !event.shiftKey && key === "k") {
        event.preventDefault()
        setOverlay((current) => (current === "palette" ? null : "palette"))
        return
      }
      if (event.defaultPrevented) return
      if (mod && !event.altKey && key === ".") {
        event.preventDefault()
        const hidden = !privacy.hidden
        privacy.setHidden(hidden)
        toast(hidden ? "Amounts hidden" : "Amounts shown", { id: "privacy", duration: 1600 })
        return
      }
      if (mod || event.altKey || overlay || ownsKeys(event.target)) return

      if (event.key === "?") {
        event.preventDefault()
        setOverlay("shortcuts")
        return
      }
      if (jumpStartedAt && event.timeStamp - jumpStartedAt < JUMP_WINDOW_MS) {
        jumpStartedAt = 0
        const target = jumpTargets.find((item) => item.jump === key)
        if (target) {
          event.preventDefault()
          router.push(workspaceHref(target.href))
        }
        return
      }
      if (key === "g" && !event.shiftKey) jumpStartedAt = event.timeStamp
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return <ShellContext value={value}>{children}</ShellContext>
}

export function useShell() {
  const context = React.useContext(ShellContext)
  if (!context) throw new Error("useShell must be used inside <ShellProvider>")
  return context
}
