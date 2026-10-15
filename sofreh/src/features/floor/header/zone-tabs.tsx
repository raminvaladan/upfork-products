"use client";

/** Zone tabs with live occupancy (occupied / tables), "All" first. Scrolls sideways on a phone. */
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { sortedZones, zoneCounts } from "../selectors";

export function ZoneTabs({ value, onChange }: { value: string; onChange: (zone: string) => void }) {
  const t = useTranslations("floor");
  const l = useL();
  const fmt = useFormat();
  const zones = useDb((d) => d.zones);
  const tables = useDb((d) => d.tables);
  const counts = useMemo(() => zoneCounts(tables), [tables]);
  const options = [{ id: "all", name: t("zones.all") }, ...sortedZones(zones).map((z) => ({ id: z.id, name: l.t(z.name), color: z.color }))].map((z) => {
    const c = counts[z.id] ?? { occupied: 0, total: 0 };
    return {
      value: z.id,
      label: (
        <span className="flex items-center gap-1.5">
          {"color" in z ? <span className="size-2 rounded-full" style={{ background: z.color as string }} aria-hidden /> : null}
          {z.name}
        </span>
      ),
      count: `${fmt.integer(c.occupied)}/${fmt.integer(c.total)}`,
    };
  });
  return (
    <div className="-mx-1 max-w-full overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
      <Segmented value={zones[value] || value === "all" ? value : "all"} onChange={onChange} options={options} label={t("zones.label")} />
    </div>
  );
}
