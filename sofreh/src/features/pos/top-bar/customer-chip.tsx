"use client";

import { ArrowLeft, Search, TriangleAlert, UserRound, UserRoundPlus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ltr } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat, useL } from "@/hooks/use-format";
import { rank } from "@/lib/search";
import { cn } from "@/lib/utils";
import { ApiError, mutate } from "@/mock/api";
import type { Customer, Tier } from "@/mock/types";
import { createCustomer } from "@/store/actions/pos";
import { useDb } from "@/store/hooks";
import { editTicket, useDraft, useRegisterId } from "../use-pos";
import { TopChip } from "./chips";

export const tierTone: Record<Tier, "neutral" | "info" | "warning" | "plum"> = { bronze: "neutral", silver: "info", gold: "warning", saffron: "plum" };

export function TierChip({ tier }: { tier: Tier }) {
  const t = useTranslations("data.tier");
  return (
    <StatusChip tone={tierTone[tier]} size="sm">
      {t(tier)}
    </StatusChip>
  );
}

/** Search, attach or create the guest on the ticket; shows tier, points and an allergy warning. */
export function CustomerChip({ className }: { className?: string }) {
  const t = useTranslations("pos.customer");
  const tt = useTranslations("pos.topbar");
  const l = useL();
  const draft = useDraft();
  const customer = useDb((d) => (draft.customerId ? d.customers[draft.customerId] : undefined));
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <TopChip
          className={className}
          active={!!customer}
          icon={customer ? <PersonAvatar name={customer.name} seed={customer.id} size="sm" /> : <UserRound className="size-4 shrink-0 text-muted-foreground" />}
          label={customer ? l.name(customer) : tt("addGuest")}
        >
          <span className="flex items-center gap-1.5">
            {customer ? l.name(customer) : tt("addGuest")}
            {customer?.allergies.length ? <TriangleAlert className="size-4 shrink-0 text-destructive-ink" aria-label={t("allergies")} /> : null}
          </span>
        </TopChip>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(360px,calc(100vw-2rem))] p-0">
        <CustomerFinder current={customer} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export function CustomerFinder({ current, onDone }: { current?: Customer; onDone: () => void }) {
  const t = useTranslations("pos.customer");
  const tc = useTranslations("common");
  const ta = useTranslations("data.allergen");
  const l = useL();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const customers = useDb((d) => d.customers);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const list = useMemo(() => rank(Object.values(customers), q, (c) => `${c.name} ${c.nameFa} ${c.phone.replace(/\s/g, "")} ${c.phone}`, 7), [customers, q]);

  const attach = (c: Customer | undefined) => {
    editTicket(registerId, (dr) => {
      dr.customerId = c?.id;
      if (c && (dr.channel === "takeaway" || dr.channel === "delivery")) {
        dr.guestName = dr.guestName || l.name(c);
        dr.guestPhone = dr.guestPhone || c.phone;
      }
    });
    if (c) toast.success(t("attached", { name: l.name(c) }));
    onDone();
  };

  const create = async () => {
    if (!name.trim() || !phone.trim()) return;
    try {
      const id = await mutate("customers.create", (d) => createCustomer(d, { name: name.trim(), phone: phone.trim() }));
      editTicket(registerId, (dr) => void (dr.customerId = id));
      toast.success(t("created", { name: name.trim() }));
      onDone();
    } catch (e) {
      if (e instanceof ApiError) toast.error(tc("demo.rolledBack"));
    }
  };

  if (creating) {
    return (
      <form
        className="space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <div className="flex items-center gap-2">
          <Button type="button" size="icon-sm" variant="ghost" onClick={() => setCreating(false)} aria-label={tc("actions.back")}>
            <ArrowLeft className="rtl:-scale-x-100" />
          </Button>
          <p className="font-semibold">{t("newTitle")}</p>
        </div>
        <label className="block space-y-1.5 text-sm font-medium">
          {t("name")}
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-11" required />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          {t("phone")}
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" dir="ltr" inputMode="tel" placeholder={l.fa ? "+98 912 000 0000" : "+1 555 0100"} required />
        </label>
        <Button type="submit" size="xl" className="w-full" disabled={!name.trim() || !phone.trim()}>
          <UserRoundPlus />
          {t("save")}
        </Button>
      </form>
    );
  }

  return (
    <div>
      <div className="relative border-b p-3">
        <Search className="pointer-events-none absolute start-6 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-11 ps-9" aria-label={t("search")} />
      </div>
      {current ? (
        <div className="space-y-2 border-b bg-muted/40 px-4 py-3 text-sm">
          <div className="flex items-center gap-2">
            <TierChip tier={current.tier} />
            <span className="text-muted-foreground tabular-nums">{t("points", { points: fmt.integer(current.points) })}</span>
            <Button size="xs" variant="ghost" className="ms-auto" onClick={() => attach(undefined)}>
              <X />
              {t("detach")}
            </Button>
          </div>
          {current.allergies.length ? (
            <p className="flex items-start gap-1.5 rounded-md bg-chip-danger px-2 py-1.5 text-chip-danger-foreground">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                {t("allergies")}: {current.allergies.map((a) => `${ta(a.allergen)}${a.severity === "severe" ? ` (${t("severe")})` : ""}`).join(l.fa ? "، " : ", ")}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
      <ul className="max-h-72 overflow-y-auto p-1.5" role="listbox" aria-label={t("title")}>
        {list.length ? (
          list.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={current?.id === c.id}
                onClick={() => attach(c)}
                className={cn("flex min-h-12 w-full items-center gap-3 rounded-md px-2.5 py-2 text-start transition-colors hover:bg-muted", current?.id === c.id && "bg-accent")}
              >
                <PersonAvatar name={c.name} seed={c.id} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {l.name(c)}
                    {c.allergies.length ? <TriangleAlert className="size-3.5 shrink-0 text-destructive-ink" /> : null}
                  </span>
                  <Ltr className="block text-xs text-muted-foreground tabular-nums">{c.phone}</Ltr>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <TierChip tier={c.tier} />
                  <span className="text-[11px] text-muted-foreground tabular-nums">{t("points", { points: fmt.integer(c.points) })}</span>
                </span>
              </button>
            </li>
          ))
        ) : (
          <li className="px-3 py-6 text-center text-sm text-muted-foreground">{t("none")}</li>
        )}
      </ul>
      <div className="border-t p-2">
        <Button variant="ghost" className="h-12 w-full justify-start" onClick={() => setCreating(true)}>
          <UserRoundPlus />
          {t("new")}
        </Button>
      </div>
    </div>
  );
}
