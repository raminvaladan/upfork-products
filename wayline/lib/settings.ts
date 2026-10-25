"use client"

/**
 * Organisation settings (Settings › General) and the viewer's identity. These drive formatting app-wide: change
 * the distance unit or date format and every screen re-renders with it. Stored per browser.
 */
import { create } from "zustand"
import { persist } from "zustand/middleware"
import { DEFAULT_NUMBERING, type Numbering } from "@/lib/domain/ids"
import type { RoleId, ServiceLevel } from "@/lib/domain/types"
import { DEFAULT_TZ } from "@/lib/data/time"
import { DEFAULT_PERMISSIONS, type Action, type PermissionResource } from "@/lib/data/seed/catalog"

export type DateStyle = "MMM d, yyyy" | "d MMM yyyy" | "MM/dd/yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd"

export interface OrgSettings {
  companyName: string
  legalName: string
  supportEmail: string
  timeZone: string
  locale: "en-US" | "en-GB"
  currency: "USD" | "EUR" | "GBP" | "CAD"
  dateStyle: DateStyle
  hour12: boolean
  distanceUnit: "mi" | "km"
  weightUnit: "lb" | "kg"
  dimensionUnit: "in" | "cm"
  numbering: Numbering
  defaultService: ServiceLevel
  autoConfirmApi: boolean
  requireAdjustmentEvidence: boolean
  quietHours: { enabled: boolean; from: string; to: string }
  digest: "off" | "daily" | "weekly"
  channels: Record<string, { inApp: boolean; email: boolean; sms: boolean }>
  accent: string
  logo: string | null
}

export const DEFAULT_SETTINGS: OrgSettings = {
  companyName: "Wayline Logistics",
  legalName: "Wayline Logistics LLC",
  supportEmail: "support@wayline.example",
  timeZone: DEFAULT_TZ,
  locale: "en-US",
  currency: "USD",
  dateStyle: "MMM d, yyyy",
  hour12: true,
  distanceUnit: "mi",
  weightUnit: "lb",
  dimensionUnit: "in",
  numbering: DEFAULT_NUMBERING,
  defaultService: "next_day",
  autoConfirmApi: true,
  requireAdjustmentEvidence: true,
  quietHours: { enabled: true, from: "22:00", to: "06:00" },
  digest: "daily",
  channels: {
    "Delays and SLA risk": { inApp: true, email: true, sms: true },
    "Failed deliveries": { inApp: true, email: true, sms: false },
    "Compliance and documents": { inApp: true, email: true, sms: false },
    "Temperature alerts": { inApp: true, email: true, sms: true },
    "Stock and purchasing": { inApp: true, email: false, sms: false },
    "Warehouse capacity": { inApp: true, email: false, sms: false },
    "Approvals": { inApp: true, email: true, sms: false },
    "Mentions": { inApp: true, email: true, sms: false },
  },
  accent: "harbor",
  logo: null,
}

interface SettingsState extends OrgSettings {
  userId: string
  role: RoleId
  permissions: typeof DEFAULT_PERMISSIONS
  set: (patch: Partial<OrgSettings>) => void
  signInAs: (userId: string, role: RoleId) => void
  setPermission: (role: RoleId, resource: PermissionResource, action: Action, value: boolean) => void
  resetSettings: () => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      userId: "USR-01",
      role: "admin",
      permissions: DEFAULT_PERMISSIONS,
      set: (patch) => set(patch),
      signInAs: (userId, role) => set({ userId, role }),
      setPermission: (role, resource, action, value) =>
        set((s) => ({ permissions: { ...s.permissions, [role]: { ...s.permissions[role], [resource]: { ...s.permissions[role][resource], [action]: value } } } })),
      resetSettings: () => set({ ...DEFAULT_SETTINGS, permissions: DEFAULT_PERMISSIONS }),
    }),
    { name: "wayline:settings:v1", version: 1 },
  ),
)

/** Can the signed-in role do this? Used to hide or disable actions with a reason. */
export function useCan(resource: PermissionResource, action: Action): boolean {
  return useSettings((s) => s.permissions[s.role]?.[resource]?.[action] ?? false)
}
