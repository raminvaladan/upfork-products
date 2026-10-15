"use client";

/**
 * The 80 mm kitchen order ticket (KOT), one per station: station header, order number, table / server / time,
 * course separators, modifiers indented, allergy lines printed in reverse, RUSH / VIP flags and a REPRINT stamp.
 * Pure layout (`Kot`) plus a store-connected version (`OrderKot`) that splits an order by station.
 */
import { useLocale, useTranslations } from "next-intl";
import { createFormat } from "@/lib/format";
import type { Course, Customer, DiningTable, Order, OrderLine, Settings, StaffMember, Station } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";

const COURSES: Course[] = ["starter", "main", "dessert", "drink"];

export type KotProps = {
  order: Order;
  station?: Station;
  lines: OrderLine[];
  settings: Settings;
  server?: StaffMember;
  customer?: Customer;
  tables?: DiningTable[];
  reprint?: boolean;
  /** When these lines were fired (defaults to the latest sent time). */
  firedAt?: string;
  kot?: Partial<Pick<Settings["receipt"], "kotGroupByCourse" | "kotInvertAllergies" | "kotFontScale">>;
};

export function Kot({ order, station, lines, settings, server, customer, tables = [], reprint, firedAt, kot }: KotProps) {
  const t = useTranslations("print.kot");
  const tp = useTranslations("print");
  const td = useTranslations("data");
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const o = { ...settings.receipt, ...kot };
  const fmt = createFormat({ locale, digits, calendar: settings.calendar[locale], timeZone: settings.timezone, currency: order.currency });
  const L = (x: { en: string; fa: string } | undefined) => (x ? x[locale] || x.en : "");
  const name = (p?: { name: string; nameFa?: string }) => (p ? (locale === "fa" ? p.nameFa || p.name : p.name) : "");
  const at = firedAt ?? lines.map((l) => l.sentAt).filter(Boolean).sort().pop() ?? order.createdAt;
  const groups = o.kotGroupByCourse ? COURSES.map((c) => ({ c, lines: lines.filter((l) => l.course === c) })).filter((g) => g.lines.length) : [{ c: null, lines }];
  const inverted = o.kotInvertAllergies ? "bg-black text-white" : "border border-black";
  const codes = tables.map((x) => x.code).join(" + ");
  const allergies = customer?.allergies ?? [];

  return (
    <div className="relative bg-white px-[4mm] pt-[4mm] pb-[5mm] font-mono text-black" style={{ fontSize: `${12 * o.kotFontScale}px`, lineHeight: 1.4 }} dir={locale === "fa" ? "rtl" : "ltr"}>
      {reprint ? <div className="mb-2 border-2 border-black py-0.5 text-center text-[1.2em] font-bold tracking-[0.3em]">{tp("reprint")}</div> : null}
      <div className="bg-black py-1.5 text-center text-[1.35em] font-bold tracking-wide text-white uppercase">{station ? L(station.name) : t("all")}</div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-[2.4em] leading-none font-bold">{fmt.digits(`#${order.number}`)}</span>
        <span className="text-end text-[1.05em] font-bold uppercase">{td(`channel.${order.channel}`)}</span>
      </div>
      <div className="mt-1 space-y-0.5 text-[0.95em]">
        <div className="flex justify-between gap-2">
          <span>{codes ? `${t("table")} ${fmt.digits(codes)}` : (order.guestName ?? "")}</span>
          <span>{order.guests && order.channel === "dine_in" ? t("guests", { count: order.guests }) : ""}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{server ? `${t("server")}: ${name(server)}` : ""}</span>
          <span className="tabular-nums">{t("fired", { time: fmt.time(at) })}</span>
        </div>
      </div>
      {order.flags.includes("rush") || order.flags.includes("vip") ? (
        <div className="mt-2 flex gap-1.5">
          {order.flags.includes("rush") ? <span className="flex-1 bg-black py-0.5 text-center font-bold tracking-widest text-white">{t("rush")}</span> : null}
          {order.flags.includes("vip") ? <span className="flex-1 border-2 border-black py-0.5 text-center font-bold tracking-widest">{t("vip")}</span> : null}
        </div>
      ) : null}
      {allergies.length ? (
        <div className={`mt-2 px-1.5 py-1 font-bold ${inverted}`}>
          ⚠ {t("allergy")}: {allergies.map((a) => `${td(`allergen.${a.allergen}`)}${a.severity === "severe" ? " !!" : ""}`).join(locale === "fa" ? "، " : ", ")}
        </div>
      ) : null}
      {groups.map((g) => (
        <section key={g.c ?? "all"} className="mt-2">
          {g.c ? (
            <div className="my-1.5 flex items-center gap-2 text-[0.9em] font-bold tracking-widest uppercase">
              <span className="h-px flex-1 border-t border-dashed border-black" />
              {td(`course.${g.c}`)}
              <span className="h-px flex-1 border-t border-dashed border-black" />
            </div>
          ) : null}
          {g.lines.map((l) => (
            <div key={l.id} className={`py-0.5 ${l.voided ? "line-through opacity-60" : ""}`}>
              <div className="flex gap-2 text-[1.2em] font-bold">
                <span className="tabular-nums">{fmt.integer(l.qty)}×</span>
                <span className="min-w-0 flex-1">{L(l.nameSnapshot)}</span>
                {l.seat ? <span className="text-[0.75em] font-normal">{t("seat", { n: fmt.integer(l.seat) })}</span> : null}
              </div>
              {l.comboChoices?.map((c) => <div key={c.slotId} className="ps-6">· {L(c.nameSnapshot)}</div>)}
              {l.modifiers.map((m) => (
                <div key={`${m.groupId}:${m.optionId}`} className="ps-6">
                  + {L(m.nameSnapshot)}
                  {m.qty ? ` × ${fmt.integer(m.qty)}` : ""}
                </div>
              ))}
              {l.allergy ? <div className={`ms-6 mt-0.5 px-1 font-bold ${inverted}`}>⚠ {t("allergy")}{l.note ? `: ${l.note}` : ""}</div> : l.note ? <div className="ps-6 italic">» {l.note}</div> : null}
            </div>
          ))}
        </section>
      ))}
      <div className="mt-3 border-t border-dashed border-black pt-1 text-center text-[0.9em]">{t("items", { count: lines.filter((l) => !l.voided).reduce((s, l) => s + l.qty, 0) })}</div>
    </div>
  );
}

/** One ticket per station for an order: the last fired round ("latest") or everything sent ("all"). */
export function OrderKot({ orderId, reprint, scope = "latest", stationId, kot }: { orderId: string; reprint?: boolean; scope?: "latest" | "all"; stationId?: string; kot?: KotProps["kot"] }) {
  const order = useDb((d) => d.orders[orderId]);
  const settings = useDb((d) => d.settings);
  const stations = useDb((d) => d.stations);
  const staff = useDb((d) => d.staff);
  const customers = useDb((d) => d.customers);
  const tables = useDb((d) => d.tables);
  if (!order) return null;
  const sent = order.lines.filter((l) => l.sentAt && (l.itemId || l.comboId));
  const latest = sent.map((l) => l.sentAt!).sort().pop();
  const lines = scope === "latest" ? sent.filter((l) => l.sentAt === latest) : sent;
  const byStation = [...new Set(lines.map((l) => l.stationId))].filter((s) => !stationId || s === stationId);
  return (
    <div>
      {byStation.map((sid, i) => (
        <div key={sid}>
          {i > 0 ? <div className="border-t-2 border-dashed border-black/40 bg-white py-1 text-center text-[10px] text-black/50">✂</div> : null}
          <Kot
            order={order}
            station={stations[sid]}
            lines={lines.filter((l) => l.stationId === sid)}
            settings={settings}
            server={staff[order.serverId]}
            customer={order.customerId ? customers[order.customerId] : undefined}
            tables={(order.tableIds ?? []).map((id) => tables[id]).filter(Boolean)}
            reprint={reprint}
            firedAt={scope === "latest" ? latest : undefined}
            kot={kot}
          />
        </div>
      ))}
    </div>
  );
}
