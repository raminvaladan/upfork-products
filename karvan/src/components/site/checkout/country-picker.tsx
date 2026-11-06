"use client"

import { Check, ChevronDown, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react"

import { Flag } from "@/components/media/flag"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Locale } from "@/lib/i18n/locales"
import type { FieldProblem } from "@/lib/site/checkout"
import { countryName, countryOptions, searchCountries } from "@/lib/site/countries"
import { cn } from "@/lib/utils"

import { FieldError, FieldLabel } from "./fields"

/**
 * A themed country list with a search: nationality, billing country, a phone's country. Names are read from the browser only once a list opens or a value shows, never during hydration. What's typed goes through one normaliser, so «ايران» with an Arabic ي finds «ایران», and a Persian keyboard's digits don't break anything.
 */
export function CountryPicker({
  id,
  label,
  value,
  onValue,
  placeholder,
  problem,
  suffix,
  compact,
  onIntent,
  optional,
  errorScope,
}: {
  id: string
  label: string
  value: string | null
  onValue: (code: string) => void
  placeholder: string
  problem?: FieldProblem
  /** Beside each name, a calling code. */
  suffix?: (code: string) => string | null
  /** Just the flag and the code, for a phone field. */
  compact?: boolean
  onIntent?: () => void
  optional?: string
  /** Where the problem's code is worded: the checkout's messages, or the sign-in pages' (P5b). */
  errorScope?: "checkout.errors" | "auth.errors"
}) {
  const t = useTranslations("checkout.country")
  const locale = useLocale() as Locale
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const listId = useId()
  const list = useRef<HTMLUListElement>(null)
  const options = useMemo(() => (open ? countryOptions(locale) : []), [open, locale])
  const hits = useMemo(() => searchCountries(options, query), [options, query])
  const choose = (code: string) => {
    onValue(code)
    setOpen(false)
    setQuery("")
  }
  const onKey = (event: KeyboardEvent) => {
    const last = hits.length - 1
    const move = (index: number) => {
      event.preventDefault()
      setActive(index)
      list.current?.children[index]?.scrollIntoView({ block: "nearest" })
    }
    if (event.key === "ArrowDown") move(active >= last ? 0 : active + 1)
    else if (event.key === "ArrowUp") move(active <= 0 ? last : active - 1)
    else if (event.key === "Home") move(0)
    else if (event.key === "End") move(Math.max(0, last))
    else if (event.key === "Enter") {
      event.preventDefault()
      const hit = hits[active]
      if (hit) choose(hit.code)
    }
  }
  const name = value ? countryName(locale, value) : null
  return (
    <div className="min-w-0" data-country-field={id}>
      {compact ? null : (
        <FieldLabel htmlFor={id} optional={optional}>
          {label}
        </FieldLabel>
      )}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setActive(0)
          if (next) onIntent?.()
          else setQuery("")
        }}
      >
        <PopoverTrigger
          id={id}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-error` : undefined}
          aria-label={compact ? `${label}: ${name ?? ""} ${value ? (suffix?.(value) ?? "") : ""}`.trim() : undefined}
          onPointerEnter={onIntent}
          onFocus={onIntent}
          className={cn("checkout-select-button", compact && "checkout-select-compact", !value && "text-muted-foreground", problem && "border-destructive")}
          data-country-value={value ?? ""}
        >
          <span className="flex min-w-0 items-center gap-2">
            {value ? <Flag code={value} className="shrink-0 text-base" /> : null}
            {compact ? (
              <span dir="ltr" className="text-sm">
                {value ? suffix?.(value) : null}
              </span>
            ) : (
              <span className="truncate">{name ?? placeholder}</span>
            )}
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent className="w-[min(22rem,calc(100vw-2rem))] p-0" align="start" data-country-list="">
          <div className="relative border-b border-border p-2">
            <Search aria-hidden="true" className="pointer-events-none absolute start-4.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onKey}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={hits[active] ? `${listId}-${hits[active].code}` : undefined}
              aria-label={t("search", { label })}
              placeholder={t("placeholder")}
              className="h-11 w-full rounded-control bg-muted ps-9 pe-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              data-country-search=""
            />
          </div>
          <ul ref={list} id={listId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto p-1" data-lenis-prevent="">
            {hits.map((option, index) => (
              <li
                key={option.code}
                id={`${listId}-${option.code}`}
                role="option"
                aria-selected={option.code === value}
                data-active={index === active ? "" : undefined}
                data-country={option.code}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(option.code)}
                className="flex min-h-11 cursor-default items-center gap-2.5 rounded-control px-2.5 text-sm aria-selected:font-medium data-active:bg-muted"
              >
                <Flag code={option.code} className="shrink-0 text-base" />
                <span className="min-w-0 flex-1 truncate">{option.name}</span>
                {suffix ? (
                  <span dir="ltr" className="shrink-0 text-xs text-muted-foreground">
                    {suffix(option.code)}
                  </span>
                ) : null}
                {option.code === value ? <Check aria-hidden="true" className="size-4 shrink-0 text-primary-text" /> : null}
              </li>
            ))}
            {hits.length === 0 ? (
              <li role="presentation" className="px-3 py-4 text-center text-sm text-muted-foreground" data-country-none="">
                {t("none", { query })}
              </li>
            ) : null}
          </ul>
        </PopoverContent>
      </Popover>
      {compact ? null : <FieldError id={`${id}-error`} problem={problem} scope={errorScope} />}
    </div>
  )
}
