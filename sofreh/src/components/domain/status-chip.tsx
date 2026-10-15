"use client";

import {
  Ban,
  Bike,
  CalendarCheck,
  CheckCircle2,
  ChefHat,
  CircleDashed,
  CircleDot,
  Clock3,
  Flame,
  Hourglass,
  PauseCircle,
  PackageCheck,
  PackageX,
  ReceiptText,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Undo2,
  UserCheck,
  UserX,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { ChipTone } from "@/config/theme-presets";
import { cn } from "@/lib/utils";
import type { InvoiceStatus, OrderStatus, PaymentStatus, ReservationStatus, TableStatus } from "@/mock/types";

export const toneClasses: Record<ChipTone, string> = {
  success: "bg-chip-success text-chip-success-foreground",
  warning: "bg-chip-warning text-chip-warning-foreground",
  danger: "bg-chip-danger text-chip-danger-foreground",
  info: "bg-chip-info text-chip-info-foreground",
  plum: "bg-chip-plum text-chip-plum-foreground",
  neutral: "bg-chip-neutral text-chip-neutral-foreground",
  turquoise: "bg-chip-turquoise text-chip-turquoise-foreground",
};

/** A status pill: tint background, ink text, and always an icon or a dot — colour is never the only signal. */
export function StatusChip({
  tone,
  icon: Ico,
  dot,
  children,
  size = "md",
  className,
  pulse,
}: {
  tone: ChipTone;
  icon?: LucideIcon;
  dot?: boolean;
  children: ReactNode;
  size?: "sm" | "md";
  className?: string;
  pulse?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "h-5 px-2 text-[11px]" : "h-6 px-2.5 text-xs",
        toneClasses[tone],
        className,
      )}
    >
      {Ico ? <Ico className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={2} /> : dot !== false ? <span className={cn("size-1.5 rounded-full bg-current", pulse && "animate-pulse")} /> : null}
      {children}
    </span>
  );
}

/* ───────────── Domain mappings (one place, used everywhere) ───────────── */

export const orderStatusMeta: Record<OrderStatus, { tone: ChipTone; icon: LucideIcon }> = {
  draft: { tone: "neutral", icon: CircleDashed },
  held: { tone: "neutral", icon: PauseCircle },
  new: { tone: "info", icon: Sparkles },
  accepted: { tone: "warning", icon: CircleDot },
  preparing: { tone: "warning", icon: Flame },
  ready: { tone: "success", icon: CheckCircle2 },
  served: { tone: "neutral", icon: Utensils },
  out_for_delivery: { tone: "turquoise", icon: Bike },
  completed: { tone: "neutral", icon: CheckCircle2 },
  cancelled: { tone: "danger", icon: Ban },
  refunded: { tone: "plum", icon: RotateCcw },
};

export const tableStatusMeta: Record<TableStatus, { tone: ChipTone; icon: LucideIcon }> = {
  available: { tone: "success", icon: CircleDot },
  seated: { tone: "warning", icon: UserCheck },
  ordered: { tone: "warning", icon: ChefHat },
  served: { tone: "warning", icon: Utensils },
  dessert: { tone: "warning", icon: Utensils },
  bill_requested: { tone: "plum", icon: ReceiptText },
  cleaning: { tone: "neutral", icon: Sparkles },
  reserved: { tone: "info", icon: CalendarCheck },
  out_of_service: { tone: "neutral", icon: Wrench },
};

export const reservationStatusMeta: Record<ReservationStatus, { tone: ChipTone; icon: LucideIcon }> = {
  pending: { tone: "neutral", icon: Hourglass },
  confirmed: { tone: "info", icon: CalendarCheck },
  arrived: { tone: "warning", icon: UserCheck },
  seated: { tone: "warning", icon: Utensils },
  completed: { tone: "neutral", icon: CheckCircle2 },
  no_show: { tone: "danger", icon: UserX },
  cancelled: { tone: "neutral", icon: Ban },
};

export const paymentStatusMeta: Record<PaymentStatus, { tone: ChipTone; icon: LucideIcon }> = {
  completed: { tone: "success", icon: CheckCircle2 },
  pending: { tone: "warning", icon: Clock3 },
  failed: { tone: "danger", icon: TriangleAlert },
  refunded: { tone: "plum", icon: Undo2 },
  partially_refunded: { tone: "plum", icon: Undo2 },
};

export const invoiceStatusMeta: Record<InvoiceStatus, { tone: ChipTone; icon: LucideIcon }> = {
  paid: { tone: "success", icon: CheckCircle2 },
  partial: { tone: "warning", icon: Clock3 },
  unpaid: { tone: "info", icon: Hourglass },
  overdue: { tone: "danger", icon: TriangleAlert },
  void: { tone: "neutral", icon: Ban },
  refunded: { tone: "plum", icon: Undo2 },
};

export const stockStatusMeta = {
  adequate: { tone: "success" as ChipTone, icon: PackageCheck },
  low: { tone: "warning" as ChipTone, icon: TriangleAlert },
  out: { tone: "danger" as ChipTone, icon: PackageX },
  expiring: { tone: "plum" as ChipTone, icon: Hourglass },
};

export function OrderStatusChip({ status, size }: { status: OrderStatus; size?: "sm" | "md" }) {
  const t = useTranslations("data.orderStatus");
  const m = orderStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}

export function TableStatusChip({ status, size }: { status: TableStatus; size?: "sm" | "md" }) {
  const t = useTranslations("data.tableStatus");
  const m = tableStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size} className={status === "cleaning" || status === "out_of_service" ? "hatch" : undefined}>
      {t(status)}
    </StatusChip>
  );
}

export function ReservationStatusChip({ status, size }: { status: ReservationStatus; size?: "sm" | "md" }) {
  const t = useTranslations("data.reservationStatus");
  const m = reservationStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size} className={status === "cancelled" ? "line-through decoration-1" : status === "no_show" ? "hatch" : undefined}>
      {t(status)}
    </StatusChip>
  );
}

export function PaymentStatusChip({ status, size }: { status: PaymentStatus; size?: "sm" | "md" }) {
  const t = useTranslations("data.paymentStatus");
  const m = paymentStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}

export function InvoiceStatusChip({ status, size }: { status: InvoiceStatus; size?: "sm" | "md" }) {
  const t = useTranslations("data.invoiceStatus");
  const m = invoiceStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}

export function StockStatusChip({ status, size }: { status: keyof typeof stockStatusMeta; size?: "sm" | "md" }) {
  const t = useTranslations("data.stockStatus");
  const m = stockStatusMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}
