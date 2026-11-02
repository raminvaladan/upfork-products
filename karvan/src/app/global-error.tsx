"use client"

import "@/styles/globals.css"

/**
 * The last resort: the root layout itself failed, so no provider, no messages and no locale exist here. It therefore
 * reads the language from the URL and carries its few strings inline: the one place in the app that can't use messages.
 */
const COPY = {
  en: { lang: "en", dir: "ltr", title: "Something went wrong", retry: "Try again" },
  fa: { lang: "fa", dir: "rtl", title: "مشکلی پیش آمد", retry: "دوباره تلاش کنید" },
} as const

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const fa = typeof location !== "undefined" && /^\/fa(\/|$)/.test(location.pathname)
  const copy = fa ? COPY.fa : COPY.en
  return (
    <html lang={copy.lang} dir={copy.dir}>
      <body className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="flex flex-col items-center gap-5">
          <h1 className="type-h2">{copy.title}</h1>
          <button
            type="button"
            onClick={reset}
            className="rounded-control bg-primary px-5 py-2.5 text-primary-foreground"
          >
            {copy.retry}
          </button>
        </div>
      </body>
    </html>
  )
}
