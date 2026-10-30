"use client"

import * as React from "react"

import { currentUser } from "@/lib/data/shell"

/**
 * Workspace settings (§12.22): what the Settings tabs save. Kept in localStorage on this device (a template has no
 * server); the server and the first client render use the defaults, the saved values arrive right after hydration.
 * The Appearance tab is not here: it drives the Theme Customizer's own store (lib/appearance.ts), one source of truth.
 */

export const SETTINGS_KEY = "meridian-settings"

export const notificationCategories = ["bills", "budget", "investments", "invoices", "security"] as const
export type NotificationCategory = (typeof notificationCategories)[number]
export type Channel = "email" | "push" | "sms"

export type SessionInfo = { id: string; device: string; client: string; place: string; ip: string; lastActive: string; current?: boolean }

export type WorkspaceSettings = {
  general: {
    language: "en" | "de" | "es" | "fa"
    currency: "USD" | "EUR"
    timeZone: string
    fiscalYearStart: number
    dateFormat: "medium" | "day-first" | "iso"
    numberFormat: "en-US" | "de-DE" | "fr-FR"
  }
  profile: { name: string; email: string; phone: string; risk: "conservative" | "moderate" | "aggressive"; photo: string | null }
  security: { twoFactor: boolean; appLock: boolean; sessions: SessionInfo[]; passwordChangedOn: string | null }
  notifications: { matrix: Record<NotificationCategory, Record<Channel, boolean>>; quiet: { enabled: boolean; from: string; to: string } }
  privacy: { exportFormat: "csv" | "json"; dataSharing: boolean }
}

export const defaultSettings: WorkspaceSettings = {
  general: { language: "en", currency: "USD", timeZone: "America/New_York", fiscalYearStart: 1, dateFormat: "medium", numberFormat: "en-US" },
  profile: { name: currentUser.name, email: currentUser.email, phone: "+1 (555) 0100-4477", risk: "moderate", photo: null },
  security: {
    twoFactor: true,
    appLock: false,
    passwordChangedOn: null,
    // invented devices and documentation-range IP addresses (RFC 5737)
    sessions: [
      { id: "session-laptop", device: "Work laptop", client: "Desktop browser", place: "New York", ip: "192.0.2.24", lastActive: "Active now", current: true },
      { id: "session-phone", device: "Phone", client: "Meridian mobile app", place: "New York", ip: "198.51.100.17", lastActive: "3 hours ago" },
      { id: "session-tablet", device: "Tablet", client: "Mobile browser", place: "Newark", ip: "203.0.113.52", lastActive: "Yesterday" },
    ],
  },
  notifications: {
    matrix: {
      bills: { email: true, push: true, sms: false },
      budget: { email: true, push: true, sms: false },
      investments: { email: false, push: true, sms: false },
      invoices: { email: true, push: false, sms: false },
      security: { email: true, push: true, sms: true },
    },
    quiet: { enabled: true, from: "22:00", to: "07:00" },
  },
  privacy: { exportFormat: "csv", dataSharing: false },
}

function merge(raw: unknown): WorkspaceSettings {
  if (!raw || typeof raw !== "object") return defaultSettings
  const value = raw as Partial<WorkspaceSettings>
  return {
    general: { ...defaultSettings.general, ...value.general },
    profile: { ...defaultSettings.profile, ...value.profile },
    security: { ...defaultSettings.security, ...value.security },
    notifications: {
      matrix: { ...defaultSettings.notifications.matrix, ...value.notifications?.matrix },
      quiet: { ...defaultSettings.notifications.quiet, ...value.notifications?.quiet },
    },
    privacy: { ...defaultSettings.privacy, ...value.privacy },
  }
}

let cached: WorkspaceSettings | null = null
const listeners = new Set<() => void>()

function read(): WorkspaceSettings {
  if (cached) return cached
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    cached = raw ? merge(JSON.parse(raw)) : defaultSettings
  } catch {
    cached = defaultSettings
  }
  return cached
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SETTINGS_KEY) return
    cached = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** Saves one section of the settings and returns a function that puts the previous values back (the toast's Undo). */
export function saveSettings<K extends keyof WorkspaceSettings>(section: K, value: WorkspaceSettings[K]) {
  const before = read()
  const next = { ...before, [section]: value }
  write(next)
  return () => write({ ...read(), [section]: before[section] })
}

function write(next: WorkspaceSettings) {
  cached = next
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
  } catch {
    // storage blocked: the change lives until the tab closes
  }
  listeners.forEach((listener) => listener())
}

export function useSettings(): WorkspaceSettings {
  return React.useSyncExternalStore(subscribe, read, () => defaultSettings)
}

/** The signed-in member as Settings → Profile last saved them (the sidebar card, the header avatar and its menu). */
export function useCurrentUser() {
  const { profile } = useSettings()
  return React.useMemo(() => {
    const initials = profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("")
    return { ...currentUser, name: profile.name, email: profile.email, initials: initials || currentUser.initials, photo: profile.photo }
  }, [profile])
}
