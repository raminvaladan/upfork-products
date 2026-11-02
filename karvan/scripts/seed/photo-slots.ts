import { journalPosts } from "../../src/lib/mock/content/journal"
import { tourBody } from "../../src/lib/mock/bodies"
import type { Db } from "../../src/lib/mock/db"

/** Every photo id the seed points at, by group, so P2b fetches exactly these and a slot can't dangle unseen. */

export async function collectPhotoSlots(db: Db) {
  const destinations = new Set<string>()
  const stays = new Set<string>()
  const activities = new Set<string>()
  const add = (id: string) => {
    if (id.startsWith("dest-")) destinations.add(id)
    else if (id.startsWith("stay-")) stays.add(id)
    else if (id.startsWith("activity-")) activities.add(id)
  }
  for (const destination of db.destinations) {
    for (const slot of ["cover", "landmark", "street", "food", "nature", "aerial"]) destinations.add(`dest-${destination.slug}-${slot}`)
  }
  for (const tour of db.tours) {
    tour.photoIds.forEach(add)
    const body = await tourBody(db, tour.id)
    body?.itinerary.forEach((day) => add(day.photoId))
    body?.highlights.forEach((item) => add(item.photoId))
  }
  for (const stay of db.stays) stay.photoIds.forEach(add)
  for (const extra of db.extras) add(extra.photoId)
  for (const review of db.reviews) review.photoIds.forEach(add)
  return {
    destinations: [...destinations].sort(),
    stays: [...stays].sort(),
    activities: [...activities].sort(),
    styles: db.travelStyles.map((style) => style.photoId).sort(),
    journal: journalPosts.map((post) => post.coverPhotoId).sort(),
  }
}
