/**
 * Every word a visitor reads, in one place. Rename the brand, rewrite the copy or swap the
 * mock customers here; components never hard-code text.
 *
 * All names, companies, people, figures and quotes are fictional placeholders.
 */

import type { PaletteName } from "@/components/aptwork/hero/terrain/palettes";

export const brand = {
  name: "Aptwork",
  /** The wordmark is drawn in two tones: the first part bright, the second dimmed. */
  wordmark: ["apt", "work"] as const,
  tagline: "Practical automation for real work",
  legalName: "Aptwork, Inc.",
  github: { href: "#", stars: 48210 },
  email: "hello@aptwork.dev",
  phone: "+1 (415) 555-0148",
  year: 2026,
};

export const meta = {
  title: "Aptwork — Practical automation for real work",
  description:
    "Connect the apps you already use, add AI where it pays off and keep a person on the steps that matter. Every run is visible and replayable, on our cloud or your own servers.",
};

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

export type MenuLink = { label: string; href: string; description?: string; icon?: string };
export type MenuItem = { id: string; label: string; href?: string; layout?: "single" | "columns"; links?: MenuLink[] };

export const announcement = {
  text: "Aptwork Summit 2026 — practical automation, live in Lisbon on November 12.",
  cta: "Get your pass",
  href: "#",
};

export const menu: MenuItem[] = [
  {
    id: "product",
    label: "Product",
    layout: "single",
    links: [
      { label: "Platform overview", description: "Automate any process, with no ceiling on your logic", icon: "workflow", href: "#platform" },
      { label: "Integrations", description: "Move and reshape data across 600+ apps", icon: "blocks", href: "#integrations" },
      { label: "Templates", description: "Start from 5,000+ flows that already work", icon: "template", href: "#workflows" },
      { label: "AI steps", description: "Add AI where it pays off, and check every answer", icon: "sparkles", href: "#ai" },
      { label: "MCP", description: "Build and run flows from inside your AI assistant", icon: "plug", href: "#" },
    ],
  },
  {
    id: "solutions",
    label: "Solutions",
    layout: "columns",
    links: [
      { label: "Finance ops", href: "#", icon: "receipt" },
      { label: "IT onboarding", href: "#", icon: "laptop" },
      { label: "Support triage", href: "#", icon: "inbox" },
      { label: "Lead routing", href: "#", icon: "target" },
      { label: "Security ops", href: "#", icon: "shield" },
      { label: "AI agents", href: "#", icon: "bot" },
      { label: "Document processing", href: "#", icon: "file" },
      { label: "Internal tools", href: "#", icon: "wrench" },
      { label: "Embedded Aptwork", href: "#", icon: "box" },
      { label: "Customer stories", href: "#results", icon: "star" },
    ],
  },
  {
    id: "docs",
    label: "Docs",
    layout: "single",
    links: [
      { label: "Self-hosting", href: "#", icon: "server" },
      { label: "Documentation", href: "#", icon: "book" },
      { label: "API reference", href: "#", icon: "code" },
      { label: "Changelog", href: "#", icon: "history" },
    ],
  },
  {
    id: "community",
    label: "Community",
    layout: "columns",
    links: [
      { label: "Forum", href: "#", icon: "message" },
      { label: "Academy", href: "#", icon: "graduation" },
      { label: "Template gallery", href: "#", icon: "template" },
      { label: "Blog", href: "#", icon: "pen" },
      { label: "Creators", href: "#", icon: "sparkles" },
      { label: "Partners", href: "#", icon: "handshake" },
      { label: "Find an expert", href: "#", icon: "search" },
      { label: "Events", href: "#", icon: "calendar" },
      { label: "Careers", href: "#", icon: "briefcase" },
    ],
  },
  { id: "enterprise", label: "Enterprise", href: "#enterprise" },
  { id: "pricing", label: "Pricing", href: "#pricing" },
];

export const headerActions = { signIn: "Sign in", start: "Get started" };

/* -------------------------------------------------------------------------- */
/* Hero                                                                       */
/* -------------------------------------------------------------------------- */

export const hero = {
  title: { dim: "Work that", bright: "runs itself." },
  sideTop: ["Practical", "automation"],
  sideBottom: ["For teams", "that ship"],
  description:
    "Connect the apps you already use, add AI where it pays off, and keep a person on the steps that matter. Every run is visible and replayable, on our cloud or your own servers.",
  primary: "Start for free",
  secondary: "Talk to sales",
  logosLabel: "Running the busywork at",
  scrollHint: "Scroll",
  /** Colours of the 3D terrain behind the headline: "ember" (matches the page) or "ocean" (blue-teal). */
  scene: "ember" as PaletteName,
};

export const customerLogos = [
  { src: "/logos/customer-northvale.svg", alt: "Northvale" },
  { src: "/logos/customer-quantra.svg", alt: "Quantra" },
  { src: "/logos/customer-lumio.svg", alt: "Lumio" },
  { src: "/logos/customer-brightpath.svg", alt: "Brightpath" },
  { src: "/logos/customer-kelvra.svg", alt: "Kelvra" },
  { src: "/logos/customer-orchard.svg", alt: "Orchard & Co" },
  { src: "/logos/customer-veltrix.svg", alt: "Veltrix" },
  { src: "/logos/customer-monarch.svg", alt: "Monarch Labs" },
  { src: "/logos/customer-solace.svg", alt: "Solace" },
  { src: "/logos/customer-ferrow.svg", alt: "Ferrow" },
  { src: "/logos/customer-zentro.svg", alt: "Zentro" },
  { src: "/logos/customer-halcyon.svg", alt: "Halcyon" },
];

/** The wall behind the hero card: snapshots of automations already running. */
export const wallTiles = [
  { kind: "flow", src: "/images/workflows/wf-1-onboarding.svg", title: "New hire onboarding", status: "Succeeded", time: "9 min" },
  { kind: "code", title: "Lead scoring · Code step", status: "Draft", time: "" },
  { kind: "flow", src: "/images/workflows/wf-3-api.svg", title: "Plain language to API", status: "Succeeded", time: "1.2 s" },
  { kind: "log", title: "Lead scoring · Executions", status: "Succeeded", time: "1.9 s" },
  { kind: "flow", src: "/images/workflows/wf-2-incident.svg", title: "Incident enrichment", status: "Running", time: "" },
  { kind: "flow", src: "/images/workflows/wf-4-reviews.svg", title: "Review insights", status: "Succeeded", time: "3.4 s" },
] as const;

/** What the code and log tiles on the wall show. */
export const wallCode = [
  [["kw", "const "], ["id", "items"], ["op", " = "], ["fn", "$input"], ["op", "."], ["fn", "all"], ["op", "();"]],
  [["kw", "return "], ["id", "items"], ["op", "."], ["fn", "map"], ["op", "(("], ["id", "item"], ["op", ") => {"]],
  [["op", "  "], ["kw", "const "], ["op", "{ "], ["id", "seats"], ["op", ", "], ["id", "plan"], ["op", " } = "], ["id", "item"], ["op", ".json;"]],
  [["op", "  "], ["kw", "const "], ["id", "tier"], ["op", " = "], ["id", "seats"], ["op", " > "], ["num", "50"], ["op", " ? "], ["str", "'enterprise'"], ["op", " : "], ["id", "plan"], ["op", ";"]],
  [["op", "  "], ["kw", "return "], ["op", "{ "], ["id", "json"], ["op", ": { "], ["id", "tier"], ["op", ", "], ["id", "score"], ["op", ": "], ["id", "seats"], ["op", " * "], ["num", "1.4"], ["op", " } };"]],
  [["op", "});"]],
] as const;

export const wallLog = [
  { step: "Webhook", took: "12 ms" },
  { step: "Parse request (AI)", took: "1.4 s" },
  { step: "Enrich company", took: "320 ms" },
  { step: "Route by tier", took: "3 ms" },
  { step: "Notify sales", took: "210 ms" },
] as const;

/* -------------------------------------------------------------------------- */
/* Workflows (pinned switcher)                                                */
/* -------------------------------------------------------------------------- */

export const workflowsSection = {
  title: { dim: "Watch it", bright: "work." },
  hint: "Click to open this template",
  items: [
    { id: "invoices", title: "Close the month without copy-paste", meta: "Finance · 6 steps · 1 approval" },
    { id: "onboarding", title: "Onboard a new hire in nine minutes", meta: "People ops · 7 steps · 4 tools" },
    { id: "support", title: "Triage tickets before anyone opens them", meta: "Support · 6 steps · AI + rules" },
    { id: "leads", title: "Route every lead while it's still warm", meta: "Sales · 7 steps · 2 branches" },
  ],
};

/* -------------------------------------------------------------------------- */
/* Principles + proof                                                         */
/* -------------------------------------------------------------------------- */

export const principles = {
  title: { dim: "Built for the work,", bright: "not the demo." },
  subtitle: "The boring parts done right, so the interesting parts can ship.",
  items: [
    {
      icon: "timer",
      title: "Live the same afternoon",
      text: "Start from a working template, swap in your accounts and put a real flow into production before the day is out.",
    },
    {
      icon: "eye",
      title: "Every step in plain sight",
      text: "Each run keeps its inputs, outputs and timings. When something breaks you replay one step, not the whole flow.",
    },
    {
      icon: "server",
      title: "Runs where your data lives",
      text: "Use our cloud or self-host with one Docker command. Credentials and customer data stay exactly where you put them.",
    },
  ],
};

export const proofTiles = [
  { variant: "rose", icon: "/icons/proof-github.svg", lead: "Top 100 on GitHub.", rest: "48k stars and counting. Read every line." },
  { variant: "violet", icon: "/icons/proof-star.svg", lead: "4.8/5 from 1,900 reviews.", rest: "The word that comes up most: “finally.”" },
  { variant: "amber", icon: "/icons/proof-community.svg", lead: "150k+ builders.", rest: "Sharing templates and fixes every day." },
] as const;

/* -------------------------------------------------------------------------- */
/* Building blocks (horizontal rail)                                          */
/* -------------------------------------------------------------------------- */

export const blocks = {
  title: { dim: "Small blocks.", bright: "Serious work." },
  text: "Every flow is built from the same five kinds of blocks. Each one does a single job and shows you exactly what it did, so the flow you build today is still readable next year.",
  items: [
    { icon: "zap", title: "Triggers", items: ["Webhooks and forms", "Schedules and cron", "App events", "Email and files"] },
    { icon: "sparkles", title: "AI steps", items: ["Any model, hosted or local", "Agents with tools", "Answers from your docs", "Guardrails and evals"] },
    { icon: "code", title: "Code", items: ["JavaScript or Python", "npm and PyPI packages", "Custom HTTP calls", "Paste a cURL, get a step"] },
    { icon: "usercheck", title: "People", items: ["Approvals in chat or email", "Forms in the middle of a flow", "Escalations and SLAs", "A full audit trail"] },
    { icon: "database", title: "Data", items: ["Map, merge and dedupe", "Sheets, SQL and warehouses", "PDFs and files", "Retries and error paths"] },
  ],
};

/* -------------------------------------------------------------------------- */
/* AI grid                                                                    */
/* -------------------------------------------------------------------------- */

export const ai = {
  title: { dim: "AI that does the job,", bright: "and shows its work." },
  description: "Use any model. Inspect every decision. Keep a person in the loop wherever it counts.",
  agents: {
    title: "Agents that finish the job",
    text: "Give an agent tools, memory and a clear goal. It plans the steps, calls your systems and hands off to a person when it should.",
    cta: "Explore AI steps",
    pills: [
      "Refund request received",
      "Order history pulled",
      "Policy checked: within 30 days",
      "Refund approved by Dana",
      "Customer emailed",
      "Ticket closed",
    ],
  },
  hosting: {
    title: "Runs wherever you choose",
    text: "Keep data in-house with on-prem or air-gapped installs, or let us run it for you.",
    checks: ["Docker or Kubernetes in minutes", "Full source code on GitHub", "Managed cloud in the EU or US"],
    chip: "Local AI",
  },
  steer: {
    title: "Rules and people steer the AI",
    text: "Wrap every AI step in structured inputs and outputs, add approvals and guardrails, and review each run: the prompt, the answer and what happened next.",
    chat: [
      { from: "you", text: "Which invoices are still waiting on approval?" },
      { from: "agent", text: "Two: Lumen Foods for $8,420 and Kelvra for $12,900. Dana has Lumen's." },
      { from: "agent", text: "Kelvra's is over your $10k limit, so finance has to sign it too." },
      { from: "you", text: "Remind Dana and loop in finance on Kelvra." },
    ],
  },
};

/* -------------------------------------------------------------------------- */
/* Stacked feature cards                                                      */
/* -------------------------------------------------------------------------- */

export const stackLabel = "Build and debug";

export const stack = [
  {
    id: "code",
    variant: "fire",
    title: "Code when you want it, clicks when you don't",
    lead: "Most tools make you pick between a visual builder and code. Aptwork gives you both, in the same flow.",
    list: "code",
    items: [
      { strong: "Write JavaScript or Python", rest: " in any step. Sketch it, then ship it." },
      { strong: "See inputs and outputs", rest: " beside every step's settings, without an extra click." },
      { strong: "Test AI steps on real data", rest: " and tune them before a customer notices." },
    ],
    media: "code",
  },
  {
    id: "debug",
    variant: "dark",
    title: "Ship fast. Break nothing.",
    lead: "Tight feedback loops that keep you moving.",
    list: "grid",
    items: [
      { strong: "Re-run one step,", rest: " not the whole flow" },
      { strong: "Replay or mock data", rest: " instead of waiting on APIs" },
      { strong: "Read clear execution logs", rest: " and skip the guesswork" },
      { strong: "Evaluate AI steps", rest: " before they reach production" },
    ],
    cta: "See the platform",
    media: "rerun",
  },
] as const;

/* -------------------------------------------------------------------------- */
/* Integrations                                                               */
/* -------------------------------------------------------------------------- */

export const integrations = {
  title: { dim: "Plugs into the tools", bright: "you already pay for." },
  description: "Ready-made blocks for 600+ apps. An HTTP block for everything else.",
  cta: "Browse integrations",
  tiles: Array.from({ length: 40 }, (_, i) => `/icons/tiles/tile-${String(i + 1).padStart(2, "0")}.svg`),
};

/* -------------------------------------------------------------------------- */
/* Results (hover list with a floating case-study card)                       */
/* -------------------------------------------------------------------------- */

export const results = {
  title: { dim: "Results you can", bright: "put on a slide." },
  cta: "Read the story",
  items: [
    {
      title: "1,200 hours of manual work, gone",
      meta: "Lumen Foods · Operations · 2026",
      logo: "/logos/case-lumen.svg",
      company: "Lumen Foods",
      headline: { before: "How Lumen Foods built an", highlight: "AI-first operations team", after: "in one quarter" },
      quote: "Chat assistants are great. Aptwork is what lets us wire AI into real processes, safely and with control.",
      author: "Ava Brooks",
      role: "Chief Technology Officer",
    },
    {
      title: "€2.1M saved on threat response",
      meta: "Orbitel · Security · 2026",
      logo: "/logos/case-orbitel.svg",
      company: "Orbitel",
      headline: { before: "How Orbitel modernized threat response and", highlight: "saved €2.1 million", after: "" },
      quote: "Response automation on a low-code canvas, plus real code for the hard cases. One tool covered everything we needed.",
      author: "Marco Lindqvist",
      role: "Security Automation Lead",
    },
    {
      title: "New hires ready in 9 minutes, not 3 days",
      meta: "Northvale · People ops · 2026",
      logo: "/logos/customer-northvale.svg",
      company: "Northvale",
      headline: { before: "How Northvale made", highlight: "day one actually day one", after: "for every hire" },
      quote: "Accounts, laptops and intros are sorted before the welcome coffee. IT stopped dreading Mondays.",
      author: "Priya Shah",
      role: "Head of IT",
    },
    {
      title: "Month-end close, six days faster",
      meta: "Quantra · Finance · 2026",
      logo: "/logos/customer-quantra.svg",
      company: "Quantra",
      headline: { before: "How Quantra's finance team", highlight: "closes the books in four days", after: "" },
      quote: "Invoices match themselves and approvals chase themselves. We finally review numbers instead of typing them.",
      author: "Daniel Okoro",
      role: "Group Controller",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Enterprise                                                                 */
/* -------------------------------------------------------------------------- */

export const enterprise = {
  badge: "Enterprise-grade",
  title: { dim: "Secure. Scalable.", bright: "Dependable." },
  description:
    "Run on your infrastructure or ours. Promote flows to production with the review habits your team already trusts, and scale agents with the controls your security team asks for.",
  primary: "Aptwork for enterprise",
  secondary: "Talk to sales",
  features: [
    { title: "Security & access", text: "SSO with SAML and LDAP, encrypted credentials, role-based access and a fully on-prem option." },
    { title: "Observability", text: "Audit logs, log streaming to your SIEM, run history and alerts that reach the right person." },
    { title: "Developer experience", text: "Git-based versioning, isolated environments, workflow diffs and multi-user editing." },
    { title: "AI governance", text: "Human approvals, guardrails and evaluations on every AI step." },
  ],
  quote: "Our goal is that anyone in the company can use Aptwork to pull and shape the data they need.",
  quoteBy: "Head of Data, Lumen Foods",
};

/* -------------------------------------------------------------------------- */
/* Testimonials                                                               */
/* -------------------------------------------------------------------------- */

export const testimonials = {
  title: { dim: "Don't take our word for it.", bright: "Take theirs." },
  items: [
    {
      name: "Nora Lind",
      role: "Platform Lead, Northvale",
      initials: "NL",
      hue: ["#ff8a3d", "#e8344e"],
      lead: "Finally, automation that scales with us.",
      rest: " We replaced three brittle scripts in a week and haven't looked back. The flows are readable enough that the next person can actually own them.",
    },
    {
      name: "Theo Marsh",
      role: "Engineering Manager, Quantra",
      initials: "TM",
      hue: ["#7c5cff", "#3b2bd1"],
      lead: "The canvas makes AI debuggable.",
      rest: " I can see exactly which step an agent took and why. That alone sold my team, and the replay button kept them.",
    },
    {
      name: "Ines Calder",
      role: "Security Engineer, Orbitel",
      initials: "IC",
      hue: ["#2ec5ff", "#1576d1"],
      lead: "Self-hosting took one afternoon.",
      rest: " Docker, a database and we were live. Our security team read the code and actually smiled.",
    },
    {
      name: "Mila Novak",
      role: "Support Operations, Lumio",
      initials: "MN",
      hue: ["#ff5fa2", "#b0246b"],
      lead: "Our support queue runs itself now.",
      rest: " Tickets are triaged, enriched and routed before anyone opens the inbox. First-response time dropped by half.",
    },
    {
      name: "Ravi Kapoor",
      role: "Staff Engineer, Kelvra",
      initials: "RK",
      hue: ["#ffb347", "#e0661b"],
      lead: "Code when I want it, blocks when I don't.",
      rest: " It's the first tool that doesn't make me choose, so ops and engineering finally build in the same place.",
    },
    {
      name: "Sara Okafor",
      role: "Founder, Brightpath",
      initials: "SO",
      hue: ["#3ddc97", "#138a5c"],
      lead: "A workhorse for automation.",
      rest: " Self-hosting plus a visual builder is a small team's dream. If you're not automating yet, start here.",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Pricing                                                                    */
/* -------------------------------------------------------------------------- */

export const pricing = {
  title: { dim: "Priced per run,", bright: "not per step." },
  subtitle: "Every plan includes unlimited steps, users and integrations. You pay for the runs you actually use.",
  periods: [
    { id: "monthly", label: "Monthly" },
    { id: "yearly", label: "Yearly", note: "Save 17%" },
  ],
  plans: [
    {
      id: "starter",
      name: "Starter",
      blurb: "For your first real work on autopilot",
      monthly: 24,
      yearly: 20,
      features: ["2,500 workflow runs a month", "5 active workflows", "Unlimited steps and users", "Community support"],
      cta: "Start free trial",
    },
    {
      id: "pro",
      name: "Pro",
      blurb: "For teams moving real work every day",
      monthly: 60,
      yearly: 50,
      badge: "Most popular",
      features: ["10,000 workflow runs a month", "Unlimited active workflows", "Shared credentials and projects", "7 days of run history", "Email support"],
      cta: "Start free trial",
    },
    {
      id: "business",
      name: "Business",
      blurb: "For companies that run on it",
      monthly: 800,
      yearly: 667,
      features: ["40,000 workflow runs a month", "SSO with SAML and LDAP", "Environments and Git versioning", "30 days of run history", "Priority support"],
      cta: "Talk to sales",
    },
  ],
  perMonth: "/ month",
  billedYearly: "billed yearly",
  enterprise: {
    name: "Enterprise",
    text: "Custom run volumes, self-hosted or dedicated cloud, SLAs, audit logs and a named engineer.",
    cta: "Talk to sales",
  },
  footnote: "Self-hosting? The Community edition is free forever.",
};

/* -------------------------------------------------------------------------- */
/* FAQ                                                                        */
/* -------------------------------------------------------------------------- */

export const faq = {
  title: { dim: "Questions,", bright: "answered." },
  items: [
    {
      question: "How long does it take to get a first workflow live?",
      answer:
        "Most teams ship their first flow the same day. Start from a template, connect your accounts, run it on real data and switch it on. There is nothing to install if you use the cloud.",
    },
    {
      question: "Do I need to know how to code?",
      answer:
        "No. Every block works through forms and drag and drop. When a step needs custom logic you can drop in JavaScript or Python, and the people who prefer clicks never have to see it.",
    },
    {
      question: "Can we run Aptwork on our own servers?",
      answer:
        "Yes. Self-host with one Docker command or deploy to Kubernetes, including air-gapped networks. The cloud and self-hosted editions run exactly the same flows.",
    },
    {
      question: "What counts as a run?",
      answer:
        "One run is one full execution of a workflow, however many steps it has. A 3-step flow and a 30-step flow cost the same, so you never squeeze logic to save money.",
    },
    {
      question: "Which AI models can we use?",
      answer:
        "Any major hosted model, or your own through a standard API endpoint or a local runtime. You can switch models per step without rebuilding the flow.",
    },
    {
      question: "Is our data used to train AI models?",
      answer:
        "No. Your workflows, credentials and run data are never used for training, and on self-hosted installs they never leave your network.",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */
/* -------------------------------------------------------------------------- */

export const footerCta = {
  title: { dim: "Start small today.", bright: "Run everything tomorrow." },
  text: "Join 150,000 builders putting real work on autopilot.",
  primary: "Start for free",
  secondary: "Talk to sales",
};

export const footer = {
  pitch: "Got a process that eats your week?",
  pitchCta: "Talk to us",
  reachOut: "Reach out",
  tagline: "Automation without the babysitting",
  socials: [
    { label: "X", href: "#", icon: "/icons/social/x.svg" },
    { label: "GitHub", href: "#", icon: "/icons/social/github.svg" },
    { label: "Discord", href: "#", icon: "/icons/social/discord.svg" },
    { label: "YouTube", href: "#", icon: "/icons/social/youtube.svg" },
    { label: "RSS", href: "#", icon: "/icons/social/rss.svg" },
  ],
  links: [
    { label: "Careers", href: "#", hint: "Hiring" },
    { label: "Contact", href: "#" },
    { label: "Press", href: "#" },
    { label: "Legal", href: "#" },
    { label: "Aptwork Summit", href: "#", hint: "Nov 2026" },
    { label: "Customer stories", href: "#results" },
    { label: "Automation report", href: "#" },
    { label: "AI benchmark", href: "#" },
    { label: "Compare tools", href: "#" },
    { label: "Events", href: "#" },
    { label: "Partners", href: "#" },
    { label: "Affiliate program", href: "#" },
    { label: "Find an expert", href: "#" },
    { label: "Join user research", href: "#" },
    { label: "Brand guidelines", href: "#" },
  ],
  bottomLinks: [
    { label: "Imprint", href: "#" },
    { label: "Security", href: "#" },
    { label: "Privacy", href: "#" },
    { label: "Report a vulnerability", href: "#" },
  ],
  rights: "All rights reserved.",
};

/* -------------------------------------------------------------------------- */
/* Contact modal                                                              */
/* -------------------------------------------------------------------------- */

export const contact = {
  title: "Talk to sales",
  subtitle: "Tell us what eats your week. We'll reply within one business day.",
  submit: "Send request",
  sending: "Sending…",
  success: "Demo only. No message was sent.",
  error: "Something went wrong. Please try again.",
  close: "Close",
  fields: [
    { type: "text", name: "name", label: "Your name*", required: true, autoComplete: "name" },
    { type: "email", name: "email", label: "Work email*", required: true, autoComplete: "email" },
    { type: "text", name: "company", label: "Company*", required: true, autoComplete: "organization" },
    { type: "text", name: "process", label: "What should run itself?*", required: true, requiredMessage: "Tell us what you would like to automate." },
    { type: "phone", name: "phone", label: "Phone number*", required: true },
  ],
  defaultCountry: "US",
} as const;
