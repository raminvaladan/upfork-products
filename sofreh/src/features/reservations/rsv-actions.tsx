"use client";

import { Armchair, Ban, BellRing, Check, Eye, MoreHorizontal, Pencil, RotateCcw, UserCheck, UserX } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { confirmDialog } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useFloorUi } from "@/features/floor/floor-ui";
import { useFormat } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { ConflictError } from "@/lib/reservations";
import { api } from "@/mock/api";
import type { Reservation } from "@/mock/types";
import { getDb } from "@/store/db";
import { useRsvName } from "./rsv-bits";

/** Every status step of a booking, with its toast. Errors (a clash, an injected failure) become a toast too. */
export function useRsvActions() {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const name = useRsvName();
  const router = useRouter();
  const codes = (ids: string[]) => ids.map((id) => getDb().tables[id]?.code ?? id).join(" + ");

  const run = async (p: Promise<unknown>, ok: string) => {
    try {
      await p;
      toast.success(ok);
      return true;
    } catch (e) {
      toast.error(e instanceof ConflictError ? t("toast.conflict") : t("toast.failed"));
      return false;
    }
  };

  /** Sends the host to the floor plan with tables that fit this party pulsing. */
  const pickOnFloor = (r: Reservation) => {
    useFloorUi.getState().set({ pick: { kind: "seat", party: r.partySize, rsvId: r.id, name: name(r) } });
    router.push("/floor");
  };

  return {
    confirm: (r: Reservation) => run(api.reservations.setStatus(r.id, "confirmed"), t("toast.confirmed", { code: r.code })),
    arrive: (r: Reservation) => run(api.reservations.setStatus(r.id, "arrived"), t("toast.arrived", { name: name(r) })),
    reopen: (r: Reservation) => run(api.reservations.setStatus(r.id, "confirmed"), t("toast.confirmed", { code: r.code })),
    remind: (r: Reservation) => run(api.reservations.remind(r.id, r.confirmation ?? "sms"), t("toast.reminded", { name: name(r) })),
    seat: (r: Reservation) => {
      const db = getDb();
      const free = r.tableIds.length > 0 && r.tableIds.every((id) => db.tables[id] && !db.tables[id].mergedInto && (db.tables[id].status === "available" || db.tables[id].status === "reserved"));
      if (!free) return pickOnFloor(r);
      void run(api.reservations.seat(r.id), t("toast.seated", { name: name(r), tables: codes(r.tableIds) }));
    },
    pickOnFloor,
    noShow: async (r: Reservation) => {
      if (!(await confirmDialog({ title: t("actions.noShowTitle", { code: r.code }), description: t("actions.noShowBody", { name: name(r) }), destructive: true, confirmLabel: t("actions.noShow") }))) return;
      void run(api.reservations.setStatus(r.id, "no_show"), t("toast.noShow", { code: r.code }));
    },
    cancel: async (r: Reservation) => {
      if (!(await confirmDialog({ title: t("actions.cancelTitle", { code: r.code }), description: t("actions.cancelBody"), destructive: true, confirmLabel: t("actions.cancel") }))) return;
      void run(api.reservations.setStatus(r.id, "cancelled"), t("toast.cancelled", { code: r.code }));
    },
    time: (r: Reservation) => fmt.time(r.startAt),
  };
}

/** What can happen next to a booking, by status. */
export function nextSteps(r: Reservation): ("confirm" | "arrive" | "seat" | "noShow" | "cancel" | "remind" | "reopen")[] {
  switch (r.status) {
    case "pending":
      return ["confirm", "seat", "remind", "cancel"];
    case "confirmed":
      return ["arrive", "seat", "remind", "noShow", "cancel"];
    case "arrived":
      return ["seat", "noShow", "cancel"];
    case "no_show":
    case "cancelled":
      return ["reopen"];
    default:
      return [];
  }
}

export function RsvActionsMenu({ r, onView, onEdit, align = "end" }: { r: Reservation; onView?: () => void; onEdit?: () => void; align?: "start" | "end" }) {
  const t = useTranslations("reservations.actions");
  const a = useRsvActions();
  const { can } = useCan();
  const editable = can("reservations", "edit");
  const steps = editable ? nextSteps(r) : [];
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const item = { confirm: Check, arrive: UserCheck, seat: Armchair, remind: BellRing, reopen: RotateCcw } as const;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={stop}>
        <Button size="icon-sm" variant="ghost" aria-label={t("label")}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-52" onClick={stop}>
        {onView ? (
          <DropdownMenuItem onSelect={onView}>
            <Eye />
            {t("view")}
          </DropdownMenuItem>
        ) : null}
        {onEdit && editable && r.status !== "completed" ? (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil />
            {t("edit")}
          </DropdownMenuItem>
        ) : null}
        {steps.some((s) => s in item) ? <DropdownMenuSeparator /> : null}
        {steps
          .filter((s): s is keyof typeof item => s in item)
          .map((s) => {
            const Icon = item[s];
            return (
              <DropdownMenuItem key={s} onSelect={() => void a[s](r)}>
                <Icon />
                {t(s)}
              </DropdownMenuItem>
            );
          })}
        {steps.includes("seat") ? (
          <DropdownMenuItem onSelect={() => a.pickOnFloor(r)}>
            <Armchair className="opacity-60" />
            {t("seatElsewhere")}
          </DropdownMenuItem>
        ) : null}
        {steps.includes("noShow") || steps.includes("cancel") ? <DropdownMenuSeparator /> : null}
        {steps.includes("noShow") ? (
          <DropdownMenuItem variant="destructive" onSelect={() => void a.noShow(r)}>
            <UserX />
            {t("noShow")}
          </DropdownMenuItem>
        ) : null}
        {steps.includes("cancel") ? (
          <DropdownMenuItem variant="destructive" onSelect={() => void a.cancel(r)}>
            <Ban />
            {t("cancel")}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
