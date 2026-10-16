/**
 * The demo workspace on first visit: two projects, pinned and recent chats, five archived ones and a 520-message
 * conversation (to show the virtualized list), dated against "now" so the sidebar groups and relative times are real.
 */
import { GENERATIONS } from "@/config/media"
import { DEFAULT_MODEL } from "@/config/models"
import { codeAnswer, defaultAnswer, researchReport, researchSources } from "@/lib/ai/content"
import type { Chat, Message, Project } from "./types"

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

const JWT_CODE = `import express from "express"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { z } from "zod"
import { db } from "./db"

const router = express.Router()
const LoginBody = z.object({ email: z.string().email(), password: z.string().min(8) })

router.post("/auth/login", async (req, res) => {
  const parsed = LoginBody.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: "Invalid email or password" })

  const { email, password } = parsed.data
  const user = await db.user.findUnique({ where: { email } })
  // Same message for unknown users and wrong passwords: no account enumeration.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Invalid email or password" })
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET!, { expiresIn: "15m" })
  res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 15 * 60 * 1000 })
  return res.json({ user: { id: user.id, email: user.email, name: user.name } })
})

export function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const token = req.cookies.session
    req.user = jwt.verify(token, process.env.JWT_SECRET!) as { sub: string; role: string }
    next()
  } catch {
    res.status(401).json({ error: "Please sign in again" })
  }
}

export default router`

const BRIEFING = `## Client briefing template

Use this before every kick-off so nothing important is left to a hallway conversation.

### 1. The client
1. **Company and contact** — who signs off, who answers day to day.
2. **What they do** — one sentence, in their words.
3. **Why now** — the event or problem that started this project.

### 2. The project
1. **Goal** — the one outcome that means success.
2. **Scope** — what's in, and just as important, what's out.
3. **Deliverables** — each with an owner and a date.

### 3. Constraints
- **Budget:** fixed, range or open
- **Timeline:** hard deadlines and why they're hard
- **Brand and legal:** guidelines, approvals, regulated topics

### 4. Success measures
| Measure | Baseline | Target | How we'll check |
| --- | --- | --- | --- |
| Sign-ups per week | 320 | 450 | Analytics, weekly |
| Support tickets | 140 | < 90 | Help desk report |

> Send the filled-in brief to the client and ask them to correct it — the corrections are the most valuable part.`

const SCOPES = `## Project scopes — Q4

| Workstream | In scope | Out of scope | Owner | Due |
| --- | --- | --- | --- | --- |
| Website refresh | Home, pricing, 6 product pages | Blog migration | Amara | Nov 14 |
| Onboarding emails | 5-email welcome series | Re-engagement flows | Lucas | Nov 28 |
| Analytics | Event plan, dashboard | Data warehouse | Mina | Dec 5 |

### Assumptions
- [x] Copy approved by the client within 3 working days
- [x] Existing brand guidelines stay as they are
- [ ] Photography provided by the client's agency

**Change requests** go through the shared form; anything over two days of work is quoted separately.`

const DESIGN_REVIEW = `## Design review: checkout flow

Overall the flow is clean, but three issues will cost conversions.

### What works
- **Clear progress** — the three-step header sets expectations.
- **Generous touch targets** on the payment options.

### What to fix
1. **The coupon field is too prominent.** Shoppers without a code leave to search for one. Collapse it behind "Have a code?".
2. **Errors appear only on submit.** Validate the card number as people type and keep the message next to the field.
3. **The total jumps** when shipping is calculated. Reserve the space so the layout doesn't shift.

| Issue | Impact | Effort |
| --- | --- | --- |
| Coupon field | High | Low |
| Late validation | Medium | Medium |
| Layout shift | Medium | Low |

Fix the coupon field first: it's the cheapest change with the biggest effect.`

const BUG_DIFF = `The effect runs on every render because \`options\` is a new object each time. Memoise it, or depend on the values inside:

\`\`\`diff title="components/search-results.tsx"
- useEffect(() => {
-   fetchResults(query, options).then(setResults)
- }, [query, options])
+ const { sort, limit } = options
+ useEffect(() => {
+   let active = true
+   fetchResults(query, { sort, limit }).then((r) => active && setResults(r))
+   return () => { active = false }
+ }, [query, sort, limit])
\`\`\`

The \`active\` flag also stops a slow, older request from overwriting newer results.`

let n = 0
const id = (p: string) => `${p}_${(++n).toString(36)}`

export function buildSeed(now = Date.now()) {
  const projects: Project[] = [
    { id: "p_layout", name: "Layout Fixes", emoji: "🧩", color: 1, category: "Coding debugging", description: "CSS and auth bugs on the client portal.", instructions: "Answer with TypeScript and keep explanations short.", files: [{ name: "portal-routes.ts", size: 4200 }], createdAt: now - 40 * DAY, members: ["sarah-kim", "daniel-brooks"] },
    { id: "p_clients", name: "Client records", emoji: "📁", color: 3, category: "Writing", description: "Briefs and scopes for agency clients.", instructions: "Write in British English, warm but concise.", files: [], createdAt: now - 60 * DAY, members: ["amara-okafor", "lucas-moreau", "mina-rahimi"] },
  ]

  const chats: Chat[] = []
  const messages: Message[] = []

  function chat(c: Partial<Chat> & Pick<Chat, "id" | "title" | "kind" | "updatedAt">, turns: { user: string; assistant: Partial<Message> & { content: string }; mode?: Message["mode"]; at?: number }[]) {
    const full: Chat = {
      projectId: null,
      pinned: false,
      archived: false,
      createdAt: c.updatedAt - 20 * MIN,
      model: DEFAULT_MODEL,
      mode: null,
      style: "default",
      selected: {},
      share: { public: false, revoked: false, people: [] },
      ...c,
    }
    chats.push(full)
    let parent: string | null = null
    let at = full.createdAt
    for (const t of turns) {
      at = t.at ?? at + 2 * MIN
      const u: Message = { id: id("m"), chatId: full.id, role: "user", parentId: parent, createdAt: at, content: t.user, status: "done", mode: t.mode ?? null }
      const a: Message = { id: id("m"), chatId: full.id, role: "assistant", parentId: u.id, createdAt: at + 20_000, status: "done", model: full.model, mode: t.mode ?? null, ...t.assistant }
      messages.push(u, a)
      parent = a.id
    }
    return full
  }

  const workspace = GENERATIONS.filter((g) => g.theme === "workspace").slice(0, 4)
  const products = GENERATIONS.filter((g) => g.theme === "product")

  chat({ id: "c_api_login", title: "API Login Code", kind: "code", projectId: "p_layout", pinned: true, updatedAt: now - 40 * MIN, share: { public: true, revoked: false, people: ["sarah-kim", "daniel-brooks"] } }, [
    {
      user: "Write an Express.js login route that checks the password with bcrypt and returns a JWT in an httpOnly cookie.",
      assistant: { content: `Here's a login route with input validation, constant-time password checks and a short-lived token in an **httpOnly** cookie:\n\n\`\`\`ts title="routes/auth.ts"\n${JWT_CODE}\n\`\`\`\n\n### Why it's built this way\n- **Same error for every failure** — attackers can't tell which emails exist.\n- **15-minute tokens** — pair them with a refresh token for longer sessions.\n- **httpOnly + sameSite** — scripts can't read the cookie and most CSRF is blocked.` },
    },
  ])
  chat({ id: "c_bug_fixing", title: "Bug Fixing", kind: "code", projectId: "p_layout", updatedAt: now - 12 * DAY }, [
    { user: "My search results component keeps refetching in a loop. Here's the effect: useEffect(() => { fetchResults(query, options).then(setResults) }, [query, options])", assistant: { content: BUG_DIFF } },
  ])
  chat({ id: "c_client_briefing", title: "Client Briefing", kind: "text", projectId: "p_clients", updatedAt: now - 20 * DAY, share: { public: false, revoked: false, people: ["amara-okafor"] } }, [
    { user: "Create a client briefing template we can reuse for every new agency client.", assistant: { content: BRIEFING } },
  ])
  chat({ id: "c_project_scopes", title: "Project scopes", kind: "text", projectId: "p_clients", updatedAt: now - 34 * DAY }, [
    { user: "Summarise the Q4 project scopes as a table with owners and due dates.", assistant: { content: SCOPES } },
  ])
  chat({ id: "c_cozy_workspace", title: "Cozy Workspace", kind: "image", pinned: true, mode: "image", updatedAt: now - 2 * HOUR }, [
    { user: "Cozy home office with warm lighting, plants and a wooden desk", mode: "image", assistant: { content: "Here are 4 images for “cozy home office with warm lighting”. Pick one to download, or ask for variations.", images: workspace.map((g) => ({ ...g, id: `${g.id}-seed` })), progress: 1 } },
  ])
  chat({ id: "c_ui_review", title: "UI Design Review", kind: "text", mode: "reasoning", updatedAt: now - 1 * DAY - 3 * HOUR }, [
    {
      user: "Review our checkout flow: three steps, a coupon field at the top, card validation on submit, and the total updates after shipping is chosen.",
      mode: "reasoning",
      assistant: { content: DESIGN_REVIEW, thinking: { seconds: 12, summary: "Checkout problems usually show up as drop-off at a specific step. The coupon field at the top invites people to leave and look for a code. Validation on submit means errors arrive late, after effort is spent. A total that moves causes distrust and layout shift. I'll rank them by impact against effort.", done: true } },
    },
  ])
  chat({ id: "c_research", title: "Remote work productivity", kind: "text", mode: "research", updatedAt: now - 5 * DAY }, [
    { user: "Research how remote and hybrid work affect team productivity, with sources.", mode: "research", assistant: { content: researchReport("Remote and hybrid work productivity"), research: { steps: [{ label: "Searching", detail: "14 sources", done: true }, { label: "Reading", detail: "6 sources", done: true }, { label: "Writing report", done: true }], sources: researchSources("remote and hybrid work") } } },
  ])

  // The long one: 260 exchanges of a code review, for the virtualized list.
  const reviewTopics = ["naming", "error handling", "tests", "types", "performance", "accessibility", "logging", "caching", "API shape", "state"]
  const longTurns = Array.from({ length: 260 }, (_, i) => {
    const t = reviewTopics[i % reviewTopics.length]
    return i % 7 === 3
      ? { user: `Can you show the ${t} change for part ${i + 1} as code?`, assistant: { content: codeAnswer(`typescript ${t}`).text }, at: now - 3 * DAY - (260 - i) * 4 * MIN }
      : { user: `Part ${i + 1}: what should we change about ${t} in the payments module?`, assistant: { content: `**${t[0].toUpperCase() + t.slice(1)}, part ${i + 1}.** Keep the change small: one function at a time, with a test that fails before and passes after. Here the main win is ${["clearer names for the retry helpers", "returning typed errors instead of throwing strings", "a test per currency edge case", "narrowing the \`amount\` type to integer cents", "batching the ledger writes", "labelling the card fields", "structured logs with a request id", "a 30-second cache on exchange rates", "one endpoint per resource", "moving the cart total into a selector"][i % 10]}.` }, at: now - 3 * DAY - (260 - i) * 4 * MIN }
  })
  chat({ id: "c_code_collab", title: "Code Collaboration", kind: "code", updatedAt: now - 3 * DAY, createdAt: now - 3 * DAY - 1050 * MIN, share: { public: false, revoked: false, people: ["ethan-clarke"] } }, longTurns)

  // Archived
  chat({ id: "c_js_debug", title: "JavaScript Debugging", kind: "code", archived: true, updatedAt: now - 9 * DAY }, [
    { user: "Why does `this` become undefined inside my click handler?", assistant: { content: "Class methods aren't bound automatically. Use an arrow function property, or bind in the constructor:\n\n```ts\nclass Menu {\n  open = () => {\n    this.el.classList.add(\"is-open\") // `this` is always the instance\n  }\n}\n```" } },
  ])
  chat({ id: "c_ui_mockups", title: "UI Design Mockups", kind: "image", archived: true, mode: "image", updatedAt: now - 16 * DAY }, [
    { user: "Minimal product shot of a ceramic mug on a pastel background", mode: "image", assistant: { content: `Here are ${products.length} images for “minimal product shot of a ceramic mug”.`, images: products.map((g) => ({ ...g, id: `${g.id}-seed` })), progress: 1 } },
  ])
  chat({ id: "c_css_grid", title: "CSS Grid Layouts", kind: "code", archived: true, updatedAt: now - 27 * DAY }, [
    { user: "Make a CSS grid gallery that fills the row with cards.", assistant: { content: codeAnswer("css grid layout").text } },
  ])
  chat({ id: "c_rewrite_email", title: "Rewrite email", kind: "text", archived: true, updatedAt: now - 45 * DAY }, [
    { user: "Rewrite this email to sound friendlier: 'Your invoice is overdue. Pay now.'", assistant: { content: "**Subject:** A quick reminder about invoice #1042\n\nHi Sam,\n\nI hope your week's going well! Just a friendly reminder that invoice #1042 was due on 3 October. If it's already on its way, please ignore this note.\n\nIf anything's holding it up, reply here and we'll sort it out together.\n\nThanks so much,\nJohn" } },
  ])
  chat({ id: "c_api_integration", title: "API Integration Code", kind: "code", archived: true, updatedAt: now - 70 * DAY }, [
    { user: "Write a fetch helper with retries and a timeout.", assistant: { content: codeAnswer("fetch with retry").text } },
  ])

  // A recent text chat that doesn't belong to a project, for "Continue where you left off".
  chat({ id: "c_launch_plan", title: "Launch plan", kind: "text", updatedAt: now - 6 * HOUR }, [
    { user: "Help me plan a product launch for next month.", assistant: { content: defaultAnswer("Planning a product launch") } },
  ])

  return {
    projects: Object.fromEntries(projects.map((p) => [p.id, p])),
    chats: Object.fromEntries(chats.map((c) => [c.id, c])),
    messages: Object.fromEntries(messages.map((m) => [m.id, m])),
  }
}
