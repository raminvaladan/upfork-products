"use client";

/**
 * "Walk-in": party size → the best free table to seat now, or pick one on the map (suitable tables pulse).
 * The page's "new" action (N).
 */
import { MapPinned, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat, useL } from "@/hooks/use-format";
import { getDb, simNow } from "@/store/db";
import { useDb } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { lightestWaiter, suitableTables } from "../selectors";
import { useFloorActions } from "../use-floor-actions";

export function WalkInButton({ onPick }: { onPick: () => void }) {
  const t = useTranslations("floor.walkIn");
  const fmt = useFormat();
  const l = useL();
  const [open, setOpen] = useState(false);
  const [party, setParty] = useState(2);
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const set = useFloorUi((s) => s.set);
  const actions = useFloorActions();
  const fits = suitableTables(tables, party).filter((x) => x.status === "available");
  const best = fits[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button data-page-new>
          <UserPlus />
          {t("button")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4 p-4">
        <div>
          <p className="text-sm font-semibold">{t("title")}</p>
          <p className="text-xs text-muted-foreground">{t("hint")}</p>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm">{t("party")}</span>
          <NumberStepper value={party} onChange={setParty} min={1} max={20} label={t("party")} />
        </div>
        {best ? (
          <div className="rounded-lg border bg-chip-success/50 p-3">
            <p className="text-xs text-muted-foreground">{t("bestFit")}</p>
            <p className="text-sm font-semibold">
              {fmt.digits(best.code)} · {l.t(zones[best.zoneId]?.name)} · {t("seats", { n: best.seats })}
            </p>
            <Button
              className="mt-2 w-full"
              onClick={() => {
                setOpen(false);
                void actions.seat(best.id, party, lightestWaiter(getDb(), simNow()));
              }}
            >
              {t("seatAt", { table: fmt.digits(best.code) })}
            </Button>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{t("noFit")}</p>
        )}
        <Button
          variant="outline"
          className="w-full"
          disabled={!fits.length}
          onClick={() => {
            setOpen(false);
            set({ pick: { kind: "seat", party } });
            onPick();
          }}
        >
          <MapPinned />
          {t("pickOnMap", { n: fits.length })}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
