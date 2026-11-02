"use client"

import { NextIntlClientProvider, useLocale, useMessages } from "next-intl"
import type { ReactNode } from "react"

import type { Locale } from "@/lib/i18n/locales"
import type { LazyStrings } from "@/lib/site/lazy-strings"

/**
 * The one way a part of the shell loads on intent: its code through `import()` and its strings from a static file, together, so a
 * panel opens complete or not at all. A failed load (offline, a build replaced under the tab) must not reach an error boundary:
 * it forgets the attempt, so the next click tries again, and tells the visitor once.
 */

type Messages = Record<string, unknown>

const strings = new Map<string, Promise<Messages>>()

function fetchStrings(locale: Locale, name: LazyStrings) {
  const key = `${locale}/${name}`
  let promise = strings.get(key)
  if (!promise) {
    promise = fetch(`/api/shell/${key}`).then((response) => {
      if (!response.ok) throw new Error(`strings ${response.status}`)
      return response.json() as Promise<Messages>
    })
    promise.catch(() => strings.delete(key))
    strings.set(key, promise)
  }
  return promise
}

export type Loaded<C> = { Component: C; messages: Messages }

type Loader<C> = {
  /** Starts loading and resolves when both halves have arrived. Rejects on failure; the next call retries. */
  load: (locale: Locale) => Promise<Loaded<C>>
  /** What has arrived for this language, without waiting. */
  peek: (locale: Locale) => Loaded<C> | undefined
}

export function createLoader<C>(name: LazyStrings, importer: () => Promise<C>): Loader<C> {
  const done = new Map<Locale, Loaded<C>>()
  const pending = new Map<Locale, Promise<Loaded<C>>>()
  return {
    peek: (locale) => done.get(locale),
    load: (locale) => {
      const ready = done.get(locale)
      if (ready) return Promise.resolve(ready)
      let promise = pending.get(locale)
      if (!promise) {
        promise = Promise.all([importer(), fetchStrings(locale, name)]).then(([Component, messages]) => {
          const loaded = { Component, messages }
          done.set(locale, loaded)
          pending.delete(locale)
          return loaded
        })
        promise.catch(() => pending.delete(locale))
        pending.set(locale, promise)
      }
      return promise
    },
  }
}

/** Gives a lazily loaded tree its strings on top of the ones already in the page. */
export function LazyIntl({ messages, children }: { messages: Messages; children: ReactNode }) {
  const locale = useLocale()
  const parent = useMessages()
  return (
    <NextIntlClientProvider locale={locale} timeZone="UTC" messages={{ ...parent, ...messages } as typeof parent}>
      {children}
    </NextIntlClientProvider>
  )
}

/** Tells the route progress line that something is on its way, and the toast that it failed. */
export const shellSignal = {
  start: () => window.dispatchEvent(new Event("karvan:loading")),
  done: () => window.dispatchEvent(new Event("karvan:loaded")),
  failed: () => window.dispatchEvent(new Event("karvan:load-failed")),
}
