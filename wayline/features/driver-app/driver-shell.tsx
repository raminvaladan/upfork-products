"use client"

import { useEffect } from "react"
import { useData } from "@/lib/data/store"
import { Shimmer } from "@/components/system/states"

/** The driver app has no admin shell: it boots the demo data itself and fills the viewport. */
export function DriverShell({ children }: { children: React.ReactNode }) {
  const boot = useData((s) => s.boot)
  useEffect(() => boot(), [boot])
  return <div className="min-h-dvh bg-background text-foreground">{children}</div>
}

/** Loading state shaped like the app (and the phone frame on larger screens). */
export function DriverAppSkeleton() {
  return (
    <div className="flex min-h-dvh items-center justify-center md:dot-grid md:p-8" aria-busy="true" aria-label="Loading the driver app">
      <div className="flex h-dvh w-full flex-col gap-4 p-4 md:h-[min(844px,calc(100dvh-64px))] md:w-[390px] md:rounded-[54px] md:border-[12px] md:border-foreground md:bg-background md:p-5 md:pt-10 dark:md:border-border-strong">
        <div className="flex items-center gap-3">
          <Shimmer className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Shimmer className="h-3.5 w-32" />
            <Shimmer className="h-3 w-24" />
          </div>
        </div>
        <Shimmer className="h-24 w-full rounded-[18px]" />
        <Shimmer className="h-48 w-full rounded-[18px]" />
        {Array.from({ length: 4 }, (_, i) => (
          <Shimmer key={i} className="h-16 w-full rounded-[14px]" />
        ))}
      </div>
    </div>
  )
}
