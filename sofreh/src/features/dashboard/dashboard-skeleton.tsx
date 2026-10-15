import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { spanClass, tabletClass, WIDGETS } from "./layout";

const heights: Record<string, string> = {
  kpis: "h-[142px]",
  pulse: "h-[440px]",
  service: "h-[440px]",
  dish: "h-[330px]",
  topDishes: "h-[330px]",
  channels: "h-[330px]",
  busy: "h-[330px]",
  payments: "h-[330px]",
  goal: "h-[330px]",
  liveOrders: "h-[470px]",
  sentiment: "h-[470px]",
  attention: "h-[470px]",
  insights: "h-[300px]",
  staff: "h-[300px]",
};

/** The dashboard while the restaurant loads: the same grid, so nothing jumps when it arrives. */
export function DashboardSkeleton() {
  return (
    <div className="pb-4" aria-busy>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-9 w-72" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
      <div className="@container">
        <div className="grid grid-cols-1 gap-4 @min-[40rem]:grid-cols-2 @min-[60rem]:grid-cols-12">
          {WIDGETS.map((w) =>
            w.id === "kpis" ? (
              <div key={w.id} className="col-span-full grid grid-cols-2 gap-3 @min-[40rem]:grid-cols-3 @min-[40rem]:gap-4 @min-[66rem]:grid-cols-6">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-[142px] rounded-lg" />
                ))}
              </div>
            ) : (
              <Skeleton key={w.id} className={cn("rounded-lg", heights[w.id], spanClass[w.span], tabletClass(w.span))} />
            ),
          )}
        </div>
      </div>
    </div>
  );
}
