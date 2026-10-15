"use client";

import { AlertTriangle, BellRing, CalendarCheck, ChefHat, Clock3, HandPlatter, PackageX, QrCode, Receipt, ShieldAlert, Star, UserX, Users, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError, mutate } from "@/mock/api";
import type { AppNotification, NotificationKind } from "@/mock/types";
import { voidLine } from "@/store/actions/orders";
import { nowIso } from "@/store/actions/util";

export const kindIcon: Record<NotificationKind, { icon: LucideIcon; tone: "danger" | "warning" | "info" | "plum" | "success" | "neutral" }> = {
  order_late: { icon: Clock3, tone: "danger" },
  bill_requested: { icon: Receipt, tone: "plum" },
  call_waiter: { icon: HandPlatter, tone: "plum" },
  item_86: { icon: PackageX, tone: "danger" },
  low_stock: { icon: AlertTriangle, tone: "warning" },
  out_of_stock: { icon: PackageX, tone: "danger" },
  reservation_request: { icon: CalendarCheck, tone: "info" },
  reservation_arrived: { icon: Users, tone: "info" },
  waitlist_ready: { icon: Users, tone: "success" },
  void_request: { icon: ShieldAlert, tone: "warning" },
  qr_order: { icon: QrCode, tone: "info" },
  review: { icon: Star, tone: "warning" },
  staff_late: { icon: UserX, tone: "neutral" },
  shift: { icon: ChefHat, tone: "neutral" },
  system: { icon: BellRing, tone: "neutral" },
};

export const toneClass = {
  danger: "bg-chip-danger text-chip-danger-foreground",
  warning: "bg-chip-warning text-chip-warning-foreground",
  info: "bg-chip-info text-chip-info-foreground",
  plum: "bg-chip-plum text-chip-plum-foreground",
  success: "bg-chip-success text-chip-success-foreground",
  neutral: "bg-chip-neutral text-chip-neutral-foreground",
} as const;

type Router = { push: (href: string) => void };

/** Runs a notification's action (accept a QR order, approve a void, create a PO…) and marks it done. */
export async function runNotificationAction(n: AppNotification, actionId: string, router: Router, labels: { done: string; failed: string }) {
  try {
    switch (`${n.kind}:${actionId}`) {
      case "qr_order:accept":
        if (n.refId) await api.orders.accept(n.refId);
        break;
      case "qr_order:decline":
        if (n.refId) await api.orders.cancel(n.refId, "Declined by staff");
        break;
      case "void_request:approve":
        if (n.refId)
          await mutate("orders.void", (d) => {
            const o = d.orders[n.refId!];
            const line = o?.lines.find((l) => !l.voided && l.note?.startsWith("Void requested"));
            if (o && line) voidLine(d, o.id, line.id, "Wrong order", "st-omar", "st-sara");
          });
        break;
      case "reservation_request:accept":
      case "reservation_request:decline":
        if (n.refId)
          await mutate("reservations.respond", (d) => {
            const r = d.reservations[n.refId!];
            if (!r) return;
            r.status = actionId === "accept" ? "confirmed" : "cancelled";
            r.log.push({ at: nowIso(d), text: actionId === "accept" ? { en: "Confirmed", fa: "تأیید شد" } : { en: "Declined", fa: "رد شد" }, by: "st-sara" });
          });
        break;
      case "low_stock:create_po":
        router.push(`/inventory/purchase-orders?new=1&ingredient=${n.refId ?? ""}`);
        break;
      case "waitlist_ready:seat":
        router.push(`/reservations?view=waitlist&seat=${n.refId ?? ""}`);
        break;
      default:
        if (n.link) router.push(n.link);
    }
    await api.notifications.resolve(n.id, actionId);
    toast.success(labels.done);
  } catch (e) {
    if (e instanceof ApiError) toast.error(labels.failed);
    else throw e;
  }
}
