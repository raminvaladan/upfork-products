"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Goes back when there's history in this tab, otherwise to the live map. */
export function BackButton({ className }: { className?: string }) {
  const router = useRouter()
  return (
    <Button
      variant="outline"
      className={className}
      onClick={() => {
        if (window.history.length > 1) router.back()
        else router.push("/live-map")
      }}
    >
      <ArrowLeft className="rtl:-scale-x-100" /> Back
    </Button>
  )
}
