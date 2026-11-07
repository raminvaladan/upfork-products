import { addDays, instantOn, yearOf, type ISODate } from "@/lib/clock"
import { agentContent, guideContent, namePools, roleRecords, staffContent, supplierContent } from "@/lib/mock/content/people"
import { customerNotes, wishlistNames } from "@/lib/mock/content/phrases/ops"
import type { NamePart } from "@/lib/mock/content/types"
import { DANIEL_ID, SARA_ID } from "@/lib/mock/ids"
import { createRng, type Rng } from "@/lib/mock/rng"
import type { TourCore } from "@/lib/schemas/catalog"
import type { LocalizedText } from "@/lib/schemas/common"
import type { Agent, Customer, Guide, Referral, RewardEvent, SavedPaymentMethod, Staff, Supplier, Traveler, TravelDocument, WishlistCollection } from "@/lib/schemas/people"

/** Everyone in the book. Ids and names draw on their own streams, so they stay the same on every day. */

export const CUSTOMER_COUNT = 150
export const TRAVELER_COUNT = 320
export { DANIEL_ID, SARA_ID }

const pad = (value: number, length = 3) => String(value).padStart(length, "0")
const fullName = (first: NamePart, last: NamePart): LocalizedText => ({ en: `${first.en} ${last.en}`, fa: `${first.fa} ${last.fa}` })
const latin = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "")

/** The year of birth moves with the calendar year, never with the day, so a birthday stays put and an age stays right. */
function birthDate(rng: Rng, today: ISODate, age: number): ISODate {
  return `${yearOf(today) - age}-${String(rng.int(1, 12)).padStart(2, "0")}-${String(rng.int(1, 28)).padStart(2, "0")}`
}

type Identity = { first: NamePart; last: NamePart; persian: boolean; code: string; city: LocalizedText; female: boolean }

function identityOf(index: number): Identity {
  const rng = createRng("customer", index)
  const persian = rng.chance(0.35)
  const female = rng.chance(0.55)
  if (persian) {
    const pool = namePools.persian
    const place = rng.pick(namePools.persianCities)
    return { first: rng.pick(female ? pool.female : pool.male), last: rng.pick(pool.last), persian, code: place.code, city: place.city, female }
  }
  const pool = namePools.international
  const place = rng.pick(pool.countries)
  return { first: rng.pick(female ? pool.female : pool.male), last: rng.pick(pool.last), persian, code: place.code, city: place.city, female }
}

export function buildCustomers(today: ISODate): Customer[] {
  const taken = new Set<string>()
  const customers: Customer[] = [
    {
      id: SARA_ID,
      name: { en: "Sara Ahmadi", fa: "سارا احمدی" },
      email: "sara.ahmadi@example.com",
      phone: "+1 555 0100",
      countryCode: "ca",
      city: { en: "Toronto", fa: "تورنتو" },
      locale: "fa",
      currency: "USD",
      avatarSeed: SARA_ID,
      tags: ["vip", "repeat", "family"],
      preferences: {
        styles: ["cultural", "honeymoon", "wellness"],
        note: {
          en: "Prefers small houses to big hotels, travels with her daughter when she can, and always asks for a slow first day.",
          fa: "خانه‌های کوچک را به هتل‌های بزرگ ترجیح می‌دهد، هر وقت بتواند دخترش را هم می‌آورد و همیشه می‌خواهد روز اول سفر سبک باشد.",
        },
      },
      referredBy: null,
      source: "referrals",
      createdAt: instantOn(addDays(today, -610), 9, 12),
      deactivated: false,
    },
  ]
  for (let index = 1; index < CUSTOMER_COUNT; index++) {
    const rng = createRng("customer-details", index)
    const person = identityOf(index)
    const base = `${latin(person.first.en)}.${latin(person.last.en)}`
    const email = taken.has(base) ? `${base}${index}@example.com` : `${base}@example.com`
    taken.add(base)
    customers.push({
      id: `cus-${pad(index)}`,
      name: fullName(person.first, person.last),
      email,
      phone: `+1 555 01${String(index % 100).padStart(2, "0")}`,
      countryCode: person.code,
      city: person.city,
      locale: person.persian ? "fa" : "en",
      currency: person.persian ? (person.code === "ir" ? "IRT" : "USD") : rng.weighted([["USD", 5], ["EUR", 3], ["GBP", 2], ["AED", 1], ["TRY", 1]] as const),
      avatarSeed: `cus-${pad(index)}`,
      tags: rng.sample(["repeat", "honeymooner", "family", "solo", "newsletter", "corporate", "press"] as const, rng.int(0, 2)),
      preferences: {
        styles: rng.sample(["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"] as const, rng.int(1, 3)),
        note: rng.chance(0.4) ? rng.pick(customerNotes) : null,
      },
      referredBy: null,
      source: rng.weighted([["direct", 3], ["organic", 3], ["paid", 2], ["agents", 1], ["referrals", 1]] as const),
      createdAt: instantOn(addDays(today, -rng.int(5, 900)), rng.int(6, 21), rng.int(0, 59)),
      deactivated: rng.chance(0.02),
    })
  }
  return customers
}

const DIETARY = ["vegetarian", "vegan", "halal", "kosher", "gluten_free", "nut_allergy", "lactose_free"] as const

function passportOf(rng: Rng, today: ISODate): Traveler["passport"] {
  // About one traveler in twenty has a passport running out soon: the §10.3 action center has to have something to say.
  const days = rng.chance(0.05) ? rng.int(40, 170) : rng.int(400, 3200)
  return { masked: `•••• ${rng.int(1000, 9999)}`, expiry: addDays(today, days) }
}

function travelerFrom(id: string, customerId: string, today: ISODate, name: LocalizedText, relationship: Traveler["relationship"], gender: Traveler["gender"], age: number, nationality: string): Traveler {
  const rng = createRng("traveler", id)
  return {
    id,
    customerId,
    name,
    kind: age < 2 ? "infant" : age < 12 ? "child" : "adult",
    relationship,
    gender,
    dateOfBirth: birthDate(rng, today, age),
    nationality,
    passport: passportOf(rng, today),
    dietary: rng.chance(0.18) ? [rng.pick(DIETARY)] : [],
    medicalFlag: rng.chance(0.05),
    accessibilityFlag: rng.chance(0.03),
  }
}

export function buildTravelers(today: ISODate, customers: readonly Customer[]): Traveler[] {
  const travelers: Traveler[] = [
    travelerFrom("trv-sara", SARA_ID, today, customers[0]?.name as LocalizedText, "self", "female", 36, "ir"),
    travelerFrom("trv-sara-kaveh", SARA_ID, today, { en: "Kaveh Ahmadi", fa: "کاوه احمدی" }, "spouse", "male", 39, "ir"),
    travelerFrom("trv-sara-nika", SARA_ID, today, { en: "Nika Ahmadi", fa: "نیکا احمدی" }, "child", "female", 9, "ca"),
  ]
  const identities = customers.map((_, index) => identityOf(index))
  for (let index = 1; index < customers.length; index++) {
    const rng = createRng("traveler-self", index)
    const customer = customers[index] as Customer
    const person = identities[index] as Identity
    travelers.push(
      travelerFrom(`trv-${pad(index)}`, customer.id, today, customer.name, "self", person.female ? "female" : "male", rng.int(24, 71), customer.countryCode),
    )
  }
  // The rest are companions, one at a time, until the book holds exactly 320 people.
  let companion = 0
  while (travelers.length < TRAVELER_COUNT) {
    const rng = createRng("companion", companion)
    const index = rng.int(1, customers.length - 1)
    const customer = customers[index] as Customer
    const person = identities[index] as Identity
    const relationship = rng.weighted([["spouse", 5], ["child", 4], ["parent", 1], ["sibling", 1], ["friend", 2]] as const)
    const pool = person.persian ? namePools.persian : namePools.international
    const female = rng.chance(0.5)
    const first = rng.pick(female ? pool.female : pool.male)
    const last = relationship === "friend" ? rng.pick(pool.last) : person.last
    const age = relationship === "child" ? rng.int(0, 17) : relationship === "parent" ? rng.int(58, 80) : rng.int(22, 66)
    travelers.push(
      travelerFrom(`trv-c${pad(companion)}`, customer.id, today, fullName(first, last), relationship, female ? "female" : "male", age, customer.countryCode),
    )
    companion += 1
  }
  return travelers
}

export function buildStaff(today: ISODate): Staff[] {
  return staffContent.map(({ joinedYearsAgo, ...person }) => ({
    ...person,
    onDuty: createRng("duty", person.id).chance(0.55) || person.isOwner,
    joinedAt: addDays(today, -joinedYearsAgo * 365 - createRng("joined", person.id).int(0, 200)),
  }))
}

export const buildGuides = (): Guide[] => guideContent

export function buildAgents(today: ISODate): Agent[] {
  return agentContent.map(({ joinedYearsAgo, ...agent }) => ({ ...agent, joinedAt: addDays(today, -joinedYearsAgo * 365) }))
}

export function buildSuppliers(today: ISODate): Supplier[] {
  return supplierContent.map((item) => {
    const rng = createRng("supplier", item.id)
    const start = addDays(today, -rng.int(120, 900))
    return { ...item, contractStart: start, contractEnd: addDays(today, rng.int(30, 700)) }
  })
}

export const buildRoles = () => roleRecords

export function buildSavedMethods(today: ISODate, customers: readonly Customer[]): SavedPaymentMethod[] {
  const year = yearOf(today)
  const methods: SavedPaymentMethod[] = [
    { id: "pm-sara-visa", customerId: SARA_ID, brand: "visa", last4: "4242", expiryMonth: 11, expiryYear: year + 2, isDefault: true },
    { id: "pm-sara-mc", customerId: SARA_ID, brand: "mastercard", last4: "5100", expiryMonth: 2, expiryYear: year + 1, isDefault: false },
  ]
  customers.slice(1).forEach((customer, index) => {
    const rng = createRng("saved-method", customer.id)
    if (!rng.chance(0.55) || customer.locale === "fa") return
    methods.push({
      id: `pm-${pad(index + 1)}`,
      customerId: customer.id,
      brand: rng.pick(["visa", "mastercard", "amex"] as const),
      last4: String(rng.int(1000, 9999)),
      expiryMonth: rng.int(1, 12),
      expiryYear: year + rng.int(0, 4),
      isDefault: true,
    })
  })
  return methods
}

export function buildCollections(today: ISODate, customers: readonly Customer[], tours: readonly TourCore[]): WishlistCollection[] {
  const collections: WishlistCollection[] = [
    {
      // Opaque, because a collection's id is its page's address (LESSONS P6a.7: ids spelt from a name reach every URL they key).
      id: "col-j4p2nx",
      customerId: SARA_ID,
      name: { en: "Japan next year", fa: "ژاپن، سال بعد" },
      createdAt: addDays(today, -160),
      items: [
        { tourId: "tr-kyoto-autumn-colours", addedAt: addDays(today, -160), note: { en: "Only if we can go in November.", fa: "فقط اگر بشود آبان رفت." }, priceAlert: true },
      ],
    },
    {
      id: "col-s7k3wq",
      customerId: SARA_ID,
      name: { en: "With Nika, in spring", fa: "با نیکا، در بهار" },
      createdAt: addDays(today, -74),
      items: [
        { tourId: "tr-swiss-alps-family", addedAt: addDays(today, -74), note: null, priceAlert: false },
        { tourId: "tr-bali-slow-retreat", addedAt: addDays(today, -40), note: null, priceAlert: true },
      ],
    },
  ]
  customers.slice(1).forEach((customer, index) => {
    const rng = createRng("collection", customer.id)
    if (!rng.chance(0.28)) return
    const items = rng.sample(tours, rng.int(1, 5)).map((tour) => ({
      tourId: tour.id,
      addedAt: addDays(today, -rng.int(1, 300)),
      note: null,
      priceAlert: rng.chance(0.3),
    }))
    collections.push({ id: `col-${pad(index + 1)}`, customerId: customer.id, name: rng.pick(wishlistNames), createdAt: addDays(today, -rng.int(30, 400)), items })
  })
  return collections
}

/**
 * Friends a traveler invited (§9.6), from the inviter's side: one who travelled for every `referral` reward row (its 1,000 points), and
 * for the demo traveler three more at the other stages, so every status shows. First names only: the inviter's record never holds the
 * friend's customer id or e-mail.
 */
export function buildReferrals(today: ISODate, rewards: readonly RewardEvent[]): Referral[] {
  const rows: Referral[] = []
  for (const event of rewards) {
    if (event.kind !== "referral") continue
    const rng = createRng("referral", event.id)
    const pool = rng.chance(0.4) ? namePools.persian : namePools.international
    const first = rng.pick(rng.chance(0.5) ? pool.female : pool.male)
    rows.push({ id: `ref-${event.id.slice(5)}`, customerId: event.customerId, friendName: { en: first.en, fa: first.fa }, status: "travelled", invitedAt: addDays(event.createdAt, -rng.int(40, 120)), rewardId: event.id })
  }
  rows.push(
    { id: "ref-s01", customerId: SARA_ID, friendName: { en: "Leila", fa: "لیلا" }, status: "booked", invitedAt: addDays(today, -48), rewardId: null },
    { id: "ref-s02", customerId: SARA_ID, friendName: { en: "Tom", fa: "تام" }, status: "joined", invitedAt: addDays(today, -19), rewardId: null },
    { id: "ref-s03", customerId: SARA_ID, friendName: { en: "Ana", fa: "آنا" }, status: "invited", invitedAt: addDays(today, -4), rewardId: null },
  )
  return rows
}

/**
 * The demo traveler's vault (§9.8) beyond the passports her traveler rows already hold: yellow fever certificates from the Kenya and
 * Zanzibar trip, which are valid for life (WHO, since 2016), and that trip's Kenyan eTA, which runs out soon. No file: files stay in
 * the browser that added them (DECISIONS P6b.6).
 */
export function buildDocuments(today: ISODate): TravelDocument[] {
  const yellowFever = { en: "Yellow fever certificate (ICVP)", fa: "کارت بین‌المللی واکسن تب زرد" }
  return [
    { id: "doc-s01", customerId: SARA_ID, travelerId: "trv-sara", kind: "vaccination", country: null, label: yellowFever, expiry: null, file: null, addedAt: addDays(today, -96) },
    { id: "doc-s02", customerId: SARA_ID, travelerId: "trv-sara-kaveh", kind: "vaccination", country: null, label: yellowFever, expiry: null, file: null, addedAt: addDays(today, -96) },
    { id: "doc-s03", customerId: SARA_ID, travelerId: "trv-sara", kind: "visa", country: "ke", label: { en: "Kenya eTA", fa: "مجوز سفر الکترونیکی کنیا (eTA)" }, expiry: addDays(today, 11), file: null, addedAt: addDays(today, -79) },
  ]
}
