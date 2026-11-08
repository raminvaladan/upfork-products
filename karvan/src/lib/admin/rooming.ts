/**
 * The rooming list (§10.5's generator, P7b): who sleeps where, worked out from each booking's own party and what it paid for, never across
 * bookings (strangers don't share unless they asked to). A hotel reads it: names as on the passport (Latin), room types in a hotel's words,
 * cots for infants, and a line for every seat whose name hasn't come yet. Pure and deterministic, so the same departure gives the same list,
 * on screen, in the CSV and in the PDF. Open question for Ramin: these rules.
 */

export type RoomType = "double" | "twin" | "single" | "triple" | "family" | "share"

export type RoomingInput = {
  bookingId: string
  adults: number
  children: number
  infants: number
  singleRooms: number
  /** Named travelers in the booking's order, the first being who booked. */
  travelers: { id: string; name: string; kind: "adult" | "child" | "infant"; relationship: string; gender: "female" | "male"; dietary: readonly string[] }[]
}

export type RoomGuest = { id: string | null; name: string | null; kind: "adult" | "child" | "infant"; dietary: readonly string[] }
export type Room = { number: number; type: RoomType; bookingId: string; guests: RoomGuest[]; cot: boolean }

/** Each seat, named when a traveler is, else waiting for its name; adults first, then children, then infants. */
function seatsOf(input: RoomingInput) {
  const take = (kind: RoomGuest["kind"], count: number) => {
    const named = input.travelers.filter((traveler) => traveler.kind === kind)
    return Array.from({ length: count }, (_, index): RoomGuest & { relationship: string } => {
      const traveler = named[index]
      return traveler ? { id: traveler.id, name: traveler.name, kind, dietary: traveler.dietary, relationship: traveler.relationship } : { id: null, name: null, kind, dietary: [], relationship: "" }
    })
  }
  return { adults: take("adult", input.adults), children: take("child", input.children), infants: take("infant", input.infants) }
}

export function generateRooming(bookings: readonly RoomingInput[]): Room[] {
  const rooms: Room[] = []
  for (const booking of bookings) {
    const { adults, children, infants } = seatsOf(booking)
    const list: Omit<Room, "number">[] = []
    // Who paid for a room alone: the last adults named, so a couple who booked together stays together.
    const alone = adults.splice(adults.length - Math.min(booking.singleRooms, adults.length))
    for (let index = 0; index < adults.length; index += 2) {
      const group = adults.slice(index, index + 2)
      // An adult left over who didn't pay for a room alone shares a twin: the hotel's "twin share", matched by the guide.
      list.push({ type: group.length === 2 ? (group.some((guest) => guest.relationship === "spouse") ? "double" : "twin") : "share", bookingId: booking.bookingId, guests: group, cot: false })
    }
    for (const guest of alone) list.push({ type: "single", bookingId: booking.bookingId, guests: [guest], cot: false })
    // Children and infants sleep in their party's first room, which becomes a triple or a family room; an infant asks for a cot.
    const host = list[0]
    if (host && (children.length > 0 || infants.length > 0)) {
      host.guests = [...host.guests, ...children, ...infants]
      host.cot = infants.length > 0
      const beds = host.guests.filter((guest) => guest.kind !== "infant").length
      host.type = beds >= 4 ? "family" : beds === 3 ? "triple" : host.type === "share" || host.type === "single" ? "twin" : host.type
    }
    for (const room of list) rooms.push({ ...room, number: rooms.length + 1, guests: room.guests.map(({ id, name, kind, dietary }) => ({ id, name, kind, dietary })) })
  }
  return rooms
}

/** How many rooms of each type, for the hotel's first line. */
export const roomCounts = (rooms: readonly Room[]) => rooms.reduce<Partial<Record<RoomType, number>>>((counts, room) => ({ ...counts, [room.type]: (counts[room.type] ?? 0) + 1 }), {})
