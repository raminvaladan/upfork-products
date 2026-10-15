/**
 * The demo workspace: 16 conversations (plus one archived) and their messages.
 *
 * Times are written as June 2026 dates and moved forward on load so the newest messages land "today": the list's
 * smart dates (time, Yesterday, weekday, Jun 6) then read the way they would in a live workspace.
 */
import type { Attachment, Conversation, LinkPreview, Message } from "./types"
import { MEDIA, type MediaImage } from "./media"

/** The moment the demo data was written at (Thursday, June 11 2026, 5:30 PM). */
export const DEMO_NOW = new Date(2026, 5, 11, 17, 30).getTime()

const HOUR = 3600_000

function dayStart(ts: number) {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/**
 * Moves an authored time onto the visitor's calendar by whole days (June 11 becomes today, June 10 yesterday) so
 * every message keeps its time of day. Before 5:30 PM, today's messages (written between 8 AM and 5:30 PM) are
 * spread over 8 AM → a few minutes ago instead, so none is in the future and none lands at 3 AM.
 */
export function demoClock(now: number) {
  const days = dayStart(now) - dayStart(DEMO_NOW)
  const demoDay = dayStart(DEMO_NOW)
  const demoTod = DEMO_NOW - demoDay
  const nowTod = now - dayStart(now)
  return (t: number) => {
    if (t < demoDay || nowTod >= demoTod) return t + days
    const latest = Math.max(nowTod * 0.5, nowTod - 3 * 60_000)
    const earliest = Math.min(8 * HOUR, latest * 0.4)
    const ratio = Math.min(1, Math.max(0, (t - demoDay - 8 * HOUR) / (demoTod - 8 * HOUR)))
    return dayStart(now) + earliest + ratio * (latest - earliest)
  }
}

/** "06-11 16:12" → a June 2026 timestamp. */
function t(when: string) {
  const [md, hm] = when.split(" ")
  const [month, day] = md.split("-").map(Number)
  const [hour, minute] = hm.split(":").map(Number)
  return new Date(2026, month - 1, day, hour, minute).getTime()
}

let fileSeq = 0
function image(media: MediaImage, name: string, size: number, caption?: string): Attachment {
  return { id: `att-${++fileSeq}`, kind: "image", name, size, mime: "image/webp", url: media.src, width: media.width, height: media.height, blurDataURL: media.blurDataURL, caption }
}
function file(name: string, size: number, mime?: string): Attachment {
  return { id: `att-${++fileSeq}`, kind: "file", name, size, mime, url: "#" }
}

interface Seed {
  conversation: Omit<Conversation, "unread" | "markedUnread" | "mutedUntil" | "archived" | "adminIds" | "createdAt"> & {
    unread?: number
    muted?: boolean
    archived?: boolean
    adminIds?: string[]
    createdAt?: number
  }
  messages: Array<Omit<Message, "id" | "conversationId" | "kind" | "createdAt"> & { at: string; kind?: Message["kind"]; key?: string }>
}

const moodboardLink: LinkPreview = {
  url: "https://brandkit.example.com/moodboards/refresh-2026",
  title: "Brand refresh 2026 — moodboard",
  description: "Typography, colour and photography direction for the new site and the expo booth.",
  domain: "brandkit.example.com",
  image: MEDIA.moodboard,
}

const SEEDS: Seed[] = [
  {
    conversation: {
      id: "product-team",
      kind: "group",
      name: "Product Team",
      description: "Roadmap, scope and launch planning for the platform.",
      memberIds: ["me", "sarah-johnson", "michael-chen", "emma-wilson"],
      adminIds: ["me", "michael-chen"],
      pinned: true,
      favourite: false,
      unread: 3,
      quickReplies: ["Agreed.", "Let us discuss in standup.", "I will update the doc."],
    },
    messages: [
      { at: "06-10 09:30", senderId: "michael-chen", text: "Morning all — the Q3 roadmap draft is in the shared folder. Comments by Thursday please." },
      { at: "06-10 09:41", senderId: "sarah-johnson", text: "Thanks Michael. Marketing needs the launch date locked before we brief the agency." },
      { at: "06-10 09:42", senderId: "sarah-johnson", text: "Even a target week works.", reactions: [{ emoji: "👍", userIds: ["michael-chen"] }] },
      { at: "06-10 11:15", key: "handoff", senderId: "emma-wilson", text: "Design handoff for the chat module is ready." },
      { at: "06-10 11:20", senderId: "michael-chen", replyToId: "handoff", text: "Perfect — I will review it this afternoon and flag anything for **engineering**." },
      {
        at: "06-10 15:05",
        senderId: "me",
        status: "read",
        text: "Great work everyone. Let us aim for the week of **July 13** and keep a buffer for QA.",
        reactions: [
          { emoji: "👍", userIds: ["sarah-johnson", "michael-chen"] },
          { emoji: "🎉", userIds: ["emma-wilson"] },
        ],
      },
      { at: "06-10 15:08", kind: "note", senderId: "me", text: "Check the agency budget with **Jessica** before we confirm the July date." },
      { at: "06-11 14:02", senderId: "sarah-johnson", text: "Can marketing get a feature list by Monday?" },
      { at: "06-11 15:47", senderId: "emma-wilson", text: "I can pull one together from the handoff doc." },
      { at: "06-11 17:20", senderId: "michael-chen", text: "Let us lock scope in tomorrow standup." },
    ],
  },
  {
    conversation: {
      id: "sarah-johnson",
      kind: "dm",
      contactId: "sarah-johnson",
      memberIds: ["me", "sarah-johnson"],
      pinned: true,
      favourite: true,
      unread: 2,
      quickReplies: ["Sounds good!", "Let me check and get back to you.", "Can we schedule a call?"],
    },
    messages: [
      { at: "06-09 10:15", senderId: "sarah-johnson", text: "Hi John! The brand refresh deck is coming together nicely." },
      { at: "06-09 10:16", senderId: "sarah-johnson", text: "I'd love your eyes on the positioning slide before it goes wider." },
      { at: "06-09 10:40", senderId: "me", status: "read", text: "Happy to. Send it over when it is ready." },
      {
        at: "06-09 13:05",
        senderId: "sarah-johnson",
        text: "Here is the moodboard we talked about: https://brandkit.example.com/moodboards/refresh-2026",
        link: moodboardLink,
        reactions: [{ emoji: "❤️", userIds: ["me"] }],
      },
      { at: "06-10 17:20", senderId: "me", status: "read", text: "Looks sharp. The *photography* direction especially." },
      { at: "06-10 17:24", kind: "note", senderId: "me", text: "Leadership slot on Friday is 30 minutes — confirm the order with Tom." },
      { at: "06-11 11:30", senderId: "sarah-johnson", text: "Final draft is in your inbox. I kept the positioning slide to three bullets." },
      { at: "06-11 16:40", senderId: "sarah-johnson", text: "Can we present this to leadership on Friday?" },
    ],
  },
  {
    conversation: {
      id: "leadership",
      kind: "group",
      name: "Leadership",
      description: "Board prep, company priorities and the weekly leadership sync.",
      memberIds: ["me", "tom-bradley", "lisa-nguyen", "marcus-webb"],
      adminIds: ["me", "tom-bradley"],
      pinned: true,
      favourite: true,
      quickReplies: ["Agenda looks good.", "I will prepare slides.", "See you Monday."],
    },
    messages: [
      { at: "06-05 09:00", senderId: "tom-bradley", text: "Board prep: we have 45 minutes on Monday. Draft agenda:" },
      { at: "06-05 09:01", senderId: "tom-bradley", text: "1. Financial update\n2. Product roadmap\n3. Hiring plan\n4. Q&A" },
      { at: "06-05 10:12", senderId: "lisa-nguyen", text: "Hiring plan slides are ready. I will share them tomorrow morning." },
      { at: "06-05 11:30", senderId: "me", status: "read", text: "Product will cover the roadmap and the platform migration." },
      { at: "06-06 09:20", senderId: "marcus-webb", text: "Sales pipeline numbers are in the board folder." },
      {
        at: "06-06 09:45",
        senderId: "tom-bradley",
        text: "Please keep the product section to **10 minutes** max.",
        reactions: [{ emoji: "👍", userIds: ["me", "lisa-nguyen"] }],
      },
    ],
  },
  {
    conversation: {
      id: "sales-marketing",
      kind: "group",
      name: "Sales & Marketing",
      description: "Campaigns, events and the enterprise pipeline.",
      memberIds: ["me", "sarah-johnson", "marcus-webb", "ryan-obrien"],
      adminIds: ["marcus-webb"],
      pinned: false,
      favourite: false,
      unread: 1,
      quickReplies: ["Great news!", "I will join the call.", "Send me the deck."],
    },
    messages: [
      {
        at: "06-10 14:00",
        senderId: "marcus-webb",
        text: "Booth options from the agency for the September expo.",
        attachments: [
          image(MEDIA.boothA, "expo-booth-option-1.jpg", 412_000, "Option 1 — open stand"),
          image(MEDIA.boothB, "expo-booth-option-2.jpg", 388_000, "Option 2 — demo counter"),
        ],
      },
      { at: "06-10 14:12", senderId: "sarah-johnson", text: "Love the second one. The headline reads much better at a distance." },
      { at: "06-10 14:30", senderId: "ryan-obrien", text: "I will tighten the copy on the banner — `Ship calmer releases` is two words too long for the hanging sign." },
      {
        at: "06-10 16:02",
        senderId: "me",
        status: "read",
        text: "Go with option two. Ryan, send the final copy to the agency by Friday.",
        reactions: [
          { emoji: "👍", userIds: ["marcus-webb"] },
          { emoji: "✅", userIds: ["ryan-obrien"] },
        ],
      },
      { at: "06-11 17:05", senderId: "marcus-webb", text: "Prospect confirmed Thursday 2 PM — calendar invite sent." },
    ],
  },
  {
    conversation: {
      id: "jessica-martinez",
      kind: "dm",
      contactId: "jessica-martinez",
      memberIds: ["me", "jessica-martinez"],
      pinned: false,
      favourite: false,
      unread: 1,
      quickReplies: ["Yes, confirmed.", "Let me double-check.", "Can we go through it together?"],
    },
    messages: [
      { at: "06-09 11:00", senderId: "jessica-martinez", text: "Hi John, I'm finalising the FY27 budget deck." },
      { at: "06-09 11:02", senderId: "me", status: "read", text: "Thanks Jessica. Use the hiring plan Lisa shared last week." },
      { at: "06-10 09:15", senderId: "jessica-martinez", text: "Draft numbers attached.", attachments: [file("fy27-budget-draft.xlsx", 1_258_000)] },
      { at: "06-11 16:30", senderId: "jessica-martinez", text: "Can you confirm the headcount assumptions on slide 8?" },
    ],
  },
  {
    conversation: {
      id: "lisa-nguyen",
      kind: "dm",
      contactId: "lisa-nguyen",
      memberIds: ["me", "lisa-nguyen"],
      pinned: false,
      favourite: true,
      unread: 2,
      quickReplies: ["Will do!", "Thanks for the reminder.", "Shared with the leads."],
    },
    messages: [
      { at: "06-08 10:00", senderId: "lisa-nguyen", text: "Offsite venue shortlist is down to two — the lakeside lodge and the city loft." },
      { at: "06-08 10:30", senderId: "me", status: "read", text: "Lakeside lodge gets my vote 🌲" },
      { at: "06-11 10:05", senderId: "lisa-nguyen", text: "The survey is live for all teams: [forms.example.com/offsite-2026](https://forms.example.com/offsite-2026)" },
      { at: "06-11 15:50", senderId: "lisa-nguyen", text: "Team offsite survey closes tomorrow — reminder to share with leads." },
    ],
  },
  {
    conversation: {
      id: "design-review",
      kind: "group",
      name: "Design Review",
      description: "Weekly critique of product and brand design work.",
      memberIds: ["me", "emma-wilson", "priya-patel", "michael-chen"],
      adminIds: ["emma-wilson"],
      pinned: false,
      favourite: true,
      unread: 4,
      quickReplies: ["Looks great!", "Can we try a darker variant?", "Approved from my side."],
    },
    messages: [
      { at: "06-09 10:00", kind: "system", senderId: "system", text: "Emma added Priya" },
      { at: "06-09 10:02", senderId: "emma-wilson", text: "Welcome Priya! 👋", reactions: [{ emoji: "👋", userIds: ["me", "michael-chen"] }] },
      {
        at: "06-10 11:00",
        senderId: "emma-wilson",
        text: "Chat module — light and dark explorations.",
        attachments: [
          image(MEDIA.chatLight, "chat-module-light.png", 640_000, "Light theme"),
          image(MEDIA.chatDark, "chat-module-dark.png", 655_000, "Dark theme"),
        ],
      },
      { at: "06-10 11:30", senderId: "priya-patel", text: "The dark variant feels calmer. Can we test contrast on the timestamps?" },
      { at: "06-10 12:10", senderId: "me", status: "read", text: "Agreed on dark. Let us run an accessibility pass before sign-off." },
      { at: "06-11 09:40", senderId: "emma-wilson", text: "Contrast fixed — timestamps now pass AA in both themes." },
      { at: "06-11 09:41", senderId: "emma-wilson", text: "", attachments: [file("chat-module-specs.pdf", 2_480_000, "application/pdf")] },
      { at: "06-11 13:40", senderId: "michael-chen", text: "Great — sharing this with support so they can update the docs." },
      { at: "06-11 14:55", senderId: "priya-patel", text: "Thanks Emma — I will link this in the help center draft." },
    ],
  },
  {
    conversation: {
      id: "emma-wilson",
      kind: "dm",
      contactId: "emma-wilson",
      memberIds: ["me", "emma-wilson"],
      pinned: false,
      favourite: true,
      muted: true,
      unread: 1,
      quickReplies: ["Signing off now.", "Looks perfect.", "One small tweak first."],
    },
    messages: [
      {
        at: "06-10 16:30",
        senderId: "emma-wilson",
        text: "Final icons for the empty states.",
        attachments: [image(MEDIA.emptyStates, "empty-states.png", 512_000, "Empty states — final")],
      },
      {
        at: "06-10 16:45",
        senderId: "me",
        status: "read",
        text: "These are lovely. The *all caught up* one made me smile.",
        reactions: [{ emoji: "❤️", userIds: ["emma-wilson"] }],
      },
      { at: "06-11 12:30", senderId: "emma-wilson", text: "Ready for your final sign-off when you have a moment." },
    ],
  },
  {
    conversation: {
      id: "alex-thompson",
      kind: "dm",
      contactId: "alex-thompson",
      memberIds: ["me", "alex-thompson"],
      pinned: false,
      favourite: false,
      quickReplies: ["Thanks, reviewing now.", "Looks good to me.", "Let us do a dry run."],
    },
    messages: [
      { at: "06-09 15:00", senderId: "me", status: "read", text: "Alex, can you share the rollout plan for the platform migration?" },
      {
        at: "06-09 15:20",
        senderId: "alex-thompson",
        text: "Sure — here is the current dashboard. Error rates are flat since the canary.",
        attachments: [image(MEDIA.rolloutDashboard, "rollout-dashboard.png", 486_000, "Rollout dashboard")],
      },
      { at: "06-09 15:22", senderId: "alex-thompson", text: "I will write up the full runbook tomorrow." },
      { at: "06-10 15:30", senderId: "alex-thompson", text: "", attachments: [file("production-rollout-runbook.pdf", 420 * 1024, "application/pdf")] },
    ],
  },
  {
    conversation: {
      id: "marcus-webb",
      kind: "dm",
      contactId: "marcus-webb",
      memberIds: ["me", "marcus-webb"],
      pinned: false,
      favourite: false,
      quickReplies: ["On it.", "Can you send the details?", "Let us sync tomorrow."],
    },
    messages: [
      {
        at: "06-10 09:00",
        senderId: "marcus-webb",
        text: "The prospect sent back their wishlist from the demo.",
        attachments: [image(MEDIA.whiteboard, "wishlist-whiteboard.jpg", 734_000, "Wishlist from the demo")],
      },
      { at: "06-10 09:05", senderId: "marcus-webb", text: "Can we get an updated timeline for SSO and audit logs?" },
      { at: "06-10 14:10", senderId: "me", status: "read", text: "Forwarded to product — Michael will send an updated version." },
    ],
  },
  {
    conversation: {
      id: "michael-chen",
      kind: "dm",
      contactId: "michael-chen",
      memberIds: ["me", "michael-chen"],
      pinned: false,
      favourite: false,
      quickReplies: ["Thanks Michael!", "Can you add the SSO dates?", "Let us review it together."],
    },
    messages: [
      { at: "06-10 11:45", senderId: "me", status: "read", text: "Marcus's prospect is asking about SSO and audit logs. Can you send an updated timeline?" },
      { at: "06-10 13:10", senderId: "michael-chen", text: "Will do — I will share the full timeline doc tomorrow." },
    ],
  },
  {
    conversation: {
      id: "david-park",
      kind: "dm",
      contactId: "david-park",
      memberIds: ["me", "david-park"],
      pinned: false,
      favourite: false,
      quickReplies: ["Nice work!", "Ping me when it is live.", "Any blockers?"],
    },
    messages: [
      { at: "06-09 14:00", senderId: "me", status: "read", text: "How is the search indexing fix looking?" },
      {
        at: "06-09 14:20",
        senderId: "david-park",
        text: "Found it — the batch size was too large for the queue:\n```ts\nconst BATCH_SIZE = 500 // was 5000\nawait indexer.flush({ batchSize: BATCH_SIZE })\n```",
      },
      { at: "06-09 14:22", senderId: "me", status: "read", text: "Nice catch. Ship it 🚀", reactions: [{ emoji: "🔥", userIds: ["david-park"] }] },
      { at: "06-09 16:45", senderId: "david-park", text: "Merged. Deploying to staging now." },
    ],
  },
  {
    conversation: {
      id: "ryan-obrien",
      kind: "dm",
      contactId: "ryan-obrien",
      memberIds: ["me", "ryan-obrien"],
      pinned: false,
      favourite: false,
      muted: true,
      quickReplies: ["Thanks Ryan!", "Can you tweak the headline?", "Send it to the agency."],
    },
    messages: [
      {
        at: "06-08 10:00",
        senderId: "ryan-obrien",
        text: "New hero photo for the customer story — shot at their office last week.",
        attachments: [image(MEDIA.customerOffice, "customer-story-hero.jpg", 902_000, "Customer story hero")],
      },
      { at: "06-08 10:05", senderId: "ryan-obrien", text: "Copy is in the doc. I kept it under 120 words." },
      { at: "06-08 11:00", senderId: "me", status: "read", text: "Perfect — thanks for the quick turnaround Ryan." },
    ],
  },
  {
    conversation: {
      id: "tom-bradley",
      kind: "dm",
      contactId: "tom-bradley",
      memberIds: ["me", "tom-bradley"],
      pinned: false,
      favourite: false,
      quickReplies: ["Signed.", "Can you summarise the changes?", "Let us talk tomorrow."],
    },
    messages: [
      { at: "06-08 09:30", senderId: "tom-bradley", text: "The vendor agreement redlines are back.", attachments: [file("vendor-agreement-v3.docx", 86 * 1024)] },
      { at: "06-08 09:31", senderId: "tom-bradley", text: "Main change: the liability cap moved to *12 months* of fees." },
      { at: "06-08 10:15", senderId: "me", status: "delivered", text: "Approved — please countersign when ready." },
    ],
  },
  {
    conversation: {
      id: "engineering",
      kind: "group",
      name: "Engineering",
      description: "Platform engineering: releases, incidents and reviews.",
      memberIds: ["me", "david-park", "alex-thompson"],
      adminIds: ["me"],
      pinned: false,
      favourite: true,
      quickReplies: ["Ship it!", "Let us add a test for that.", "I will review the PR."],
    },
    messages: [
      { at: "06-07 10:00", senderId: "david-park", text: "Staging is green after the migration 🎉", reactions: [{ emoji: "🎉", userIds: ["me", "alex-thompson"] }] },
      { at: "06-07 10:05", senderId: "alex-thompson", text: "Rollback plan is documented. We can flip the flag in under a minute." },
      { at: "06-07 10:30", senderId: "me", status: "read", text: "Thanks Alex — all set on our end." },
    ],
  },
  {
    conversation: {
      id: "priya-patel",
      kind: "dm",
      contactId: "priya-patel",
      memberIds: ["me", "priya-patel"],
      pinned: false,
      favourite: false,
      quickReplies: ["Thank you!", "Can you share the prototype link?", "Let us pair on it."],
    },
    messages: [
      { at: "06-06 10:00", senderId: "me", status: "read", text: "Priya, do you have the updated onboarding flow?" },
      {
        at: "06-06 10:30",
        senderId: "priya-patel",
        text: "Here is the latest — I simplified the second step.",
        attachments: [image(MEDIA.onboarding, "onboarding-flow.png", 538_000, "Onboarding flow v4")],
      },
      { at: "06-06 10:45", senderId: "me", status: "read", text: "**Exactly what I needed** — thank you Priya.", reactions: [{ emoji: "🙌", userIds: ["priya-patel"] }] },
    ],
  },
  {
    conversation: {
      id: "offsite-planning",
      kind: "group",
      name: "Offsite Planning",
      description: "Travel, venue and agenda for the 2026 team offsite.",
      memberIds: ["me", "lisa-nguyen", "nora-kim", "priya-patel"],
      adminIds: ["lisa-nguyen"],
      pinned: false,
      favourite: false,
      archived: true,
      quickReplies: ["Thanks Nora!", "Count me in.", "Can we share the agenda?"],
    },
    messages: [
      { at: "06-05 09:10", kind: "system", senderId: "system", text: "Lisa created the group" },
      { at: "06-05 09:30", senderId: "nora-kim", text: "Flights for the Seoul team are booked ✈️" },
      { at: "06-05 10:00", senderId: "lisa-nguyen", text: "Amazing, thank you Nora! Agenda draft coming Monday." },
    ],
  },
]

/** Fresh copies of the demo data, its dates moved so the newest messages land "today" (see demoClock). */
export function buildDemoData(now: number) {
  const clock = demoClock(now)
  const conversations: Conversation[] = []
  const messages: Message[] = []
  for (const seed of SEEDS) {
    const c = seed.conversation
    const keyToId = new Map<string, string>()
    const list = seed.messages.map((m, i) => {
      const id = `${c.id}-${i + 1}`
      if (m.key) keyToId.set(m.key, id)
      return { m, id }
    })
    for (const { m, id } of list) {
      const { at, key: _key, kind, replyToId, ...rest } = m
      void _key
      messages.push({
        ...rest,
        id,
        conversationId: c.id,
        kind: kind ?? "text",
        createdAt: clock(t(at)),
        replyToId: replyToId ? keyToId.get(replyToId) : undefined,
        reactions: rest.reactions?.map((r) => ({ ...r, userIds: [...r.userIds] })),
        attachments: rest.attachments?.map((a) => ({ ...a })),
      })
    }
    const first = clock(t(seed.messages[0].at))
    conversations.push({
      id: c.id,
      kind: c.kind,
      contactId: c.contactId,
      name: c.name,
      description: c.description,
      memberIds: [...c.memberIds],
      adminIds: [...(c.adminIds ?? [])],
      photo: c.photo,
      pinned: c.pinned,
      favourite: c.favourite,
      mutedUntil: c.muted ? Infinity : 0,
      archived: c.archived ?? false,
      unread: c.unread ?? 0,
      markedUnread: false,
      quickReplies: [...c.quickReplies],
      createdAt: c.createdAt ?? first - 30 * 24 * 3600_000,
    })
  }
  return { conversations, messages }
}

/** Replies the demo posts after you send a message in a DM (taken from that chat's quick replies). */
export function cannedReply(conversation: Conversation, count: number) {
  const pool = conversation.quickReplies
  return pool[count % pool.length]
}
