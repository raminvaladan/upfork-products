import type { LocalizedText } from "@/lib/schemas/common"

/**
 * The shapes of the words that aren't in the book: About, careers, partners, gift cards and the legal pages. Nothing here reaches a browser except what a server component hands down, in one language,
 * so these pages can't make the book bigger. The company's address, numbers and hours are `siteConfig.company`, and the counts are computed from the book: never typed into any of these.
 */

// ---- About ---------------------------------------------------------------------------------------------------------

/** How long ago, in whole years, counted from the demo's today, so the story stays true as the date moves. 0 is this year. */
export type Milestone = { id: string; yearsAgo: number; title: LocalizedText; body: LocalizedText; place: LocalizedText }

export type CompanyValue = { id: string; title: LocalizedText; body: LocalizedText }

/** What a small operator could stand behind: a practice, with no invented percentage. `detail` says what it costs or where it stops. */
export type Commitment = { id: string; title: LocalizedText; body: LocalizedText; detail: LocalizedText }

/** `outlet` is a name from `WORDMARKS` (components/site/wordmarks.tsx): an invented publication. */
export type PressQuote = { id: string; outlet: string; quote: LocalizedText }

/** An invented prize from an invented body. `yearsAgo` as above. */
export type Award = { id: string; yearsAgo: number; name: LocalizedText; from: LocalizedText; note: LocalizedText }

export type AboutContent = {
  /** The story hero, in its own words in each language. `kārvān` appears in the English title and must be set in the display serif. */
  hero: { title: LocalizedText; lead: LocalizedText }
  /** Three to five short paragraphs: the word, the road, the company. */
  story: LocalizedText[]
  mission: { title: LocalizedText; body: LocalizedText }
  values: CompanyValue[]
  milestones: Milestone[]
  commitments: Commitment[]
  press: PressQuote[]
  awards: Award[]
  /** What each trip designer is known for: staff id to a line. The name, languages and photo come from the book. */
  designerNotes: Record<string, LocalizedText>
}

// ---- Careers -------------------------------------------------------------------------------------------------------

export type RoleTeam = "design" | "operations" | "support" | "engineering" | "content"
export type RoleKind = "full_time" | "part_time" | "contract"
export type RoleWhere = "istanbul" | "isfahan" | "remote"

export type OpenRole = {
  /** Its own address: /careers?role=<slug>. */
  slug: string
  team: RoleTeam
  kind: RoleKind
  where: RoleWhere
  title: LocalizedText
  /** One sentence for the list. */
  summary: LocalizedText
  about: LocalizedText
  /** Three to five each. */
  doing: LocalizedText[]
  need: LocalizedText[]
  offer: LocalizedText[]
}

export type CareersContent = {
  lead: LocalizedText
  /** How it is to work here: specific, not a list of perks. */
  culture: { id: string; title: LocalizedText; body: LocalizedText }[]
  /** The line under the form: what happens after someone applies, in time we could keep. */
  afterApplying: LocalizedText
  roles: OpenRole[]
}

// ---- Partners ------------------------------------------------------------------------------------------------------

export type PartnerTierId = "bronze" | "silver" | "gold"

export type PartnerTier = {
  id: PartnerTierId
  name: LocalizedText
  /** How a partner reaches it. The commission itself is computed from the book's agents, never typed here. */
  reach: LocalizedText
  /** Rows of the table, in `PartnerContent.rows` order: true, false, or a short text. */
  cells: (boolean | LocalizedText)[]
}

export type PartnerContent = {
  lead: LocalizedText
  benefits: { id: string; title: LocalizedText; body: LocalizedText }[]
  /** The table's row names after commission and "how you reach it". */
  rows: LocalizedText[]
  tiers: PartnerTier[]
  /** The line under the form. */
  afterApplying: LocalizedText
  /** Questions an agency asks before applying. */
  questions: { id: string; question: LocalizedText; answer: LocalizedText }[]
}

// ---- Gift cards ----------------------------------------------------------------------------------------------------

export type GiftDesignId = "route" | "stamp" | "topo" | "night"

export type GiftDesign = {
  id: GiftDesignId
  name: LocalizedText
  /** A short line printed on the card. */
  line: LocalizedText
}

export type GiftContent = {
  lead: LocalizedText
  designs: GiftDesign[]
  /** Three short lines: what it pays for, how long it lasts, what happens to what's left. */
  terms: LocalizedText[]
  steps: { id: string; title: LocalizedText; body: LocalizedText }[]
}

// ---- Legal ---------------------------------------------------------------------------------------------------------

export type LegalSlug = "terms" | "privacy" | "cookies" | "booking-conditions"

export type LegalBlock =
  | { type: "paragraph"; text: LocalizedText }
  | { type: "list"; items: LocalizedText[] }
  /** A boxed note, for what a reader must not miss. */
  | { type: "note"; text: LocalizedText }
  /** Where the page draws a table the code owns. `storage` is every key the template writes, `refunds` the refund tiers from pricing, `third-parties` the outside hosts the template really calls. */
  | { type: "table"; table: "storage" | "refunds" | "third-parties" }

export type LegalSection = { id: string; title: LocalizedText; blocks: LegalBlock[] }

export type LegalDoc = {
  slug: LegalSlug
  title: LocalizedText
  lead: LocalizedText
  /** Days before the demo's today. */
  updatedDaysAgo: number
  sections: LegalSection[]
}

/** Every key the template writes to a visitor's browser. A unit test reads the source and fails if one is missing or stale. */
export type StorageKey = {
  key: string
  where: "local" | "session"
  /** What it holds. */
  holds: LocalizedText
  /** Whether a person's own words end up in it (a name, an address, a message). */
  personal: boolean
}
