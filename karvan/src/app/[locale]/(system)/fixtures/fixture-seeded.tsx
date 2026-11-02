"use client"

import { resetDemoData } from "@/lib/api/operations"
import { useCreateBooking, useDemoDataIsPersistent, useHasOverlayChanges, useTourDepartures, type Seed } from "@/lib/api/hooks"
import { useToday } from "@/lib/clock-react"
import { formatMoney } from "@/lib/currency"
import { formatDay, formatNumber, formatRelativeDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { DepartureView } from "@/lib/mock/selectors/core"

type Props = {
  locale: Locale
  tourId: string
  title: string
  samples: { day: string; range: string; money: string }
  seed: Seed<DepartureView[]>
}

/** Every formatted value appears twice: from the server's props and computed here, so a mismatch would show in hydration. */
export function SeededClient({ locale, tourId, title, samples, seed }: Props) {
  const today = useToday()
  const dirty = useHasOverlayChanges()
  const persistent = useDemoDataIsPersistent()
  const { data, isFetching } = useTourDepartures(tourId, seed)
  const book = useCreateBooking()
  const rows = data ?? seed.data
  const firstFree = rows.find((row) => row.seatsLeft >= 2 && row.startDate > today)
  return (
    <main>
      <h1>{title}</h1>
      <p data-testid="today">{today}</p>
      <p data-testid="seed-day">{seed.day}</p>
      <p data-testid="dirty">{String(dirty)}</p>
      <p data-testid="fetching">{String(isFetching)}</p>
      <p data-testid="persistent">{String(persistent)}</p>
      <p data-testid="sample-day">{samples.day}</p>
      <p data-testid="client-day">{formatDay(locale, seed.day, "long")}</p>
      <p data-testid="sample-money">{samples.money}</p>
      <p data-testid="client-money">{formatMoney(locale, 248000, { currency: locale === "fa" ? "IRT" : "USD" })}</p>
      <button
        type="button"
        data-testid="book"
        onClick={() =>
          firstFree &&
          book.mutate({
            customerId: "cus-sara-ahmadi",
            departureId: firstFree.id,
            adults: 2,
            children: 0,
            infants: 0,
            travelerIds: ["trv-sara", "trv-sara-kaveh"],
            singleRooms: 0,
            extraIds: [],
            pay: "deposit",
            method: "card",
          })
        }
      >
        book
      </button>
      <button type="button" data-testid="reset" onClick={() => resetDemoData()}>
        reset
      </button>
      <p data-testid="booked">{book.data?.id ?? ""}</p>
      <p data-testid="book-error">{book.error?.message ?? ""}</p>
      <table>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid="departure" data-id={row.id} data-start={row.startDate} data-seats={row.seatsLeft}>
              <td>{formatDay(locale, row.startDate)}</td>
              <td>{formatRelativeDay(locale, row.startDate, today)}</td>
              <td>{formatNumber(locale, row.seatsLeft)}</td>
              <td>{formatMoney(locale, row.effectivePriceCents, { currency: locale === "fa" ? "IRT" : "USD" })}</td>
              <td>{row.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
