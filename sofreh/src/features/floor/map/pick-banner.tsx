"use client";

/** The instruction bar while a table is being picked on the map (move, merge, seat), with Cancel (Esc). */
import { ArrowRightLeft, Combine, Armchair, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useFormat } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { usePick } from "../use-pick";

export function PickBanner() {
  const t = useTranslations("floor.pick");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const { pick, candidates, commitMerge, cancel } = usePick();
  const tables = useDb((d) => d.tables);

  useEffect(() => {
    if (!pick) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, cancel]);

  if (!pick) return null;
  const code = (id: string) => fmt.digits(tables[id]?.code ?? "");
  const none = !candidates?.size;
  let icon = <Armchair className="size-4" />;
  let text: string;
  if (pick.kind === "move") {
    icon = <ArrowRightLeft className="size-4" />;
    text = none ? t("moveNone") : t("move", { table: code(pick.fromId) });
  } else if (pick.kind === "merge") {
    icon = <Combine className="size-4" />;
    text = none ? t("mergeNone", { table: code(pick.baseId) }) : t("merge", { table: code(pick.baseId) });
  } else {
    text = none ? t("seatNone", { n: pick.party }) : pick.name ? t("seatNamed", { name: pick.name, n: pick.party }) : t("seat", { n: pick.party });
  }

  return (
    <div role="status" className="pointer-events-auto absolute inset-x-3 top-3 z-10 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] animate-rise items-center gap-3 rounded-lg border bg-popover py-2 ps-3 pe-2 text-sm shadow-lg" data-nopan>
      <span className={none ? "text-warning-ink" : "text-success-ink"}>{icon}</span>
      <span className="min-w-0 font-medium">{text}</span>
      {pick.kind === "merge" ? (
        <Button size="sm" disabled={!pick.ids.length} onClick={commitMerge}>
          {t("mergeConfirm", { n: pick.ids.length + 1 })}
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" onClick={cancel} className="gap-1.5">
        <X />
        {tc("cancel")}
        <Kbd className="hidden sm:inline-flex">Esc</Kbd>
      </Button>
    </div>
  );
}
