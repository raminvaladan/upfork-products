import type { MailData, MailLabel, Person, Thread } from "./types"

/**
 * The demo mailbox. Dates are written relative to `now`, so the list always reads "2 hours ago", "Yesterday" and so
 * on. Replace this with your own data: <Mail data={…} /> takes the same shape (see types.ts).
 */

const photo = (slug: string) => `/images/avatars/${slug}.webp`

const person = (id: string, name: string, email: string, role: string): Person => ({
  id,
  name,
  email,
  role,
  kind: "person",
  avatar: photo(id),
})

export const me: Person = { ...person("john-doe", "John Doe", "you@example.com", "Product Lead") }

export const people: Person[] = [
  person("sarah-johnson", "Sarah Johnson", "sarah.johnson@example.com", "Head of Marketing"),
  person("michael-chen", "Michael Chen", "michael.chen@example.com", "Engineering Manager"),
  person("emma-wilson", "Emma Wilson", "emma.wilson@example.com", "People & Culture"),
  person("david-park", "David Park", "david.park@example.com", "Senior Frontend Engineer"),
  person("jessica-martinez", "Jessica Martinez", "jessica.martinez@example.com", "Finance Director"),
  person("rachel-green", "Rachel Green", "rachel.green@example.com", "HR Business Partner"),
  person("alex-thompson", "Alex Thompson", "alex.thompson@example.com", "Infrastructure Lead"),
  person("priya-shah", "Priya Shah", "priya.shah@example.com", "Product Designer"),
  person("marcus-reed", "Marcus Reed", "marcus.reed@example.com", "Sales Director"),
  person("olivia-bennett", "Olivia Bennett", "olivia.bennett@example.com", "Chief Operating Officer"),
  person("daniel-okafor", "Daniel Okafor", "daniel.okafor@example.com", "Data Analyst"),
  person("sofia-romano", "Sofia Romano", "sofia.romano@example.com", "Content Strategist"),
  person("lucas-meyer", "Lucas Meyer", "lucas.meyer@example.com", "Legal Counsel"),
  { id: "cartly", name: "Cartly Deals", email: "deals@cartly.example", kind: "org", icon: "shopping", role: "Online store" },
  {
    id: "procircle",
    name: "ProCircle",
    email: "notifications@procircle.example",
    kind: "org",
    icon: "network",
    role: "Professional network",
  },
  { id: "dev-community", name: "Dev Community", email: "digest@devcommunity.example", kind: "org", icon: "forum", role: "Developer forum" },
  { id: "flash-sale", name: "Flash Sale", email: "offers@flashsale.example", kind: "org", icon: "sale", role: "Promotions" },
  {
    id: "marketing-team",
    name: "Marketing Team",
    email: "newsletter@example.com",
    kind: "org",
    icon: "megaphone",
    role: "Company newsletter",
  },
  { id: "sysadmin", name: "System Administrator", email: "it-admin@example.com", kind: "org", icon: "server", role: "IT operations" },
  {
    id: "claims-office",
    name: "Inheritance Claims Office",
    email: "claims@estate-transfers.example",
    kind: "org",
    icon: "bank",
    role: "Unverified sender",
  },
  { id: "crypto-bot", name: "Crypto Bot", email: "profits@crypto-signals.example", kind: "org", icon: "bot", role: "Unverified sender" },
]

export const labels: MailLabel[] = [
  { id: "social", name: "Social", color: "violet" },
  { id: "updates", name: "Updates", color: "teal" },
  { id: "forums", name: "Forums", color: "orange" },
  { id: "shopping", name: "Shopping", color: "lime" },
  { id: "promotions", name: "Promotions", color: "pink" },
]

type Ago = { minutes?: number; hours?: number; days?: number; at?: [number, number] }

function ago(now: Date, { minutes = 0, hours = 0, days = 0, at }: Ago): string {
  const d = new Date(now)
  if (days) d.setDate(d.getDate() - days)
  if (at) d.setHours(at[0], at[1], 0, 0)
  d.setTime(d.getTime() - hours * 3_600_000 - minutes * 60_000)
  return d.toISOString()
}

const ME = me.id

export function createMailData(now: Date = new Date()): MailData {
  const t = (a: Ago) => ago(now, a)

  const threads: Thread[] = [
    {
      id: "q4-campaign-review",
      subject: "Q4 Marketing Campaign Review",
      folder: "inbox",
      labels: ["updates"],
      unread: false,
      starred: false,
      muted: false,
      replyTo: "marketing-reviews@example.com",
      messages: [
        {
          id: "q4-1",
          from: "sarah-johnson",
          to: [ME],
          cc: ["priya-shah"],
          date: t({ days: 2, at: [9, 14] }),
          text: `Hi John,

I've pulled together the first draft of the Q4 campaign plan. Before it goes to the leadership review, I'd love your eyes on three things:

1. The channel mix: we're moving 20% of paid social into creator partnerships.
2. The launch sequence for the November release.
3. Whether the "Built for teams" message still fits the new pricing.

The brief is attached. No rush today, but a first pass by Thursday would be perfect.

Thanks,
Sarah`,
          attachments: [{ id: "q4-brief", name: "Q4-campaign-brief.pdf", size: 2_458_000, kind: "pdf" }],
        },
        {
          id: "q4-2",
          from: ME,
          to: ["sarah-johnson"],
          cc: ["priya-shah"],
          date: t({ days: 2, at: [16, 2] }),
          text: `Thanks Sarah, this is a strong draft.

The creator shift makes sense to me. On the launch sequence, I'd hold the email push until the in-app tour is live, otherwise we'll send people to a half-finished first run.

"Built for teams" still works, but let's lead with the time saved, not the seat count.

> 3. Whether the "Built for teams" message still fits the new pricing.
> The brief is attached. No rush today, but a first pass by Thursday would be perfect.

John`,
        },
        {
          id: "q4-3",
          from: "sarah-johnson",
          to: [ME],
          cc: ["priya-shah"],
          date: t({ days: 1, at: [11, 30] }),
          text: `Great points. I've moved the email push to the week after the tour ships and rewritten the headline around time saved.

Updated numbers from the media plan:
- Paid social: $84k (down from $105k)
- Creator partnerships: $21k
- Search stays flat at $60k

Priya is mocking up the new hero this afternoon.`,
        },
        {
          id: "q4-4",
          from: "sarah-johnson",
          to: [ME],
          cc: ["priya-shah"],
          date: t({ hours: 2 }),
          text: `Hi John,

The final version is ready for review. Priya's hero is in, the budget table matches finance's numbers, and I've added a one-page summary for the leadership deck.

Could you sign off by end of day tomorrow so we can lock the creative on Friday?

Thanks again,
Sarah`,
        },
      ],
    },
    {
      id: "project-timeline",
      subject: "Project Timeline Update",
      folder: "inbox",
      labels: ["updates"],
      unread: false,
      starred: true,
      muted: false,
      messages: [
        {
          id: "timeline-1",
          from: "michael-chen",
          to: [ME],
          cc: ["david-park", "priya-shah"],
          date: t({ hours: 5 }),
          text: `Hi John,

Quick update on the platform migration. We're tracking a week behind on the data layer, but the API work is ahead, so the overall date holds.

Revised milestones:
1. Schema freeze: Friday
2. Dual-write in staging: next Wednesday
3. Read cutover: the week after, behind a flag
4. Old service retired: end of the month

The one risk is the reporting export, which still reads from the old tables. David is pairing with Daniel on it this week. I'll flag it right away if it slips.

Michael`,
        },
      ],
    },
    {
      id: "team-lunch",
      subject: "Re: Team Lunch Tomorrow",
      folder: "inbox",
      labels: ["social"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "lunch-1",
          from: "emma-wilson",
          to: [ME, "rachel-green", "priya-shah"],
          date: t({ days: 2, at: [10, 5] }),
          text: `Hi all,

To celebrate the release, lunch is on us tomorrow! I'm thinking the new Mediterranean place two blocks over. Reply with any dietary needs and I'll sort the booking.

Emma`,
        },
        {
          id: "lunch-2",
          from: ME,
          to: ["emma-wilson", "rachel-green", "priya-shah"],
          date: t({ days: 1, at: [9, 12] }),
          text: `Count me in! No restrictions here. Could we make it 12:30? I have a call until noon.

> To celebrate the release, lunch is on us tomorrow!`,
        },
        {
          id: "lunch-3",
          from: "emma-wilson",
          to: [ME, "rachel-green", "priya-shah"],
          date: t({ days: 1, at: [16, 20] }),
          text: `12:30 it is. Table for eight is booked under "Product team".

They have plenty of vegetarian options, and I've let them know about Priya's nut allergy. See you there!`,
        },
      ],
    },
    {
      id: "code-review",
      subject: "Code Review Request",
      folder: "inbox",
      labels: ["forums"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "review-1",
          from: "david-park",
          to: [ME],
          cc: ["michael-chen"],
          date: t({ days: 1, at: [11, 5] }),
          text: `Hey John,

Could you review the pull request for the new notification settings? It's mostly UI, plus a small change to how we batch digest e-mails.

What changed:
- Per-channel toggles (e-mail, push, in-app)
- A quiet-hours picker that respects the user's time zone
- Digests now batch per hour instead of per event

I attached a screenshot of the settings page. The tricky part is the time-zone handling in digest-scheduler.ts, so a second pair of eyes there would help.

Thanks!
David`,
          attachments: [
            { id: "review-shot", name: "notification-settings.png", size: 412_000, kind: "image", url: "/files/notification-settings.png" },
          ],
        },
      ],
    },
    {
      id: "budget-approval",
      subject: "Budget Approval Request",
      folder: "inbox",
      labels: ["updates"],
      unread: false,
      starred: true,
      muted: false,
      messages: [
        {
          id: "budget-1",
          from: "jessica-martinez",
          to: [ME],
          cc: ["olivia-bennett"],
          date: t({ days: 3, at: [14, 48] }),
          text: `Hi John,

Attached is the proposed budget for next year's product roadmap. The total request is $1.24M, up 8% on this year, driven mainly by two hires and the analytics platform renewal.

Summary:
- Headcount: $860k (two new engineers from Q2)
- Tooling and infrastructure: $240k
- Research and contractors: $140k

I need your approval by Friday to include it in the board pack. Happy to walk through the line items if that's easier.

Best,
Jessica`,
          attachments: [
            { id: "budget-pdf", name: "Budget-2027-proposal.pdf", size: 1_872_000, kind: "pdf" },
            { id: "budget-sheet", name: "Line-items.csv", size: 4_200, kind: "sheet" },
          ],
        },
      ],
    },
    {
      id: "team-building",
      subject: "Team Building Event",
      folder: "inbox",
      labels: ["social"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "event-1",
          from: "rachel-green",
          to: [ME],
          date: t({ days: 7, at: [13, 40] }),
          text: `Hi John,

We're planning the autumn team day and I'd like your input before we book anything. The three options on the table:

1. A cooking class, with lunch included
2. A half-day hike with a picnic
3. An escape-room afternoon followed by dinner

Could you pick a favourite and let me know of any dates that don't work for your team in the next six weeks?

Thanks,
Rachel`,
        },
      ],
    },
    {
      id: "cart-waiting",
      subject: "Your cart is waiting — 15% off today only",
      folder: "inbox",
      labels: ["shopping"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "cart-1",
          from: "cartly",
          to: [ME],
          date: t({ hours: 6 }),
          text: `You left something behind!

The noise-cancelling headphones and the desk lamp in your cart are still available, and today only you can take 15% off your whole order with the code STAYCOZY.

The offer ends at midnight. Free returns within 30 days, as always.`,
        },
      ],
    },
    {
      id: "profile-views",
      subject: "3 people viewed your profile this week",
      folder: "inbox",
      labels: ["social", "updates"],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "profile-1",
          from: "procircle",
          to: [ME],
          date: t({ days: 1, at: [9, 30] }),
          text: `Your profile is getting noticed.

3 people viewed your profile this week, including a Design Director and a recruiter in the software industry. Your post about launch checklists also reached 1,284 people.

Keep your headline current: profiles with a recent update get up to twice as many views.`,
        },
      ],
    },
    {
      id: "weekly-digest",
      subject: "Weekly digest: Top posts in React & Next.js",
      folder: "inbox",
      labels: ["forums"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "digest-1",
          from: "dev-community",
          to: [ME],
          date: t({ days: 3, at: [7, 0] }),
          text: `This week's most discussed posts:

1. Server Components, one year in: what we'd do differently
2. A practical guide to streaming with Suspense
3. Why our bundle shrank 40% after we dropped a date library
4. Accessible comboboxes without a framework

Plus: 214 new answers in the React tag, and a lively thread on testing strategies for design systems.`,
        },
      ],
    },
    {
      id: "summer-sale",
      subject: "Summer sale: Up to 50% off sitewide",
      folder: "inbox",
      labels: ["promotions"],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "sale-1",
          from: "flash-sale",
          to: [ME],
          date: t({ days: 2, at: [8, 15] }),
          text: `The season's biggest sale is live.

Take up to 50% off sitewide, plus an extra 10% when you spend over $100. New styles are added every morning while stocks last.

Ends Sunday at midnight.`,
        },
      ],
    },
    {
      id: "quarterly-report-draft",
      subject: "Quarterly Report",
      folder: "drafts",
      labels: [],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "draft-1",
          from: ME,
          to: ["olivia-bennett"],
          cc: ["jessica-martinez"],
          date: t({ days: 2, at: [17, 25] }),
          text: `Hi Olivia,

Here's where the quarter landed before the board pack goes out. Revenue closed 6% above plan and churn is down for the third quarter running.`,
        },
      ],
      draft: {
        to: ["olivia.bennett@example.com"],
        cc: ["jessica.martinez@example.com"],
        bcc: [],
        subject: "Quarterly Report",
        html: "<p>Hi Olivia,</p><p>Here's where the quarter landed before the board pack goes out. Revenue closed <strong>6% above plan</strong> and churn is down for the third quarter running.</p><ul><li><p>New accounts: 412</p></li><li><p>Net revenue retention: 118%</p></li></ul><p></p>",
        attachments: [],
      },
    },
    {
      id: "product-sync-notes",
      subject: "Meeting Notes - Product Sync",
      folder: "sent",
      labels: [],
      unread: false,
      starred: true,
      muted: false,
      messages: [
        {
          id: "sync-1",
          from: ME,
          to: ["michael-chen", "priya-shah", "david-park"],
          date: t({ days: 2, at: [15, 10] }),
          text: `Hi team,

Notes from today's product sync:

- Onboarding tour ships behind a flag next Tuesday
- Priya to share the empty-state illustrations by Thursday
- David owns the settings page review
- We revisit the pricing page copy after Sarah's campaign review

Next sync is the same time next week.

John`,
        },
      ],
    },
    {
      id: "performance-feedback",
      subject: "Performance Review Feedback",
      folder: "sent",
      labels: [],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "perf-1",
          from: ME,
          to: ["rachel-green"],
          date: t({ days: 7, at: [10, 45] }),
          text: `Hi Rachel,

My feedback for this cycle is in the system. Two people on my team are ready for promotion conversations, and I've noted the evidence for each.

Could we find 30 minutes next week to talk about calibration?

Thanks,
John`,
        },
      ],
    },
    {
      id: "inheritance",
      subject: "URGENT: You have inherited $2,000,000",
      folder: "spam",
      labels: [],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "inherit-1",
          from: "claims-office",
          to: [ME],
          date: t({ days: 7, at: [3, 12] }),
          text: `Dear Beneficiary,

You have been named the sole heir to an unclaimed estate of $2,000,000. To release the funds we only need a small processing fee and your bank details.

Reply within 24 hours or the claim expires.`,
        },
      ],
    },
    {
      id: "crypto-trick",
      subject: "Make $10,000/day with this one trick",
      folder: "spam",
      labels: [],
      unread: true,
      starred: false,
      muted: false,
      messages: [
        {
          id: "crypto-1",
          from: "crypto-bot",
          to: [ME],
          date: t({ days: 5, at: [2, 40] }),
          text: `Our AI trading bot made $10,000 yesterday. And it can do the same for you!

No experience needed. Just deposit today and watch your money grow. Spots are limited!`,
        },
      ],
    },
    {
      id: "password-reset",
      subject: "Password Reset Confirmation",
      folder: "trash",
      labels: [],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "reset-1",
          from: "sysadmin",
          to: [ME],
          date: t({ days: 2, at: [8, 3] }),
          text: `Your password was changed successfully.

If you made this change, no action is needed. If you didn't, contact the IT help desk right away and we'll secure your account.`,
        },
      ],
    },
    {
      id: "server-maintenance",
      subject: "Server Maintenance Notice",
      folder: "archive",
      labels: ["updates"],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "maint-1",
          from: "alex-thompson",
          to: [ME],
          date: t({ days: 4, at: [18, 30] }),
          text: `Hi all,

We'll be upgrading the database cluster this Saturday from 02:00 to 04:00 UTC. Expect up to 10 minutes of read-only mode during the switchover.

- Status page updates every 30 minutes
- On-call: Alex (primary), Daniel (secondary)

Reply here if this clashes with anything planned on your side.

Alex`,
        },
      ],
    },
    {
      id: "newsletter-june",
      subject: "Newsletter - June 2026",
      folder: "archive",
      labels: ["promotions"],
      unread: false,
      starred: false,
      muted: false,
      messages: [
        {
          id: "news-1",
          from: "marketing-team",
          to: [ME],
          date: t({ days: 7, at: [12, 0] }),
          text: `In this issue:

- Three customer stories from the spring launch
- The new brand guidelines, now in one place
- Webinar recordings you might have missed

Thanks for reading, and see you next month.`,
        },
      ],
    },
  ]

  return { me, people, labels, threads }
}
