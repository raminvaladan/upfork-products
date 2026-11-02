"use client"

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { useLocale } from "next-intl"
import { Toaster as Sonner, type ToasterProps } from "sonner"

import { directionOf, type Locale } from "@/lib/i18n/locales"
import { useThemeStore } from "@/stores/theme"

/** Toasts follow the store's theme and sit at the logical bottom-end corner, which mirrors in RTL (brief §13). */
const Toaster = ({ ...props }: ToasterProps) => {
  const mode = useThemeStore((state) => state.mode)
  const dir = directionOf(useLocale() as Locale)

  return (
    <Sonner
      theme={mode}
      dir={dir}
      position={dir === "rtl" ? "bottom-left" : "bottom-right"}
      className="toaster group"
      // Above whatever floats at the bottom edge: `--dock-h` is measured by the (site) layout's Dock, and is 0 elsewhere.
      offset={{ bottom: "calc(var(--dock-h, 0px) + 1rem)" }}
      mobileOffset={{ bottom: "calc(var(--dock-h, 0px) + 0.75rem)" }}
      icons={{
        success: <CircleCheckIcon className="size-4 text-success-text" />,
        info: <InfoIcon className="size-4 text-info-text" />,
        warning: <TriangleAlertIcon className="size-4 text-warning-text" />,
        error: <OctagonXIcon className="size-4 text-destructive-text" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-base)",
          fontFamily: "var(--app-sans)",
        } as React.CSSProperties
      }
      toastOptions={{ classNames: { toast: "cn-toast" } }}
      {...props}
    />
  )
}

export { Toaster }
