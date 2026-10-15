import { agents, listings, reviewers } from "./listings"
import { galleries } from "./media"
import type { ListingSeed, NearbyCategory, NearbyPlace, Property, Review } from "../types"
import { typeMeta } from "../lib/meta"

/** A small seeded PRNG (mulberry32 over an FNV-1a hash), so every derived field is stable per listing. */
export function seeded(key: string) {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  let a = h >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]) => items[Math.floor(next() * items.length)],
    chance: (p: number) => next() < p,
  }
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

function today() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

const eras: [RegExp, number, number][] = [
  [/17th-century/, 1640, 1690],
  [/1920s/, 1921, 1929],
  [/1930s|Art Deco/, 1931, 1938],
  [/Victorian|Haussmann|brownstone|Altbau|modernista|Porfirian|19th-century|canal house|cast-iron/i, 1862, 1908],
  [/colonial|medieval|stone-walled/i, 1780, 1850],
  [/warehouse|print-works|factory|converted/i, 1910, 1955],
  [/new building|tower|glass|serviced|condo|high-floor|high floor/i, 2008, 2023],
]

const reviewLines = {
  great: [
    "Exactly as described, and even brighter in person.",
    "Spotless when we arrived, with thoughtful touches everywhere.",
    "Quiet at night despite being so central.",
    "The photos don't do the light justice.",
    "Everything worked, from the Wi-Fi to the hot water.",
    "Great value for the neighbourhood.",
    "We extended our lease after the first month. Says it all.",
  ],
  type: {
    studio: "Small but cleverly planned: there's a place for everything.",
    apartment: "The kitchen is properly equipped and the bedrooms are a good size.",
    villa: "The outdoor space was the highlight. We practically lived outside.",
    commercial: "Our team settled in within a day, and the meeting rooms are excellent.",
  },
  agent: (name: string) => `${name.split(" ")[0]} answered every question within the hour and the move-in was effortless.`,
  near: (place: string) => `${place} is a few minutes' walk away, which made daily life easy.`,
  mixed: [
    "Lovely space, though the street can be noisy on weekends.",
    "Good overall, but check-in took longer than expected.",
    "The building is a little dated, yet the unit itself is well kept.",
    "Nice location; the heating took a day to sort out.",
  ],
  poor: ["The listing photos are generous: it felt smaller in person.", "Maintenance requests were slow to get a reply."],
}

const nearbyNames: Record<NearbyCategory, ((n: string, c: string) => string)[]> = {
  transit: [(n) => `${n} Station`, (n) => `${n} Bus Stop`, (n) => `Tram Stop · ${n} North`],
  school: [(n) => `${n} Primary School`, (_, c) => `${c} International School`, (n) => `${n} Language Academy`],
  grocery: [(n) => `${n} Fresh Market`, () => "Corner Grocer", () => "Organic Pantry", () => "Daily Market"],
  park: [(n) => `${n} Park`, () => "Riverside Gardens", () => "Community Garden", () => "Pocket Park"],
}

/** Spread `count` reviews over 5→1 stars so that their mean is `rating` (a binomial over four steps). */
function breakdown(rating: number, count: number): Property["ratingBreakdown"] {
  const p = Math.min(Math.max((rating - 1) / 4, 0), 1)
  const choose = [1, 4, 6, 4, 1]
  const shares = [4, 3, 2, 1, 0].map((k) => choose[k] * p ** k * (1 - p) ** (4 - k))
  const counts = shares.map((s) => Math.round(s * count))
  const diff = count - counts.reduce((a, b) => a + b, 0)
  counts[shares.indexOf(Math.max(...shares))] += diff
  return counts as Property["ratingBreakdown"]
}

function enrich(seed: ListingSeed, listingsByAgent: Map<string, number>): Property {
  const r = seeded(seed.id)
  const now = today()
  const [lng, lat] = seed.coordinates

  const nearby: NearbyPlace[] = (["transit", "transit", "grocery", "grocery", "school", "park", "park"] as const).map((category, i) => {
    const minutes = category === "transit" ? r.int(2, 9) : category === "school" ? r.int(5, 15) : r.int(2, 12)
    const bearing = r.next() * Math.PI * 2
    const metres = minutes * 80
    const names = nearbyNames[category]
    return {
      category,
      minutes,
      name: names[(i + r.int(0, names.length - 1)) % names.length](seed.neighbourhood, seed.city),
      coordinates: [
        lng + (metres * Math.sin(bearing)) / (111320 * Math.cos((lat * Math.PI) / 180)),
        lat + (metres * Math.cos(bearing)) / 111320,
      ],
    }
  })
  const uniqueNearby = nearby.filter((p, i) => nearby.findIndex((q) => q.name === p.name) === i).sort((a, b) => a.minutes - b.minutes)

  const agent = agents.find((a) => a.id === seed.agentId) ?? agents[0]
  const pool = reviewers.slice()
  const reviews: Review[] = Array.from({ length: r.int(3, 6) }, (_, i) => {
    const reviewer = pool.splice(r.int(0, pool.length - 1), 1)[0]
    const stars = Math.min(5, Math.max(2, Math.round(seed.rating + r.pick([-1.2, -0.6, 0, 0, 0.3, 0.6]))))
    const date = new Date(now)
    date.setDate(date.getDate() - (i * 45 + r.int(3, 40)))
    const first = stars >= 4 ? r.pick(reviewLines.great) : stars === 3 ? r.pick(reviewLines.mixed) : r.pick(reviewLines.poor)
    const second =
      stars >= 4
        ? r.pick([reviewLines.type[seed.type], reviewLines.agent(agent.name), reviewLines.near(uniqueNearby[0].name)])
        : stars === 3
          ? reviewLines.type[seed.type]
          : r.pick(reviewLines.mixed)
    return { id: `${seed.id}-r${i}`, reviewer, rating: stars, date: iso(date), text: `${first} ${second}` }
  })

  const availableFrom = new Date(now)
  if (seed.status !== "available") availableFrom.setMonth(availableFrom.getMonth() + r.int(1, 2), 1)
  const listedAt = new Date(now)
  listedAt.setDate(listedAt.getDate() - r.int(1, 120))

  const start = seed.originalPrice ?? Math.round(seed.price * 1.08)
  const priceHistory = Array.from({ length: 6 }, (_, i) => {
    if (i === 5) return seed.price
    const t = i / 5
    const wobble = (r.next() - 0.5) * 0.04 * start
    return Math.round((start + (seed.price - start) * t * t + wobble) / 50) * 50
  })

  const era = eras.find(([re]) => re.test(seed.description))
  const furnishing = r.pick(
    seed.type === "studio"
      ? (["furnished", "furnished", "furnished", "semi"] as const)
      : seed.type === "commercial"
        ? (["furnished", "semi", "none", "none"] as const)
        : (["furnished", "semi", "semi", "none"] as const),
  )

  return {
    ...seed,
    tags: [seed.city, typeMeta[seed.type].label],
    photos: [
      seed.id,
      ...(galleries[seed.id] ??
        Array.from({ length: 4 }, (_, i) => `${seed.type}-${String(((seed.id.length + i * 4) % 15) + 1).padStart(2, "0")}`)),
    ],
    availableFrom: iso(availableFrom),
    listedAt: iso(listedAt),
    deposit: seed.price * (seed.type === "commercial" ? 3 : seed.type === "villa" ? 2 : 1),
    fees: Math.round((seed.price * 0.05) / 10) * 10,
    furnishing,
    parking: seed.type === "villa" || r.chance(seed.type === "commercial" ? 0.75 : seed.type === "apartment" ? 0.5 : 0.25),
    yearBuilt: era ? r.int(era[1], era[2]) : r.int(1958, 2019),
    floor: seed.type === "villa" ? 0 : r.int(1, seed.type === "studio" ? 9 : /tower|high-floor|24th/i.test(seed.description) ? 38 : 18),
    priceHistory,
    nearby: uniqueNearby,
    reviews,
    ratingBreakdown: breakdown(seed.rating, seed.reviewCount),
    agent: { ...agent, listings: listingsByAgent.get(agent.id) ?? 0 },
  }
}

/** Builds the explorer's properties from listing seeds (yours or the demo's). Agent listing counts come from the data. */
export function buildProperties(seeds: ListingSeed[] = listings): Property[] {
  const byAgent = new Map<string, number>()
  for (const s of seeds) byAgent.set(s.agentId, (byAgent.get(s.agentId) ?? 0) + 1)
  return seeds.map((s) => enrich(s, byAgent))
}
