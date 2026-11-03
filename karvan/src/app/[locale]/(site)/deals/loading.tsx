import { Skeleton } from "@/components/ui/skeleton"

/** The banner's and the grid's boxes, so the page lands without a shift. */
export default function DealsLoading() {
  return (
    <div className="deals-page" aria-hidden="true" data-page-skeleton="">
      <div className="container-marketing dest-index-head">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-14 w-80 max-w-full" />
      </div>
      <div className="container-marketing">
        <Skeleton className="h-11 w-full max-w-3xl rounded-full" />
        <Skeleton className="deals-banner mt-5" />
        <ul className="deals-grid">
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-[26rem] rounded-card" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
