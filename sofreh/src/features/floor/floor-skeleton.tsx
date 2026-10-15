import { Skeleton } from "@/components/ui/skeleton";

/** Matches the floor page's layout (header, zone tabs and stats, map card and rail) so nothing jumps. */
export function FloorSkeleton() {
  return (
    <div aria-busy className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
        <Skeleton className="h-8 w-[30rem] max-w-full" />
        <Skeleton className="h-9 w-[28rem] max-w-full" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-[calc(100svh-16rem)] min-h-[460px] flex-1 rounded-lg" />
        <Skeleton className="hidden h-[calc(100svh-16rem)] min-h-[460px] w-[300px] rounded-lg xl:block" />
      </div>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="flex h-[calc(100svh-12rem)] min-h-[480px] gap-3" aria-busy>
      <Skeleton className="hidden w-52 rounded-lg md:block" />
      <Skeleton className="flex-1 rounded-lg" />
      <Skeleton className="hidden w-72 rounded-lg lg:block" />
    </div>
  );
}
