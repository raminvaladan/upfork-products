import { EditorialSkeleton } from "@/components/site/editorial/editorial-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function ArticleLoading() {
  return (
    <EditorialSkeleton>
      <Skeleton className="aspect-video w-full rounded-media lg:aspect-[21/9]" />
    </EditorialSkeleton>
  )
}
