"use client"

import { useState } from "react"

import { Input } from "@/components/ui/input"
import { normalizePhone } from "@/lib/digits"
import type { FieldProblem } from "@/lib/site/checkout"

import { CountryPicker } from "./country-picker"
import { FieldError, FieldLabel, type ErrorScope } from "./fields"

type PhoneLib = typeof import("react-phone-number-input/min")

let phoneLib: PhoneLib | null = null
let loading: Promise<PhoneLib> | null = null

/** The library and its metadata, on the first reach for this field: about 37 KB gzipped most people typing elsewhere never pay for (measured, docs/PROGRESS.md). */
export function loadPhoneLib() {
  loading ??= import("react-phone-number-input/min").then((module) => {
    phoneLib = module
    return module
  })
  return loading
}

export const phoneLibLoaded = () => phoneLib

/** The number as a record keeps it, when it can be read: +989123456789. Otherwise as typed, with only a plus and digits. */
export function phoneForRecord(text: string, country: string) {
  const plain = normalizePhone(text)
  if (!phoneLib) return plain
  try {
    const parsed = phoneLib.parsePhoneNumber(plain, country.toUpperCase() as never)
    return parsed?.number ?? plain
  } catch {
    return plain
  }
}

/** With the library in hand, is this a number that country could have? Without it, the plain length check has already run. */
export function phoneLooksWrong(text: string, country: string) {
  if (!phoneLib || !text.trim()) return false
  try {
    return !phoneLib.isPossiblePhoneNumber(normalizePhone(text), country.toUpperCase() as never)
  } catch {
    return true
  }
}

/**
 * A phone number with a country picker (P1 left this for the first real form). On `react-phone-number-input/min`'s own functions, with the country in the checkout's themed list instead of the library's native `<select>`, which BUILD-RULES doesn't allow. Its component isn't used: it can only arrive with the metadata, so a field that loads on intent would swap inputs under someone's fingers and lose their focus (DECISIONS P5a). This input is there from the start and never changes. What's typed stays as typed, Persian digits too, and is read through one normaliser. Reads left to right inside RTL.
 */
export function PhoneField({
  id,
  label,
  countryLabel,
  value,
  country,
  onValue,
  onCountry,
  problem,
  placeholder,
  errorScope,
}: {
  id: string
  label: string
  countryLabel: string
  value: string
  country: string
  onValue: (value: string) => void
  onCountry: (country: string) => void
  problem?: FieldProblem
  placeholder: string
  errorScope?: ErrorScope
}) {
  const [lib, setLib] = useState<PhoneLib | null>(phoneLib)
  const intent = () => {
    if (!lib) void loadPhoneLib().then(setLib)
  }
  const code = (item: string) => {
    if (!lib) return null
    try {
      return `+${lib.getCountryCallingCode(item.toUpperCase() as never)}`
    } catch {
      return null
    }
  }
  return (
    <div className="min-w-0" data-phone-field="">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div dir="ltr" className="checkout-phone" data-invalid={problem ? "" : undefined}>
        <CountryPicker id={`${id}-country`} label={countryLabel} value={country} onValue={onCountry} placeholder="" compact suffix={code} onIntent={intent} />
        <Input
          id={id}
          type="tel"
          name="phone"
          autoComplete="tel-national"
          inputMode="tel"
          dir="ltr"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onValue(event.target.value)}
          onPointerEnter={intent}
          onFocus={intent}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-error` : undefined}
          className="checkout-ltr"
          data-phone-input=""
        />
      </div>
      <FieldError id={`${id}-error`} problem={problem} scope={errorScope} />
    </div>
  )
}
