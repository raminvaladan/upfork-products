/**
 * Reservations and the waitlist: book, edit, move on the timeline, the status steps (confirm, arrive, no-show,
 * cancel), reminders and the waitlist's join/leave. Seating lives in ./floor (seatReservation, seatWaitlist).
 * A booking that would overlap another on the same table throws a ConflictError and nothing is written.
 */
import { ConflictError, conflictsFor, startMs } from "@/lib/reservations";
import type { Localized, Reservation, ReservationStatus, WaitlistEntry } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, nowIso, type D } from "./util";

export type ReservationInput = Pick<Reservation, "guestName" | "phone" | "partySize" | "startAt" | "durationMin" | "tableIds" | "tags" | "source"> &
  Partial<Pick<Reservation, "guestNameFa" | "customerId" | "occasion" | "notes" | "internalNotes" | "deposit" | "confirmation" | "status">>;

function guard(d: D, slot: { tableIds: string[]; startAt: string; durationMin: number }, excludeId?: string) {
  if (!slot.tableIds.length) return;
  const hits = conflictsFor(d.reservations, { tableIds: slot.tableIds, start: startMs(slot), durationMin: slot.durationMin, excludeId }, d.settings.reservations.bufferMin);
  if (hits.length) throw new ConflictError(hits as Reservation[]);
}

const tableCodes = (d: D, ids: string[]) => ids.map((id) => d.tables[id]?.code ?? id).join(" + ");
const log = (d: D, r: Reservation, text: Localized) => r.log.push({ at: nowIso(d), text, by: me() });

function nextCode(d: D): number {
  let max = 0;
  for (const r of Object.values(d.reservations)) max = Math.max(max, Number(r.code.replace(/\D/g, "")) || 0);
  return max + 1;
}

export function createReservation(d: D, input: ReservationInput): string {
  guard(d, input);
  const n = nextCode(d);
  const id = uid("rsv");
  const at = nowIso(d);
  d.reservations[id] = {
    id,
    code: `RSV-${String(n).padStart(4, "0")}`,
    status: input.status ?? "confirmed",
    ...input,
    createdBy: me(),
    createdAt: at,
    log: [{ at, text: { en: "Booking created", fa: "رزرو ثبت شد" }, by: me() }],
  };
  if (input.confirmation) d.reservations[id].log.push({ at, text: { en: `Confirmation sent by ${input.confirmation.toUpperCase()} (simulated)`, fa: `تأیید با ${input.confirmation.toUpperCase()} فرستاده شد (شبیه‌سازی)` } });
  audit(d, me(), "reservation.create", { en: `booked ${input.guestName} (${input.partySize}) at ${tableCodes(d, input.tableIds)}`, fa: `برای ${input.guestNameFa ?? input.guestName} (${input.partySize} نفر) روی ${tableCodes(d, input.tableIds)} رزرو ثبت کرد` }, { type: "reservation", id, label: d.reservations[id].code });
  return id;
}

export function updateReservation(d: D, id: string, patch: Partial<ReservationInput>) {
  const r = d.reservations[id];
  if (!r) return;
  const next = { tableIds: patch.tableIds ?? r.tableIds, startAt: patch.startAt ?? r.startAt, durationMin: patch.durationMin ?? r.durationMin };
  guard(d, next, id);
  Object.assign(r, patch);
  log(d, r, { en: "Booking edited", fa: "رزرو ویرایش شد" });
  audit(d, me(), "reservation.edit", { en: `edited ${r.code}`, fa: `${r.code} را ویرایش کرد` }, { type: "reservation", id, label: r.code });
}

/** A drag on the timeline: new start, table(s) and/or length. */
export function moveReservation(d: D, id: string, to: { startAt?: string; tableIds?: string[]; durationMin?: number }) {
  const r = d.reservations[id];
  if (!r) return;
  const next = { tableIds: to.tableIds ?? r.tableIds, startAt: to.startAt ?? r.startAt, durationMin: to.durationMin ?? r.durationMin };
  guard(d, next, id);
  const parts: string[] = [];
  const partsFa: string[] = [];
  if (to.tableIds && to.tableIds.join() !== r.tableIds.join()) {
    parts.push(`table ${tableCodes(d, to.tableIds)}`);
    partsFa.push(`میز ${tableCodes(d, to.tableIds)}`);
  }
  if (to.startAt && to.startAt !== r.startAt) {
    const t = new Date(to.startAt);
    const hm = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
    parts.push(`time ${hm}`);
    partsFa.push(`ساعت ${hm}`);
  }
  if (to.durationMin && to.durationMin !== r.durationMin) {
    parts.push(`${to.durationMin} min`);
    partsFa.push(`${to.durationMin} دقیقه`);
  }
  Object.assign(r, next);
  if (parts.length) log(d, r, { en: `Moved: ${parts.join(", ")}`, fa: `جابه‌جا شد: ${partsFa.join("، ")}` });
}

const statusText: Record<ReservationStatus, Localized> = {
  pending: { en: "Marked pending", fa: "در انتظار تأیید" },
  confirmed: { en: "Confirmed", fa: "تأیید شد" },
  arrived: { en: "Guests arrived", fa: "مهمان‌ها رسیدند" },
  seated: { en: "Seated", fa: "نشستند" },
  completed: { en: "Completed", fa: "به پایان رسید" },
  no_show: { en: "Marked no-show", fa: "مهمان نیامد" },
  cancelled: { en: "Cancelled", fa: "لغو شد" },
};

export function setReservationStatus(d: D, id: string, status: ReservationStatus, reason?: string) {
  const r = d.reservations[id];
  if (!r) return;
  if ((status === "confirmed" || status === "pending") && (r.status === "cancelled" || r.status === "no_show")) guard(d, r, id);
  r.status = status;
  log(d, r, reason ? { en: `${statusText[status].en} · ${reason}`, fa: `${statusText[status].fa} · ${reason}` } : statusText[status]);
  // A table held for this booking is free again when it won't come.
  if (status === "no_show" || status === "cancelled") {
    for (const tid of r.tableIds) {
      const t = d.tables[tid];
      if (t?.status === "reserved") t.status = "available";
    }
  }
  audit(d, me(), `reservation.${status}`, { en: `${statusText[status].en.toLowerCase()} ${r.code}`, fa: `${r.code}: ${statusText[status].fa}` }, { type: "reservation", id, label: r.code });
}

export function remindReservation(d: D, id: string, channel: "sms" | "email" | "whatsapp") {
  const r = d.reservations[id];
  if (!r) return;
  log(d, r, { en: `Reminder sent by ${channel.toUpperCase()} (simulated)`, fa: `یادآوری با ${channel.toUpperCase()} فرستاده شد (شبیه‌سازی)` });
}

export type WaitlistInput = Pick<WaitlistEntry, "guestName" | "phone" | "partySize" | "quotedMin"> & Partial<Pick<WaitlistEntry, "guestNameFa" | "notes" | "customerId">>;

export function addWaitlist(d: D, input: WaitlistInput): string {
  const id = uid("wl");
  d.waitlist[id] = { id, ...input, joinedAt: nowIso(d), status: "waiting" };
  audit(d, me(), "waitlist.add", { en: `added ${input.guestName} (${input.partySize}) to the waitlist`, fa: `${input.guestNameFa ?? input.guestName} (${input.partySize} نفر) را به فهرست انتظار افزود` }, { type: "waitlist", id, label: input.guestName });
  return id;
}

export function removeWaitlist(d: D, id: string) {
  const w = d.waitlist[id];
  if (!w) return;
  w.status = "left";
}
