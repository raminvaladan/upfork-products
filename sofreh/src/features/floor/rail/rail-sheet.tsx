"use client";

/** On phones and small tablets the rail opens as a sheet from the header ("Arrivals 4 · 3"). */
import { CalendarClock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useFormat } from "@/hooks/use-format";
import { RailContent, useRailData } from "./floor-rail";

export function RailSheet({ onPick }: { onPick: () => void }) {
  const t = useTranslations("floor.rail");
  const fmt = useFormat();
  const [open, setOpen] = useState(false);
  const { arriving, waiting } = useRailData();
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <CalendarClock />
        <span className="tabular-nums">
          {fmt.integer(arriving.length)} · {fmt.integer(waiting.length)}
        </span>
        <span className="sr-only">{t("title")}</span>
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-sm">
          <SheetHeader className="border-b">
            <SheetTitle>{t("title")}</SheetTitle>
            <SheetDescription>{t("description")}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto bg-muted/30 p-4">
            <RailContent
              onPick={() => {
                setOpen(false);
                onPick();
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
