"use client"

import { createContext, use, type ReactNode } from "react"

import type { ShellData } from "@/lib/site/shell-data"

const ShellContext = createContext<ShellData | null>(null)

/** The book's numbers for the whole (site) layout, once. See `ShellData`. */
export function ShellProvider({ data, children }: { data: ShellData; children: ReactNode }) {
  return <ShellContext.Provider value={data}>{children}</ShellContext.Provider>
}

export function useShellData() {
  const data = use(ShellContext)
  if (!data) throw new Error("useShellData needs the (site) layout's ShellProvider")
  return data
}
