"use client"

import { UploadCloud } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useState, type DragEvent } from "react"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

const Live = dynamic(() => import("./dropzone-live").then((module) => module.DropzoneLive), { ssr: false })

/** P6a.11's limits: three files of 5 MB at most, a photo or a PDF. */
export const DROP_LIMITS = { files: 3, bytes: 5 * 1024 * 1024, accept: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"], "application/pdf": [".pdf"] } } as const

export type DroppedFile = { id: string; name: string; size: number; type: string; progress: number }

/**
 * A file drop (P7a's form kit; P7c's gallery and P7f's media library take it): react-dropzone, loaded when a pointer, a focus or a file
 * comes near. Files dropped on it before then are kept and handed over. Uploads are mock: a bar fills, nothing leaves the browser.
 */
export function Dropzone({ id, label, files, onFiles, onBlobs }: { id: string; label: string; files: DroppedFile[]; onFiles: (files: DroppedFile[]) => void; onBlobs?: (files: { id: string; file: File }[]) => void }) {
  const t = useTranslations("admin.form.drop")
  const locale = useLocale() as Locale
  const [wanted, setWanted] = useState(false)
  const [early, setEarly] = useState<File[]>([])
  if (wanted) return <Live id={id} label={label} files={files} onFiles={onFiles} early={early} onBlobs={onBlobs} />
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setEarly([...event.dataTransfer.files])
    setWanted(true)
  }
  return (
    <div className="min-w-0">
      <p className="checkout-label" id={`${id}-label`}>
        {label}
      </p>
      <div
        role="button"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-limits`}
        className="kit-drop"
        onPointerEnter={() => setWanted(true)}
        onFocus={() => setWanted(true)}
        onDragEnter={() => setWanted(true)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        data-dropzone="waiting"
      >
        <UploadCloud aria-hidden="true" className="size-6 text-muted-foreground" />
        <span className="text-sm font-medium">{t("prompt")}</span>
        <span id={`${id}-limits`} className="text-xs text-muted-foreground">
          {t("limits", { files: formatNumber(locale, DROP_LIMITS.files), size: 5 })}
        </span>
      </div>
    </div>
  )
}
