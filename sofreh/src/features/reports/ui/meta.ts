/** Icons and chart colours for channels and payment methods, shared by the dashboard and the reports. */
import { Banknote, Bike, CreditCard, Gift, Landmark, QrCode, ScanLine, ShoppingBag, Sparkles, Utensils, Wallet, type LucideIcon } from "lucide-react";
import type { Channel, OrderSource, PaymentMethod } from "@/mock/types";

export const channelMeta: Record<Channel, { icon: LucideIcon; color: string }> = {
  dine_in: { icon: Utensils, color: "var(--chart-1)" },
  takeaway: { icon: ShoppingBag, color: "var(--chart-2)" },
  delivery: { icon: Bike, color: "var(--chart-5)" },
  qr: { icon: QrCode, color: "var(--chart-6)" },
};

export const sourceMeta: Record<OrderSource, { color: string }> = {
  pos: { color: "var(--chart-1)" },
  qr: { color: "var(--chart-6)" },
  phone: { color: "var(--chart-3)" },
  platform: { color: "var(--chart-5)" },
};

export const methodMeta: Record<PaymentMethod, { icon: LucideIcon; color: string }> = {
  card: { icon: CreditCard, color: "var(--chart-2)" },
  cash: { icon: Banknote, color: "var(--chart-3)" },
  wallet: { icon: Wallet, color: "var(--chart-6)" },
  qr: { icon: ScanLine, color: "var(--chart-5)" },
  gift_card: { icon: Gift, color: "var(--chart-4)" },
  points: { icon: Sparkles, color: "var(--chart-1)" },
  bank_transfer: { icon: Landmark, color: "var(--muted-foreground)" },
};

/** A palette for ranked series (categories, zones, stations…). */
export const seriesColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)", "var(--muted-foreground)", "var(--primary-ink)"];
