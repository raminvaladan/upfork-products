"use client"

import { useLocale } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState, type KeyboardEvent } from "react"

import { FieldLabel } from "@/components/site/checkout/fields"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const Editor = dynamic(() => import("./rich-text-editor").then((module) => module.RichTextEditor), { ssr: false })

let preload: Promise<unknown> | null = null
const warm = () => {
  preload ??= import("./rich-text-editor")
}

/**
 * Rich text (P7a's form kit, P7f's journal editor): Tiptap, loaded when someone reaches for the field. Until then the field shows its text as
 * it will look and takes focus; keys typed while the editor arrives are kept and land in it (LESSONS P3.11's rule for the palette).
 * Paragraphs take their own direction (`dir="auto"`), so English inside Persian reads right.
 */
export function RichTextField({ id, label, value, onChange, placeholder, hint, dir: own, lang }: { id: string; label: string; value: string; onChange: (html: string) => void; placeholder: string; hint?: string; dir?: "ltr" | "rtl"; lang?: string }) {
  const locale = useLocale() as Locale
  // A text in a given language (P7c's day in Persian on an English page) keeps that language's direction.
  const dir = own ?? (locale === "fa" ? "rtl" : "ltr")
  const [wanted, setWanted] = useState(false)
  const typed = useRef("")
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      typed.current += event.key
      event.preventDefault()
    }
    setWanted(true)
  }
  return (
    <div className="min-w-0" data-rich-text={wanted ? "editor" : "preview"}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {wanted ? (
        <Editor id={id} value={value} onChange={onChange} placeholder={placeholder} dir={dir} seedRef={typed} label={label} />
      ) : (
        <div
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          tabIndex={0}
          className={cn("kit-rich kit-rich-preview", !value && "is-empty")}
          dir={dir}
          lang={lang}
          onPointerEnter={warm}
          onPointerDown={() => setWanted(true)}
          onFocus={() => {
            warm()
            setWanted(true)
          }}
          onKeyDown={onKey}
          data-placeholder={placeholder}
          // The preview shows the field's own HTML, which the editor wrote; nothing here comes from another person.
          dangerouslySetInnerHTML={{ __html: value || "" }}
        />
      )}
      {hint ? <p className="checkout-hint">{hint}</p> : null}
    </div>
  )
}
