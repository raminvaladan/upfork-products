"use client"

import * as React from "react"

import { formatDefaults, formatMoney, type MoneyOptions } from "@/lib/format"

/**
 * The currency amounts are shown in when a <Money> doesn't name one. The shell provides the selected entity's
 * currency (§10.1: switching entity switches the formatter); outside the shell it is the workspace default.
 */
const CurrencyContext = React.createContext<string>(formatDefaults.currency)

export function CurrencyProvider({ currency, children }: { currency: string; children: React.ReactNode }) {
  return <CurrencyContext value={currency}>{children}</CurrencyContext>
}

export function useCurrency() {
  return React.useContext(CurrencyContext)
}

/** formatMoney in the selected entity's currency, for text that isn't a <Money> (toasts, button labels, messages). */
export function useFormatMoney() {
  const currency = useCurrency()
  return React.useCallback((value: number, options: MoneyOptions = {}) => formatMoney(value, { currency, ...options }), [currency])
}
