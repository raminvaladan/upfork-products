"use client"

import { ArrowDown, ArrowUp, Crosshair, ImagePlus, Star, Trash2, RotateCcw } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { useFieldArray, useWatch } from "react-hook-form"

import { Dropzone, type DroppedFile } from "@/components/forms/dropzone"
import { KarvanImage } from "@/components/media/karvan-image"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiQuery } from "@/lib/api/hooks"
import { loadPhotoLibrary, type BuilderBase, type LibraryPhoto } from "@/lib/api/catalog-ops"
import { putFile, removeFile } from "@/lib/account/file-store"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import { foldText } from "@/lib/site/text-search"
import { cn } from "@/lib/utils"

import { ErrorLine, PairField, TextBox, useProblem, type Form } from "./fields"
import { Sortable } from "./sortable"
import type { PhotoValues } from "./values"

/** The site's photographs, once a picker or the alt text needs them (a static file: no client bundle carries image-meta.json). */
export function useLibrary(enabled = true) {
  return useApiQuery(["photos", "library"], loadPhotoLibrary, { enabled, staleTime: Number.POSITIVE_INFINITY, retry: 1 })
}

const focalOf = (photo: PhotoValues): [number, number] => {
  if (photo.focal[0] >= 0) return photo.focal
  const own = resolvePhoto(photo.id).focal
  return [own[0], own[1]]
}

/** Step 2 (§10.7): the gallery in its order (the first is the cover), each photograph's crop and words, a video and uploads. */
export function MediaStep({ form, base }: { form: Form; base: BuilderBase }) {
  const t = useTranslations("adminBuilder.media")
  const locale = useLocale() as Locale
  const photos = useFieldArray({ control: form.control, name: "photos", keyName: "_key" })
  const values = useWatch({ control: form.control, name: "photos" }) as PhotoValues[]
  const destinationIds = useWatch({ control: form.control, name: "destinationIds" }) as string[]
  const [chosen, setChosen] = useState(0)
  const [picking, setPicking] = useState(false)
  const library = useLibrary()
  const problem = useProblem(form, "photos")
  const current = values[chosen] ?? values[0]
  const index = values[chosen] ? chosen : 0
  const libraryAlt = (id: string) => library.data?.find((photo) => photo.id === id)?.alt
  const move = (from: number, to: number) => {
    if (to < 0 || to >= values.length) return
    photos.move(from, to)
    setChosen(to)
  }
  const words = {
    instructions: t("dragHelp"),
    picked: (at: number) => t("picked", { at: formatNumber(locale, at) }),
    over: (at: number) => t("over", { at: formatNumber(locale, at) }),
    dropped: (at: number) => t("dropped", { at: formatNumber(locale, at) }),
    cancelled: t("cancelled"),
  }
  return (
    <div className="tb-media" data-step-media="">
      <div className="tb-media-head">
        <p className="text-[0.8125rem] text-muted-foreground">{t("lead", { count: values.length })}</p>
        <Button type="button" variant="outline" onClick={() => setPicking(true)} data-add-photos="">
          <ImagePlus aria-hidden="true" className="size-4" />
          {t("add")}
        </Button>
      </div>
      {values.length === 0 ? (
        <div className="tb-empty" data-gallery-empty="">
          <p className="text-sm font-semibold">{t("emptyTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("emptyBody")}</p>
          <Button type="button" onClick={() => setPicking(true)}>
            {t("add")}
          </Button>
        </div>
      ) : (
        <Sortable
          items={photos.fields.map((field, position) => ({ ...(values[position] ?? (field as unknown as PhotoValues)), id: (values[position] ?? (field as unknown as PhotoValues)).id }))}
          onMove={move}
          layout="grid"
          label={t("galleryLabel")}
          className="tb-gallery"
          words={words}
          handleLabel={(_, at) => t("handle", { at: formatNumber(locale, at + 1) })}
          renderItem={(photo, at, handle, state) => (
            <div className={cn("tb-tile", at === index && "is-chosen", state.dragging && "is-dragging")} data-photo-tile={photo.id} data-photo-index={at}>
              <button type="button" className="tb-tile-photo" onClick={() => setChosen(at)} aria-pressed={at === index} aria-label={t("choose", { at: formatNumber(locale, at + 1) })} data-focus="choose">
                <KarvanImage id={photo.id} alt="" sizes="(min-width: 1024px) 12rem, 45vw" ratio="4 / 3" focal={focalOf(photo)} />
              </button>
              {at === 0 ? (
                <span className="tb-cover-badge" data-cover-badge="">
                  <Star aria-hidden="true" className="size-3" />
                  {t("cover")}
                </span>
              ) : null}
              <div className="tb-tile-bar">
                {handle}
                <button type="button" className="tb-icon" onClick={() => move(at, at - 1)} disabled={at === 0} aria-label={t("earlier", { at: formatNumber(locale, at + 1) })} data-focus="earlier">
                  <ArrowUp aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                </button>
                <button type="button" className="tb-icon" onClick={() => move(at, at + 1)} disabled={at === values.length - 1} aria-label={t("later", { at: formatNumber(locale, at + 1) })} data-focus="later">
                  <ArrowDown aria-hidden="true" className="size-4" />
                </button>
                {at > 0 ? (
                  <button type="button" className="tb-icon" onClick={() => move(at, 0)} aria-label={t("makeCover", { at: formatNumber(locale, at + 1) })} data-focus="cover" data-make-cover={photo.id}>
                    <Star aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
                <button
                  type="button"
                  className="tb-icon ms-auto"
                  onClick={() => {
                    photos.remove(at)
                    setChosen(Math.max(0, Math.min(at, values.length - 2)))
                  }}
                  aria-label={t("remove", { at: formatNumber(locale, at + 1) })}
                  data-focus="remove"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          )}
        />
      )}
      <ErrorLine id="tb-photos-error" problem={problem} />
      {current ? (
        <section className="tb-photo-edit" aria-labelledby="tb-photo-edit-title" data-photo-editor={current.id}>
          <h4 id="tb-photo-edit-title" className="text-sm font-semibold">
            {t("editing", { at: formatNumber(locale, index + 1) })}
          </h4>
          <FocalPicker key={current.id} photo={current} onFocal={(focal) => form.setValue(`photos.${index}.focal`, focal, { shouldDirty: true })} />
          <PairField
            form={form}
            name={`photos.${index}.alt`}
            label={t("alt")}
            hint={libraryAlt(current.id) ? t("altHint") : t("altHintNone")}
            placeholder={libraryAlt(current.id) ?? { en: t("altPlaceholder"), fa: t("altPlaceholderFa") }}
          />
        </section>
      ) : null}
      <TextBox form={form} name="videoUrl" label={t("video")} hint={t("videoHint")} ltr inputMode="url" placeholder="https://www.youtube.com/watch?v=…" />
      <Uploads />
      <PhotoPicker
        open={picking}
        onClose={() => setPicking(false)}
        library={library.data}
        failed={library.isError}
        onRetry={() => void library.refetch()}
        taken={new Set(values.map((photo) => photo.id))}
        destinations={base.destinations.filter((item) => destinationIds.includes(item.id)).map((item) => item.slug)}
        onAdd={(ids) => {
          photos.append(ids.map((id) => ({ id, focal: [-1, -1] as [number, number], alt: { en: "", fa: "" } })))
          setPicking(false)
        }}
      />
    </div>
  )
}

/**
 * The focal point (§10.7): where every crop of this photograph keeps its subject, in per cent, what `KarvanImage` crops by on the site.
 * Press or drag on the picture; the arrow keys move it by 1 (5 with Shift) on the screen's axes in either language; three crops show what it does.
 */
function FocalPicker({ photo, onFocal }: { photo: PhotoValues; onFocal: (focal: [number, number]) => void }) {
  const t = useTranslations("adminBuilder.media")
  const locale = useLocale() as Locale
  const [focal, setFocal] = useState<[number, number]>(focalOf(photo))
  const box = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const own = photo.focal[0] < 0
  const set = (next: [number, number]) => {
    const clamped: [number, number] = [Math.max(0, Math.min(100, Math.round(next[0]))), Math.max(0, Math.min(100, Math.round(next[1])))]
    setFocal(clamped)
    onFocal(clamped)
  }
  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = box.current?.getBoundingClientRect()
    if (!rect) return
    set([((event.clientX - rect.left) / rect.width) * 100, ((event.clientY - rect.top) / rect.height) * 100])
  }
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 5 : 1
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const by = moves[event.key]
    if (!by) return
    event.preventDefault()
    set([focal[0] + by[0], focal[1] + by[1]])
  }
  const meta = resolvePhoto(photo.id)
  return (
    <div className="tb-focal" data-focal-picker={photo.id} data-focal={focal.join(",")}>
      <div className="min-w-0">
        <div
          ref={box}
          className="tb-focal-box"
          style={{ aspectRatio: `${meta.width} / ${meta.height}` }}
          role="slider"
          tabIndex={0}
          aria-label={t("focal")}
          aria-valuetext={t("focalAt", { x: formatNumber(locale, focal[0]), y: formatNumber(locale, focal[1]) })}
          aria-valuenow={focal[0]}
          aria-valuemin={0}
          aria-valuemax={100}
          dir="ltr"
          onKeyDown={onKey}
          onPointerDown={(event) => {
            dragging.current = true
            event.currentTarget.setPointerCapture(event.pointerId)
            fromPointer(event)
          }}
          onPointerMove={(event) => dragging.current && fromPointer(event)}
          onPointerUp={() => {
            dragging.current = false
          }}
          data-focal-box=""
        >
          <KarvanImage id={photo.id} alt="" sizes="(min-width: 1024px) 26rem, 90vw" ratio="fill" focal={[50, 50]} className="absolute inset-0" />
          <span className="tb-focal-mark" style={{ insetInlineStart: `${focal[0]}%`, insetBlockStart: `${focal[1]}%` }} aria-hidden="true">
            <Crosshair className="size-5" />
          </span>
        </div>
        <p className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{own ? t("focalOwn") : t("focalSet", { x: formatNumber(locale, focal[0]), y: formatNumber(locale, focal[1]) })}</span>
          {!own ? (
            <button
              type="button"
              className="inline-flex items-center gap-1 font-medium text-primary-text"
              onClick={() => {
                const original = resolvePhoto(photo.id).focal
                setFocal([original[0], original[1]])
                onFocal([-1, -1])
              }}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              {t("focalReset")}
            </button>
          ) : null}
        </p>
      </div>
      <div className="tb-crops" aria-label={t("crops")} role="group">
        {(["16 / 9", "4 / 3", "1 / 1"] as const).map((ratio) => (
          <figure key={ratio} className="tb-crop" data-crop={ratio}>
            <KarvanImage id={photo.id} alt="" sizes="9rem" ratio={ratio} focal={focal} />
            <figcaption className="text-[0.6875rem] text-muted-foreground" dir="ltr">
              {ratio.replaceAll(" ", "")}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

const CATEGORIES = ["places", "destinations", "stays", "activities", "heroes", "styles", "journal"] as const

/** The site's own photographs to choose from (no new ones: the repo's 60 MB budget is the site's), this tour's places first. */
function PhotoPicker({ open, onClose, library, failed, onRetry, taken, destinations, onAdd }: { open: boolean; onClose: () => void; library: LibraryPhoto[] | undefined; failed: boolean; onRetry: () => void; taken: ReadonlySet<string>; destinations: readonly string[]; onAdd: (ids: string[]) => void }) {
  const t = useTranslations("adminBuilder.media.picker")
  const locale = useLocale() as Locale
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>(destinations.length ? "places" : "destinations")
  const [query, setQuery] = useState("")
  const [picked, setPicked] = useState<string[]>([])
  // What's picked is cleared as the dialog closes, in the event (never an effect that sets state).
  const close = () => {
    setPicked([])
    onClose()
  }
  const shown = useMemo(() => {
    const words = foldText(query).split(/\s+/).filter(Boolean)
    return (library ?? [])
      .filter((photo) => (category === "places" ? destinations.some((slug) => photo.id.startsWith(`dest-${slug}-`)) : photo.category === category))
      .filter((photo) => words.every((word) => foldText(`${photo.alt.en} ${photo.alt.fa} ${photo.id}`).includes(word)))
      .slice(0, 60)
  }, [library, category, query, destinations])
  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="tb-picker sm:max-w-4xl" data-photo-picker="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <div className="tb-picker-tools">
          <div className="tb-chips" role="radiogroup" aria-label={t("category")}>
            {CATEGORIES.filter((item) => item !== "places" || destinations.length).map((item) => (
              <button key={item} type="button" role="radio" aria-checked={category === item} className={cn("tb-chip", category === item && "is-on")} onClick={() => setCategory(item)} data-picker-category={item}>
                {t(`categories.${item}`)}
              </button>
            ))}
          </div>
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search")} aria-label={t("searchLabel")} dir="auto" className="max-w-xs" />
        </div>
        {failed ? (
          <div className="tb-empty" role="alert">
            <p className="text-sm font-semibold">{t("failedTitle")}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              {t("retry")}
            </Button>
          </div>
        ) : !library ? (
          <div className="tb-picker-grid" aria-hidden="true">
            {Array.from({ length: 12 }, (_, item) => (
              <Skeleton key={item} className="aspect-4/3 rounded-control" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="tb-empty" role="status">
            <p className="text-sm font-semibold">{t("noneTitle")}</p>
            <p className="text-[0.8125rem] text-muted-foreground">{t("noneBody")}</p>
          </div>
        ) : (
          <ul className="tb-picker-grid" aria-label={t("results", { count: formatNumber(locale, shown.length) })}>
            {shown.map((photo) => {
              const on = picked.includes(photo.id)
              const already = taken.has(photo.id)
              return (
                <li key={photo.id}>
                  <label className={cn("tb-pick", on && "is-on", already && "is-taken")} data-pick={photo.id}>
                    <input type="checkbox" className="sr-only" checked={on || already} disabled={already} onChange={() => setPicked((list) => (on ? list.filter((id) => id !== photo.id) : [...list, photo.id]))} aria-label={photo.alt[locale]} />
                    <KarvanImage id={photo.id} alt="" sizes="(min-width: 900px) 12rem, 30vw" ratio="4 / 3" />
                    {already ? <span className="tb-pick-note">{t("inGallery")}</span> : null}
                  </label>
                </li>
              )
            })}
          </ul>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={close}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={picked.length === 0}
            onClick={() => {
              onAdd(picked)
              setPicked([])
            }}
            data-picker-add=""
          >
            {t("addCount", { count: picked.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Uploads stay in this browser (P6b.6's store): a live site would send them to its media library; the tour shows the site's photographs. */
function Uploads() {
  const t = useTranslations("adminBuilder.media")
  const [files, setFiles] = useState<DroppedFile[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  useEffect(() => () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url)), [urls])
  return (
    <section className="tb-uploads" aria-labelledby="tb-uploads-title" data-uploads={files.length}>
      <h4 id="tb-uploads-title" className="text-sm font-semibold">
        {t("uploadsTitle")}
      </h4>
      <p className="text-[0.8125rem] text-muted-foreground">{t("uploadsBody")}</p>
      <Dropzone
        id="tb-upload"
        label={t("uploadLabel")}
        files={files}
        onFiles={setFiles}
        onBlobs={(blobs) => {
          for (const { id, file } of blobs) void putFile(`tour-upload-${id}`, file).catch(() => undefined)
          setUrls((current) => ({ ...current, ...Object.fromEntries(blobs.filter(({ file }) => file.type.startsWith("image/")).map(({ id, file }) => [id, URL.createObjectURL(file)])) }))
        }}
      />
      {files.length > 0 ? (
        <ul className="tb-upload-list">
          {files.map((file) => (
            <li key={file.id} className="tb-upload" data-upload={file.name}>
              {urls[file.id] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a file in this browser, never on a server: next/image can't take it
                <img src={urls[file.id]} alt="" className="tb-upload-thumb" />
              ) : (
                <span className="tb-upload-thumb" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate text-[0.8125rem]" dir="auto">
                {file.name}
              </span>
              <span className="text-xs text-muted-foreground">{t("thisBrowser")}</span>
              <button
                type="button"
                className="tb-icon"
                aria-label={t("removeUpload", { name: file.name })}
                onClick={() => {
                  void removeFile(`tour-upload-${file.id}`).catch(() => undefined)
                  setFiles((list) => list.filter((item) => item.id !== file.id))
                }}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
