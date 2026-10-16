"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { CheckIcon, InfoIcon, PaperclipIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { fileSize } from "@/components/composer/attachments"
import { PROJECT_TINT } from "@/components/shell/sidebar"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { clock, newId, upsertProject, useWorkspace } from "@/lib/chat/store"
import type { Project } from "@/lib/chat/types"
import { ui, useUi } from "@/lib/ui"
import { cn } from "@/lib/utils"

const EMOJI = ["📁", "🧩", "🚀", "💡", "🎨", "📊", "🛠️", "📚", "✍️", "🧪", "🌍", "🍜", "🗺️", "🎯", "🔒", "💬", "🧠", "📈", "🏡", "🎵", "⚡", "🌱", "🧾", "🤝"]
const CATEGORIES = ["catCoding", "catWriting", "catAssignment", "catTour", "catFood", "catResearch", "catDesign"] as const

const field = "w-full rounded-lg border bg-background px-3 text-sm outline-none placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive"

function ProjectForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const t = useTranslations("project")
  const tc = useTranslations("common")
  const locale = useLocale()
  const [name, setName] = React.useState(project?.name ?? "")
  const [emoji, setEmoji] = React.useState(project?.emoji ?? "📁")
  const [color, setColor] = React.useState<Project["color"]>(project?.color ?? 1)
  const [category, setCategory] = React.useState<string | null>(project?.category ?? null)
  const [description, setDescription] = React.useState(project?.description ?? "")
  const [instructions, setInstructions] = React.useState(project?.instructions ?? "")
  const [files, setFiles] = React.useState(project?.files ?? [])
  const [touched, setTouched] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const valid = name.trim().length > 0

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    const p: Project = {
      id: project?.id ?? newId("p"),
      name: name.trim(),
      emoji,
      color,
      category,
      description: description.trim(),
      instructions: instructions.trim(),
      files,
      createdAt: project?.createdAt ?? clock(),
      members: project?.members ?? [],
    }
    upsertProject(p)
    toast.success(project ? t("saved", { name: p.name }) : t("created", { name: p.name }))
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-col">
      <div className="grid min-h-0 gap-4 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
        {!project && (
          <div className="flex gap-3 rounded-xl border bg-accent/40 p-3 text-sm">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">{t("calloutTitle")}</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">{t("calloutBody")}</p>
            </div>
          </div>
        )}
        <div className="flex items-end gap-3">
          <Popover>
            <PopoverTrigger aria-label={t("icon")} className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl text-xl outline-none focus-visible:ring-2 focus-visible:ring-ring", PROJECT_TINT[color])}>
              {emoji}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72" aria-label={t("icon")}>
              <p className="text-xs font-medium text-muted-foreground">{t("icon")}</p>
              <div className="mt-2 grid grid-cols-8 gap-1">
                {EMOJI.map((e) => (
                  <button key={e} type="button" aria-label={e} aria-pressed={emoji === e} onClick={() => setEmoji(e)} className={cn("flex size-8 items-center justify-center rounded-lg text-lg outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring", emoji === e && "bg-accent ring-1 ring-primary")}>
                    {e}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs font-medium text-muted-foreground">{t("color")}</p>
              <div className="mt-2 flex gap-2" role="radiogroup" aria-label={t("color")}>
                {([1, 2, 3, 4, 5] as const).map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`${t("color")} ${c}`} onClick={() => setColor(c)} className={cn("flex size-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring", PROJECT_TINT[c])}>
                    {color === c && <CheckIcon className="size-4" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <div className="grid flex-1 gap-1.5">
            <label htmlFor="project-name" className="text-sm font-medium">
              {t("name")}
            </label>
            <input id="project-name" autoFocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onBlur={() => setTouched(true)} placeholder={t("namePlaceholder")} aria-invalid={touched && !valid ? true : undefined} aria-describedby={touched && !valid ? "project-name-error" : undefined} className={cn(field, "h-10")} />
          </div>
        </div>
        {touched && !valid && (
          <p id="project-name-error" className="-mt-2 text-xs text-destructive">
            {t("nameRequired")}
          </p>
        )}
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">{t("category")}</legend>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(category === c ? null : c)} className={cn("h-8 rounded-full border px-3 text-[13px] font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", category === c && "border-primary/30 bg-accent text-accent-foreground")}>
                {t(c)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-1.5">
          <label htmlFor="project-description" className="text-sm font-medium">
            {t("description")}
          </label>
          <textarea id="project-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("descriptionPlaceholder")} className={cn(field, "resize-none py-2")} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="project-instructions" className="text-sm font-medium">
            {t("instructions")}
          </label>
          <textarea id="project-instructions" rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder={t("instructionsPlaceholder")} className={cn(field, "resize-none py-2")} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{t("files")}</p>
              <p className="text-xs text-muted-foreground">{t("filesHint")}</p>
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <PaperclipIcon className="size-3.5" />
              {t("addFiles")}
            </button>
            <input ref={fileRef} type="file" multiple className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => (setFiles((f) => [...f, ...[...(e.target.files ?? [])].map((x) => ({ name: x.name, size: x.size }))]), (e.target.value = ""))} />
          </div>
          {files.length > 0 && (
            <ul className="grid gap-1.5">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                  <PaperclipIcon className="size-3.5 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="text-xs text-muted-foreground">{fileSize(f.size, locale)}</span>
                  <button type="button" onClick={() => setFiles((list) => list.filter((_, j) => j !== i))} aria-label={`${tc("delete")} ${f.name}`} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                    <XIcon className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <DialogFooter className="border-t px-6 py-4">
        <button type="button" onClick={onDone} className="h-9 rounded-lg border px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
          {tc("cancel")}
        </button>
        <button type="submit" disabled={!valid} className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45">
          {project ? t("save") : t("create")}
        </button>
      </DialogFooter>
    </form>
  )
}

export function ProjectDialog({ open }: { open: boolean }) {
  const t = useTranslations("project")
  const dialog = useUi((s) => s.dialog)
  const id = dialog?.type === "project" ? dialog.id : undefined
  const project = useWorkspace((s) => (id ? s.projects[id] : undefined))
  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent className="flex max-h-[min(46rem,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-6 pt-5 pb-4 text-start">
          <DialogTitle>{project ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription className="sr-only">{t("calloutBody")}</DialogDescription>
        </DialogHeader>
        {open && <ProjectForm key={id ?? "new"} project={project} onDone={() => ui.close()} />}
      </DialogContent>
    </Dialog>
  )
}
