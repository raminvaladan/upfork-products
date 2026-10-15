"use client";

/**
 * What can be done with a table right now, by its state: seat a walk-in, open it in the POS, move the party,
 * merge or split, print the check, request payment, mark it cleaned or take it out of service.
 */
import { ArrowRightLeft, Ban, Combine, CreditCard, ExternalLink, Printer, Sparkles, SplitSquareHorizontal, UserPlus, Wrench } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { PrintPreview } from "@/components/print/print-preview";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/hooks/use-format";
import type { DiningTable, Order } from "@/mock/types";
import { getDb, simNow } from "@/store/db";
import { useDb } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { isOccupied, lightestWaiter, mergeCandidates } from "../selectors";
import { useFloorActions } from "../use-floor-actions";
import { PrintCheck } from "./print-check";

function Action({ icon, children, onClick, tone = "outline", disabled }: { icon: ReactNode; children: ReactNode; onClick: () => void; tone?: "outline" | "default" | "soft-plum" | "soft-success"; disabled?: boolean }) {
  return (
    <Button variant={tone} className="h-auto min-h-10 justify-start py-2 text-start whitespace-normal" onClick={onClick} disabled={disabled}>
      {icon}
      <span className="min-w-0">{children}</span>
    </Button>
  );
}

export function PanelActions({ t: table, order, canAct, canPos, onPick }: { t: DiningTable; order?: Order; canAct: boolean; canPos: boolean; onPick: () => void }) {
  const t = useTranslations("floor.panel");
  const locale = useLocale();
  const fmt = useFormat();
  const actions = useFloorActions();
  const set = useFloorUi((s) => s.set);
  const tables = useDb((d) => d.tables);
  const [party, setParty] = useState(Math.min(Math.max(2, table.minParty), table.maxParty));
  const [printing, setPrinting] = useState(false);
  const busy = isOccupied(table) && !table.mergedInto;
  const free = table.status === "available" || table.status === "reserved";
  const merged = Object.values(tables).some((x) => x.mergedInto === table.id);
  const canMerge = mergeCandidates(tables, table.id).length > 0 && !table.mergedInto;
  const openPos = () => window.open(`/${locale}/pos?table=${table.id}`, "_blank", "noopener");

  if (table.mergedInto) {
    const main = tables[table.mergedInto];
    return (
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>{t("partOf", { table: fmt.digits(main?.code ?? "") })}</p>
        {canAct ? (
          <Button variant="outline" onClick={() => void actions.split(table.mergedInto!)}>
            <SplitSquareHorizontal />
            {t("split")}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{t("actions")}</h3>
      {free && canAct ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t("walkIn")}</p>
            <p className="text-xs text-muted-foreground">{t("walkInHint", { min: fmt.integer(table.minParty), max: fmt.integer(table.maxParty) })}</p>
          </div>
          <NumberStepper value={party} onChange={setParty} min={1} max={Math.max(table.maxParty, 1)} label={t("partySize")} size="sm" />
          <Button
            onClick={() => {
              void actions.seat(table.id, party, lightestWaiter(getDb(), simNow()));
            }}
          >
            <UserPlus />
            {t("seat")}
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {busy && canPos ? (
          <Action icon={<ExternalLink className="rtl:-scale-x-100" />} onClick={openPos} tone="default">
            {t("openPos")}
          </Action>
        ) : null}
        {busy && canAct ? (
          <Action
            icon={<ArrowRightLeft />}
            onClick={() => {
              set({ pick: { kind: "move", fromId: table.id } });
              onPick();
            }}
          >
            {t("move")}
          </Action>
        ) : null}
        {canAct && canMerge && (busy || free) ? (
          <Action
            icon={<Combine />}
            onClick={() => {
              set({ pick: { kind: "merge", baseId: table.id, ids: [] } });
              onPick();
            }}
          >
            {t("merge")}
          </Action>
        ) : null}
        {canAct && merged ? (
          <Action icon={<SplitSquareHorizontal />} onClick={() => void actions.split(table.id)}>
            {t("split")}
          </Action>
        ) : null}
        {busy && order ? (
          <Action icon={<Printer />} onClick={() => setPrinting(true)}>
            {t("printCheck")}
          </Action>
        ) : null}
        {busy && canAct && table.status !== "bill_requested" ? (
          <Action icon={<CreditCard />} onClick={() => void actions.requestBill(table.id)} tone="soft-plum">
            {t("requestPayment")}
          </Action>
        ) : null}
        {table.status === "cleaning" && canAct ? (
          <Action icon={<Sparkles />} onClick={() => void actions.clean(table.id)} tone="soft-success">
            {t("markCleaned")}
          </Action>
        ) : null}
        {canAct && (free || table.status === "cleaning") ? (
          <Action icon={<Ban />} onClick={() => void actions.setStatus(table.id, "out_of_service")}>
            {t("outOfService")}
          </Action>
        ) : null}
        {canAct && table.status === "out_of_service" ? (
          <Action icon={<Wrench />} onClick={() => void actions.setStatus(table.id, "available")} tone="soft-success">
            {t("backInService")}
          </Action>
        ) : null}
      </div>
      {!canAct ? <p className="text-xs text-muted-foreground">{t("readOnly")}</p> : null}
      {order ? (
        <PrintPreview open={printing} onOpenChange={setPrinting} title={t("printTitle", { table: fmt.digits(table.code) })} paper="80mm">
          <PrintCheck table={table} order={order} />
        </PrintPreview>
      ) : null}
      {busy && order === undefined && canPos ? (
        <p className="text-xs text-muted-foreground">
          {t("noOrderYet")}{" "}
          <button type="button" className="font-medium text-primary-ink underline-offset-4 hover:underline" onClick={openPos}>
            {t("startOrder")}
          </button>
        </p>
      ) : null}
    </section>
  );
}
