"use client"

import { CalendarClock } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { ArrowNext } from "@/components/icons/directional"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi } from "@/lib/api/ops"
import type { ISODate } from "@/lib/clock"
import { cn } from "@/lib/utils"

import { useOpsWrite, useProblem, useStaffId } from "./shared"

export type MoveRequest = { ref: string; departureId: string; fromDate: ISODate }

/**
 * The reschedule confirm (row 50): the new date's price and what it does to the schedule, read from `previewMove`, which runs the very
 * `requote` and `amendSchedule` the move then writes. A cheaper date leaves a refund waiting for its decision, and says so here first.
 */
export function MoveConfirm({ request, onClose, onDone }: { request: MoveRequest | null; onClose: () => void; onDone?: (ref: string) => void }) {
  const t = useTranslations("adminBookings.move")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const problem = useProblem()
  const preview = useApiQuery(["ops", "previewMove", request?.ref, request?.departureId], () => opsApi.previewMove(request?.ref as string, request?.departureId as string), { enabled: Boolean(request), retry: false, staleTime: 0 })
  const write = useOpsWrite((input: MoveRequest) => opsApi.move(input.ref, input.departureId, staffId))
  const data = preview.data
  const difference = data ? data.totalAfter - data.totalBefore : 0
  return (
    <Dialog open={Boolean(request)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg" data-move-confirm={request?.ref}>
        <DialogHeader>
          <DialogTitle>{t("title", { ref: request?.ref ?? "" })}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        {preview.isError ? (
          <p role="alert" className="kit-alert" data-move-problem="">
            {problem(preview.error)}
          </p>
        ) : !data || !request ? (
          <div className="grid gap-2" aria-hidden="true">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <div className="grid gap-3" data-move-preview="" data-move-total={data.totalAfter} data-move-refund={data.refundCents}>
            <p className="ops-move-dates">
              <span>{f.day(request.fromDate, "medium")}</span>
              <ArrowNext aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <strong>{f.day(data.departure.startDate, "medium")}</strong>
            </p>
            <dl className="ops-facts">
              <div>
                <dt>{t("before")}</dt>
                <dd className="dt-num">{f.moneyExact(data.totalBefore)}</dd>
              </div>
              <div>
                <dt>{t("after")}</dt>
                <dd className="dt-num font-semibold">{f.moneyExact(data.totalAfter)}</dd>
              </div>
              <div>
                <dt>{t("difference")}</dt>
                <dd className={cn("dt-num", difference < 0 && "text-success-text")}>{difference === 0 ? t("same") : `${difference > 0 ? "+" : "−"}${f.moneyExact(Math.abs(difference))}`}</dd>
              </div>
              <div>
                <dt>{t("seatsLeft")}</dt>
                <dd className="dt-num">{f.number(data.departure.seatsLeft)}</dd>
              </div>
            </dl>
            <p className="text-[0.8125rem]" data-move-outcome="">
              {data.refundCents > 0 ? t("refund", { amount: f.moneyExact(data.refundCents) }) : data.dueAfter > 0 ? t("due", { amount: f.moneyExact(data.dueAfter) }) : t("paidUp")}
            </p>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("keep")}
          </Button>
          <Button
            type="button"
            disabled={!data || write.isPending}
            autoFocus
            onClick={() => {
              if (!request) return
              void write.run(request).then(() => {
                toast.success(t("done", { ref: request.ref, date: f.day(data?.departure.startDate ?? request.fromDate, "medium") }), { description: data && data.refundCents > 0 ? t("doneRefund", { amount: f.moneyExact(data.refundCents) }) : undefined })
                onDone?.(request.ref)
                onClose()
              })
            }}
            data-move-submit=""
          >
            {t("submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The keyboard's way to move a booking (§14): the tour's other dates with room, as a list of buttons. The same confirm follows. */
export function MovePicker({ bookingRef, fromDate, dates, onPick, compact }: { bookingRef: string; fromDate: ISODate; dates: readonly { id: string; startDate: ISODate; seatsLeft: number; priceCents: number }[]; onPick: (request: MoveRequest) => void; compact?: boolean }) {
  const t = useTranslations("adminBookings.move")
  const f = useConsoleFormat()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" size={compact ? "sm" : "default"} data-move-picker={bookingRef} />}>
        <CalendarClock aria-hidden="true" className="size-4" />
        {t("pick")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-1 p-1.5" data-move-dates={bookingRef}>
        {dates.length === 0 ? (
          <p className="px-2 py-3 text-[0.8125rem] text-muted-foreground">{t("noDates")}</p>
        ) : (
          <ul className="grid max-h-72 gap-0.5 overflow-y-auto" aria-label={t("datesLabel")}>
            {dates.map((date) => (
              <li key={date.id}>
                <button
                  type="button"
                  className="ops-date-option"
                  onClick={() => {
                    setOpen(false)
                    onPick({ ref: bookingRef, departureId: date.id, fromDate })
                  }}
                  data-move-date={date.id}
                >
                  <span className="min-w-0 flex-1 truncate">{f.day(date.startDate, "medium")}</span>
                  <span className="dt-num text-xs text-muted-foreground">{t("seats", { count: date.seatsLeft })}</span>
                  <span className="dt-num text-xs font-semibold">{f.money(date.priceCents)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
