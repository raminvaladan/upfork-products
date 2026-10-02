/**
 * The four live workflows shown in "Watch it work". Coordinates are in a 1000 × 400 canvas; the
 * renderer draws Bézier edges between the nodes' handles and plays `run` in order, step by step.
 */

export type NodeShape = "trigger" | "square" | "wide";
export type NodeTone = "fire" | "violet" | "blue" | "rose" | "green" | "plain";

export type FlowNode = {
  id: string;
  x: number;
  y: number;
  shape: NodeShape;
  icon: string;
  tone: NodeTone;
  label: string;
  sub?: string;
  /** Tools hanging off an AI node, drawn as circles with dashed links. */
  tools?: { icon: string; label: string; x: number }[];
};

export type FlowEdge = { from: string; to: string; label?: string };

export type RunStep = {
  node: string;
  /** What the run log says this step did. */
  detail: string;
  /** The duration printed in the log. */
  took: string;
  /** How long the step glows in the animation, in seconds. */
  hold?: number;
  /** A note that floats above the node while it works (e.g. an approval). */
  note?: string;
  /** The first attempt fails like this; the step is then re-run on its own and succeeds. */
  fail?: { detail: string; took: string };
};

export type Flow = {
  id: string;
  name: string;
  /** Canvas size in SVG units (default 1000 × 400). A short, straight flow can use a smaller canvas. */
  view?: { w: number; h: number };
  runLabel: string;
  summary: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  run: RunStep[];
};

export const flows: Flow[] = [
  {
    id: "invoices",
    name: "Invoice approvals",
    runLabel: "Run #4,812",
    summary: "Succeeded in 4 min 2 s",
    nodes: [
      { id: "mail", x: 80, y: 170, shape: "trigger", icon: "mail", tone: "fire", label: "Invoice email", sub: "Inbox" },
      {
        id: "read",
        x: 262,
        y: 170,
        shape: "wide",
        icon: "scan",
        tone: "violet",
        label: "Read invoice",
        sub: "AI · extract fields",
        tools: [
          { icon: "sparkles", label: "Model", x: 226 },
          { icon: "braces", label: "Schema", x: 298 },
        ],
      },
      { id: "po", x: 448, y: 170, shape: "square", icon: "database", tone: "blue", label: "Match PO", sub: "ERP lookup" },
      { id: "if", x: 590, y: 170, shape: "square", icon: "split", tone: "plain", label: "Over $5,000?", sub: "If" },
      { id: "approve", x: 752, y: 82, shape: "square", icon: "usercheck", tone: "rose", label: "Ask approval", sub: "Chat · Dana" },
      { id: "ledger", x: 916, y: 170, shape: "square", icon: "landmark", tone: "green", label: "Post to ledger", sub: "Accounting" },
    ],
    edges: [
      { from: "mail", to: "read" },
      { from: "read", to: "po" },
      { from: "po", to: "if" },
      { from: "if", to: "approve", label: "true" },
      { from: "if", to: "ledger", label: "false" },
      { from: "approve", to: "ledger" },
    ],
    run: [
      { node: "mail", detail: "INV-2291 from Lumen Foods", took: "14 ms" },
      { node: "read", detail: "Total $8,420 · 12 lines", took: "1.6 s", hold: 0.9 },
      { node: "po", detail: "Matched PO-4471", took: "240 ms" },
      { node: "if", detail: "true", took: "2 ms", hold: 0.35 },
      { node: "approve", detail: "Approved by Dana", took: "4 min", hold: 1.3, note: "Approved by Dana" },
      { node: "ledger", detail: "Entry JE-8812 posted", took: "310 ms" },
    ],
  },
  {
    id: "onboarding",
    name: "New hire onboarding",
    runLabel: "Run #1,307",
    summary: "Succeeded in 7.4 s",
    nodes: [
      { id: "form", x: 80, y: 150, shape: "trigger", icon: "clipboard", tone: "fire", label: "New hire form", sub: "HR system" },
      {
        id: "agent",
        x: 282,
        y: 150,
        shape: "wide",
        icon: "bot",
        tone: "violet",
        label: "AI agent",
        sub: "Tools agent",
        tools: [
          { icon: "sparkles", label: "Model", x: 192 },
          { icon: "database", label: "Memory", x: 252 },
          { icon: "users", label: "Directory", x: 312 },
          { icon: "ticket", label: "Tickets", x: 372 },
        ],
      },
      { id: "if", x: 500, y: 150, shape: "square", icon: "split", tone: "plain", label: "Is manager?", sub: "If" },
      { id: "leads", x: 676, y: 64, shape: "square", icon: "users", tone: "blue", label: "Add to leads", sub: "Directory" },
      { id: "oneonones", x: 676, y: 240, shape: "square", icon: "calendar-check", tone: "rose", label: "Book 1:1s", sub: "Calendar" },
      { id: "welcome", x: 900, y: 150, shape: "square", icon: "chat", tone: "green", label: "Post welcome", sub: "Team chat" },
    ],
    edges: [
      { from: "form", to: "agent" },
      { from: "agent", to: "if" },
      { from: "if", to: "leads", label: "true" },
      { from: "if", to: "oneonones", label: "false" },
      { from: "leads", to: "welcome" },
      { from: "oneonones", to: "welcome" },
    ],
    run: [
      { node: "form", detail: "Jonah Reyes, Product Designer", took: "9 ms" },
      { node: "agent", detail: "4 accounts created, laptop ordered", took: "6.8 s", hold: 1.3 },
      { node: "if", detail: "false", took: "1 ms", hold: 0.35 },
      { node: "oneonones", detail: "3 meetings this week", took: "420 ms" },
      { node: "welcome", detail: "Posted in #team-design", took: "180 ms" },
    ],
  },
  {
    id: "support",
    name: "Ticket triage",
    runLabel: "Run #22,940",
    summary: "Succeeded in 3.8 s",
    nodes: [
      { id: "ticket", x: 80, y: 170, shape: "trigger", icon: "inbox", tone: "fire", label: "New ticket", sub: "Help desk" },
      {
        id: "classify",
        x: 258,
        y: 170,
        shape: "wide",
        icon: "sparkles",
        tone: "violet",
        label: "Classify",
        sub: "AI · triage",
        tools: [
          { icon: "sparkles", label: "Model", x: 222 },
          { icon: "book", label: "Past tickets", x: 294 },
        ],
      },
      { id: "crm", x: 442, y: 170, shape: "square", icon: "contact", tone: "blue", label: "Find customer", sub: "CRM" },
      { id: "urgent", x: 584, y: 170, shape: "square", icon: "siren", tone: "plain", label: "Urgent?", sub: "If" },
      { id: "page", x: 748, y: 82, shape: "square", icon: "bell", tone: "rose", label: "Page on-call", sub: "Escalation" },
      { id: "draft", x: 748, y: 262, shape: "square", icon: "pen-line", tone: "violet", label: "Draft reply", sub: "AI · for review" },
      { id: "queue", x: 916, y: 262, shape: "square", icon: "list", tone: "green", label: "Route to queue", sub: "Billing team" },
    ],
    edges: [
      { from: "ticket", to: "classify" },
      { from: "classify", to: "crm" },
      { from: "crm", to: "urgent" },
      { from: "urgent", to: "page", label: "true" },
      { from: "urgent", to: "draft", label: "false" },
      { from: "draft", to: "queue" },
    ],
    run: [
      { node: "ticket", detail: "#4821 from Lumio", took: "11 ms" },
      { node: "classify", detail: "Billing · normal priority", took: "1.1 s", hold: 0.9 },
      { node: "crm", detail: "Pro plan · 14 seats", took: "260 ms" },
      { node: "urgent", detail: "false", took: "1 ms", hold: 0.35 },
      { node: "draft", detail: "Reply ready for review", took: "2.3 s", hold: 0.9 },
      { node: "queue", detail: "Assigned to Billing", took: "95 ms" },
    ],
  },
  {
    id: "leads",
    name: "Lead routing",
    runLabel: "Run #9,566",
    summary: "Succeeded in 0.7 s",
    nodes: [
      { id: "form", x: 80, y: 170, shape: "trigger", icon: "webhook", tone: "fire", label: "Form submitted", sub: "Website" },
      { id: "enrich", x: 232, y: 170, shape: "square", icon: "building", tone: "blue", label: "Enrich company", sub: "Firmographics" },
      { id: "score", x: 384, y: 170, shape: "square", icon: "code", tone: "violet", label: "Score lead", sub: "Code · JavaScript" },
      { id: "route", x: 536, y: 170, shape: "square", icon: "split", tone: "plain", label: "Route by tier", sub: "Switch" },
      { id: "sales", x: 716, y: 82, shape: "square", icon: "send", tone: "rose", label: "Notify sales", sub: "Team chat" },
      { id: "nurture", x: 716, y: 262, shape: "square", icon: "mail", tone: "fire", label: "Start nurture", sub: "Email sequence" },
      { id: "crm", x: 906, y: 170, shape: "square", icon: "database", tone: "green", label: "Update CRM", sub: "Contacts" },
    ],
    edges: [
      { from: "form", to: "enrich" },
      { from: "enrich", to: "score" },
      { from: "score", to: "route" },
      { from: "route", to: "sales", label: "enterprise" },
      { from: "route", to: "nurture", label: "starter" },
      { from: "sales", to: "crm" },
      { from: "nurture", to: "crm" },
    ],
    run: [
      { node: "form", detail: "dana@lumen.io · 64 seats", took: "12 ms" },
      { node: "enrich", detail: "Lumen Foods · 1,200 staff", took: "320 ms" },
      { node: "score", detail: "Score 90 / 100", took: "4 ms" },
      { node: "route", detail: "enterprise", took: "3 ms", hold: 0.35 },
      { node: "sales", detail: "Posted in #deals-emea", took: "210 ms" },
      { node: "crm", detail: "Contact created", took: "140 ms" },
    ],
  },
];

/** The flow in "Ship fast. Break nothing.": one step fails, is re-run on its own, and the run carries on. */
export const syncFlow: Flow = {
  id: "sync",
  name: "Invoice sync",
  runLabel: "Run #31,204",
  summary: "Succeeded after 1 re-run",
  view: { w: 840, h: 280 },
  nodes: [
    { id: "paid", x: 66, y: 150, shape: "trigger", icon: "webhook", tone: "fire", label: "Invoice paid", sub: "Webhook" },
    { id: "fetch", x: 206, y: 150, shape: "square", icon: "receipt", tone: "blue", label: "Fetch invoice", sub: "Billing API" },
    { id: "fx", x: 346, y: 150, shape: "square", icon: "landmark", tone: "violet", label: "Convert currency", sub: "FX rates" },
    { id: "match", x: 486, y: 150, shape: "square", icon: "contact", tone: "rose", label: "Match customer", sub: "CRM" },
    { id: "ledger", x: 626, y: 150, shape: "square", icon: "book", tone: "green", label: "Post to ledger", sub: "Accounting" },
    { id: "notify", x: 766, y: 150, shape: "square", icon: "send", tone: "fire", label: "Notify finance", sub: "Team chat" },
  ],
  edges: [
    { from: "paid", to: "fetch" },
    { from: "fetch", to: "fx" },
    { from: "fx", to: "match" },
    { from: "match", to: "ledger" },
    { from: "ledger", to: "notify" },
  ],
  run: [
    { node: "paid", detail: "INV-3307 · Kelvra", took: "9 ms" },
    { node: "fetch", detail: "8,420 EUR, 3 lines", took: "180 ms" },
    { node: "fx", detail: "8,420 EUR → 9,138 USD", took: "640 ms", fail: { detail: "429 · rate limited", took: "1.2 s" } },
    { node: "match", detail: "Kelvra · acct 2291", took: "95 ms" },
    { node: "ledger", detail: "Entry JE-9014", took: "310 ms" },
    { node: "notify", detail: "Posted in #finance", took: "120 ms" },
  ],
};

export const NODE_SIZE = { square: 64, trigger: 64, wide: 168, height: 64, tool: 22 } as const;
export const TOOL_Y_OFFSET = 128;
