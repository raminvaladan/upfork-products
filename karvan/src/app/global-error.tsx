"use client"

import { useEffect, useState } from "react"

import "@/styles/globals.css"

/**
 * The last resort: the root layout itself failed, so no provider, no messages and no locale exist here. It reads the language from the
 * address and carries its few strings inline, the one place in the app that can't use messages, and says what the designed error page
 * says (§8.17): nobody's fault, try again, and an id to give support, written to the console as well.
 */
const COPY = {
  en: { lang: "en", dir: "ltr", name: "Karvan", title: "This page didn't load as it should", body: "It isn't anything you did. Try again; if it happens twice, send us the code below.", retry: "Try again", home: "Back to the start", id: "The code to give support:" },
  fa: { lang: "fa", dir: "rtl", name: "کاروان", title: "این صفحه آن‌طور که باید باز نشد", body: "تقصیر شما نیست. دوباره امتحان کنید؛ اگر باز هم پیش آمد، کد پایین را برایمان بفرستید.", retry: "دوباره امتحان کنید", home: "بازگشت به صفحهٔ اول", id: "کدی که باید به پشتیبانی بدهید:" },
} as const

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const fa = typeof location !== "undefined" && /^\/fa(\/|$)/.test(location.pathname)
  const copy = fa ? COPY.fa : COPY.en
  const [id, setId] = useState<string | null>(error.digest ?? null)
  useEffect(() => {
    const made = id ?? `KRV-${Date.now().toString(36).toUpperCase()}`
    // eslint-disable-next-line react-hooks/set-state-in-effect -- an id made on the client, once
    if (!id) setId(made)
    console.error(`[${made}]`, error)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once
  }, [])
  return (
    <html lang={copy.lang} dir={copy.dir}>
      <body className="grid min-h-dvh place-items-center bg-background p-6 text-foreground">
        <main className="flex max-w-lg flex-col items-start gap-5">
          <p className="font-display text-2xl">{copy.name}</p>
          <h1 className="type-h1">{copy.title}</h1>
          <p className="type-body-lg text-muted-foreground">{copy.body}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={reset} className="h-11 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground">
              {copy.retry}
            </button>
            <a href={fa ? "/fa" : "/"} className="inline-flex h-11 items-center rounded-control px-4 text-sm font-medium underline underline-offset-4">
              {copy.home}
            </a>
          </div>
          <div className="flex w-full flex-col gap-1 rounded-control bg-muted px-4 py-3">
            <p className="text-sm">{copy.id}</p>
            <code dir="ltr" className="font-mono text-sm font-semibold">
              {id ?? "–––"}
            </code>
          </div>
        </main>
      </body>
    </html>
  )
}
