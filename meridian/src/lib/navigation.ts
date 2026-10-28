import {
  ArrowLeftRight,
  BellRing,
  Bitcoin,
  Building2,
  ChartColumn,
  CreditCard,
  FilePlus2,
  FileText,
  HandCoins,
  Landmark,
  Layers,
  LayoutDashboard,
  LineChart,
  PieChart,
  PiggyBank,
  Receipt,
  Repeat,
  ScrollText,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react"

/**
 * The app's map (§10.1, §12): sidebar groups, the routes they lead to, breadcrumbs, page titles and the `G` then
 * letter jumps. The sidebar, header, command palette and placeholder pages all read it, so a page is renamed or
 * moved in one place.
 */

export type NavBadgeKey = "pendingTransactions" | "budgetsOver" | "cardsDue" | "overdueLoans" | "remindersToday"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  /** The page's h1 and the breadcrumb's last part, when it differs from the nav label. */
  pageTitle?: string
  /** One line under the h1 (the brief's page description). */
  description: string
  /** Second key of the `G` then key jump (§10.1). */
  jump?: string
  badge?: NavBadgeKey
  /** Other routes that light this item up (detail pages under it). */
  matches?: RegExp
}

export type NavGroup = {
  id: string
  label: string
  /** Collapsible groups remember open/closed in localStorage (§10.1). */
  collapsible?: boolean
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        title: "Finance",
        pageTitle: "Finance overview",
        href: "/dashboard/finance",
        icon: LayoutDashboard,
        description: "Company-wide performance for the selected period.",
        jump: "f",
      },
      {
        title: "Cash Flow",
        pageTitle: "Cash flow",
        href: "/dashboard/cash-flow",
        icon: ArrowLeftRight,
        description: "Inflows and outflows across all accounts.",
        jump: "c",
      },
      {
        title: "Net Worth",
        pageTitle: "Net worth",
        href: "/dashboard/net-worth",
        icon: Landmark,
        description: "Assets minus liabilities across every entity.",
        jump: "n",
      },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    items: [
      {
        title: "Transactions",
        href: "/transactions",
        icon: Receipt,
        description: "Every movement across your accounts.",
        jump: "t",
        badge: "pendingTransactions",
      },
    ],
  },
  {
    id: "money",
    label: "Money management",
    items: [
      {
        title: "Monthly Analytics",
        pageTitle: "Monthly analytics",
        href: "/money-management/monthly-analytics",
        icon: ChartColumn,
        description: "Spending, income and subscriptions for the month.",
      },
      {
        title: "Budget",
        href: "/money-management/budget",
        icon: PiggyBank,
        description: "Track spending against monthly limits.",
        jump: "b",
        badge: "budgetsOver",
      },
    ],
  },
  {
    id: "accounts",
    label: "Accounts & cards",
    items: [
      {
        title: "Accounts",
        href: "/accounts",
        icon: Building2,
        description: "Bank accounts and digital wallets.",
        jump: "a",
      },
      {
        title: "Cards",
        href: "/cards",
        icon: CreditCard,
        description: "Credit and debit cards across all accounts.",
        badge: "cardsDue",
      },
    ],
  },
  {
    id: "investments",
    label: "Investments",
    collapsible: true,
    items: [
      {
        title: "Equities",
        href: "/investments/equities",
        icon: LineChart,
        description: "Stocks and ETFs, priced live.",
        jump: "e",
      },
      {
        title: "F&O",
        pageTitle: "Futures & options",
        href: "/investments/fno",
        icon: Layers,
        description: "Open derivative positions, margins and expiries.",
      },
      {
        title: "Crypto",
        href: "/investments/crypto",
        icon: Bitcoin,
        description: "Digital assets, priced live around the clock.",
      },
      {
        title: "Mutual Funds",
        pageTitle: "Mutual funds",
        href: "/investments/mutual-funds",
        icon: PieChart,
        description: "Fund holdings, SIPs and returns.",
      },
      {
        title: "Bonds & T-Bills",
        href: "/investments/bonds-and-treasury-bills",
        icon: ScrollText,
        description: "Fixed-income holdings and upcoming cash flows.",
      },
    ],
  },
  {
    id: "obligations",
    label: "Obligations",
    items: [
      {
        title: "Insurance Premiums",
        pageTitle: "Insurance premiums",
        href: "/insurance-premiums",
        icon: ShieldCheck,
        description: "Policies, coverage and upcoming payments.",
      },
      {
        title: "Loans & EMIs",
        href: "/emis",
        icon: HandCoins,
        description: "Loans, payoff progress and upcoming instalments.",
        badge: "overdueLoans",
      },
    ],
  },
  {
    id: "invoicing",
    label: "Invoicing",
    collapsible: true,
    items: [
      {
        title: "Invoices",
        href: "/invoices/list",
        icon: FileText,
        description: "Billing, collections and receivables.",
        jump: "i",
        // View Invoice is a detail route, reached from rows, the palette and breadcrumbs (§10.1)
        matches: /^\/invoices\/view\//,
      },
      {
        title: "Create Invoice",
        pageTitle: "New invoice",
        href: "/invoices/create",
        icon: FilePlus2,
        description: "Draft an invoice and send it to a client.",
      },
      {
        title: "Recurring",
        pageTitle: "Recurring invoices",
        href: "/invoices/recurring",
        icon: Repeat,
        description: "Automated billing schedules.",
      },
      {
        title: "Reminders",
        pageTitle: "Invoice reminders",
        href: "/invoices/reminders",
        icon: BellRing,
        description: "Automatic and manual payment reminders.",
        badge: "remindersToday",
      },
    ],
  },
]

/** Settings lives in the sidebar footer and the avatar menu, not in a group. */
export const settingsItem: NavItem = {
  title: "Settings",
  href: "/settings",
  icon: Settings,
  description: "Manage your workspace, profile and security.",
  matches: /^\/settings(\/|$)/,
}

export const settingsTabs = [
  { slug: "general", title: "General" },
  { slug: "profile", title: "Profile" },
  { slug: "security", title: "Security" },
  { slug: "notifications", title: "Notifications" },
  { slug: "connected-accounts", title: "Connected accounts" },
  { slug: "privacy", title: "Privacy & data" },
  { slug: "appearance", title: "Appearance" },
] as const

export type SettingsTab = (typeof settingsTabs)[number]["slug"]

export const navItems: NavItem[] = navGroups.flatMap((group) => group.items)

export function pageTitleOf(item: NavItem) {
  return item.pageTitle ?? item.title
}

export function itemByHref(href: string): NavItem {
  const item = [...navItems, settingsItem].find((candidate) => candidate.href === href)
  if (!item) throw new Error(`No navigation item for ${href}`)
  return item
}

/** True when `pathname` is this item's page or one of its detail pages. */
export function isItemActive(item: NavItem, pathname: string) {
  return pathname === item.href || (item.matches?.test(pathname) ?? false)
}

export type Crumb = { label: string; href?: string }

/**
 * Breadcrumb for a path (§10.2: Group / Page; detail pages add their record). The last crumb is the current page and
 * carries no link.
 */
export function breadcrumbFor(pathname: string): Crumb[] {
  const invoice = pathname.match(/^\/invoices\/view\/([^/]+)/)
  if (invoice) {
    return [
      { label: "Invoicing" },
      { label: "Invoices", href: "/invoices/list" },
      { label: `#${decodeURIComponent(invoice[1])}` },
    ]
  }
  if (settingsItem.matches?.test(pathname)) {
    const slug = pathname.split("/")[2] ?? "general"
    const tab = settingsTabs.find((candidate) => candidate.slug === slug)
    return [{ label: "Workspace" }, { label: "Settings", href: "/settings" }, { label: tab?.title ?? "General" }]
  }
  for (const group of navGroups) {
    const item = group.items.find((candidate) => isItemActive(candidate, pathname))
    if (item) return [{ label: group.label }, { label: pageTitleOf(item) }]
  }
  return [{ label: "Overview" }]
}

/** `G` then key jumps, in the order the shortcuts dialog lists them. */
export const jumpTargets = navItems.filter((item): item is NavItem & { jump: string } => Boolean(item.jump))
