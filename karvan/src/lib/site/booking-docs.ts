import { addDays, type ISODate } from "@/lib/clock"
import type { TourCardData } from "@/lib/site/tour-card-data"

/**
 * What a booking's three documents and its calendar file read. One shape for the success page and `/track-booking`, filled from the booking's own rows, so a PDF can't say a number the page doesn't. No imports with weight: the PDF kit itself only arrives on a click.
 */

/** A tour's words for the success page and its rail: a file per tour per language (`/api/checkout/<locale>/after/<tourId>`). */
export type BookingDocTour = {
  id: string
  slug: string
  title: string
  photoId: string
  startCity: string
  endCity: string
  place: string
  days: number
  freeCancellation: boolean
  rail: TourCardData[]
  railReason: "place" | "also"
  railPlace: string
}

const ICS_DOMAIN = "karvan.example"

/** RFC 5545's escapes for a text value. A line break goes last, or its backslash would be doubled. */
export const icsEscape = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")

const encoder = new TextEncoder()

/**
 * Folds a content line at 75 octets, as the format counts them, and never inside a character: a Persian letter is two bytes and a cut one becomes two question marks. Each continuation starts with a space, which counts toward its 75.
 */
export function icsFold(line: string) {
  const parts: string[] = []
  let current = ""
  let size = 0
  for (const character of line) {
    const bytes = encoder.encode(character).length
    if (size + bytes > 75) {
      parts.push(current)
      current = " "
      size = 1
    }
    current += character
    size += bytes
  }
  parts.push(current)
  return parts.join("\r\n")
}

const icsDay = (day: ISODate) => day.replace(/-/g, "")

/** `uid` tells one booking's events apart (a trip page offers each day on its own, P6a); it defaults to the reference. */
export type IcsEvent = { ref: string; title: string; description: string; location: string; start: ISODate; end: ISODate; url: string; stamp: string; uid?: string }

/**
 * One booking as a whole-day event. DTEND is exclusive, so a trip ending on the 18th says the 19th, and the calendar draws the trip's real length. The UID comes from the reference, so importing it twice updates one event. The stamp is passed in: this file doesn't read a clock.
 */
export function buildIcs(event: IcsEvent) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Karvan Journeys//Karvan booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid ?? event.ref}@${ICS_DOMAIN}`,
    `DTSTAMP:${event.stamp.replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
    `DTSTART;VALUE=DATE:${icsDay(event.start)}`,
    `DTEND;VALUE=DATE:${icsDay(addDays(event.end, 1))}`,
    `SUMMARY:${icsEscape(event.title)}`,
    `LOCATION:${icsEscape(event.location)}`,
    `DESCRIPTION:${icsEscape(event.description)}`,
    `URL:${event.url}`,
    "STATUS:CONFIRMED",
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return `${lines.map(icsFold).join("\r\n")}\r\n`
}

/** Saves text as a file, in a way that works for a blob on a LAN link too. */
export function saveFile(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
