/**
 * Demo scenarios from the demo panel. Each one is a single commit, so every open screen reacts at once.
 */
import { createRng } from "@/lib/rng";
import { MIN } from "@/lib/time";
import { placeOrder } from "@/store/actions/orders";
import { receiveStock } from "@/store/actions/stock";
import { mergeTables, seatParty } from "@/store/actions/tables";
import { notify, nowMs, type D } from "@/store/actions/util";
import { makeLine } from "@/mock/seed/baskets";
import type { Db } from "@/mock/types";
import { memory, placeRandomOrder } from "./engine";

export type ScenarioId = "dinnerRush" | "vipArrives" | "salmonRunsOut" | "largeParty" | "kitchenBehind";

export const scenarios: Record<ScenarioId, (d: D) => void> = {
  dinnerRush: (d) => {
    const rng = createRng(Date.now() >>> 0);
    const now = nowMs(d);
    for (let i = 0; i < 10; i++) placeRandomOrder(d, rng, now);
    for (let i = 0; i < 4; i++) placeRandomOrder(d, rng, now, { channel: "takeaway" });
  },
  vipArrives: (d) => {
    const vip = Object.values(d.customers).find((c) => c.tier === "saffron" && c.preferredTableId && d.tables[c.preferredTableId]?.status === "available") ?? Object.values(d.customers).find((c) => c.tier === "saffron");
    if (!vip) return;
    const table = (vip.preferredTableId && d.tables[vip.preferredTableId]?.status === "available" ? d.tables[vip.preferredTableId] : Object.values(d.tables).find((t) => t.status === "available" && t.seats >= 2 && t.shape !== "bar"))!;
    if (!table) return;
    seatParty(d, table.id, 2, "st-niloofar");
    notify(d, {
      kind: "reservation_arrived",
      category: "reservations",
      priority: "high",
      title: { en: `VIP arrived: ${vip.name}`, fa: `مهمان ویژه رسید: ${vip.nameFa}` },
      body: { en: `${vip.preferences?.en ?? "Saffron member"} · seated at ${table.code}`, fa: `${vip.preferences?.fa ?? "عضو زعفرانی"} · روی ${table.code}` },
      link: `/customers/${vip.id}`,
      refId: vip.id,
    });
  },
  salmonRunsOut: (d) => {
    // Two portions arrive, then a table orders both: salmon is gone again and the dish is 86'd.
    receiveStock(d, "salmon", 0.4, { note: "Emergency top-up" });
    const table = Object.values(d.tables).find((t) => t.status === "available" && t.seats >= 2 && t.shape !== "bar");
    const rng = createRng(7);
    const line = makeLine(d.items["grilled-salmon"] as Db["items"][string], { groups: d.modifierGroups as Db["modifierGroups"], rng, prefix: `salmon${Date.now().toString(36)}`, qty: 2 });
    placeOrder(d, { channel: table ? "dine_in" : "takeaway", source: "pos", tableIds: table ? [table.id] : undefined, guests: 2, serverId: "st-arash", registerId: "reg-1", lines: [line] });
  },
  largeParty: (d) => {
    const p1 = d.tables["p-01"];
    const p2 = d.tables["p-02"];
    if (p1?.status === "available" && p2?.status === "available") {
      seatParty(d, "p-01", 14, "st-arash");
      mergeTables(d, ["p-01", "p-02"]);
      return;
    }
    const id = `wl_${Date.now().toString(36)}`;
    d.waitlist[id] = { id, guestName: "Office party", guestNameFa: "مهمانی اداره", phone: "+98 912 555 0140", partySize: 12, quotedMin: 40, joinedAt: new Date(nowMs(d)).toISOString(), status: "waiting", notes: "Walk-in, needs the private room" };
  },
  kitchenBehind: (d) => {
    memory.slowUntil = nowMs(d) + 25 * MIN;
    memory.slowFactor = 1.9;
  },
};
