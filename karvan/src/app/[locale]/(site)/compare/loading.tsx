import { CompareSkeleton } from "@/components/site/compare/compare-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

/** The heading's box, then the table's. */
export default function CompareLoading() {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      <div className="container-marketing dest-index-head">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-14 w-96 max-w-full" />
      </div>
      <CompareSkeleton />
    </div>
  )
}
