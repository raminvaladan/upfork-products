import { Skeleton } from "@/components/ui/skeleton"

import { CheckoutHeader } from "./checkout-header"

/** A step's column while its code arrives: the height of a real step, so the summary beside it never moves and the page never jumps. */
export function StepSkeleton() {
  return (
    <div className="flex flex-col gap-4" data-step-skeleton="" aria-hidden="true">
      <Skeleton className="h-9 w-2/3 rounded-control" />
      <Skeleton className="h-5 w-full rounded-control" />
      <Skeleton className="h-96 w-full rounded-card" />
      <Skeleton className="h-44 w-full rounded-card" />
      <Skeleton className="h-12 w-40 rounded-control" />
    </div>
  )
}

export function CheckoutSkeleton() {
  return (
    <>
      <CheckoutHeader />
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-checkout-skeleton="">
        <div className="checkout-columns">
          <div className="min-w-0">
            <StepSkeleton />
          </div>
          <aside className="checkout-side max-lg:hidden" aria-hidden="true">
            <Skeleton className="h-[34rem] w-full rounded-card" />
          </aside>
        </div>
      </main>
    </>
  )
}
