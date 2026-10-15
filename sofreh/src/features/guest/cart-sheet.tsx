"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { itemLine, priceFor, toModifiers, unitWith } from "@/features/pos/lib/lines";
import { useFormat, useL } from "@/hooks/use-format";
import { api } from "@/mock/api";
import type { DiningTable } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { useGuest, useGuestTable } from "./guest-state";

export function CartBar({ table }: { table: DiningTable }) {
  const t = useTranslations("guest.cart");
  const fmt = useFormat();
  const { cart } = useGuestTable(table.id);
  const items = useDb((d) => d.items);
  const groups = useDb((d) => d.modifierGroups);
  const [open, setOpen] = useState(false);
  const count = cart.reduce((a, c) => a + c.qty, 0);
  const total = cart.reduce((a, c) => (items[c.itemId] ? a + unitWith(priceFor(items[c.itemId], "qr"), toModifiers(items[c.itemId], groups, c.sel)) * c.qty : a), 0);
  return (
    <>
      <AnimatePresence>
        {count ? (
          <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: "spring", stiffness: 420, damping: 34 }} className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => setOpen(true)} className="flex h-14 w-full items-center gap-3 rounded-2xl bg-[var(--guest)] px-4 font-semibold text-white shadow-[0_12px_30px_-8px_rgb(0_0_0/0.45)] active:scale-[0.99]">
              <span className="grid size-8 place-items-center rounded-full bg-white/25 text-sm tabular-nums">{fmt.integer(count)}</span>
              <span className="flex-1 text-start">{t("view")}</span>
              <span className="tabular-nums">{fmt.money(total)}</span>
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <Drawer open={open && count > 0} onOpenChange={setOpen}>
        <DrawerContent className="mx-auto max-h-[92dvh] max-w-md">{open ? <Cart table={table} onDone={() => setOpen(false)} /> : null}</DrawerContent>
      </Drawer>
    </>
  );
}

function Cart({ table, onDone }: { table: DiningTable; onDone: () => void }) {
  const t = useTranslations("guest.cart");
  const tg = useTranslations("guest");
  const l = useL();
  const fmt = useFormat();
  const { cart, name: savedName } = useGuestTable(table.id);
  const setQty = useGuest((s) => s.setQty);
  const placed = useGuest((s) => s.placed);
  const items = useDb((d) => d.items);
  const groups = useDb((d) => d.modifierGroups);
  const settings = useDb((d) => d.settings);
  const staff = useDb((d) => d.staff);
  const [name, setName] = useState(savedName);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(
    () =>
      cart
        .filter((c) => items[c.itemId])
        .map((c) => {
          const it = items[c.itemId];
          const mods = toModifiers(it, groups, c.sel);
          return { c, it, mods, unit: unitWith(priceFor(it, "qr"), mods) };
        }),
    [cart, items, groups],
  );
  const subtotal = rows.reduce((a, r) => a + r.unit * r.c.qty, 0);
  const approval = settings.ordering.qrApproval || !settings.ordering.autoAccept.qr;

  const place = async () => {
    setBusy(true);
    try {
      const server = table.serverId && staff[table.serverId] ? table.serverId : (Object.values(staff).find((s) => s.roleId === "role-waiter" && s.status === "active")?.id ?? "st-arash");
      const id = await api.orders.place({
        channel: "qr",
        source: "qr",
        tableIds: [table.id],
        guests: table.guests,
        guestName: name.trim() || undefined,
        serverId: server,
        lines: rows.map((r) => itemLine(r.it, groups, r.c.sel, { id: uid("ln"), qty: r.c.qty, note: r.c.note, course: r.it.defaultCourse, channel: "qr" })),
        needsApproval: approval,
      });
      placed(table.id, id, name.trim());
      toast.success(approval ? t("sentApproval") : t("sent"));
      onDone();
    } catch {
      toast.error(tg("service.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="px-5 pt-3 pb-2">
        <DrawerTitle className="flex items-center gap-2 font-display text-xl font-semibold rtl:font-bold">
          <ShoppingBag className="size-5 text-[var(--guest)]" />
          {t("title")}
        </DrawerTitle>
        <DrawerDescription>{t("subtitle", { code: table.code })}</DrawerDescription>
      </div>
      <ul className="no-scrollbar min-h-0 flex-1 divide-y overflow-y-auto px-5">
        {rows.map(({ c, it, mods, unit }) => (
          <li key={c.key} className="flex gap-3 py-3">
            <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-muted">{hasDishPhoto(it.id) ? <DishPhoto itemId={it.id} className="size-full object-cover" sizes="56px" /> : null}</span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{l.t(it.name)}</p>
              {mods.length ? <p className="text-xs text-muted-foreground">{mods.map((m) => `${l.t(m.nameSnapshot)}${m.qty && m.qty > 1 ? ` ×${fmt.integer(m.qty)}` : ""}`).join(" · ")}</p> : null}
              {c.note ? <p className="text-xs text-muted-foreground italic">“{c.note}”</p> : null}
              <p className="mt-1 text-sm font-semibold tabular-nums">{fmt.money(unit * c.qty)}</p>
            </div>
            <div className="flex h-9 items-center self-center rounded-full border">
              <button type="button" className="grid size-9 place-items-center" onClick={() => setQty(table.id, c.key, c.qty - 1)} aria-label={t("less")}>
                <Minus className="size-3.5" />
              </button>
              <span className="w-5 text-center text-sm font-semibold tabular-nums">{fmt.integer(c.qty)}</span>
              <button type="button" className="grid size-9 place-items-center" onClick={() => setQty(table.id, c.key, c.qty + 1)} aria-label={t("more")}>
                <Plus className="size-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="space-y-3 border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <p className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t("subtotal")}</span>
          <span className="font-semibold tabular-nums">{fmt.money(subtotal)}</span>
        </p>
        <p className="text-xs text-muted-foreground">{settings.taxInclusive ? t("taxIncluded") : t("taxLater")}</p>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("name")} aria-label={t("name")} className="h-11 rounded-xl" />
        <button type="button" disabled={busy} onClick={() => void place()} className="flex h-13 w-full items-center justify-between rounded-2xl bg-[var(--guest)] px-5 py-3.5 font-semibold text-white shadow-lg disabled:opacity-70">
          <span>{t("place")}</span>
          <span className="tabular-nums">{fmt.money(subtotal)}</span>
        </button>
        {approval ? <p className="text-center text-[11px] text-muted-foreground">{t("approvalNote")}</p> : null}
      </div>
    </>
  );
}
