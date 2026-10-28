/**
 * Ask Meridian's answers (§10.6), mocked: each suggested prompt has a prepared answer built from the workspace's
 * figures, streamed by the assistant sheet. Amounts are `money` spans so privacy mode hides them like any <Money>.
 * Phase 3 should compute these figures from the data layer (§13) so they stay reconciled with the pages.
 */

export type AssistantSpan = { text: string; strong?: boolean } | { money: number; strong?: boolean }

/** A table cell: text, an amount, or a name with a second line (an invoice number under its client). */
export type AssistantCell = string | { money: number } | { text: string; sub: string }

export type AssistantBlock =
  | { type: "paragraph"; spans: AssistantSpan[] }
  | { type: "table"; caption: string; columns: string[]; numeric: number[]; rows: AssistantCell[][] }
  | { type: "links"; links: { label: string; href: string }[] }

export type AssistantAnswer = { id: string; prompt: string; blocks: AssistantBlock[] }

export const assistantAnswers: AssistantAnswer[] = [
  {
    id: "expenses-october",
    prompt: "Why did expenses rise in October?",
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "Overall they didn't: October's expenses are " },
          { money: 26180, strong: true },
          { text: ", " },
          { text: "8.4% lower", strong: true },
          { text: " than September's " },
          { money: 28581 },
          { text: ". Vendor purchases fell the most. Two categories did rise:" },
        ],
      },
      {
        type: "table",
        caption: "Categories that rose, October vs September",
        columns: ["Category", "October", "Change"],
        numeric: [1, 2],
        rows: [
          ["Payroll", { money: 6400 }, "+6.7%"],
          ["Software subscriptions", { money: 68 }, "+13.3%"],
        ],
      },
      {
        type: "paragraph",
        spans: [{ text: "Payroll grew with one contractor added mid-month; subscriptions with one new seat." }],
      },
      {
        type: "links",
        links: [
          { label: "Open monthly analytics", href: "/money-management/monthly-analytics" },
          { label: "View transactions", href: "/transactions" },
        ],
      },
    ],
  },
  {
    id: "cash-runway",
    prompt: "Summarise my cash runway",
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "At the current burn you have " },
          { text: "14.2 months", strong: true },
          { text: " of runway. Liquid cash covers 27% of net worth, above the 20% policy minimum." },
        ],
      },
      {
        type: "table",
        caption: "Runway inputs",
        columns: ["Measure", "Value"],
        numeric: [1],
        rows: [
          ["Liquid cash", { money: 210500 }],
          ["Average monthly burn (6 months)", { money: 14824 }],
          ["Runway", "14.2 months"],
        ],
      },
      {
        type: "links",
        links: [
          { label: "Open cash flow", href: "/dashboard/cash-flow" },
          { label: "Open net worth", href: "/dashboard/net-worth" },
        ],
      },
    ],
  },
  {
    id: "loan-prepayment",
    prompt: "Which loans should I prepay first?",
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "Prepay by interest rate, highest first: " },
          { text: "credit cards", strong: true },
          { text: ", then the " },
          { text: "personal loan", strong: true },
          { text: ". Each dollar there saves the most interest; the home loan is the cheapest debt you hold." },
        ],
      },
      {
        type: "table",
        caption: "Loans by interest rate",
        columns: ["Loan", "Rate", "Paid off"],
        numeric: [1, 2],
        rows: [
          ["Credit cards", "21.9%", "71%"],
          ["Personal loan", "12.5%", "24%"],
          ["Vehicle loan", "7.9%", "38%"],
          ["Home loan", "6.1%", "15%"],
          ["Education loan", "5.4%", "52%"],
        ],
      },
      { type: "links", links: [{ label: "Open the prepayment simulator", href: "/emis" }] },
    ],
  },
  {
    id: "invoices-at-risk",
    prompt: "Show invoices at risk",
    blocks: [
      {
        type: "paragraph",
        spans: [
          { text: "Three invoices worth " },
          { money: 10000, strong: true },
          { text: " need attention: one is overdue and two are due within a week." },
        ],
      },
      {
        type: "table",
        caption: "Invoices at risk",
        columns: ["Client", "Amount", "Due"],
        numeric: [1],
        rows: [
          [{ text: "Brightwater Clinics", sub: "#5097" }, { money: 4860 }, "12 days overdue"],
          [{ text: "Kestrel Robotics", sub: "#5099" }, { money: 3200 }, "In 3 days"],
          [{ text: "Osprey Logistics", sub: "#5093" }, { money: 1940 }, "In 6 days"],
        ],
      },
      {
        type: "links",
        links: [
          { label: "Open invoices", href: "/invoices/list" },
          { label: "Open invoice #5099", href: "/invoices/view/5099" },
        ],
      },
    ],
  },
]

/** What a question outside the prepared set gets in the demo. */
export const assistantFallback: AssistantBlock[] = [
  {
    type: "paragraph",
    spans: [
      {
        text: "In this demo workspace I answer from prepared snapshots of your data. Try one of the suggested questions, or connect a model to answer anything.",
      },
    ],
  },
]
