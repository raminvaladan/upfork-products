/**
 * The people of the demo workspace: one directory for every app of the dashboard (Contacts here, and Mail, Chat
 * and Calendar when they read from it), so a person has one name, one e-mail address, one phone and one face
 * everywhere. Phones are stored in E.164 ("+17534567890") and formatted only for display.
 *
 * Photos live in public/images/avatars/<id>.webp (see scripts/fetch-avatars.mjs and CREDITS.md there). The names,
 * companies, numbers and addresses are invented; the 555-01xx, 020 7946 0xxx and 0491 570 xxx numbers are ranges
 * set aside for fiction.
 */

export interface Person {
  id: string
  firstName: string
  lastName: string
  email: string
  /** E.164, or "" when the person gave no number. */
  phone: string
  city: string
  company: string
  jobTitle: string
  /** Path or URL of the profile photo ("" for none). */
  avatar: string
}

const avatar = (id: string) => `/images/avatars/${id}.webp`

function person(firstName: string, lastName: string, phone: string, city: string, company: string, jobTitle: string): Person {
  const id = `${firstName}-${lastName}`.toLowerCase()
  return {
    id,
    firstName,
    lastName,
    email: `${firstName}.${lastName}@example.com`.toLowerCase(),
    phone,
    city,
    company,
    jobTitle,
    avatar: avatar(id),
  }
}

/** The signed-in user (the author of "your" notes and activity). */
export const ME: Person = person("Alex", "Thompson", "+12125550100", "New York", "Brightwell Studio", "Account Director")

/** A teammate whose notes you can read but not edit. */
export const TEAMMATE: Person = person("Sarah", "Johnson", "+14155550101", "San Francisco", "Brightwell Studio", "Customer Success Lead")

export const PEOPLE: Person[] = [
  person("Alice", "Johnson", "+17534567890", "Boston", "Harbor & Pine", "Operations Manager"),
  person("Aron", "Thompson", "+18534567890", "Miami", "Meridian Capital", "Managing Partner"),
  person("Benjamin", "White", "+16175550142", "Cambridge", "Kestrel Labs", "Head of Partnerships"),
  person("Charlotte", "Lee", "+442079460123", "London", "Lee & Ash Design", "Brand Designer"),
  person("Emma", "Wilson", "+13125550178", "Chicago", "Orchard Supply Co.", "Procurement Lead"),
  person("Ethan", "Moore", "+12065550133", "Seattle", "Cascade Outdoor", "VP of Sales"),
  person("Grace", "Hall", "+15125550164", "Austin", "Lumen Analytics", "Product Director"),
  person("Henry", "Clark", "+13035550119", "Denver", "Fieldstone Builders", "Business Development"),
  person("Isabella", "Young", "+61491570156", "Sydney", "Coral Bay Hotels", "General Manager"),
  person("James", "Martinez", "+13105550187", "Los Angeles", "Sunline Media", "Marketing Director"),
  person("John", "Doe", "+12125550111", "New York", "Atlas Freight", "Logistics Coordinator"),
  person("Kelly", "King", "+14045550126", "Atlanta", "Peachtree Print", "Account Manager"),
  person("Liam", "Anderson", "+16125550153", "Minneapolis", "Northline Software", "CTO"),
  person("Mia", "Taylor", "+15035550171", "Portland", "Juniper Foods", "Office Manager"),
  person("Noah", "Davis", "", "Phoenix", "Saguaro Solar", "Founder"),
  person("Nora", "Adams", "+12155550138", "Philadelphia", "Liberty Health", "Chief Operating Officer"),
  person("Olivia", "Brown", "+16195550145", "San Diego", "Pacific Rowing Co.", "Partnerships Manager"),
  person("Owen", "Baker", "+16155550192", "Nashville", "Bluefield Records", "Studio Manager"),
  person("Paula", "Reed", "+15035550104", "Portland", "Reed Copywriting", "Copywriter"),
  person("Ryan", "Cooper", "+17135550167", "Houston", "Gulfway Energy", "Procurement Analyst"),
  person("Samantha", "Brooks", "+14155550129", "San Francisco", "Goldleaf Ventures", "Investment Partner"),
  person("Sarah", "Doe", "+12025550183", "Washington", "Capitol Advisory", "Senior Consultant"),
  person("Sophia", "Garcia", "+13055550116", "Miami", "Garcia Imports", "Owner"),
  person("Tyler", "Foster", "", "Salt Lake City", "Foster Motion", "Video Producer"),
  person("Victor", "Nguyen", "+14165550148", "Toronto", "Maple Components", "Supply Chain Manager"),
  // Spam
  person("David", "Kim", "", "Las Vegas", "Quick Leads Pro", "Growth Hacker"),
  person("Jack", "Wright", "+17025550137", "Las Vegas", "Wright Freelance", "Consultant"),
  person("Quinn", "Turner", "+18005550155", "Orlando", "Turner Wholesale", "Sales Rep"),
  person("Rachel", "Green", "+12125550124", "New York", "Greenway Retail", "Buyer"),
  // Blocked
  person("Daniel", "Scott", "+14805550161", "Scottsdale", "Scott Supplies", "Owner"),
  person("Lucas", "Hill", "+19165550109", "Sacramento", "Hilltop Leads", "Recruiter"),
  person("Michael", "Smith", "+12145550175", "Dallas", "Smith & Partners", "Partner"),
  person("Uma", "Patel", "+442079460847", "London", "Patel Associates", "Director"),
]

export const fullName = (p: Pick<Person, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`.trim()

export const personById = (id: string) => [ME, TEAMMATE, ...PEOPLE].find((p) => p.id === id)

export const personByEmail = (email: string) => {
  const e = email.trim().toLowerCase()
  return [ME, TEAMMATE, ...PEOPLE].find((p) => p.email === e)
}
