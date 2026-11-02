/** The pictures the Photography section of /design-system shows. A plain module, not inside the "use client" section: a server page reads these ids to fetch the alt texts, and a constant exported from a client file reaches a server component as a reference (docs/LESSONS.md P2b.8). */
export const DS_PHOTOS = {
  crops: "dest-isfahan-cover",
  hero: "hero-1",
  card: "dest-santorini-cover",
} as const
