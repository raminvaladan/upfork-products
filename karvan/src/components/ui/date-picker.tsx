"use client"

import { CalendarDays } from "lucide-react"
import { useLocale } from "next-intl"
import dynamic from "next/dynamic"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { formatDate } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const PersianCalendar = dynamic(() => import("./calendar-persian").then((module) => module.PersianCalendar), {
  ssr: false,
  loading: () => <Skeleton className="m-2 h-80 w-[21.5rem]" />,
})

/** Gregorian for `en`, Jalali for `fa`. Dates cross the boundary as plain Date objects. */
export function LocaleCalendar(props: React.ComponentProps<typeof Calendar>) {
  const locale = useLocale()
  return locale === "fa" ? <PersianCalendar {...props} /> : <Calendar {...props} />
}

type DatePickerProps = {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder: string
  disabled?: boolean
  invalid?: boolean
  loading?: boolean
  id?: string
  className?: string
  "aria-label"?: string
  "data-force"?: string
}

/** Single date field: a themed button and popover, never a native date input (BUILD-RULES). */
export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  invalid,
  loading,
  className,
  "aria-label": label,
  ...props
}: DatePickerProps) {
  const locale = useLocale() as Locale
  const [open, setOpen] = useState(false)
  const shown = value ? formatDate(locale, value, { dateStyle: "medium" }) : placeholder
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-label={label && value ? `${label}: ${shown}` : label}
            className={cn(
              "w-full justify-between bg-card ps-3.5 pe-3 font-normal",
              !value && "text-muted-foreground",
              className,
            )}
            {...props}
          />
        }
      >
        <span className="truncate">{shown}</span>
        {loading ? <Spinner /> : <CalendarDays className="text-muted-foreground" />}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <LocaleCalendar
          mode="single"
          selected={value}
          onSelect={(date) => {
            onChange?.(date)
            if (date) setOpen(false)
          }}
          defaultMonth={value}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )
}
