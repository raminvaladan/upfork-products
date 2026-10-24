import type { Person } from "./types"

/**
 * The demo team: the same names, e-mail addresses and faces as the dashboard's Chat and Contacts apps. Photos are in
 * public/images/avatars (sources in CREDITS.md there).
 */
const p = (id: string, name: string, role: string, external = false): Person => ({
  id,
  name,
  email: `${id.replace("-", ".")}@example.com`,
  avatar: `/images/avatars/${id}.webp`,
  role,
  external,
})

/** The signed-in user, organizer of new events. */
export const ME = p("john-admin", "John Admin", "Admin")

export const DEMO_PEOPLE: Person[] = [
  ME,
  p("sarah-johnson", "Sarah Johnson", "Marketing Lead"),
  p("michael-chen", "Michael Chen", "Product Manager"),
  p("emma-wilson", "Emma Wilson", "Design Lead"),
  p("david-park", "David Park", "Senior Software Engineer"),
  p("jessica-martinez", "Jessica Martinez", "Finance Manager"),
  p("alex-thompson", "Alex Thompson", "DevOps Engineer"),
  p("lisa-nguyen", "Lisa Nguyen", "People & Culture Lead"),
  p("priya-patel", "Priya Patel", "Product Designer"),
  p("marcus-webb", "Marcus Webb", "Sales Director"),
  p("nora-kim", "Nora Kim", "Recruiting Partner"),
  p("ryan-obrien", "Ryan O'Brien", "Content Strategist"),
  p("tom-bradley", "Tom Bradley", "Legal Counsel"),
  { ...p("daniel-scott", "Daniel Scott", "Owner, Scott Supplies", true), email: "daniel@scottsupplies.example" },
  { ...p("grace-hall", "Grace Hall", "Product Director, Lumen Analytics", true), email: "grace.hall@lumenanalytics.example" },
]

export function initials(name: string) {
  const parts = name.replace(/\(.*?\)/g, "").trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

export const firstName = (name: string) => name.split(/\s+/)[0]

/** "Daniel Scott (client)". */
export const displayName = (person: Person) => (person.external ? `${person.name} (client)` : person.name)
