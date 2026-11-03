import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { Skeleton } from "@/components/ui/skeleton"

/** The hero's box and the name's place, on the night colour, so the page arrives without moving. */
export default function DestinationLoading() {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      <HeaderOverPhoto />
      <div className="dest-hero bg-night">
        <div className="dest-hero-words container-marketing">
          <Skeleton className="h-24 w-2/3 bg-night-foreground/10" />
          <Skeleton className="mt-3 h-6 w-1/2 bg-night-foreground/10" />
        </div>
      </div>
      <div className="dest-page">
        <div className="container-marketing dest-intro">
          <Skeleton className="h-48 rounded-card" />
          <Skeleton className="h-72 rounded-card" />
        </div>
      </div>
    </div>
  )
}
