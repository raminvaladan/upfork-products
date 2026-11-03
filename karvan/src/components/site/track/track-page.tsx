"use client"

import { LoaderCircle, Search } from "lucide-react"
import { useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api/errors"
import { siteConfig } from "@/config/site"
import { toLatinDigits } from "@/lib/digits"
import { normalizeRef, sampleSwitch, type TrackSample, type TrackView } from "@/lib/site/track"

const TrackStatus = dynamic(() => import("./track-status").then((module) => module.TrackStatus), { ssr: false, loading: () => <Skeleton className="h-[42rem] rounded-card" /> })

const SESSION_KEY = "karvan-track"

/** This tab only, and gone when it closes. So a reload keeps the status page and the name stays out of the URL, out of history and out of any storage that outlives the tab. Blocked storage just means a reload shows the form again. */
const session = {
  read(): { ref: string; who: string } | null {
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY)
      return raw ? (JSON.parse(raw) as { ref: string; who: string }) : null
    } catch {
      return null
    }
  },
  write(value: { ref: string; who: string } | null) {
    try {
      if (value) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(value))
      else window.sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // The status page still works; only the reload forgets.
    }
  },
}

const noSubscribe = () => () => undefined
const browserSearch = () => window.location.search
const noSearch = () => null

type Result = { kind: "idle" } | { kind: "busy" } | { kind: "miss" } | { kind: "failed" } | { kind: "found"; view: TrackView }

/**
 * /track-booking (§8.9). The form is the page, and a found booking replaces it right here, with no navigation: the address stays `/track-booking`, so a name or an e-mail never reaches the address bar, history, a referrer or a server log. A reference and a name that don't match get one answer, the same whichever was wrong, so the form can't be used to find out which references exist.
 * The book loads on the first search and not before.
 */
export function TrackPage() {
  const t = useTranslations("track.ui")
  const search = useSyncExternalStore(noSubscribe, browserSearch, noSearch)
  const [ref, setRef] = useState("")
  const [who, setWho] = useState("")
  const [errors, setErrors] = useState<{ ref?: boolean; who?: boolean }>({})
  const [result, setResult] = useState<Result>({ kind: "idle" })
  const [samples, setSamples] = useState<TrackSample[] | null>(null)
  const [samplesAsked, setSamplesAsked] = useState(false)
  const refBox = useRef<HTMLInputElement>(null)
  const whoBox = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLDivElement>(null)
  const id = useId()
  const showSamples = sampleSwitch(search, siteConfig.demoMode)
  const samplesWanted = showSamples && (samplesAsked || new URLSearchParams(search ?? "").get("samples") === "1")

  const lookUp = async (rawRef: string, rawWho: string, { restore }: { restore?: boolean } = {}) => {
    setResult({ kind: "busy" })
    try {
      const { bookingsApi } = await import("@/lib/api/bookings")
      const view = await bookingsApi.track(normalizeRef(rawRef), toLatinDigits(rawWho).trim())
      if (view) {
        session.write({ ref: normalizeRef(rawRef), who: rawWho })
        setResult({ kind: "found", view })
        if (!restore) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
      } else {
        session.write(null)
        setResult({ kind: restore ? "idle" : "miss" })
      }
    } catch (error) {
      setResult({ kind: error instanceof ApiError || !restore ? "failed" : "idle" })
    }
  }

  // A reload in the same tab goes back to the same booking. The first paint is the form, so the server's HTML and the first client render agree. A link that names only a reference (`?ref=`, from an e-mail, say) fills that one field.
  const restore = useEffectEvent(() => {
    const saved = session.read()
    if (saved) {
      void lookUp(saved.ref, saved.who, { restore: true })
      return
    }
    const fromUrl = new URLSearchParams(window.location.search).get("ref")
    if (fromUrl) setRef(fromUrl)
  })
  useEffect(() => queueMicrotask(restore), [])

  useEffect(() => {
    if (!samplesWanted || samples) return
    let live = true
    void import("@/lib/api/bookings").then(async ({ bookingsApi }) => {
      const list = await bookingsApi.trackSamples()
      if (live) setSamples(list)
    })
    return () => {
      live = false
    }
  }, [samplesWanted, samples])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = { ref: normalizeRef(ref).length < 10, who: who.trim().length < 2 }
    setErrors(next)
    if (next.ref) refBox.current?.focus()
    else if (next.who) whoBox.current?.focus()
    else void lookUp(ref, who)
  }

  const leave = () => {
    session.write(null)
    setResult({ kind: "idle" })
    setWho("")
    setRef("")
    setErrors({})
    requestAnimationFrame(() => refBox.current?.focus({ preventScroll: true }))
  }

  if (result.kind === "found") return <TrackStatus view={result.view} onLeave={leave} />

  const busy = result.kind === "busy"
  return (
    <div className="track-form-wrap" data-track-form="">
      <div ref={heading} tabIndex={-1} className="outline-none">
        <form noValidate onSubmit={submit} className="track-form">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-ref`} className="text-sm font-medium">
              {t("refLabel")}
            </label>
            <Input
              ref={refBox}
              id={`${id}-ref`}
              name="karvan-ref"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              dir="ltr"
              value={ref}
              onChange={(event) => {
                setRef(event.target.value)
                setErrors((old) => ({ ...old, ref: false }))
              }}
              placeholder={t("refPlaceholder")}
              aria-invalid={errors.ref || undefined}
              aria-describedby={errors.ref ? `${id}-ref-error` : `${id}-ref-hint`}
              className="h-12 text-start"
              data-track-ref=""
            />
            {errors.ref ? (
              <p id={`${id}-ref-error`} className="text-sm text-destructive-text" data-field-error="ref">
                {t("refError")}
              </p>
            ) : (
              <p id={`${id}-ref-hint`} className="text-xs text-muted-foreground">
                {t("refHint")}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-who`} className="text-sm font-medium">
              {t("whoLabel")}
            </label>
            <Input
              ref={whoBox}
              id={`${id}-who`}
              name="karvan-who"
              autoComplete="off"
              value={who}
              onChange={(event) => {
                setWho(event.target.value)
                setErrors((old) => ({ ...old, who: false }))
              }}
              placeholder={t("whoPlaceholder")}
              aria-invalid={errors.who || undefined}
              aria-describedby={errors.who ? `${id}-who-error` : undefined}
              className="h-12"
              data-track-who=""
            />
            {errors.who ? (
              <p id={`${id}-who-error`} className="text-sm text-destructive-text" data-field-error="who">
                {t("whoError")}
              </p>
            ) : null}
          </div>
          <Button type="submit" className="h-12 gap-2" disabled={busy} data-track-submit="">
            {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="size-4" />}
            {t(busy ? "searching" : "submit")}
          </Button>
          <div aria-live="polite" className="min-h-0">
            {result.kind === "miss" ? (
              <div className="track-note" data-track-miss="">
                <p className="font-medium">{t("missTitle")}</p>
                <p className="mt-1 text-muted-foreground">{t("missBody")}</p>
              </div>
            ) : null}
            {result.kind === "failed" ? (
              <div className="track-note" data-track-failed="" role="alert">
                <p className="font-medium">{t("failedTitle")}</p>
                <p className="mt-1 text-muted-foreground">{t("failedBody")}</p>
                <button type="button" className="filter-chip mt-3" onClick={() => void lookUp(ref, who)}>
                  {t("retry")}
                </button>
              </div>
            ) : null}
          </div>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">{t("noAccount")}</p>
      </div>

      {showSamples ? (
        <section className="track-samples" aria-labelledby={`${id}-samples`} data-track-samples="">
          <h2 id={`${id}-samples`} className="type-h4">
            {t("samplesTitle")}
          </h2>
          <p className="type-body-sm mt-1 text-muted-foreground">{t("samplesBody")}</p>
          {!samplesWanted ? (
            <button type="button" className="filter-chip mt-3" onClick={() => setSamplesAsked(true)} data-samples-show="">
              {t("samplesShow")}
            </button>
          ) : samples ? (
            <ul className="mt-3 flex flex-col gap-1.5">
              {samples.map((sample) => (
                <li key={sample.id}>
                  <button
                    type="button"
                    className="track-sample"
                    data-sample={sample.id}
                    onClick={() => {
                      setRef(sample.ref)
                      setWho(sample.lastName)
                      void lookUp(sample.ref, sample.lastName)
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{t(`samples.${sample.id as "pending"}`)}</span>
                    <span dir="ltr" className="shrink-0 font-mono text-xs text-muted-foreground">
                      {sample.ref}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 flex flex-col gap-1.5">
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-11 rounded-control" />
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  )
}
