import { ME, PEOPLE, TEAMMATE, type Person } from "@/lib/contacts"
import type { Activity, Contact, Label, Note, Place, Status } from "./types"

export const DEFAULT_LABELS: Label[] = [
  { id: "lead", name: "Lead", color: "blue" },
  { id: "partner", name: "Partner", color: "purple" },
  { id: "customer", name: "Customer", color: "emerald" },
  { id: "vip", name: "Vip", color: "amber" },
  { id: "freelancer", name: "Freelancer", color: "orange" },
  { id: "supplier", name: "Supplier", color: "pink" },
]

/** A date as written, or a number of days before today (the newest contacts carry a "New" badge). */
type Added = string | number

interface Meta {
  labels: string[]
  status: Status
  added: Added
  note: string
  favourite?: boolean
  place?: Place
}

const META: Record<string, Meta> = {
  "alice-johnson": { labels: ["customer"], status: "active", added: "2024-04-29", note: "Renewed annual support contract in April." },
  "aron-thompson": { labels: ["lead", "vip"], status: "active", added: "2025-02-10", favourite: true, note: "Long-term VIP partner referred by the enterprise sales team." },
  "benjamin-white": { labels: ["partner", "customer"], status: "active", added: "2024-09-12", note: "Co-sells our analytics add-on to university labs. Quarterly sync on the first Monday." },
  "charlotte-lee": { labels: ["freelancer", "supplier"], status: "active", added: "2025-06-03", favourite: true, note: "Designed the spring campaign. Prefers briefs as one PDF with references." },
  "emma-wilson": { labels: ["supplier"], status: "active", added: "2024-07-18", note: "Supplies packaging. Net-30 terms; orders over 5,000 units need two weeks." },
  "ethan-moore": { labels: ["vip"], status: "prospect", added: "2026-03-22", note: "Interested in the enterprise plan for 40 seats. Waiting on his budget review." },
  "grace-hall": { labels: ["customer", "lead"], status: "active", added: "2025-01-15", favourite: true, note: "Champion inside Lumen. Wants a roadmap preview before renewal." },
  "henry-clark": { labels: ["partner"], status: "prospect", added: "2026-05-08", note: "Met at the Denver build expo. Exploring a referral partnership." },
  "isabella-young": { labels: ["vip", "customer"], status: "active", added: "2024-11-30", note: "Runs three hotels on our platform. Call in her morning (AEST)." },
  "james-martinez": { labels: ["lead"], status: "active", added: "2025-08-19", favourite: true, note: "Asked for a demo of the campaign planner for his team of 12." },
  "john-doe": { labels: ["lead", "customer"], status: "active", added: "2024-03-04", note: "Upgraded to the team plan last year. Open to a case study." },
  "kelly-king": { labels: ["supplier"], status: "active", added: "2025-04-27", note: "Prints our event materials. Proofs by Wednesday for Friday delivery." },
  "liam-anderson": { labels: ["lead", "partner"], status: "active", added: "2025-10-02", note: "Evaluating an integration with Northline's ticketing API." },
  "mia-taylor": { labels: ["customer"], status: "inactive", added: "2024-02-21", note: "Account paused while the office moves. Check back in the new year." },
  "noah-davis": { labels: ["freelancer"], status: "prospect", added: 19, note: "Solar installer, freelances as a site photographer. Sent his portfolio." },
  "nora-adams": { labels: ["partner", "vip"], status: "active", added: "2024-06-14", favourite: true, note: "Executive sponsor for the Liberty Health rollout." },
  "olivia-brown": { labels: ["partner"], status: "inactive", added: "2024-05-09", note: "Sponsorship ended after the 2025 season." },
  "owen-baker": { labels: ["customer"], status: "inactive", added: "2024-08-26", note: "Cancelled after the studio merger; still on the newsletter." },
  "paula-reed": { labels: ["lead", "freelancer"], status: "active", added: 27, note: "Writes for two of our clients. Could bring her agency on board." },
  "ryan-cooper": { labels: ["lead"], status: "active", added: "2026-07-14", note: "Requested pricing for 3 regional offices." },
  "samantha-brooks": { labels: ["customer", "vip"], status: "active", added: "2024-10-07", favourite: true, note: "Board observer at two portfolio companies that use us." },
  "sarah-doe": { labels: ["customer", "vip"], status: "active", added: "2025-03-11", favourite: true, note: "Signed a two-year agreement. Invite her to the customer council." },
  "sophia-garcia": { labels: ["supplier", "vip"], status: "active", added: "2025-05-20", note: "Imports the ceramics line. Ships from Valencia every second week." },
  "tyler-foster": { labels: ["freelancer"], status: "prospect", added: 11, note: "Pitched a product video series. Waiting for his quote." },
  "victor-nguyen": { labels: ["supplier", "partner", "customer"], status: "active", added: 4, note: "Supplier of the sensor kits, and a reseller in Ontario." },
  "david-kim": { labels: ["freelancer"], status: "prospect", added: "2026-08-30", place: "spam", note: "Unsolicited 'growth package' offers every week." },
  "jack-wright": { labels: ["freelancer"], status: "inactive", added: "2026-06-17", place: "spam", note: "Bulk outreach from a scraped list." },
  "quinn-turner": { labels: ["supplier", "customer"], status: "inactive", added: "2025-12-05", place: "spam", note: "Auto-generated wholesale offers." },
  "rachel-green": { labels: ["lead"], status: "prospect", added: "2026-09-02", place: "spam", note: "Same message sent to the whole team." },
  "daniel-scott": { labels: ["supplier"], status: "inactive", added: "2025-02-27", place: "blocked", note: "Disputed invoices; blocked by finance." },
  "lucas-hill": { labels: ["lead"], status: "inactive", added: "2025-07-07", place: "blocked", note: "Kept contacting staff for recruiting after we asked him to stop." },
  "michael-smith": { labels: ["partner"], status: "inactive", added: "2024-12-19", place: "blocked", note: "Partnership ended; legal asked us to stop all contact." },
  "uma-patel": { labels: ["partner"], status: "inactive", added: "2025-09-23", place: "blocked", note: "Former partner. Blocked at her request." },
}

const DAY = 86_400_000

/** Mid-day local time, so a date never slips to the day before in another time zone. */
function addedAt(added: Added, now: number) {
  if (typeof added === "number") return now - added * DAY
  const [y, m, d] = added.split("-").map(Number)
  return new Date(y, m - 1, d, 12).getTime()
}

/** A stable pseudo-random number in [0, 1) per contact and slot, so the demo looks the same on every visit. */
function seeded(id: string, slot: number) {
  let h = 2166136261 ^ slot
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10_000) / 10_000
}

const pick = <T,>(list: T[], id: string, slot: number) => list[Math.floor(seeded(id, slot) * list.length)]

const SUBJECTS = ["Renewal proposal", "Follow-up from our call", "Quarterly review deck", "Updated price sheet", "Onboarding checklist", "Contract draft v2"]
const CHATS = ["Thanks, the numbers look right to me.", "Can we move Thursday to 3 PM?", "Sent the files over just now.", "Looks great, let's go ahead.", "I'll loop in my team tomorrow."]
const MEETINGS = ["Quarterly review", "Product walkthrough", "Intro call", "Contract review", "Planning session"]

function activityFor(p: Person, meta: Meta, at: number, now: number, labelName: (id: string) => string): Activity[] {
  const span = Math.max(now - at, 3 * DAY)
  const when = (slot: number, from: number, to: number) => at + span * (from + (to - from) * seeded(p.id, slot))
  const items: Activity[] = [{ id: `${p.id}-a0`, kind: "created", text: "Contact created", at, actor: "me" }]
  if (meta.labels[0]) items.push({ id: `${p.id}-a1`, kind: "label", text: `Label ${labelName(meta.labels[0])} added`, at: at + 60_000 * 5, actor: "me" })
  items.push({ id: `${p.id}-a2`, kind: "email", text: "Email sent", detail: pick(SUBJECTS, p.id, 1), at: when(2, 0.2, 0.45), actor: "me" })
  const extra = 1 + Math.floor(seeded(p.id, 3) * 3)
  if (extra >= 1) items.push({ id: `${p.id}-a3`, kind: "chat", text: `Message from ${p.firstName}`, detail: pick(CHATS, p.id, 4), at: when(5, 0.5, 0.7), actor: p.id })
  if (extra >= 2)
    items.push({ id: `${p.id}-a4`, kind: "meeting", text: `Meeting · ${pick(MEETINGS, p.id, 6)}`, detail: `${[30, 45, 60][Math.floor(seeded(p.id, 7) * 3)]} min`, at: when(8, 0.72, 0.88), actor: "me" })
  if (extra >= 3 && p.phone) items.push({ id: `${p.id}-a5`, kind: "call", text: `Call with ${p.firstName}`, detail: `${4 + Math.floor(seeded(p.id, 9) * 20)} min`, at: when(10, 0.9, 0.98), actor: "me" })
  return items.sort((a, b) => b.at - a.at)
}

function notesFor(p: Person, meta: Meta, at: number, now: number): Note[] {
  const notes: Note[] = [{ id: `${p.id}-n0`, text: meta.note, at: at + 30 * 60_000, author: "me" }]
  if ((meta.place ?? "contacts") === "contacts" && seeded(p.id, 11) > 0.55)
    notes.unshift({
      id: `${p.id}-n1`,
      text: pick(
        [
          `Spoke with ${p.firstName} this week: happy with support, asked about the new reporting views.`,
          `${p.firstName} prefers e-mail over calls. Keep summaries short.`,
          `Shared the case-study template with ${p.firstName}; they'll reply after their board meeting.`,
        ],
        p.id,
        12
      ),
      at: Math.min(now - DAY, at + (now - at) * 0.8),
      author: TEAMMATE.id,
    })
  return notes
}

/** The demo address book, dated against `now` (built in the browser, so "New" and "2 days ago" follow the visitor). */
export function buildDemoContacts(now: number, labels: Label[] = DEFAULT_LABELS): Contact[] {
  const labelName = (id: string) => labels.find((l) => l.id === id)?.name ?? id
  return PEOPLE.map((p) => {
    const meta = META[p.id]
    const at = addedAt(meta.added, now)
    return {
      ...p,
      labels: [...meta.labels],
      status: meta.status,
      favourite: !!meta.favourite,
      place: meta.place ?? "contacts",
      addedAt: at,
      note: meta.note,
      notes: notesFor(p, meta, at, now),
      activity: activityFor(p, meta, at, now, labelName),
    }
  })
}

/** Who wrote a note or did an activity: you, a teammate, or the contact. */
export function actorOf(id: string, contact?: Pick<Contact, "id" | "firstName" | "lastName" | "avatar">) {
  if (id === "me") return { name: "You", firstName: ME.firstName, lastName: ME.lastName, avatar: ME.avatar }
  if (id === TEAMMATE.id) return { name: `${TEAMMATE.firstName} ${TEAMMATE.lastName}`, firstName: TEAMMATE.firstName, lastName: TEAMMATE.lastName, avatar: TEAMMATE.avatar }
  if (contact && contact.id === id) return { name: `${contact.firstName} ${contact.lastName}`, firstName: contact.firstName, lastName: contact.lastName, avatar: contact.avatar }
  return { name: "Someone", firstName: "?", lastName: "", avatar: "" }
}

/** Every photo the demo shows, for preloading (no initials flash on folder switches). */
export const DEMO_PHOTOS = [ME.avatar, TEAMMATE.avatar, ...PEOPLE.map((p) => p.avatar)]

/** A CSV to try the importer with: 12 new people and 2 already in the book. */
export const SAMPLE_CSV = `Full name,E-mail,Phone,City,Company,Title,Tags
Hannah Ortiz,hannah.ortiz@example.com,+1 (503) 555-0112,Portland,Ortiz Ceramics,Owner,Supplier
Marcus Lane,marcus.lane@example.com,+1 (312) 555-0190,Chicago,Lakeside Legal,Partner,Partner
Priya Raman,priya.raman@example.com,+1 (408) 555-0131,San Jose,Valley Robotics,Engineering Manager,Lead
Tom Becker,tom.becker@example.com,,Berlin,Becker Audio,Founder,Freelancer
Leah Morgan,leah.morgan@example.com,+1 (617) 555-0177,Boston,Harbor & Pine,Finance Lead,Customer
Diego Alvarez,diego.alvarez@example.com,+1 (305) 555-0158,Miami,Alvarez Tile,Sales Director,"Supplier, Vip"
Chloe Martin,chloe.martin@example.com,+1 (415) 555-0102,San Francisco,Goldleaf Ventures,Analyst,Lead
Ben Carter,ben.carter@example.com,+1 (720) 555-0144,Denver,Carter Build,Site Manager,Customer
Ava Thompson,ava.thompson@example.com,+1 (214) 555-0126,Dallas,Lone Star Events,Event Planner,Freelancer
Sam Rivera,sam.rivera@example.com,+1 (602) 555-0165,Phoenix,Desert Bloom,Buyer,Customer
Ella Fischer,ella.fischer@example.com,,Vienna,Fischer & Co.,Consultant,Partner
Nate Brooks,nate.brooks@example.com,+1 (615) 555-0181,Nashville,Brooks Sound,Engineer,Lead
Alice Johnson,alice.johnson@example.com,+1 (753) 456-7890,Boston,Harbor & Pine,Operations Manager,Customer
Grace Hall,grace.hall@example.com,+1 (512) 555-0164,Austin,Lumen Analytics,Product Director,Customer
`
