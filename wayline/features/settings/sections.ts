import { Bell, Building2, CreditCard, History, KeyRound, Plug, ShieldCheck, Users, type LucideIcon } from "lucide-react"

export interface SettingsSection {
  id: string
  label: string
  href: string
  icon: LucideIcon
  description: string
}

/** The Settings sub-navigation, in order. The header title and breadcrumbs follow it. */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: "general", label: "General", href: "/settings/general", icon: Building2, description: "Company details, regional formats, units and numbering. Every change applies across the app at once." },
  { id: "team", label: "Team", href: "/settings/team", icon: Users, description: "Who can sign in, their role and the warehouses they work in." },
  { id: "roles", label: "Roles", href: "/settings/roles", icon: ShieldCheck, description: "What each role is for, who holds it and what it can do." },
  { id: "permissions", label: "Permissions", href: "/settings/permissions", icon: KeyRound, description: "Read, write, create and delete rights per role and area, enforced across the app." },
  { id: "notifications", label: "Notifications", href: "/settings/notifications", icon: Bell, description: "Which alerts reach you, on which channel, and when to stay quiet." },
  { id: "activity", label: "Activity log", href: "/settings/activity", icon: History, description: "Every change made in this workspace, who made it and what it changed." },
  { id: "integrations", label: "Integrations", href: "/settings/integrations", icon: Plug, description: "Connect the systems that feed and follow your operation. Connections here are demos." },
  { id: "billing", label: "Billing", href: "/settings/billing", icon: CreditCard, description: "Your plan, what you use against it and past invoices." },
]

export const sectionFor = (pathname: string) => SETTINGS_SECTIONS.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`)) ?? SETTINGS_SECTIONS[0]
