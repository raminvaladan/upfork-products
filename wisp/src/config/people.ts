/**
 * The people of the demo: the signed-in user, the collaborators (Share, project members) and the customers quoted
 * on /upgrade. Photos are downloaded by scripts/fetch-media.mjs into public/images/people/ (credits in
 * public/images/CREDITS.md); names and e-mail addresses are invented.
 */
export interface Person {
  id: string
  name: string
  email: string
  avatar: string
  role?: string
}

const photo = (id: string) => `/images/people/${id}.webp`

export const ME: Person = { id: "john-joe", name: "John Joe", email: "john.joe@example.com", avatar: photo("john-joe"), role: "Product designer" }

export const COLLABORATORS: Person[] = [
  { id: "sarah-kim", name: "Sarah Kim", email: "sarah.kim@example.com", avatar: photo("sarah-kim"), role: "Frontend lead" },
  { id: "daniel-brooks", name: "Daniel Brooks", email: "daniel.brooks@example.com", avatar: photo("daniel-brooks"), role: "Backend engineer" },
  { id: "amara-okafor", name: "Amara Okafor", email: "amara.okafor@example.com", avatar: photo("amara-okafor"), role: "Account manager" },
  { id: "lucas-moreau", name: "Lucas Moreau", email: "lucas.moreau@example.com", avatar: photo("lucas-moreau"), role: "Strategist" },
  { id: "mina-rahimi", name: "Mina Rahimi", email: "mina.rahimi@example.com", avatar: photo("mina-rahimi"), role: "Researcher" },
  { id: "ethan-clarke", name: "Ethan Clarke", email: "ethan.clarke@example.com", avatar: photo("ethan-clarke"), role: "Designer" },
]

export const TESTIMONIALS = [
  { id: "priya-nair", name: "Priya Nair", role: "Staff engineer, Northfield Labs", avatar: photo("priya-nair") },
  { id: "marco-bianchi", name: "Marco Bianchi", role: "Founder, Bianchi Studio", avatar: photo("marco-bianchi") },
  { id: "hannah-weber", name: "Hannah Weber", role: "Head of research, Weber & Co.", avatar: photo("hannah-weber") },
] as const

export const personById = (id: string) => [ME, ...COLLABORATORS].find((p) => p.id === id)
