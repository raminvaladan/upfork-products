import { Skeleton } from "@/components/kit/states"
import { cn } from "@/lib/utils"

/**
 * Route-level loading states (§12.23): the page header, the KPI strip and cards shaped like the page that is coming, so
 * a navigation never flashes an empty panel. Each route's loading.tsx picks the layout that matches its page.
 */
export type RouteSkeletonLayout = "overview" | "table" | "detail" | "form" | "settings" | "lists"

function Header({ actions = 2 }: { actions?: number }) {
  return (
    <div className="mb-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: actions }, (_, index) => (
          <Skeleton key={index} className={cn("h-9 rounded-md", index === actions - 1 ? "w-36" : "w-24")} />
        ))}
      </div>
    </div>
  )
}

function Card({ className, lines = 4 }: { className?: string; lines?: number }) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-xl border bg-card p-card shadow-xs", className)}>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-56 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} className="h-9 w-full" />
        ))}
      </div>
    </div>
  )
}

function Kpis() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 xl:gap-5">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className={cn("flex h-32 flex-col gap-3 rounded-xl border bg-card p-card shadow-xs max-sm:p-4", index === 0 && "surface-hero")}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

export function RouteSkeleton({ layout }: { layout: RouteSkeletonLayout }) {
  return (
    <div className="flex flex-col gap-4 xl:gap-5" aria-busy="true" data-slot="route-skeleton">
      <span className="sr-only" role="status">
        Loading the page
      </span>
      <Header actions={layout === "settings" ? 0 : layout === "form" || layout === "detail" ? 3 : 2} />
      {layout === "settings" ? (
        <div className="grid gap-4 lg:grid-cols-12 xl:gap-5">
          <div className="flex flex-col gap-2 lg:col-span-3">
            {[0, 1, 2, 3, 4, 5, 6].map((index) => (
              <Skeleton key={index} className="h-9 w-full rounded-lg" />
            ))}
          </div>
          <div className="flex flex-col gap-4 lg:col-span-9 xl:gap-5">
            <Card lines={4} />
            <Card lines={2} />
          </div>
        </div>
      ) : layout === "detail" || layout === "form" ? (
        <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
          <div className="flex flex-col gap-4 xl:col-span-8 xl:gap-5">
            {layout === "detail" ? <Skeleton className="h-144 w-full rounded-xl" /> : [5, 4, 3].map((lines) => <Card key={lines} lines={lines} />)}
          </div>
          <div className="flex flex-col gap-4 xl:col-span-4 xl:gap-5">
            <div className="flex h-44 flex-col gap-3 rounded-xl border p-card shadow-xs surface-hero">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-10 w-40" />
            </div>
            <Card lines={3} />
          </div>
        </div>
      ) : (
        <>
          <Kpis />
          {layout === "overview" && (
            <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
              <Card className="xl:col-span-8" lines={6} />
              <Card className="xl:col-span-4" lines={6} />
            </div>
          )}
          {layout === "lists" && (
            <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
              <Card className="xl:col-span-7" lines={6} />
              <Card className="xl:col-span-5" lines={6} />
            </div>
          )}
          <Card lines={layout === "table" ? 8 : 5} />
        </>
      )}
    </div>
  )
}
