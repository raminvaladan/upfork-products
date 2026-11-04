import { EditorialSkeleton } from "@/components/site/editorial/editorial-skeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function HelpLoading() {
  return (
    <EditorialSkeleton>
      <Skeleton className="h-14 rounded-card" />
    </EditorialSkeleton>
  )
}
