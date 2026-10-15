"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import type { MenuItem, OrderLine } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { groupsOf, itemLine } from "../lib/lines";
import { usePosUi } from "../state";
import { editTicket, useDraft, useRegisterId } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { ModifierGroupTiles } from "./modifier-group";
import { SheetExtras } from "./sheet-extras";
import { SheetInfo } from "./sheet-info";
import { SheetFrame } from "./sheet-frame";
import { useModifierState } from "./use-modifier-state";

/** The modifier sheet: opened by tapping a dish with choices, or by editing a ticket line. */
export function ModifierSheet() {
  const t = useTranslations("pos.modifiers");
  const l = useL();
  const sheet = usePosUi((s) => s.sheet);
  const set = usePosUi((s) => s.set);
  const item = useDb((d) => (sheet ? d.items[sheet.itemId] : undefined));
  const draft = useDraft();
  const line = sheet?.lineId ? draft.lines.find((x) => x.id === sheet.lineId && !x.sentAt) : undefined;
  return (
    <SheetFrame open={!!sheet && !!item} onOpenChange={(o) => !o && set({ sheet: null })} title={item ? l.t(item.name) : ""} description={item ? l.t(item.description) : undefined} closeLabel={t("close")}>
      {item ? <SheetBody key={`${item.id}:${sheet?.lineId ?? "new"}`} item={item} line={line} /> : null}
    </SheetFrame>
  );
}

function SheetBody({ item, line }: { item: MenuItem; line?: OrderLine }) {
  const t = useTranslations("pos.modifiers");
  const l = useL();
  const fmt = useFormat();
  const groupsById = useDb((d) => d.modifierGroups);
  const registerId = useRegisterId();
  const draft = useDraft();
  const set = usePosUi((s) => s.set);
  const { addLine, checkStock } = useTicketActions();
  const channel = draft.channel === "qr" ? "dine_in" : draft.channel;
  const m = useModifierState(item, groupsById, line, channel);
  const groups = groupsOf(item, groupsById);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const hero = useRef<HTMLDivElement>(null);
  const [shake, setShake] = useState<string | null>(null);

  const build = (): OrderLine | null => {
    if (m.invalid) {
      const g = m.invalid;
      refs.current[g.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
      setShake(`${g.id}:${Date.now()}`);
      toast.error(t("missing", { group: l.t(g.name) }));
      return null;
    }
    if (!line && !checkStock(item, m.qty)) return null;
    return itemLine(item, groupsById, m.selection, { id: line?.id ?? uid("ln"), qty: m.qty, note: m.note, allergy: m.allergy, seat: m.seat, course: m.course, channel });
  };

  const commitLine = (another: boolean) => {
    const next = build();
    if (!next) return;
    if (line) {
      editTicket(registerId, (dr) => {
        const i = dr.lines.findIndex((x) => x.id === line.id);
        if (i >= 0) dr.lines[i] = { ...next, unitPrice: line.unitPrice, discount: line.discount };
      });
      set({ sheet: null });
      return;
    }
    addLine(next, hero.current?.querySelector("[data-hero]") ?? hero.current);
    if (another) {
      m.reset();
      toast.success(t("addedAnother", { name: l.t(item.name) }));
    } else set({ sheet: null });
  };

  const shakeOf = (id: string) => (shake?.startsWith(`${id}:`) || m.full?.startsWith(`${id}:`) ? (shake ?? m.full) : null);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        <div ref={hero} className="md:w-[340px] md:shrink-0 md:overflow-y-auto md:border-e">
          <SheetInfo item={item} m={m} />
        </div>
        <div className="flex-1 space-y-6 px-4 pt-5 pb-6 md:overflow-y-auto md:px-6 md:pt-8 md:[&>section:first-child>header]:pe-12">
          {groups.map((g) => (
            <ModifierGroupTiles
              key={`${g.id}:${shakeOf(g.id) ?? ""}`}
              ref={(el) => void (refs.current[g.id] = el)}
              group={g}
              sel={m.selection}
              invalid={m.invalid?.id === g.id && !!shake}
              shake={!!shakeOf(g.id)}
              onToggle={(o) => m.toggle(g, o)}
              onQty={(o, q) => m.setOptionQty(g.id, o, q)}
            />
          ))}
          <SheetExtras item={item} m={m} guests={draft.channel === "dine_in" ? draft.guests : 0} customerId={draft.customerId} />
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t bg-card/80 px-4 py-3 backdrop-blur md:flex-nowrap md:px-5">
        <NumberStepper value={m.qty} onChange={m.setQty} min={1} max={50} size="lg" label={t("qty")} />
        {!line ? (
          <Button variant="outline" size="2xl" className="hidden sm:inline-flex" onClick={() => commitLine(true)}>
            {t("addAnother")}
          </Button>
        ) : null}
        <Button size="2xl" className="min-w-0 flex-1" aria-disabled={!!m.invalid} data-invalid={m.invalid ? "" : undefined} onClick={() => commitLine(false)} style={m.invalid ? { opacity: 0.55 } : undefined}>
          <span className="truncate">{line ? t("update", { price: fmt.money(m.total) }) : t("add", { price: fmt.money(m.total) })}</span>
        </Button>
      </footer>
    </div>
  );
}
