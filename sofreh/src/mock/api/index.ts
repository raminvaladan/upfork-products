/**
 * The mock REST-shaped API. Pages call these (directly or through hooks); each is a named, async
 * operation a real backend would expose. See docs/BACKEND.md for the swap.
 */
import type { Course, OrderStatus, ReservationStatus, Settings, TableStatus } from "@/mock/types";
import * as finance from "@/store/actions/finance";
import * as floor from "@/store/actions/floor";
import * as guests from "@/store/actions/guests";
import * as inv from "@/store/actions/inventory";
import * as orders from "@/store/actions/orders";
import * as rsv from "@/store/actions/reservations";
import * as cfg from "@/store/actions/settings";
import * as stock from "@/store/actions/stock";
import * as team from "@/store/actions/team";
import * as tables from "@/store/actions/tables";
import { nowIso } from "@/store/actions/util";
import { mutate } from "./core";

export { ApiError, read, mutate } from "./core";

export const api = {
  orders: {
    place: (input: orders.PlaceOrderInput) => mutate("orders.place", (d) => orders.placeOrder(d, input).id),
    accept: (id: string) => mutate("orders.accept", (d) => orders.acceptOrder(d, id)),
    fire: (id: string, courses: Course[] | "all") => mutate("orders.fire", (d) => orders.fireCourses(d, id, courses)),
    start: (id: string, lineId?: string) => mutate("orders.start", (d) => orders.startLine(d, id, lineId)),
    bump: (id: string, opts?: { lineId?: string; stationId?: string }) => mutate("orders.bump", (d) => orders.bumpLines(d, id, opts)),
    recall: (id: string) => mutate("orders.recall", (d) => orders.recallOrder(d, id)),
    serve: (id: string) => mutate("orders.serve", (d) => orders.markServed(d, id)),
    handover: (id: string) => mutate("orders.handover", (d) => orders.completeHandover(d, id)),
    setStatus: (id: string, status: OrderStatus) => mutate("orders.status", (d) => orders.setOrderStatus(d, id, status)),
    pay: (id: string, tenders: orders.TenderInput[]) => mutate("orders.pay", (d) => orders.payOrder(d, id, tenders)),
    voidLine: (id: string, lineId: string, reason: string, approvedBy?: string) => mutate("orders.void", (d) => orders.voidLine(d, id, lineId, reason, undefined, approvedBy)),
    cancel: (id: string, reason: string) => mutate("orders.cancel", (d) => orders.cancelOrder(d, id, reason)),
    refund: (id: string, input: Parameters<typeof orders.refundOrder>[2]) => mutate("orders.refund", (d) => orders.refundOrder(d, id, input)),
  },
  tables: {
    seat: (id: string, guests: number, serverId?: string, reservationId?: string) => mutate("tables.seat", (d) => tables.seatParty(d, id, guests, serverId, reservationId)),
    setStatus: (id: string, status: TableStatus) => mutate("tables.status", (d) => tables.setTableStatus(d, id, status)),
    requestBill: (id: string, from?: "staff" | "guest") => mutate("tables.bill", (d) => tables.requestBill(d, id, from)),
    callWaiter: (id: string) => mutate("tables.call", (d) => tables.callWaiter(d, id)),
    clean: (id: string) => mutate("tables.clean", (d) => tables.cleanTable(d, id)),
    move: (from: string, to: string) => mutate("tables.move", (d) => tables.moveParty(d, from, to)),
    merge: (ids: string[]) => mutate("tables.merge", (d) => tables.mergeTables(d, ids)),
    split: (id: string) => mutate("tables.split", (d) => tables.splitTable(d, id)),
    assignServer: (id: string, serverId: string) => mutate("tables.server", (d) => tables.assignServer(d, id, serverId)),
  },
  reservations: {
    create: (input: rsv.ReservationInput) => mutate("reservations.create", (d) => rsv.createReservation(d, input)),
    update: (id: string, patch: Partial<rsv.ReservationInput>) => mutate("reservations.update", (d) => rsv.updateReservation(d, id, patch)),
    move: (id: string, to: Parameters<typeof rsv.moveReservation>[2]) => mutate("reservations.move", (d) => rsv.moveReservation(d, id, to)),
    setStatus: (id: string, status: ReservationStatus, reason?: string) => mutate("reservations.status", (d) => rsv.setReservationStatus(d, id, status, reason)),
    remind: (id: string, channel: "sms" | "email" | "whatsapp") => mutate("reservations.remind", (d) => rsv.remindReservation(d, id, channel)),
    seat: (id: string, tableIds?: string[], serverId?: string) => mutate("reservations.seat", (d) => floor.seatReservation(d, id, tableIds, serverId)),
  },
  waitlist: {
    add: (input: rsv.WaitlistInput) => mutate("waitlist.add", (d) => rsv.addWaitlist(d, input)),
    notify: (id: string) => mutate("waitlist.notify", (d) => floor.notifyWaitlist(d, id)),
    seat: (id: string, tableId: string, serverId?: string) => mutate("waitlist.seat", (d) => floor.seatWaitlist(d, id, tableId, serverId)),
    remove: (id: string) => mutate("waitlist.remove", (d) => rsv.removeWaitlist(d, id)),
  },
  inventory: {
    add: (input: inv.IngredientInput) => mutate("inventory.add", (d) => inv.addIngredient(d, input)),
    update: (id: string, patch: Partial<inv.IngredientInput>) => mutate("inventory.update", (d) => inv.updateIngredient(d, id, patch)),
    waste: (input: inv.WasteInput) => mutate("inventory.waste", (d) => inv.logWaste(d, input)),
    count: (counts: Record<string, number>, area: string) => mutate("inventory.count", (d) => inv.commitCount(d, counts, area)),
  },
  purchasing: {
    create: (input: inv.PoInput) => mutate("po.create", (d) => inv.createPurchaseOrder(d, input)),
    update: (id: string, patch: Partial<inv.PoInput>) => mutate("po.update", (d) => inv.updatePurchaseOrder(d, id, patch)),
    send: (id: string, channel: "email" | "whatsapp") => mutate("po.send", (d) => inv.sendPurchaseOrder(d, id, channel)),
    receive: (id: string, got: Parameters<typeof inv.receivePurchaseOrder>[2]) => mutate("po.receive", (d) => inv.receivePurchaseOrder(d, id, got)),
    cancel: (id: string) => mutate("po.cancel", (d) => inv.cancelPurchaseOrder(d, id)),
  },
  customers: {
    add: (input: guests.CustomerInput) => mutate("customers.add", (d) => guests.addCustomer(d, input)),
    update: (id: string, patch: Partial<guests.CustomerInput>) => mutate("customers.update", (d) => guests.updateCustomer(d, id, patch)),
    allergies: (id: string, list: Parameters<typeof guests.setAllergies>[2]) => mutate("customers.allergies", (d) => guests.setAllergies(d, id, list)),
    tag: (ids: string[], tag: string, on = true) => mutate("customers.tag", (d) => guests.tagCustomers(d, ids, tag, on)),
    points: (id: string, delta: number, reason: { en: string; fa: string }) => mutate("customers.points", (d) => guests.adjustPoints(d, id, delta, reason)),
    redeem: (id: string, rewardId: string) => mutate("customers.redeem", (d) => guests.redeemReward(d, id, rewardId)),
    campaign: (ids: string[], channel: "sms" | "email", title: string) => mutate("customers.campaign", (d) => guests.sendCampaign(d, ids, channel, title)),
  },
  loyalty: {
    update: (patch: Parameters<typeof guests.updateLoyalty>[1]) => mutate("loyalty.update", (d) => guests.updateLoyalty(d, patch)),
    reward: (id: string, patch: Parameters<typeof guests.setReward>[2]) => mutate("loyalty.reward", (d) => guests.setReward(d, id, patch)),
    addReward: (input: Parameters<typeof guests.addReward>[1]) => mutate("loyalty.addReward", (d) => guests.addReward(d, input)),
  },
  reviews: {
    reply: (id: string, text: string) => mutate("reviews.reply", (d) => guests.replyReview(d, id, text)),
    add: (input: guests.ReviewInput) => mutate("reviews.add", (d) => guests.addReview(d, input)),
  },
  invoices: {
    create: (input: finance.InvoiceInput) => mutate("invoices.create", (d) => finance.createInvoice(d, input)),
    duplicate: (id: string) => mutate("invoices.duplicate", (d) => finance.duplicateInvoice(d, id)),
    void: (id: string, reason: string) => mutate("invoices.void", (d) => finance.voidInvoice(d, id, reason)),
    email: (id: string, to: string) => mutate("invoices.email", (d) => finance.emailInvoice(d, id, to)),
  },
  payments: {
    record: (input: finance.PaymentInput) => mutate("payments.record", (d) => finance.recordPayment(d, input)),
    refund: (id: string, input: Parameters<typeof finance.refundPayment>[2]) => mutate("payments.refund", (d) => finance.refundPayment(d, id, input)),
  },
  shifts: {
    move: (shiftId: string, type: "pay_in" | "pay_out", amount: number, reason: string) => mutate("shifts.move", (d) => finance.cashMovement(d, shiftId, type, amount, reason)),
    close: (shiftId: string, counted: Record<string, number>, expected: number) => mutate("shifts.close", (d) => finance.closeShift(d, shiftId, counted, expected)),
    start: (registerId: string, float: number) => mutate("shifts.start", (d) => finance.startShift(d, registerId, float)),
  },
  settings: {
    update: (patch: Partial<Settings>, section: { en: string; fa: string }) => mutate("settings.update", (d) => cfg.updateSettings(d, patch, section)),
    addBranch: (input: cfg.BranchInput) => mutate("settings.addBranch", (d) => cfg.addBranch(d, input)),
    updateBranch: (id: string, patch: Partial<cfg.BranchInput>) => mutate("settings.updateBranch", (d) => cfg.updateBranch(d, id, patch)),
    createKey: (name: string) => mutate("settings.createKey", (d) => cfg.createApiKey(d, name)),
    revokeKey: (id: string) => mutate("settings.revokeKey", (d) => cfg.revokeApiKey(d, id)),
    revokeSession: (id: string) => mutate("settings.revokeSession", (d) => cfg.revokeSession(d, id)),
    onboardingStep: (step: string, done = true) => mutate("onboarding.step", (d) => cfg.onboardingStep(d, step, done)),
    finishOnboarding: () => mutate("onboarding.finish", (d) => cfg.finishOnboarding(d)),
    /** A section save: the settings patch and, for kitchen timing, the stations — one round trip, one undo. */
    save: (patch: Partial<Settings>, section: { en: string; fa: string }, sla?: Record<string, { warn: number; late: number }>) =>
      mutate("settings.update", (d) => {
        cfg.updateSettings(d, patch, section);
        if (sla) cfg.updateStationSla(d, sla);
      }),
  },
  staff: {
    add: (input: team.StaffInput) => mutate("staff.add", (d) => team.addStaff(d, input)),
    update: (id: string, patch: Partial<team.StaffInput>) => mutate("staff.update", (d) => team.updateStaff(d, id, patch)),
    status: (id: string, status: "active" | "on_leave" | "inactive") => mutate("staff.status", (d) => team.setStaffStatus(d, id, status)),
    import: (rows: team.StaffInput[]) => mutate("staff.import", (d) => team.importStaff(d, rows)),
  },
  schedule: {
    add: (input: team.ShiftInput) => mutate("schedule.add", (d) => team.addShift(d, input)),
    update: (id: string, patch: Partial<team.ShiftInput>) => mutate("schedule.update", (d) => team.updateShift(d, id, patch)),
    remove: (id: string) => mutate("schedule.remove", (d) => team.deleteShift(d, id)),
    copyWeek: (fromMs: number, toMs: number) => mutate("schedule.copy", (d) => team.copyWeek(d, fromMs, toMs)),
    publish: (fromMs: number) => mutate("schedule.publish", (d) => team.publishWeek(d, fromMs)),
  },
  timeclock: {
    punch: (staffId: string, kind: team.PunchKind) => mutate("timeclock.punch", (d) => team.punch(d, staffId, kind)),
    edit: (id: string, patch: Parameters<typeof team.editPunch>[2], reason: string) => mutate("timeclock.edit", (d) => team.editPunch(d, id, patch, reason)),
  },
  roles: {
    create: (input: team.RoleInput) => mutate("roles.create", (d) => team.createRole(d, input)),
    update: (id: string, patch: Parameters<typeof team.updateRole>[2]) => mutate("roles.update", (d) => team.updateRole(d, id, patch)),
    duplicate: (id: string) => mutate("roles.duplicate", (d) => team.duplicateRole(d, id)),
    remove: (id: string, reassignTo: string) => mutate("roles.remove", (d) => team.deleteRole(d, id, reassignTo)),
    savePermissions: (changes: Record<string, team.RoleGrants>) => mutate("roles.permissions", (d) => team.savePermissions(d, changes)),
  },
  stock: {
    receive: (ingredientId: string, qty: number, opts?: Parameters<typeof stock.receiveStock>[3]) => mutate("stock.receive", (d) => stock.receiveStock(d, ingredientId, qty, opts)),
    adjust: (ingredientId: string, delta: number, reason: Parameters<typeof stock.adjustStock>[3], note?: string) => mutate("stock.adjust", (d) => stock.adjustStock(d, ingredientId, delta, reason, note)),
  },
  notifications: {
    markRead: (ids: string[]) =>
      mutate("notifications.read", (d) => {
        for (const id of ids) if (d.notifications[id]) d.notifications[id].read = true;
      }),
    markAllRead: () =>
      mutate("notifications.readAll", (d) => {
        for (const n of Object.values(d.notifications)) n.read = true;
      }),
    resolve: (id: string, action: string) =>
      mutate("notifications.resolve", (d) => {
        const n = d.notifications[id];
        if (n) {
          n.read = true;
          n.resolved = { action, at: nowIso(d), by: "st-sara" };
        }
      }),
  },
};

export type Api = typeof api;
