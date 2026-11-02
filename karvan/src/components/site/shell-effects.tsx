"use client"

import { WifiOff } from "lucide-react"
import { useTranslations } from "next-intl"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useSyncExternalStore } from "react"
import { toast } from "sonner"

import { rehydrateShellStores } from "@/stores/shell"

/** Reads the stores once after mount, and says so when something reached for on intent couldn't load. */
export function ShellEffects() {
  const t = useTranslations("shell")
  useEffect(() => {
    rehydrateShellStores()
    const onFailed = () => toast.error(t("loadFailed"))
    window.addEventListener("karvan:load-failed", onFailed)
    return () => window.removeEventListener("karvan:load-failed", onFailed)
  }, [t])
  return null
}

/**
 * The line along the top of the window (§7.6). It starts on a click on an internal link and on anything loading on intent, and it
 * finishes when the path changes or the load ends. No Suspense trick: a click is the only moment we honestly know a wait began.
 */
export function RouteProgress() {
  const line = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const running = useRef(false)

  useEffect(() => {
    const element = line.current
    if (!element) return
    const start = () => {
      running.current = true
      element.setAttribute("data-state", "idle")
      void element.offsetWidth
      element.setAttribute("data-state", "running")
    }
    const finish = () => {
      if (!running.current) return
      running.current = false
      element.style.setProperty("--route-from", getComputedStyle(element).transform.match(/matrix\(([^,]+)/)?.[1] ?? "0.82")
      element.setAttribute("data-state", "done")
    }
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as HTMLElement).closest("a")
      if (!anchor || anchor.target === "_blank" || anchor.origin !== location.origin || anchor.hasAttribute("download")) return
      if (anchor.pathname === location.pathname) return
      start()
    }
    // In the capture phase: by the time a click bubbles to the document, next/link has called preventDefault on it.
    document.addEventListener("click", onClick, true)
    window.addEventListener("karvan:loading", start)
    window.addEventListener("karvan:loaded", finish)
    return () => {
      document.removeEventListener("click", onClick, true)
      window.removeEventListener("karvan:loading", start)
      window.removeEventListener("karvan:loaded", finish)
    }
  }, [])

  useEffect(() => {
    window.dispatchEvent(new Event("karvan:loaded"))
  }, [pathname])

  return <div ref={line} aria-hidden="true" className="route-progress" />
}

const subscribeOnline = (listener: () => void) => {
  window.addEventListener("online", listener)
  window.addEventListener("offline", listener)
  return () => {
    window.removeEventListener("online", listener)
    window.removeEventListener("offline", listener)
  }
}

/** A quiet note under the header while the connection is gone. What has already loaded keeps working. */
export function OfflineBanner() {
  const t = useTranslations("shell")
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  )
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(var(--header-h)+0.5rem)] z-35 flex justify-center px-3">
      {online ? null : (
        <p data-offline-banner="" className="dock-slide flex items-center gap-2 rounded-full bg-night px-4 py-2 text-[0.8125rem] font-medium text-night-foreground shadow-lg">
          <WifiOff aria-hidden="true" className="size-4 shrink-0" />
          {t("offline")}
        </p>
      )}
    </div>
  )
}
