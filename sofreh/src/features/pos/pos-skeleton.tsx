import { Skeleton } from "@/components/ui/skeleton";

/** The register's shape while the restaurant loads: top bar, rail, dish grid and ticket. */
export function PosSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy>
      <div className="flex h-16 shrink-0 items-center gap-3 border-b px-3 md:px-4">
        <Skeleton className="size-10 rounded-xl" />
        <Skeleton className="h-11 w-56 rounded-lg md:w-80" />
        <Skeleton className="hidden h-11 w-32 rounded-full lg:block" />
        <Skeleton className="hidden h-11 w-32 rounded-full lg:block" />
        <div className="ms-auto flex gap-2">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[112px] shrink-0 flex-col items-center gap-4 border-e py-4 xl:flex">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <Skeleton className="size-14 rounded-full" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
          <Skeleton className="h-11 w-full max-w-xl rounded-lg" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 pt-6 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className="h-[196px] rounded-xl" />
            ))}
          </div>
        </div>
        <div className="hidden w-[360px] shrink-0 flex-col gap-3 border-s p-4 lg:flex xl:w-[420px]">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <div className="mt-auto space-y-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
