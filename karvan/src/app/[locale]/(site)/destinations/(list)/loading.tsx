import { Skeleton } from "@/components/ui/skeleton"

/** The same boxes in the same places, so the cards land without a shift. */
export default function DestinationsLoading() {
  return (
    <div className="dest-index" aria-hidden="true" data-page-skeleton="">
      <div className="container-marketing dest-index-head">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-14 w-96 max-w-full" />
        <Skeleton className="mt-3 h-6 w-[32rem] max-w-full" />
      </div>
      <div className="container-marketing mt-8">
        <Skeleton className="h-11 w-full max-w-3xl rounded-full" />
        <ul className="dest-index-grid mt-8">
          {Array.from({ length: 8 }, (_, index) => (
            <li key={index}>
              <Skeleton className="aspect-4/5 rounded-card" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
