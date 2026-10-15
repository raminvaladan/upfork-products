/**
 * The people of the demo workspace, shared by every app of the dashboard (Chat, and Mail when it moves onto this
 * list), so each person has one name, one e-mail address and one face everywhere.
 *
 * Photos live in public/images/avatars/<slug>.webp (see scripts/fetch-avatars.mjs and CREDITS.md there).
 */

export type Presence = "online" | "away" | "busy" | "offline"

export interface Contact {
  id: string
  name: string
  email: string
  /** Path or URL of the profile photo. */
  avatar: string
  role: string
  bio: string
  phone: string
  company: string
  country: string
  timezone: string
  location: string
  availability: string
  website: string
  tags: string[]
  presence: Presence
  /** Minutes before "now" the person was last active (shown for offline people as "last seen 2h ago"). */
  lastSeenMinutesAgo?: number
}

/** The signed-in user. One name everywhere: "John Admin". */
export const ME: Contact = {
  id: "me",
  name: "John Admin",
  email: "john.admin@example.com",
  avatar: "/images/avatars/john-admin.webp",
  role: "Admin",
  bio: "Building great admin experiences and leading the platform team at WebLabs Studio.",
  phone: "+1 (555) 010-2000",
  company: "WebLabs Studio",
  country: "United States",
  timezone: "EST (UTC-5)",
  location: "New York, NY",
  availability: "Mon – Fri, 9 AM – 6 PM",
  website: "https://weblabs.studio",
  tags: ["Platform", "Leadership"],
  presence: "online",
}

export const CONTACTS: Contact[] = [
  {
    id: "sarah-johnson",
    name: "Sarah Johnson",
    email: "sarah.johnson@example.com",
    avatar: "/images/avatars/sarah-johnson.webp",
    role: "Marketing Lead",
    bio: "Passionate about brand storytelling and growth.",
    phone: "+1 (555) 010-2001",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "PST (UTC-8)",
    location: "San Francisco, CA",
    availability: "Mon – Fri, 8 AM – 5 PM",
    website: "https://sarahjohnson.example.com",
    tags: ["Marketing", "Enterprise"],
    presence: "online",
  },
  {
    id: "michael-chen",
    name: "Michael Chen",
    email: "michael.chen@example.com",
    avatar: "/images/avatars/michael-chen.webp",
    role: "Product Manager",
    bio: "Turns customer problems into roadmaps the team can ship.",
    phone: "+1 (555) 010-2002",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "PST (UTC-8)",
    location: "Seattle, WA",
    availability: "Mon – Fri, 9 AM – 5 PM",
    website: "https://michaelchen.example.com",
    tags: ["Product", "Roadmap"],
    presence: "away",
  },
  {
    id: "emma-wilson",
    name: "Emma Wilson",
    email: "emma.wilson@example.com",
    avatar: "/images/avatars/emma-wilson.webp",
    role: "Design Lead",
    bio: "Designs calm interfaces for busy teams.",
    phone: "+44 20 7946 0103",
    company: "WebLabs Studio",
    country: "United Kingdom",
    timezone: "GMT (UTC+0)",
    location: "London",
    availability: "Mon – Thu, 9 AM – 5 PM",
    website: "https://emmawilson.example.com",
    tags: ["Design", "Design systems"],
    presence: "busy",
  },
  {
    id: "david-park",
    name: "David Park",
    email: "david.park@example.com",
    avatar: "/images/avatars/david-park.webp",
    role: "Senior Software Engineer",
    bio: "Ships the platform and keeps staging green.",
    phone: "+1 (555) 010-2004",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "CST (UTC-6)",
    location: "Austin, TX",
    availability: "Mon – Fri, 10 AM – 6 PM",
    website: "https://davidpark.example.com",
    tags: ["Engineering", "Platform"],
    presence: "online",
  },
  {
    id: "jessica-martinez",
    name: "Jessica Martinez",
    email: "jessica.martinez@example.com",
    avatar: "/images/avatars/jessica-martinez.webp",
    role: "Finance Manager",
    bio: "Keeps budgets honest and forecasts realistic.",
    phone: "+1 (555) 010-2005",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "EST (UTC-5)",
    location: "Miami, FL",
    availability: "Mon – Fri, 8 AM – 4 PM",
    website: "https://jessicamartinez.example.com",
    tags: ["Finance", "Planning"],
    presence: "offline",
    lastSeenMinutesAgo: 120,
  },
  {
    id: "alex-thompson",
    name: "Alex Thompson",
    email: "alex.thompson@example.com",
    avatar: "/images/avatars/alex-thompson.webp",
    role: "DevOps Engineer",
    bio: "Automation, observability and calm rollouts.",
    phone: "+1 (416) 555-0106",
    company: "WebLabs Studio",
    country: "Canada",
    timezone: "EST (UTC-5)",
    location: "Toronto, ON",
    availability: "Mon – Fri, 9 AM – 6 PM",
    website: "https://alexthompson.example.com",
    tags: ["DevOps", "Infrastructure"],
    presence: "away",
  },
  {
    id: "lisa-nguyen",
    name: "Lisa Nguyen",
    email: "lisa.nguyen@example.com",
    avatar: "/images/avatars/lisa-nguyen.webp",
    role: "People & Culture Lead",
    bio: "Building teams people love to work in.",
    phone: "+1 (555) 010-2007",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "CST (UTC-6)",
    location: "Chicago, IL",
    availability: "Mon – Fri, 9 AM – 5 PM",
    website: "https://lisanguyen.example.com",
    tags: ["People", "Culture"],
    presence: "online",
  },
  {
    id: "ryan-obrien",
    name: "Ryan O'Brien",
    email: "ryan.obrien@example.com",
    avatar: "/images/avatars/ryan-obrien.webp",
    role: "Content Strategist",
    bio: "Words, structure and the occasional pun.",
    phone: "+353 1 555 0108",
    company: "Inkwell Content Co.",
    country: "Ireland",
    timezone: "IST (UTC+1)",
    location: "Dublin",
    availability: "Mon – Fri, 9 AM – 5:30 PM",
    website: "https://ryanobrien.example.com",
    tags: ["Content", "Freelance"],
    presence: "online",
  },
  {
    id: "priya-patel",
    name: "Priya Patel",
    email: "priya.patel@example.com",
    avatar: "/images/avatars/priya-patel.webp",
    role: "Product Designer",
    bio: "Prototypes first, pixels second.",
    phone: "+91 80 5550 0109",
    company: "WebLabs Studio",
    country: "India",
    timezone: "IST (UTC+5:30)",
    location: "Bengaluru",
    availability: "Mon – Fri, 10 AM – 7 PM",
    website: "https://priyapatel.example.com",
    tags: ["Design", "Research"],
    presence: "busy",
  },
  {
    id: "marcus-webb",
    name: "Marcus Webb",
    email: "marcus.webb@example.com",
    avatar: "/images/avatars/marcus-webb.webp",
    role: "Sales Director",
    bio: "Closing deals and opening doors.",
    phone: "+1 (555) 010-2010",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "MST (UTC-7)",
    location: "Denver, CO",
    availability: "Mon – Fri, 8 AM – 6 PM",
    website: "https://marcuswebb.example.com",
    tags: ["Sales", "Enterprise"],
    presence: "away",
  },
  {
    id: "nora-kim",
    name: "Nora Kim",
    email: "nora.kim@example.com",
    avatar: "/images/avatars/nora-kim.webp",
    role: "Recruiting Partner",
    bio: "Matching great people with great teams.",
    phone: "+82 2 555 0111",
    company: "WebLabs Studio",
    country: "South Korea",
    timezone: "KST (UTC+9)",
    location: "Seoul",
    availability: "Mon – Fri, 9 AM – 6 PM",
    website: "https://norakim.example.com",
    tags: ["Recruiting", "People"],
    presence: "offline",
    lastSeenMinutesAgo: 60 * 26,
  },
  {
    id: "tom-bradley",
    name: "Tom Bradley",
    email: "tom.bradley@example.com",
    avatar: "/images/avatars/tom-bradley.webp",
    role: "Legal Counsel",
    bio: "Contracts, compliance and clear answers.",
    phone: "+1 (555) 010-2012",
    company: "WebLabs Studio",
    country: "United States",
    timezone: "EST (UTC-5)",
    location: "Boston, MA",
    availability: "Mon – Fri, 9 AM – 5 PM",
    website: "https://tombradley.example.com",
    tags: ["Legal", "Compliance"],
    presence: "offline",
    lastSeenMinutesAgo: 60 * 20,
  },
]

/** The order of the Invite dialog's suggested contacts. */
export const SUGGESTED_CONTACT_IDS = [
  "sarah-johnson",
  "michael-chen",
  "emma-wilson",
  "david-park",
  "jessica-martinez",
  "alex-thompson",
  "lisa-nguyen",
  "ryan-obrien",
  "priya-patel",
  "marcus-webb",
  "nora-kim",
  "tom-bradley",
]

export const PRESENCE_LABEL: Record<Presence, string> = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
}

/** The only four colours outside the theme tokens: presence dots and status pills. */
export const PRESENCE_DOT: Record<Presence, string> = {
  online: "bg-green-500",
  away: "bg-yellow-500",
  busy: "bg-red-500",
  offline: "bg-muted-foreground",
}

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N}\s'&-]/gu, "").trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function firstName(name: string) {
  return name.split(/\s+/)[0]
}
