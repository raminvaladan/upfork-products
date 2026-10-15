import { Skeleton } from "@/components/ui/skeleton";

/** A report while data or code loads: header, toolbar, four figures, a chart and a table. */
export function ReportSkeleton({ bodyOnly }: { bodyOnly?: boolean }) {
  const body = (
    <div className="space-y-4" aria-busy>
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[106px] rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-[360px] rounded-lg" />
      <Skeleton className="h-[320px] rounded-lg" />
    </div>
  );
  if (bodyOnly) return body;
  return (
    <div className="pb-6">
      <div className="mb-6 space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-8 w-32" />
          <Skeleton className="ms-auto h-8 w-28" />
        </div>
      </div>
      {body}
    </div>
  );
}
