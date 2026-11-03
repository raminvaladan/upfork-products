import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { Skeleton } from "@/components/ui/skeleton"

/** The hero's box and the first section's, so nothing moves when the page arrives. */
export default function StyleLoading() {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      <HeaderOverPhoto />
      <div className="style-hero bg-night">
        <div className="dest-hero-words container-marketing">
          <Skeleton className="h-24 w-2/3 bg-night-foreground/10" />
          <Skeleton className="mt-3 h-6 w-1/2 bg-night-foreground/10" />
        </div>
      </div>
      <div className="dest-page">
        <div className="container-marketing style-intro">
          <Skeleton className="h-48 rounded-card" />
          <Skeleton className="h-72 rounded-card" />
        </div>
      </div>
    </div>
  )
}
