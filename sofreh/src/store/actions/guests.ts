/**
 * Guests: customer records, points, rewards, review replies and the loyalty programme itself. Campaigns are
 * simulated — they're logged, nothing is sent.
 */
import type { Allergen, Customer, Localized, LoyaltyProgram, Review } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, notify, nowIso, type D } from "./util";

export type CustomerInput = Pick<Customer, "name" | "nameFa" | "phone"> & Partial<Pick<Customer, "email" | "tags" | "notes" | "allergies" | "marketingOptIn" | "company" | "taxId" | "preferredTableId" | "preferences">>;

export function addCustomer(d: D, input: CustomerInput): string {
  const id = uid("cu");
  d.customers[id] = {
    id,
    name: input.name,
    nameFa: input.nameFa || input.name,
    phone: input.phone,
    email: input.email,
    tags: input.tags ?? [],
    tier: "bronze",
    points: 0,
    allergies: input.allergies ?? [],
    notes: input.notes,
    marketingOptIn: input.marketingOptIn ?? false,
    createdAt: nowIso(d),
    company: input.company,
    taxId: input.taxId,
    preferredTableId: input.preferredTableId,
    preferences: input.preferences,
    pointsLedger: [],
  };
  audit(d, me(), "customer.create", { en: `added guest ${input.name}`, fa: `مهمان ${input.nameFa || input.name} را افزود` }, { type: "customer", id, label: input.name });
  return id;
}

export function updateCustomer(d: D, id: string, patch: Partial<CustomerInput>) {
  const c = d.customers[id];
  if (!c) return;
  Object.assign(c, patch);
}

export function setAllergies(d: D, id: string, allergies: { allergen: Allergen; severity: "mild" | "severe" }[]) {
  const c = d.customers[id];
  if (!c) return;
  c.allergies = allergies;
}

export function tagCustomers(d: D, ids: string[], tag: string, on = true) {
  for (const id of ids) {
    const c = d.customers[id];
    if (!c) continue;
    if (on && !c.tags.includes(tag)) c.tags.push(tag);
    if (!on) c.tags = c.tags.filter((t) => t !== tag);
  }
}

export function adjustPoints(d: D, id: string, delta: number, reason: Localized) {
  const c = d.customers[id];
  if (!c || !delta) return;
  c.points = Math.max(0, c.points + delta);
  c.pointsLedger.unshift({ at: nowIso(d), delta, reason });
}

/** Spends points on a reward from the catalogue. Refused when the guest hasn't enough. */
export function redeemReward(d: D, customerId: string, rewardId: string) {
  const c = d.customers[customerId];
  const r = d.settings.loyalty.rewards.find((x) => x.id === rewardId);
  if (!c || !r || !r.active || c.points < r.points) throw new Error("points");
  c.points -= r.points;
  c.pointsLedger.unshift({ at: nowIso(d), delta: -r.points, reason: { en: `Redeemed: ${r.name.en}`, fa: `استفاده: ${r.name.fa}` } });
  r.redeemed += 1;
  audit(d, me(), "loyalty.redeem", { en: `${c.name} redeemed ${r.name.en}`, fa: `${c.nameFa} از «${r.name.fa}» استفاده کرد` }, { type: "customer", id: c.id, label: c.name });
}

export type ReviewInput = Pick<Review, "rating" | "tags" | "comment" | "authorName" | "locale"> & { orderId?: string };

/** A review from the guest menu after paying. Low ratings raise a high-priority notification. */
export function addReview(d: D, input: ReviewInput): string {
  const id = uid("rv");
  const o = input.orderId ? d.orders[input.orderId] : undefined;
  d.reviews[id] = { id, orderId: input.orderId, customerId: o?.customerId, authorName: input.authorName || (input.locale === "fa" ? "مهمان" : "Guest"), rating: input.rating, tags: input.tags, comment: input.comment?.trim() || undefined, locale: input.locale, at: nowIso(d), source: "qr" };
  const stars = "★".repeat(input.rating);
  notify(d, {
    kind: "review",
    category: "system",
    priority: input.rating <= 2 ? "high" : "low",
    title: { en: `New ${input.rating}★ review`, fa: `نظر تازه ${stars}` },
    body: { en: input.comment?.trim() || `From table ${o?.tableIds?.[0] ?? ""}`.trim(), fa: input.comment?.trim() || "از منوی QR" },
    link: "/reviews",
    refId: id,
  });
  return id;
}

export function replyReview(d: D, reviewId: string, text: string) {
  const r = d.reviews[reviewId];
  if (!r) return;
  r.reply = { text, by: me(), at: nowIso(d) };
}

export function updateLoyalty(d: D, patch: Partial<Pick<LoyaltyProgram, "enabled" | "earnRate" | "pointValue" | "tiers">>) {
  Object.assign(d.settings.loyalty, patch);
}

export function setReward(d: D, id: string, patch: Partial<Pick<LoyaltyProgram["rewards"][number], "points" | "active" | "name" | "itemId">>) {
  const r = d.settings.loyalty.rewards.find((x) => x.id === id);
  if (r) Object.assign(r, patch);
}

export function addReward(d: D, input: { name: Localized; itemId?: string; points: number }): string {
  const id = uid("rw");
  d.settings.loyalty.rewards.push({ id, ...input, active: true, redeemed: 0 });
  return id;
}

/** A simulated campaign: logged against each guest and in the audit trail. */
export function sendCampaign(d: D, ids: string[], channel: "sms" | "email", title: string) {
  audit(d, me(), "campaign.send", { en: `sent “${title}” by ${channel} to ${ids.length} guests (simulated)`, fa: `«${title}» را با ${channel === "sms" ? "پیامک" : "ایمیل"} برای ${ids.length} مهمان فرستاد (شبیه‌سازی)` }, { type: "campaign", id: uid("cp"), label: title });
}
