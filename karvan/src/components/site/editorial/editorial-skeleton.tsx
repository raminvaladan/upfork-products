import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { Skeleton } from "@/components/ui/skeleton"

/**
 * The boxes a page's own head and body will take, so the swap moves nothing: `.site-main` is a screen tall already (DECISIONS P4c.22), and a marker for a photo header comes first when the page has one.
 */
export function EditorialSkeleton({ overPhoto, children }: { overPhoto?: boolean; children?: React.ReactNode }) {
  return (
    <div aria-hidden="true" data-page-skeleton="">
      {overPhoto ? <HeaderOverPhoto /> : null}
      {overPhoto ? (
        <Skeleton className="h-[34rem] w-full rounded-none" />
      ) : (
        <div className="container-marketing dest-index-head">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-14 w-[28rem] max-w-full" />
          <Skeleton className="mt-2 h-5 w-[36rem] max-w-full" />
        </div>
      )}
      <div className="container-marketing mt-8 pb-16">{children ?? <Skeleton className="h-96 rounded-card" />}</div>
    </div>
  )
}
