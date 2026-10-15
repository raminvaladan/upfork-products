/** The twelve reports: URL slug, icon and the hub group they sit in. */
import { Armchair, ChefHat, Clock3, CreditCard, HeartHandshake, Landmark, Package, ReceiptText, Split, TicketPercent, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";

export const REPORT_SLUGS = ["sales-summary", "sales-by-time", "items", "channels", "payments", "discounts", "taxes", "staff", "kitchen", "tables", "customers", "inventory"] as const;
export type ReportSlug = (typeof REPORT_SLUGS)[number];

export const reportIcon: Record<ReportSlug, LucideIcon> = {
  "sales-summary": ReceiptText,
  "sales-by-time": Clock3,
  items: UtensilsCrossed,
  channels: Split,
  payments: CreditCard,
  discounts: TicketPercent,
  taxes: Landmark,
  staff: Users,
  kitchen: ChefHat,
  tables: Armchair,
  customers: HeartHandshake,
  inventory: Package,
};

export const REPORT_GROUPS: { key: "sales" | "operations" | "guests"; slugs: ReportSlug[] }[] = [
  { key: "sales", slugs: ["sales-summary", "sales-by-time", "items", "channels", "payments", "discounts", "taxes"] },
  { key: "operations", slugs: ["staff", "kitchen", "tables"] },
  { key: "guests", slugs: ["customers", "inventory"] },
];

/** Reports where the channel filter means something (the rest are about payments, guests or stock). */
export const CHANNEL_FILTER: ReportSlug[] = ["sales-summary", "sales-by-time", "items", "discounts", "taxes", "staff", "kitchen", "customers"];

export const isReportSlug = (s: string): s is ReportSlug => (REPORT_SLUGS as readonly string[]).includes(s);

/** i18n key segment for a slug ("sales-summary" → "salesSummary"). */
export const reportKey = (slug: ReportSlug) => slug.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()) as
  | "salesSummary"
  | "salesByTime"
  | "items"
  | "channels"
  | "payments"
  | "discounts"
  | "taxes"
  | "staff"
  | "kitchen"
  | "tables"
  | "customers"
  | "inventory";
