"use client"

import { FileText, Image as ImageIcon, UploadCloud, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { useDropzone, type FileRejection } from "react-dropzone"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import { DROP_LIMITS, type DroppedFile } from "./dropzone"

const sizeText = (locale: Locale, bytes: number) => (bytes >= 1024 * 1024 ? `${formatNumber(locale, bytes / 1024 / 1024, { maximumFractionDigits: 1 })} MB` : `${formatNumber(locale, Math.max(1, Math.round(bytes / 1024)))} KB`)

/** The live dropzone, its own chunk. Each file's bar fills over about a second and a half, smoothly, then says it's ready. */
export function DropzoneLive({ id, label, files, onFiles, early, onBlobs }: { id: string; label: string; files: DroppedFile[]; onFiles: (files: DroppedFile[]) => void; early: File[]; onBlobs?: (files: { id: string; file: File }[]) => void }) {
  const t = useTranslations("admin.form.drop")
  const locale = useLocale() as Locale
  const [problems, setProblems] = useState<string[]>([])
  const latest = useRef(files)
  useEffect(() => {
    latest.current = files
  }, [files])
  const timers = useRef<number[]>([])

  const add = (accepted: File[], rejected: FileRejection[]) => {
    const room = DROP_LIMITS.files - latest.current.length
    const taken = accepted.slice(0, Math.max(0, room))
    const tooMany = accepted.length - taken.length
    const made = taken.map((file) => ({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`, name: file.name, size: file.size, type: file.type, progress: 0 }))
    const next = [...latest.current, ...made]
    onFiles(next)
    // The files themselves, for a page that keeps them in this browser (P7c's gallery, P6b.6's store).
    onBlobs?.(made.map((item, index) => ({ id: item.id, file: taken[index] as File })))
    const words = rejected.map(({ file, errors }) => t(errors[0]?.code === "file-too-large" ? "tooLarge" : errors[0]?.code === "too-many-files" ? "tooMany" : "wrongType", { name: file.name, count: DROP_LIMITS.files }))
    if (tooMany > 0) words.push(t("tooMany", { name: "", count: DROP_LIMITS.files }))
    setProblems(words)
    // Mock progress: steps of 8% every 120 ms, so each bar eases to full instead of jumping.
    for (const file of next.filter((item) => item.progress === 0)) {
      const timer = window.setInterval(() => {
        const current = latest.current
        const target = current.find((item) => item.id === file.id)
        if (!target || target.progress >= 1) return window.clearInterval(timer)
        onFiles(current.map((item) => (item.id === file.id ? { ...item, progress: Math.min(1, item.progress + 0.08) } : item)))
      }, 120)
      timers.current.push(timer)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop: add, accept: DROP_LIMITS.accept as never, maxSize: DROP_LIMITS.bytes, maxFiles: DROP_LIMITS.files })

  useEffect(() => {
    // A tick later, so the files land after this first render and not inside it.
    const first = early.length > 0 ? window.setTimeout(() => add(early, []), 0) : 0
    const list = timers.current
    return () => {
      window.clearTimeout(first)
      list.forEach((timer) => window.clearInterval(timer))
    }
    // The files dropped before the chunk arrived, once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-w-0">
      <p className="checkout-label" id={`${id}-label`}>
        {label}
      </p>
      <div {...getRootProps({ className: cn("kit-drop", isDragActive && "is-active"), "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-limits` })} data-dropzone="ready">
        <input {...getInputProps({ id, tabIndex: -1, "aria-label": label })} />
        <UploadCloud aria-hidden="true" className="size-6 text-muted-foreground" />
        <span className="text-sm font-medium">{isDragActive ? t("release") : t("prompt")}</span>
        <span id={`${id}-limits`} className="text-xs text-muted-foreground">
          {t("limits", { files: formatNumber(locale, DROP_LIMITS.files), size: 5 })}
        </span>
      </div>
      {problems.length > 0 ? (
        <ul className="kit-drop-problems" role="alert">
          {problems.map((problem, index) => (
            <li key={index}>{problem}</li>
          ))}
        </ul>
      ) : null}
      {files.length > 0 ? (
        <ul className="kit-drop-files" data-drop-files={files.length}>
          {files.map((file) => {
            const Icon = file.type === "application/pdf" ? FileText : ImageIcon
            const done = file.progress >= 1
            return (
              <li key={file.id} className="kit-drop-file" data-drop-file={done ? "ready" : "uploading"}>
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium" dir="auto">
                    {file.name}
                  </span>
                  <span className="kit-drop-bar" aria-hidden="true">
                    <span style={{ inlineSize: `${file.progress * 100}%` }} className={done ? "is-done" : undefined} />
                  </span>
                  <span className="block text-[0.6875rem] text-muted-foreground" aria-live="polite">
                    {done ? t("ready", { size: sizeText(locale, file.size) }) : t("uploading", { share: formatNumber(locale, file.progress, { style: "percent" }) })}
                  </span>
                </span>
                <button type="button" className="widget-tool" aria-label={t("remove", { name: file.name })} onClick={() => onFiles(files.filter((item) => item.id !== file.id))}>
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
      <p className="checkout-hint">{t("stays")}</p>
    </div>
  )
}
