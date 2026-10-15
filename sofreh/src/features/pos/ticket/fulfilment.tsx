"use client";

import { Clock3, MapPin, Phone, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormat, useL } from "@/hooks/use-format";
import { iso } from "@/lib/time";
import type { PosDraft } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { uid } from "@/store/persist";
import { isChargeLine } from "../lib/draft-math";
import { feeLine } from "../lib/lines";
import { editTicket, useRegisterId } from "../use-pos";
import { etaFor } from "../use-ticket-actions";

const ASAP = "asap";

/** Takeaway and delivery: name and phone (required), delivery address and zone (fee, minimum, ETA), pickup time. */
export function Fulfilment({ draft }: { draft: PosDraft }) {
  const t = useTranslations("pos.fulfilment");
  const l = useL();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const zones = useDb((d) => d.settings.ordering.deliveryZones);
  const now = useNow(60_000);
  const locked = !!draft.orderId;
  const slots = useMemo(() => {
    const start = Math.ceil((now + 20 * 60_000) / (15 * 60_000)) * 15 * 60_000;
    return Array.from({ length: 12 }, (_, i) => start + i * 15 * 60_000);
  }, [now]);
  if (draft.channel !== "takeaway" && draft.channel !== "delivery") return null;
  const zone = zones.find((z) => z.id === draft.deliveryZoneId);

  const setZone = (id: string) =>
    editTicket(registerId, (dr) => {
      const z = zones.find((x) => x.id === id);
      dr.deliveryZoneId = id;
      dr.lines = dr.lines.filter((x) => !isChargeLine(x));
      if (z && z.fee > 0) dr.lines.push(feeLine(uid("fee"), z.name, z.fee));
    });

  const field = "h-11 ps-9 text-base md:text-sm";
  return (
    <div className="grid grid-cols-2 gap-2 border-b bg-muted/30 px-3 py-3">
      <label className="relative col-span-1">
        <span className="sr-only">{t("name")}</span>
        <UserRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={draft.guestName ?? ""} disabled={locked} onChange={(e) => editTicket(registerId, (dr) => void (dr.guestName = e.target.value))} placeholder={`${t("name")} *`} className={field} aria-required />
      </label>
      <label className="relative col-span-1">
        <span className="sr-only">{t("phone")}</span>
        <Phone className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={draft.guestPhone ?? ""} disabled={locked} onChange={(e) => editTicket(registerId, (dr) => void (dr.guestPhone = e.target.value))} placeholder={`${t("phone")} *`} className={field} dir="ltr" inputMode="tel" aria-required />
      </label>
      {draft.channel === "delivery" ? (
        <>
          <label className="relative col-span-2">
            <span className="sr-only">{t("address")}</span>
            <MapPin className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={draft.deliveryAddress ?? ""} disabled={locked} onChange={(e) => editTicket(registerId, (dr) => void (dr.deliveryAddress = e.target.value))} placeholder={`${t("addressPlaceholder")} *`} className={field} aria-required />
          </label>
          <Select value={draft.deliveryZoneId ?? ""} onValueChange={setZone} disabled={locked}>
            <SelectTrigger className="col-span-2 h-11 w-full" aria-label={t("zone")}>
              <SelectValue placeholder={`${t("zone")} *`} />
            </SelectTrigger>
            <SelectContent>
              {zones.map((z) => (
                <SelectItem key={z.id} value={z.id} className="min-h-11">
                  <span className="font-medium">{l.t(z.name)}</span>
                  <span className="ms-2 text-xs text-muted-foreground">{t("zoneFee", { fee: fmt.money(z.fee), min: fmt.money(z.minOrder) })}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {zone ? (
            <p className="col-span-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 className="size-3.5" />
              {t("eta", { min: fmt.integer(etaFor(zone.radiusKm)) })} · {t("zoneFee", { fee: fmt.money(zone.fee), min: fmt.money(zone.minOrder) })}
            </p>
          ) : null}
        </>
      ) : (
        <Select
          value={draft.pickupAt ?? ASAP}
          disabled={locked}
          onValueChange={(v) => editTicket(registerId, (dr) => void (dr.pickupAt = v === ASAP ? undefined : v))}
        >
          <SelectTrigger className="col-span-2 h-11 w-full" aria-label={t("pickup")}>
            <Clock3 className="size-4 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ASAP} className="min-h-11">
              {t("pickup")} · {t("asap")}
            </SelectItem>
            {slots.map((s) => (
              <SelectItem key={s} value={iso(s)} className="min-h-11 tabular-nums">
                {t("at", { time: fmt.time(s) })}
              </SelectItem>
            ))}
            {draft.pickupAt && !slots.some((s) => iso(s) === draft.pickupAt) ? (
              <SelectItem value={draft.pickupAt} className="min-h-11">
                {t("at", { time: fmt.time(draft.pickupAt) })}
              </SelectItem>
            ) : null}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
