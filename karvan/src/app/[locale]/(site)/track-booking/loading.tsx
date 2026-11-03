import { Skeleton } from "@/components/ui/skeleton"

/** The heading's and the form's boxes. */
export default function TrackLoading() {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      <div className="container-marketing dest-index-head">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-14 w-96 max-w-full" />
      </div>
      <div className="container-marketing mt-6">
        <Skeleton className="h-80 max-w-xl rounded-card" />
      </div>
    </div>
  )
}
