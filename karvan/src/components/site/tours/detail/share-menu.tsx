"use client"

import { Check, Link2, Mail, MessageCircle } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"

/** A LAN link has no `navigator.clipboard`, and that's where Ramin reviews this (docs/LESSONS.md, P4a.24): the Clipboard API if it's there, then a hidden textarea. */
async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Denied: try the old way.
  }
  const previous = document.activeElement as HTMLElement | null
  const area = document.createElement("textarea")
  area.value = text
  area.setAttribute("readonly", "")
  area.style.cssText = "position:fixed;inset-block-start:0;opacity:0"
  document.body.append(area)
  area.select()
  let done = false
  try {
    done = document.execCommand("copy")
  } catch {
    done = false
  }
  area.remove()
  previous?.focus({ preventScroll: true })
  return done
}

/** Copy link, WhatsApp, e-mail (§8.3). Plain links and a button: a menu that closes on Escape and an outside click, and arrow keys move through it. */
export function ShareMenu({ title, onClose }: { title: string; onClose: () => void }) {
  const t = useTranslations("tour.gallery")
  const box = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")
  const url = typeof window === "undefined" ? "" : window.location.href.split("#")[0]
  const text = encodeURIComponent(`${title} ${url}`)

  useEffect(() => {
    box.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true })
    const outside = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      if (!box.current?.contains(target) && !target.closest("[data-share]")) onClose()
    }
    // On the document: copying moves focus out of the menu and back, and Escape must work wherever it landed.
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", onEscape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", onEscape)
    }
  }, [onClose])

  const onKey = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    const items = [...(box.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])]
    const at = items.indexOf(document.activeElement as HTMLElement)
    items[(at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus()
  }

  const rowClass =
    "flex min-h-11 w-full items-center gap-2.5 rounded-control px-3 text-sm transition-colors duration-150 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
  return (
    <div
      ref={box}
      role="menu"
      aria-label={t("share")}
      onKeyDown={onKey}
      className="absolute end-0 top-full z-10 mt-2 w-56 rounded-base border border-border bg-popover p-1 text-popover-foreground shadow-lg"
      data-share-menu=""
    >
      <button
        type="button"
        role="menuitem"
        className={rowClass}
        data-share-copy={status}
        onClick={() => {
          void copyText(url).then((done) => setStatus(done ? "copied" : "failed"))
        }}
      >
        {status === "copied" ? (
          <Check aria-hidden="true" className="size-4 text-success-text" />
        ) : (
          <Link2 aria-hidden="true" className="size-4" />
        )}
        {status === "copied" ? t("copied") : status === "failed" ? t("copyFailed") : t("copyLink")}
      </button>
      <a
        role="menuitem"
        className={rowClass}
        href={`https://wa.me/?text=${text}`}
        target="_blank"
        rel="noreferrer"
        data-share-whatsapp=""
      >
        <MessageCircle aria-hidden="true" className="size-4" />
        {t("whatsapp")}
      </a>
      <a
        role="menuitem"
        className={rowClass}
        href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}
        data-share-email=""
      >
        <Mail aria-hidden="true" className="size-4" />
        {t("email")}
      </a>
      <span role="status" className="sr-only">
        {status === "copied" ? t("copied") : ""}
      </span>
    </div>
  )
}
