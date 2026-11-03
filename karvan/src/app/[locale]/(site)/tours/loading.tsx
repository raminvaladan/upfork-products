import { Skeleton } from "@/components/ui/skeleton"

/** The list's shape while a navigation brings it: same columns, same card boxes, so the real one lands without a shift. */
export default function ToursLoading() {
  return (
    <div className="tours-page" aria-hidden="true" data-tours-skeleton="">
      <div className="container-marketing pt-6 sm:pt-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-12 w-72 max-w-full" />
      </div>
      <div className="container-marketing listing-columns pt-20 pb-16">
        <div className="max-lg:hidden">
          <Skeleton className="h-[36rem] rounded-card" />
        </div>
        <ul className="listing-grid">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <Skeleton className="h-[26rem] rounded-card" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
