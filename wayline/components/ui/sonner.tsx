"use client"

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { useIsDark, useUi } from "@/lib/ui-store"

const Toaster = ({ ...props }: ToasterProps) => {
  const dark = useIsDark()
  const dir = useUi((s) => s.dir)
  return (
    <Sonner
      theme={dark ? "dark" : "light"}
      dir={dir}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-success-fg" />,
        info: <InfoIcon className="size-4 text-info-fg" />,
        warning: <TriangleAlertIcon className="size-4 text-warning-fg" />,
        error: <OctagonXIcon className="size-4 text-critical-fg" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--surface-raised)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{ classNames: { toast: "!shadow-float !font-sans", description: "!text-muted-foreground", actionButton: "!bg-signal !text-on-signal !font-medium" } }}
      {...props}
    />
  )
}

export { Toaster }
