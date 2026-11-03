import { Skeleton } from "@/components/ui/skeleton"

/** The route, the card and the summary's boxes. */
export default function PlanLoading() {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      <div className="container-marketing dest-index-head">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-14 w-96 max-w-full" />
      </div>
      <div className="container-marketing plan-columns mt-6">
        <Skeleton className="h-[34rem] rounded-card" />
        <Skeleton className="h-[34rem] rounded-card max-lg:hidden" />
      </div>
    </div>
  )
}
