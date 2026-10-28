import {
  ArrowLeftRight,
  BadgeDollarSign,
  Briefcase,
  Building,
  Car,
  Clapperboard,
  Coins,
  CreditCard,
  HandCoins,
  Handshake,
  Landmark,
  LineChart,
  Megaphone,
  Package,
  Percent,
  PiggyBank,
  Presentation,
  ReceiptText,
  Scale,
  Server,
  Shapes,
  ShieldCheck,
  ShoppingBag,
  Undo2,
  Users,
  UtensilsCrossed,
  Wrench,
  Zap,
  AppWindow,
  type LucideIcon,
} from "lucide-react"

import type {
  BudgetCategoryId,
  CategoryId,
  CategoryKind,
  RevenueStream,
  TransactionGroup,
} from "@/types/finance"

/**
 * Transaction categories (§13 `categories`). Category icons sit in neutral chips (§7.5): colour never identifies a
 * category outside charts. Team-spend categories are the budgeted ones (§12.5–§12.6).
 */

export type Category = {
  id: CategoryId
  name: string
  group: TransactionGroup
  kind: CategoryKind
  icon: LucideIcon
  stream?: RevenueStream
  budget?: boolean
}

export const categories: Category[] = [
  { id: "enterprise-subscriptions", name: "Enterprise subscriptions", group: "income", kind: "Sales", icon: BadgeDollarSign, stream: "products" },
  { id: "implementation-fees", name: "Implementation fees", group: "income", kind: "Sales", icon: Wrench, stream: "products" },
  { id: "advisory-services", name: "Advisory services", group: "income", kind: "Services", icon: Briefcase, stream: "services" },
  { id: "consulting-projects", name: "Consulting projects", group: "income", kind: "Services", icon: Presentation, stream: "services" },
  { id: "treasury-interest", name: "Treasury interest", group: "income", kind: "Interest & other", icon: Landmark, stream: "interest" },
  { id: "partner-referrals", name: "Partner referrals", group: "income", kind: "Interest & other", icon: Handshake, stream: "interest" },
  { id: "dividends", name: "Dividends", group: "income", kind: "Interest & other", icon: Coins, stream: "interest" },
  { id: "refunds", name: "Refunds", group: "income", kind: "Interest & other", icon: Undo2, stream: "interest" },

  { id: "payroll", name: "Payroll", group: "expense", kind: "Fixed cost", icon: Users },
  { id: "office-rent", name: "Office rent", group: "expense", kind: "Fixed cost", icon: Building },
  { id: "utilities", name: "Utilities", group: "expense", kind: "Fixed cost", icon: Zap },
  { id: "software", name: "Software subscriptions", group: "expense", kind: "Fixed cost", icon: AppWindow },
  { id: "insurance", name: "Insurance", group: "expense", kind: "Fixed cost", icon: ShieldCheck },
  { id: "loan-repayments", name: "Loan repayments", group: "expense", kind: "Financing", icon: HandCoins },
  { id: "vendor-purchases", name: "Vendor purchases", group: "expense", kind: "Variable cost", icon: Package },
  { id: "professional-services", name: "Professional services", group: "expense", kind: "Variable cost", icon: Scale },
  { id: "cloud-hosting", name: "Cloud & hosting", group: "expense", kind: "Variable cost", icon: Server },
  { id: "marketing", name: "Marketing", group: "expense", kind: "Variable cost", icon: Megaphone },
  { id: "taxes-fees", name: "Taxes & fees", group: "expense", kind: "Fixed cost", icon: Percent },

  { id: "food", name: "Food", group: "expense", kind: "Team spend", icon: UtensilsCrossed, budget: true },
  { id: "bills", name: "Bills", group: "expense", kind: "Team spend", icon: ReceiptText, budget: true },
  { id: "shopping", name: "Shopping", group: "expense", kind: "Team spend", icon: ShoppingBag, budget: true },
  { id: "transport", name: "Transport", group: "expense", kind: "Team spend", icon: Car, budget: true },
  { id: "entertainment", name: "Entertainment", group: "expense", kind: "Team spend", icon: Clapperboard, budget: true },
  { id: "miscellaneous", name: "Miscellaneous", group: "expense", kind: "Team spend", icon: Shapes, budget: true },

  { id: "internal-transfer", name: "Transfer", group: "transfer", kind: "Transfer", icon: ArrowLeftRight },
  { id: "card-payment", name: "Card payment", group: "transfer", kind: "Transfer", icon: CreditCard },
  { id: "savings-goal", name: "Savings goal", group: "transfer", kind: "Transfer", icon: PiggyBank },
  { id: "investment", name: "Investment", group: "transfer", kind: "Transfer", icon: LineChart },
]

const byId = new Map(categories.map((category) => [category.id, category]))

export function categoryById(id: CategoryId): Category {
  const category = byId.get(id)
  if (!category) throw new Error(`Unknown category ${id}`)
  return category
}

/** The budgeted categories in the order §12.6 lists them. */
export const budgetCategoryIds: BudgetCategoryId[] = ["food", "shopping", "bills", "entertainment", "transport", "miscellaneous"]

export const revenueStreams: { id: RevenueStream; name: string }[] = [
  { id: "products", name: "Products" },
  { id: "services", name: "Services" },
  { id: "interest", name: "Interest & other" },
]
