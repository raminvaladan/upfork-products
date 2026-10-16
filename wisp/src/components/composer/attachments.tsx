"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { FileArchiveIcon, FileIcon, FileJsonIcon, FileSpreadsheetIcon, FileTextIcon, XIcon } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { Attachment } from "@/lib/chat/types"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

export const ACCEPT = "image/*,.pdf,.doc,.docx,.txt,.zip,.csv,.json"

export interface PendingFile extends Attachment {
  /** 0–1 while "uploading" (simulated), 1 when ready. */
  progress: number
}

let n = 0
export function toPending(files: FileList | File[]): PendingFile[] {
  return [...files].map((f) => ({
    id: `f_${Date.now().toString(36)}${(++n).toString(36)}`,
    name: f.name || "pasted-image.png",
    size: f.size,
    type: f.type,
    url: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined,
    progress: 0,
  }))
}

export function fileSize(bytes: number, locale: string) {
  if (bytes < 1024) return `${formatNumber(bytes, locale)} B`
  if (bytes < 1024 ** 2) return `${formatNumber(bytes / 1024, locale, { maximumFractionDigits: 0 })} KB`
  return `${formatNumber(bytes / 1024 ** 2, locale, { maximumFractionDigits: 1 })} MB`
}

export function FileTypeIcon({ name, type, className }: { name: string; type: string; className?: string }) {
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  const Icon = ext === "zip" ? FileArchiveIcon : ext === "json" ? FileJsonIcon : ext === "csv" ? FileSpreadsheetIcon : ["txt", "doc", "docx", "pdf"].includes(ext) || type.includes("text") ? FileTextIcon : FileIcon
  return <Icon aria-hidden className={cn("size-4", className)} />
}

/** A ring that fills while the file uploads. */
function ProgressRing({ value }: { value: number }) {
  const r = 7
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 18 18" aria-hidden className="size-[18px] -rotate-90">
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--border)" strokeWidth="2" />
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--primary)" strokeWidth="2" strokeDasharray={c} strokeDashoffset={c * (1 - value)} strokeLinecap="round" className="transition-[stroke-dashoffset] duration-200" />
    </svg>
  )
}

/** The chips above the composer's text: thumbnail or type icon, name, size, progress, remove; images preview. */
export function AttachmentTray({ files, onRemove }: { files: PendingFile[]; onRemove: (id: string) => void }) {
  const t = useTranslations("composer")
  const locale = useLocale()
  const [preview, setPreview] = React.useState<PendingFile | null>(null)
  if (!files.length) return null
  return (
    <>
      <ul className="flex gap-2 overflow-x-auto px-3 pt-3 pb-1 [scrollbar-width:none]">
        {files.map((f) => (
          <li key={f.id} className="group/file relative flex h-14 max-w-56 shrink-0 items-center gap-2.5 rounded-xl border bg-background p-1.5 pe-8">
            {f.url ? (
              <button type="button" onClick={() => setPreview(f)} aria-label={t("previewFile", { name: f.name })} className="size-11 shrink-0 overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {/* eslint-disable-next-line @next/next/no-img-element -- an object URL of the visitor's own file */}
                <img src={f.url} alt="" className="size-full object-cover" />
              </button>
            ) : (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <FileTypeIcon name={f.name} type={f.type} />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium">{f.name}</span>
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                {f.progress < 1 && (
                  <span role="progressbar" aria-label={t("uploading", { name: f.name })} aria-valuenow={Math.round(f.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                    <ProgressRing value={f.progress} />
                  </span>
                )}
                {fileSize(f.size, locale)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              aria-label={t("removeFile", { name: f.name })}
              className="absolute end-1 top-1 inline-flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-8"
            >
              <XIcon className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-[min(56rem,calc(100vw-2rem))] p-2">
          <DialogTitle className="sr-only">{preview?.name}</DialogTitle>
          {/* eslint-disable-next-line @next/next/no-img-element -- the visitor's own file */}
          {preview?.url && <img src={preview.url} alt={preview.name} className="max-h-[80vh] w-full rounded-lg object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Fake upload progress: bigger files take a little longer. */
export function useSimulatedUpload(setFiles: React.Dispatch<React.SetStateAction<PendingFile[]>>) {
  return React.useCallback(
    (added: PendingFile[]) => {
      for (const f of added) {
        const steps = Math.min(14, 4 + Math.round(f.size / 400_000))
        let i = 0
        const tick = () => {
          i++
          setFiles((list) => list.map((x) => (x.id === f.id ? { ...x, progress: Math.min(1, i / steps) } : x)))
          if (i < steps) setTimeout(tick, 70 + Math.random() * 60)
        }
        setTimeout(tick, 60)
      }
    },
    [setFiles]
  )
}
