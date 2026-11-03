import { Skeleton } from "@/components/ui/skeleton"

/** The table's shape while it comes, in its own file: a route's `loading` shouldn't bring the whole page's code with it. */
export function CompareSkeleton() {
  return (
    <div className="container-marketing" aria-hidden="true" data-compare-skeleton="">
      <div className="flex h-11 items-center gap-3">
        <Skeleton className="h-6 w-11 rounded-full" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="compare-skeleton-grid mt-4">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="aspect-4/3 rounded-control" />
        ))}
      </div>
      <Skeleton className="mt-4 h-96 rounded-card" />
    </div>
  )
}
