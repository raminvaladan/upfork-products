"use client";

import { Armchair, BellRing, Hourglass, Phone, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { EmptyState } from "@/components/domain/empty-state";
import { NumberStepper } from "@/components/domain/number-stepper";
import { StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFloorUi } from "@/features/floor/floor-ui";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Db, WaitlistEntry } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";

/**
 * Minutes until a table that fits `party` is likely free: the soonest suitable table to finish (from how long
 * tables have been seated against tonight's average sitting), one turn further back per party already waiting.
 */
export function estimateWait(db: Pick<Db, "tables" | "orders" | "waitlist">, party: number, now: number): number {
  const done = Object.values(db.orders).filter((o) => o.channel === "dine_in" && o.closedAt && now - new Date(o.closedAt).getTime() < 6 * 60 * MIN);
  const avg = done.length ? done.reduce((s, o) => s + (new Date(o.closedAt!).getTime() - new Date(o.createdAt).getTime()) / MIN, 0) / done.length : 55;
  const fits = Object.values(db.tables).filter((t) => t.shape !== "bar" && !t.mergedInto && t.maxParty >= party && t.minParty <= party + 1);
  if (fits.some((t) => t.status === "available")) return 5;
  const left = fits
    .filter((t) => t.seatedAt)
    .map((t) => Math.max(5, avg - (now - new Date(t.seatedAt!).getTime()) / MIN))
    .sort((a, b) => a - b);
  const ahead = Object.values(db.waitlist).filter((w) => w.status === "waiting" && Math.abs(w.partySize - party) <= 2).length;
  const raw = left[Math.min(ahead, left.length - 1)] ?? 30;
  return Math.min(90, Math.max(5, Math.round((raw + (ahead >= left.length ? 15 : 0)) / 5) * 5));
}

export function WaitlistView({ adding, onAdding }: { adding: boolean; onAdding: (v: boolean) => void }) {
  const t = useTranslations("reservations.waitlist");
  const { can } = useCan();
  const now = useNow(30_000);
  const waitlist = useDb((d) => d.waitlist);
  const list = useMemo(() => Object.values(waitlist).filter((w) => w.status === "waiting" || w.status === "notified").sort((a, b) => a.joinedAt.localeCompare(b.joinedAt)), [waitlist]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="space-y-3">
        {list.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((w) => (
              <WaitCard key={w.id} w={w} now={now} />
            ))}
          </ul>
        ) : (
          <EmptyState illustration="sleeping-bell" title={t("empty")} description={t("emptyBody")} />
        )}
      </div>
      {can("reservations", "create") ? <AddForm open={adding || !list.length} onOpen={onAdding} /> : null}
    </div>
  );
}

function WaitCard({ w, now }: { w: WaitlistEntry; now: number }) {
  const t = useTranslations("reservations.waitlist");
  const tr = useTranslations("reservations");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { can } = useCan();
  const store = useDb((d) => d.settings.storeName);
  const name = l.fa ? w.guestNameFa || w.guestName : w.guestName;
  const waited = now ? (now - new Date(w.joinedAt).getTime()) / MIN : 0;
  const over = waited > w.quotedMin;
  const act = can("reservations", "edit");
  const seat = () => {
    useFloorUi.getState().set({ pick: { kind: "seat", party: w.partySize, entryId: w.id, name } });
    router.push("/floor");
  };
  return (
    <li className={cn("flex flex-col gap-3 rounded-lg border bg-card p-3 shadow-xs", over && "border-warning/60")}>
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-center">
          <span className="text-lg leading-none font-bold tabular-nums">{fmt.integer(w.partySize)}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{name}</p>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground" dir="ltr">
            <Phone className="size-3 shrink-0" />
            {fmt.digits(w.phone)}
          </p>
        </div>
        <ElapsedTimer since={w.joinedAt} warn={w.quotedMin} late={w.quotedMin + 10} className="shrink-0 text-sm font-semibold" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t("quoted", { min: fmt.integer(w.quotedMin) })}</span>
        {w.status === "notified" ? (
          <StatusChip tone="info" size="sm">
            <BellRing className="size-3" />
            {t("notified", { time: fmt.time(w.notifiedAt!) })}
          </StatusChip>
        ) : over ? (
          <StatusChip tone="warning" size="sm">
            {t("over")}
          </StatusChip>
        ) : null}
      </div>
      {w.notes ? <p className="rounded-md bg-muted/60 px-2 py-1 text-xs">{w.notes}</p> : null}
      {act ? (
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={seat}>
            <Armchair />
            {t("seat")}
          </Button>
          {w.status !== "notified" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                try {
                  await api.waitlist.notify(w.id);
                  toast.success(t("notifiedToast", { name }), { description: t("sms", { name, restaurant: l.t(store) }) });
                } catch {
                  toast.error(tr("toast.failed"));
                }
              }}
            >
              <BellRing />
              {t("notify")}
            </Button>
          ) : null}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={t("remove")}
            onClick={async () => {
              try {
                await api.waitlist.remove(w.id);
                toast.success(t("removed", { name }));
              } catch {
                toast.error(tr("toast.failed"));
              }
            }}
          >
            <X />
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function AddForm({ open, onOpen }: { open: boolean; onOpen: (v: boolean) => void }) {
  const t = useTranslations("reservations.waitlist");
  const tr = useTranslations("reservations");
  const fmt = useFormat();
  const now = useNow(60_000);
  const tables = useDb((d) => d.tables);
  const orders = useDb((d) => d.orders);
  const waitlist = useDb((d) => d.waitlist);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [party, setParty] = useState(2);
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<number | null>(null);
  const estimate = useMemo(() => (now ? estimateWait({ tables, orders, waitlist }, party, now) : 20), [tables, orders, waitlist, party, now]);
  const q = quote ?? estimate;

  if (!open)
    return (
      <Button variant="outline" className="w-full lg:w-auto" onClick={() => onOpen(true)}>
        <Plus />
        {tr("addWaitlist")}
      </Button>
    );
  const valid = name.trim().length > 0 && phone.replace(/\D/g, "").length >= 7;
  return (
    <form
      className="space-y-3 rounded-lg border bg-card p-4 shadow-xs lg:sticky lg:top-20"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        try {
          await api.waitlist.add({ guestName: name.trim(), phone: phone.trim(), partySize: party, quotedMin: q, notes: notes.trim() || undefined });
          toast.success(t("added", { name: name.trim(), min: fmt.integer(q) }));
          setName("");
          setPhone("");
          setNotes("");
          setParty(2);
          setQuote(null);
          onOpen(false);
        } catch {
          toast.error(tr("toast.failed"));
        }
      }}
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <Hourglass className="size-4 text-muted-foreground" />
        {t("add.title")}
      </h3>
      <div className="space-y-1.5">
        <Label htmlFor="wl-name">{t("add.name")}</Label>
        <Input id="wl-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoFocus />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wl-phone">{t("add.phone")}</Label>
        <Input id="wl-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" dir="ltr" placeholder="+98 912 000 0000" />
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="space-y-1.5">
          <Label>{t("add.party")}</Label>
          <NumberStepper value={party} onChange={setParty} min={1} max={20} label={t("add.party")} />
        </div>
        <div className="space-y-1.5">
          <Label>{t("add.quote")}</Label>
          <NumberStepper value={q} onChange={setQuote} min={5} max={120} step={5} label={t("add.quote")} format={(v) => tr("minutes", { count: fmt.integer(v) })} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("add.estimate", { min: fmt.integer(estimate) })}</p>
      <div className="space-y-1.5">
        <Label htmlFor="wl-notes">{t("add.notes")}</Label>
        <Input id="wl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("add.notesPlaceholder")} />
      </div>
      <Button type="submit" className="w-full" disabled={!valid}>
        <Plus />
        {t("add.submit")}
      </Button>
    </form>
  );
}
