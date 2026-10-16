/**
 * What the mock AI says. Every answer is Markdown; the engine (mock.ts) streams it word by word. Replace this file
 * and mock.ts with calls to your model provider: the UI only needs the events mock.ts yields.
 */
import type { Source } from "@/lib/chat/types"

/** "how do i build a responsive layout?" → "Building a responsive layout" */
export function topicOf(prompt: string) {
  const clean = prompt
    .replace(/^\/\w+\s*/, "")
    .replace(/[?.!]+$/g, "")
    .replace(/^(please\s+)?(can you|could you|would you|help me|i want to|i need to|how (do|can|should) i|what (is|are)|explain|tell me about|write|create|make|draft|give me)\s+/i, "")
    .trim()
  const words = clean.split(/\s+/).slice(0, 8)
  // Never end on "to a", "of the"…
  while (words.length > 2 && /^(a|an|the|to|of|for|and|or|in|on|with|at|by|from|that|my|our|your)$/i.test(words[words.length - 1])) words.pop()
  const out = words.join(" ")
  return out ? out.charAt(0).toUpperCase() + out.slice(1) : "Your question"
}

/** The question itself, trimmed, for quoting back. */
export const quoteOf = (prompt: string) => {
  const q = prompt.replace(/^\/\w+\s*/, "").replace(/[?.!]+$/, "").trim()
  return q.length > 90 ? `${q.slice(0, 88).trimEnd()}…` : q
}

export const IDEA_ANSWERS: Record<string, string> = {
  responsive: `## A responsive layout that holds up everywhere

Start from the smallest screen and let the layout **grow into** larger ones, rather than squeezing a desktop design down.

### The building blocks

1. **Fluid containers** — \`max-width\` with \`margin-inline: auto\`, never fixed widths.
2. **Intrinsic grids** — \`grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr))\` reflows without a single media query.
3. **Container queries** — components adapt to the space *they* get, not the window: \`@container (min-width: 32rem)\`.
4. **Fluid type** — \`font-size: clamp(1rem, 0.9rem + 0.5vw, 1.25rem)\` scales smoothly between breakpoints.
5. **Responsive media** — \`img { max-width: 100%; height: auto; }\` plus \`srcset\` so phones don't download desktop images.

### Breakpoints that match content

| Range | Typical layout | What changes |
| --- | --- | --- |
| < 640 px | One column | Navigation in a sheet, full-width buttons |
| 640–1024 px | Two columns | Sidebars collapse to icons |
| > 1024 px | Three panes | Content capped near 70 characters a line |

> Test on a real phone early: emulators hide touch-target and safe-area problems.

Want me to turn this into a starter layout in HTML and CSS?`,

  frameworks: `## Choosing a CSS framework

There's no single best one — the right choice depends on **how much design you bring** and **how your team works**.

### The main options

- **Utility-first (Tailwind CSS)** — compose styles in markup. Fast iteration, tiny production CSS, consistent spacing scale.
- **Component kits (Bootstrap, Bulma)** — ready-made buttons, grids and modals. Quick to start, harder to make distinctive.
- **CSS-in-JS / zero-runtime (vanilla-extract, Panda)** — typed styles next to components, good for large design systems.
- **Plain modern CSS** — nesting, \`:has()\`, container queries and cascade layers now cover most needs without a framework.

### At a glance

| Approach | Learning curve | Bundle size | Best for |
| --- | --- | --- | --- |
| Utility-first | Low–medium | Very small | Product teams shipping fast |
| Component kit | Low | Medium | Internal tools, prototypes |
| Typed CSS-in-JS | Medium | Small | Design systems at scale |
| Plain CSS | Medium | Smallest | Small sites, full control |

**My recommendation:** for a new product with its own look, a utility-first setup with a small component layer (like shadcn/ui) gives you speed *and* ownership of the code.`,

  accessibility: `## Web accessibility: the pre-launch checklist

Accessibility isn't a final polish step, but if you only have a day, check these — they catch most real-world barriers.

### Perceivable

- [x] Text contrast of at least **4.5:1** (3:1 for large text and UI borders)
- [x] Every meaningful image has \`alt\` text; decorative ones have \`alt=""\`
- [ ] Captions or transcripts for video and audio

### Operable

- [x] Everything works with a keyboard alone — **Tab**, **Enter**, **Space**, **Esc**
- [x] Focus is always visible and moves in a logical order
- [ ] No content flashes more than three times a second

### Understandable and robust

1. Form fields have real \`<label>\`s and errors say how to fix the problem.
2. The page declares its language: \`<html lang="en">\`.
3. Custom widgets use the right roles and states (\`aria-expanded\`, \`aria-pressed\`).
4. Motion respects \`prefers-reduced-motion\`.

| Tool | Catches |
| --- | --- |
| axe DevTools | Missing labels, contrast, ARIA misuse |
| Keyboard-only pass | Traps, invisible focus |
| Screen reader (NVDA, VoiceOver) | Reading order, announcements |

Automated tools find roughly a third of issues — a ten-minute keyboard and screen-reader pass finds most of the rest.`,
}

export function defaultAnswer(prompt: string) {
  const topic = topicOf(prompt)
  return `## ${topic}

Here's a clear way to think about it, with the parts that matter most first.

### Key points

1. **Start with the goal.** Decide what "done" looks like before choosing tools or tactics — it keeps every later choice simple.
2. **Work in small steps.** Break the work into pieces you can finish and check in under an hour each.
3. **Measure early.** A rough number today beats a perfect one next month; it tells you whether you're on track.
4. **Write down the trade-offs.** When you pick one option, note what you gave up — future you will thank you.

### A quick comparison

| Option | Effort | Speed | When it fits |
| --- | --- | --- | --- |
| Do it yourself | Medium | Steady | You want full control |
| Use an existing tool | Low | Fast | The problem is common |
| Bring in an expert | High | Fastest | The stakes are high |

> **Tip:** if you're unsure, try the lowest-effort option for a week and switch only if it clearly falls short.

Would you like me to go deeper on any of these points, or turn them into a step-by-step plan?`
}

export function quickAnswer(prompt: string) {
  return `**In short:** ${topicOf(prompt).toLowerCase()} comes down to a clear goal, small steps and an early check that it works.

- Start with the simplest version that could work.
- Test it with one real case before polishing.
- Keep notes on what you changed and why.`
}

export function brainstormAnswer(prompt: string) {
  const topic = topicOf(prompt)
  return `## Ideas for ${topic.toLowerCase()}

Here are ten directions, from safe to bold — pick two and I'll flesh them out.

1. **The obvious, done well** — take the standard approach and polish every detail.
2. **Flip the audience** — design it for the person who usually gets ignored.
3. **Make it a ritual** — turn a one-off into something people come back to weekly.
4. **Borrow from another field** — what would a game designer, chef or architect do?
5. **Remove a step** — find the part everyone skips and build around that.
6. **Make it visible** — show progress, numbers or a timeline people can share.
7. **Constrain it** — one page, one hour, one colour. Constraints breed ideas.
8. **Start with the ending** — write the announcement first, then work backwards.
9. **Invite collaboration** — let others add, vote or remix.
10. **The moonshot** — if budget and time didn't matter, what would you build?`
}

export function sensitiveAnswer(prompt: string) {
  return `Thank you for trusting me with this. I'll keep it careful and practical.

**What I can offer** is general information about ${topicOf(prompt).toLowerCase()} — not a substitute for advice from someone who knows your situation.

### A few gentle first steps

- **Take a breath and write down** what's worrying you most; naming it often makes it smaller.
- **Reach out to someone you trust** — a friend, family member or colleague.
- **Talk to a professional** if it's about health, money or legal matters; they can see the details I can't.

If you're ever in immediate danger, please contact your local emergency number right away.

Would it help if I explained the options in more detail, or helped you prepare questions for a professional?`
}

export function summaryAnswer(prompt: string) {
  return `## Summary

**${topicOf(prompt)}** — the essentials in under a minute:

- **Main idea:** the core argument is that small, consistent improvements beat occasional big pushes.
- **Evidence:** three examples back it up, each showing measurable gains within weeks.
- **Caveat:** results depend on starting point; the gains flatten once the basics are in place.
- **Action:** pick one process, measure it this week, change one thing, measure again.

| Section | Takeaway |
| --- | --- |
| Introduction | Sets the problem and why it matters now |
| Findings | Consistency outperforms intensity |
| Conclusion | Start small, measure, repeat |`
}

export function reasoningSummary(prompt: string) {
  return `The question: “${quoteOf(prompt)}”. First I'll pin down what a good answer has to cover: the goal, the constraints and the likely pitfalls. Two approaches seem plausible — a quick practical one and a more thorough one — so I'll compare them on effort and risk. The practical route wins for most cases, but I should flag when the thorough one is worth it. Finally I'll structure the answer as steps with a short comparison table.`
}

export function reasoningAnswer(prompt: string) {
  return `${defaultAnswer(prompt)}

---

**Why this order?** I weighed a fast, practical route against a slower, thorough one. The practical route covers most situations with less risk; reach for the thorough one only when a mistake would be expensive or hard to undo.`
}

// Code ----------------------------------------------------------------------------------------------------------
const CODE: { match: RegExp; language: string; filename: string; intro: string; code: string; outro: string }[] = [
  {
    match: /react|component|tsx|jsx|hook|button|form/i,
    language: "tsx",
    filename: "components/like-button.tsx",
    intro: "Here's a small, accessible React component with optimistic state and a pending flag:",
    code: `"use client"

import { useState, useTransition } from "react"

type Props = { postId: string; initialCount: number }

export function LikeButton({ postId, initialCount }: Props) {
  const [count, setCount] = useState(initialCount)
  const [liked, setLiked] = useState(false)
  const [pending, startTransition] = useTransition()

  function toggle() {
    const next = !liked
    setLiked(next)
    setCount((c) => c + (next ? 1 : -1)) // optimistic
    startTransition(async () => {
      const res = await fetch(\`/api/posts/\${postId}/like\`, { method: next ? "POST" : "DELETE" })
      if (!res.ok) {
        setLiked(!next) // roll back
        setCount((c) => c + (next ? -1 : 1))
      }
    })
  }

  return (
    <button type="button" aria-pressed={liked} disabled={pending} onClick={toggle}>
      {liked ? "♥" : "♡"} {count}
    </button>
  )
}`,
    outro: "The count updates instantly and rolls back if the request fails; `aria-pressed` tells screen readers the state.",
  },
  {
    match: /css|grid|layout|flex|style/i,
    language: "css",
    filename: "styles/gallery.css",
    intro: "This grid fills the row with as many cards as fit, with no media queries:",
    code: `.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: clamp(0.75rem, 2vw, 1.5rem);
}

.gallery > .card {
  display: grid;
  grid-template-rows: subgrid;
  grid-row: span 3; /* image, title, footer line up across cards */
  border-radius: 1rem;
  overflow: hidden;
}

@container (min-width: 40rem) {
  .card .title {
    font-size: 1.125rem;
  }
}`,
    outro: "`subgrid` keeps titles and footers aligned even when descriptions differ in length.",
  },
  {
    match: /python|pandas|csv|data|script/i,
    language: "python",
    filename: "report.py",
    intro: "A short script that reads a CSV, cleans it and prints a monthly summary:",
    code: `import pandas as pd

def monthly_report(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, parse_dates=["date"])
    df = df.dropna(subset=["amount"])
    df["month"] = df["date"].dt.to_period("M")

    summary = (
        df.groupby("month")["amount"]
        .agg(total="sum", orders="count", average="mean")
        .round(2)
    )
    summary["growth_%"] = summary["total"].pct_change().mul(100).round(1)
    return summary

if __name__ == "__main__":
    print(monthly_report("sales.csv").to_string())`,
    outro: "`pct_change()` gives month-over-month growth; the first month shows `NaN` because there's nothing to compare it to.",
  },
  {
    match: /sql|query|database|postgres|table/i,
    language: "sql",
    filename: "queries/top-customers.sql",
    intro: "This query ranks customers by revenue over the last 90 days:",
    code: `SELECT
  c.id,
  c.name,
  COUNT(o.id)            AS orders,
  SUM(o.total)           AS revenue,
  RANK() OVER (ORDER BY SUM(o.total) DESC) AS rank
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.created_at >= now() - INTERVAL '90 days'
  AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY revenue DESC
LIMIT 20;`,
    outro: "Add an index on `orders (customer_id, created_at)` if this runs on a large table.",
  },
  {
    match: /bash|deploy|shell|terminal|script|cli/i,
    language: "bash",
    filename: "deploy.sh",
    intro: "A safe deploy script that stops at the first error:",
    code: `#!/usr/bin/env bash
set -euo pipefail

RELEASE="$(date +%Y%m%d-%H%M%S)"
APP_DIR="/srv/app/releases/$RELEASE"

echo "→ Building $RELEASE"
npm ci && npm run build

echo "→ Uploading"
rsync -az --delete ./dist/ "deploy@server:$APP_DIR/"

echo "→ Switching"
ssh deploy@server "ln -sfn $APP_DIR /srv/app/current && sudo systemctl reload app"

echo "✓ Live: $RELEASE"`,
    outro: "Because each release has its own folder, rolling back is just pointing the `current` link at the previous one.",
  },
  {
    match: /.*/,
    language: "ts",
    filename: "lib/fetch-with-retry.ts",
    intro: "Here's a typed fetch helper with timeouts and exponential back-off:",
    code: `export async function fetchWithRetry<T>(url: string, { retries = 3, timeoutMs = 8000 } = {}): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`)
      return (await res.json()) as T
    } catch (error) {
      if (attempt >= retries) throw error
      await new Promise((r) => setTimeout(r, 2 ** attempt * 300)) // 300, 600, 1200 ms
    } finally {
      clearTimeout(timer)
    }
  }
}`,
    outro: "Retries stop after three attempts; the back-off doubles each time so a struggling server gets room to recover.",
  },
]

export const CODE_HINT = /\b(code|function|component|api|bug|error|css|html|react|javascript|typescript|js|ts|python|sql|query|script|regex|class|endpoint|deploy|bash|refactor)\b/i

export function codeAnswer(prompt: string) {
  const pick = CODE.find((c) => c.match.test(prompt)) ?? CODE[CODE.length - 1]
  return {
    language: pick.language,
    filename: pick.filename,
    code: pick.code,
    text: `${pick.intro}

\`\`\`${pick.language} title="${pick.filename}"
${pick.code}
\`\`\`

${pick.outro}

Want me to add tests for it, or open it in **Canvas** so we can iterate on it together?`,
  }
}

// Research ------------------------------------------------------------------------------------------------------
export function researchSources(prompt: string): Source[] {
  const topic = topicOf(prompt).toLowerCase()
  return [
    { id: 1, title: `State of ${topic}: annual survey`, domain: "insights.example.org", url: "https://insights.example.org/report", snippet: "A survey of 4,200 professionals across 31 countries, collected over six weeks." },
    { id: 2, title: "What the latest field studies show", domain: "research.example.edu", url: "https://research.example.edu/studies", snippet: "Three controlled studies comparing outcomes before and after adoption." },
    { id: 3, title: "Practitioner guide and benchmarks", domain: "guides.example.com", url: "https://guides.example.com/benchmarks", snippet: "Benchmarks from 120 teams, grouped by size and industry." },
    { id: 4, title: "Costs, risks and how teams manage them", domain: "review.example.net", url: "https://review.example.net/risks", snippet: "Interviews with 38 leaders on what went wrong and what they changed." },
    { id: 5, title: "Long-term trends, 2016–2026", domain: "data.example.org", url: "https://data.example.org/trends", snippet: "A decade of public data, normalised for population and inflation." },
    { id: 6, title: "Expert roundtable: what comes next", domain: "journal.example.com", url: "https://journal.example.com/roundtable", snippet: "Nine specialists on the open questions and where evidence is thin." },
  ]
}

export function researchReport(prompt: string) {
  const topic = topicOf(prompt)
  return `# ${topic}: a research summary

**Bottom line:** the evidence points to clear, measurable benefits when adoption is gradual and measured, with most of the risk coming from rushed roll-outs rather than the idea itself [1][4].

## What the data says

- **Adoption is broad and growing.** Roughly two thirds of the professionals surveyed already use some form of it, up from about a third five years ago [1][5].
- **Outcomes improve, but not instantly.** Controlled studies show gains of **12–18%** after three months, with little change in the first few weeks [2].
- **Team size matters.** Smaller teams see results faster; larger organisations take longer but sustain the gains better [3].

## Where it goes wrong

1. **Skipping the pilot.** Teams that rolled out everywhere at once reported twice as many problems [4].
2. **No baseline.** Without measuring "before", most teams couldn't tell whether anything improved [3].
3. **Tool-first thinking.** Choosing software before defining the process led to low usage [4].

## Comparison of approaches

| Approach | Time to results | Risk | Evidence |
| --- | --- | --- | --- |
| Gradual pilot | 2–3 months | Low | Strong [2][3] |
| Full roll-out | 1–2 months | High | Mixed [4] |
| Wait and see | — | Opportunity cost | Limited [6] |

## Open questions

Experts disagree on long-term effects beyond five years, and most studies come from North America and Europe, so results may differ elsewhere [6].

> **Recommendation:** run a 6–8 week pilot with one team, measure a baseline first, and expand only if the numbers hold [2][3].`
}

/** A title for a new chat, from its first message. */
export function titleFor(prompt: string) {
  const t = topicOf(prompt)
  return t.length > 42 ? `${t.slice(0, 40).trimEnd()}…` : t
}
