import { Skeleton } from "@/components/ui/skeleton"

/** The tour page's shape while it comes: the same boxes in the same places, so nothing moves when it arrives. */
export default function TourLoading() {
  return (
    <div className="tour-page" aria-hidden="true" data-tour-skeleton="">
      <div className="container-marketing pt-5 sm:pt-6">
        <Skeleton className="mb-3 h-5 w-64 max-w-full" />
        <Skeleton className="tour-skeleton-gallery rounded-card" />
      </div>
      <div className="container-marketing tour-columns pt-16">
        <div className="flex min-w-0 flex-col gap-4">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full rounded-card" />
        </div>
        <div className="max-lg:hidden">
          <Skeleton className="h-[34rem] rounded-card" />
        </div>
      </div>
    </div>
  )
}
