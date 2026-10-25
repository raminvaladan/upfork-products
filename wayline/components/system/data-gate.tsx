"use client"

import { useEffect } from "react"
import { useData } from "@/lib/data/store"
import { Button } from "@/components/ui/button"
import { RotateCcw } from "lucide-react"

/** Boots the demo data (seed + saved changes) and shows `fallback` until it's ready. */
export function DataGate({ children, fallback }: { children: React.ReactNode; fallback: React.ReactNode }) {
  const status = useData((s) => s.status)
  const error = useData((s) => s.error)
  const boot = useData((s) => s.boot)
  useEffect(() => boot(), [boot])
  if (status === "error")
    return (
      <div role="alert" className="mx-auto mt-24 max-w-md rounded-[var(--radius)] border bg-surface p-6 text-center">
        <p className="font-semibold">The demo data couldn&apos;t load</p>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <Button
          className="mt-4"
          onClick={() => {
            try {
              localStorage.removeItem("wayline:changes:v1")
              localStorage.removeItem("wayline:anchor:v1")
            } catch {}
            location.reload()
          }}
        >
          <RotateCcw /> Reset demo data and reload
        </Button>
      </div>
    )
  if (status !== "ready") return <>{fallback}</>
  return <>{children}</>
}

export function useReady() {
  return useData((s) => s.status === "ready")
}
