"use client";

import { useTranslations } from "next-intl";
import { Fragment, useMemo } from "react";
import { PrintPreview } from "@/components/print/print-preview";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Allergen, Course, Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { modPrefix, seesAll, stationOfItem, ticketLines } from "./model";
import { lineAllergic } from "./ticket-lines";

const courseOrder: Course[] = ["drink", "starter", "main", "dessert"];

/** The kitchen order ticket (80 mm), as this station sees it. */
function Kot({ order, station }: { order: Order; station: string }) {
  const t = useTranslations("kds.kot");
  const tCourse = useTranslations("data.course");
  const tCh = useTranslations("data.channel");
  const tAllergen = useTranslations("data.allergen");
  const l = useL();
  const fmt = useFormat();
  const now = useNow(1000);
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const receipt = useDb((d) => d.settings.receipt);
  const table = useDb((d) => (order.tableIds?.[0] ? d.tables[order.tableIds[0]] : undefined));
  const server = useDb((d) => d.staff[order.serverId]);
  const customer = useDb((d) => (order.customerId ? d.customers[order.customerId] : undefined));
  const lines = useMemo(() => ticketLines(order, station, items), [order, station, items]);
  const allergies = useMemo(() => new Set<Allergen>(customer?.allergies.map((a) => a.allergen) ?? []), [customer]);
  const groups = receipt.kotGroupByCourse
    ? courseOrder.map((c) => [c, lines.filter((x) => x.course === c)] as const).filter(([, g]) => g.length)
    : [[null, lines] as const];
  const where = table ? table.code : customer ? l.name(customer) : (order.guestName ?? "");
  return (
    <div
      className="px-4 py-5 font-sans text-[13px] leading-snug text-black"
      style={{ zoom: receipt.kotFontScale }}
      dir={l.fa ? "rtl" : "ltr"}
    >
      <p className="text-center text-[11px] tracking-[0.2em] uppercase">
        {seesAll(station) ? t("allStations") : l.t(stations[station]?.name)}
      </p>
      <p className="mt-1 text-center font-mono text-[34px] leading-none font-bold">{fmt.digits(`#${order.number}`)}</p>
      <p className="mt-2 text-center text-[15px] font-bold">
        {tCh(order.channel)} · <bdi>{where}</bdi>
        {order.guests && table ? ` · ${t("guests", { n: order.guests })}` : ""}
      </p>
      <div className="mt-2 flex justify-between border-y border-dashed border-black py-1.5 text-[11px]">
        <span>{server ? t("server", { name: l.name(server) }) : null}</span>
        <span className="tabular-nums">{now ? fmt.time(now) : ""}</span>
      </div>
      {order.flags.length ? (
        <p className="mt-2 text-center text-[12px] font-bold tracking-wider uppercase">
          {order.flags.map((f) => t(`flag.${f}`)).join(" · ")}
        </p>
      ) : null}
      {customer && allergies.size ? (
        <p
          className={cn(
            "mt-2 px-2 py-1 text-[12px] font-bold",
            receipt.kotInvertAllergies ? "bg-black text-white" : "border border-black",
          )}
        >
          {t("allergies", { list: customer.allergies.map((a) => tAllergen(a.allergen)).join(l.fa ? "، " : ", ") })}
        </p>
      ) : null}
      {groups.map(([course, group]) => (
        <Fragment key={course ?? "all"}>
          {course ? (
            <p className="mt-3 border-b border-black pb-0.5 text-[11px] font-bold tracking-[0.15em] uppercase">
              {tCourse(course)}
            </p>
          ) : null}
          <ul className="mt-1.5 space-y-1.5">
            {group.map((ln) => {
              const allergic = lineAllergic(ln, items, allergies);
              const kids =
                ln.comboChoices?.filter(
                  (c) => seesAll(station) || stationOfItem(items, c.itemId, ln.stationId) === station,
                ) ?? [];
              return (
                <li
                  key={ln.id}
                  className={cn(
                    allergic && receipt.kotInvertAllergies && "bg-black px-1 text-white",
                    allergic && !receipt.kotInvertAllergies && "border border-black px-1",
                  )}
                >
                  <p className="flex gap-2 text-[15px] font-bold">
                    <span className="w-6 shrink-0 tabular-nums">{fmt.integer(ln.qty)}×</span>
                    <span>
                      {allergic ? "⚠ " : ""}
                      {l.t(ln.nameSnapshot)}
                    </span>
                  </p>
                  {kids.map((c) => (
                    <p key={c.slotId} className="ps-8">
                      ▸ {l.t(items[c.itemId]?.name ?? c.nameSnapshot)}
                    </p>
                  ))}
                  {ln.modifiers.map((m) => (
                    <p key={m.optionId} className="ps-8">
                      {t(
                        `prefix.${modPrefix(m.nameSnapshot) === "+" ? "plus" : modPrefix(m.nameSnapshot) === "–" ? "less" : "no"}`,
                      )}{" "}
                      {l.t(m.nameSnapshot)}
                      {m.qty && m.qty > 1 ? ` ×${fmt.integer(m.qty)}` : ""}
                    </p>
                  ))}
                  {ln.note ? <p className="ps-8 italic">“{ln.note}”</p> : null}
                </li>
              );
            })}
          </ul>
        </Fragment>
      ))}
      {order.notes ? <p className="mt-3 border-t border-dashed border-black pt-1.5 italic">“{order.notes}”</p> : null}
      <p className="mt-4 text-center text-[10px] tracking-widest">— {t("end")} —</p>
    </div>
  );
}

export function KotPreview({
  order,
  station,
  onClose,
}: {
  order: Order | undefined;
  station: string;
  onClose: () => void;
}) {
  const t = useTranslations("kds.kot");
  return (
    <PrintPreview
      open={!!order}
      onOpenChange={(o) => !o && onClose()}
      title={t("title", { number: String(order?.number ?? "") })}
      paper="80mm"
    >
      {order ? <Kot order={order} station={station} /> : null}
    </PrintPreview>
  );
}
