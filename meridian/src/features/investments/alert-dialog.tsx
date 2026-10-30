"use client"

import { BellRing } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Combobox } from "@/components/kit/combobox"
import { MoneyInput } from "@/components/kit/money-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { livePrice } from "@/hooks/use-live-quotes"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import type { CryptoPosition, EquityPosition } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatPrice } from "@/lib/format"

/**
 * "Set alert" (§12.10 header action and row menu): tell me when a holding's price goes above or below a level. From the
 * header it asks which holding first. The alert shows in the table and the detail sheet; nothing is sent in the demo.
 */
export function AlertDialog({
  book,
  open,
  onOpenChange,
  positions,
  position,
}: {
  book: "equities" | "crypto"
  open: boolean
  onOpenChange: (open: boolean) => void
  positions: (EquityPosition | CryptoPosition)[]
  /** The holding, when opened from its row; otherwise the dialog asks. */
  position?: EquityPosition | CryptoPosition | null
}) {
  const { entityId } = useWorkspace()
  const [id, setId] = React.useState<string | null>(null)
  const [direction, setDirection] = React.useState<"above" | "below">("above")
  const [price, setPrice] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const chosen = positions.find((candidate) => candidate.id === (position?.id ?? id))
  const current = chosen ? livePrice(chosen.id, chosen.price) : null

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      const alert = position?.holding.alert
      setId(position?.id ?? null)
      setDirection(alert?.direction ?? "above")
      setPrice(alert?.price ?? (position ? Number((livePrice(position.id, position.price) * 1.05).toPrecision(4)) : null))
      setError(null)
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!chosen) return setError("Choose a holding")
    if (!price || price <= 0) return setError("Enter a price above zero")
    if (current !== null && (direction === "above" ? price <= current : price >= current)) {
      return setError(`The price is ${formatPrice(current)} now: pick a level ${direction === "above" ? "above" : "below"} it`)
    }
    const undo = dataActions.setAlert(entityId, book, chosen.id, { direction, price, createdOn: workspaceDay(today()) })
    onOpenChange(false)
    toast(`Alert set on ${chosen.name}`, { description: `When the price goes ${direction} ${formatPrice(price)}`, action: { label: "Undo", onClick: undo } })
  }

  function remove() {
    if (!chosen) return
    const undo = dataActions.setAlert(entityId, book, chosen.id, undefined)
    onOpenChange(false)
    toast(`Alert on ${chosen.name} removed`, { action: { label: "Undo", onClick: undo } })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{chosen?.holding.alert ? "Edit price alert" : "Set price alert"}</DialogTitle>
          <DialogDescription>{chosen ? `${chosen.name} is at ${formatPrice(current ?? chosen.price)} now.` : "Get notified when a holding crosses a price."}</DialogDescription>
        </DialogHeader>
        <form id={`alert-${book}`} onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {!position && (
            <div className="flex flex-col gap-2">
              <Label htmlFor={`alert-holding-${book}`}>Holding</Label>
              <Combobox
                id={`alert-holding-${book}`}
                options={positions.map((candidate) => ({ value: candidate.id, label: candidate.name, description: candidate.symbol }))}
                value={id}
                onChange={(value) => {
                  setId(value)
                  const next = positions.find((candidate) => candidate.id === value)
                  if (next) setPrice(Number((livePrice(next.id, next.price) * 1.05).toPrecision(4)))
                }}
                placeholder="Choose a holding"
                searchPlaceholder="Search holdings"
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-small font-medium" id={`alert-direction-${book}`}>
              When the price goes
            </span>
            <SegmentedControl ariaLabel="When the price goes" fullWidth value={direction} onChange={setDirection} options={[{ value: "above", label: "Above" }, { value: "below", label: "Below" }]} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`alert-price-${book}`}>Price</Label>
            <MoneyInput id={`alert-price-${book}`} value={price} onChange={setPrice} decimals={book === "crypto" ? 8 : 2} placeholder="0.00" invalid={Boolean(error)} />
          </div>
          {error && <p className="text-caption text-negative-text">{error}</p>}
        </form>
        <DialogFooter className="gap-2">
          {chosen?.holding.alert && (
            <Button type="button" variant="ghost" onClick={remove} className="sm:mr-auto">
              Remove alert
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={`alert-${book}`}>
            <BellRing strokeWidth={1.75} />
            Save alert
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
