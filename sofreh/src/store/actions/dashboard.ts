/**
 * Dashboard actions: promote the dish of the day on the POS (hero tile) or pin it on the guest QR menu.
 * Stored on `settings.featured`; toggling the same dish again removes it.
 */
import { audit, me, type D } from "./util";

export type FeatureSpot = "pos" | "guestMenu";

export function toggleFeatured(d: D, spot: FeatureSpot, itemId: string): boolean {
  const item = d.items[itemId];
  if (!item) return false;
  const featured = (d.settings.featured ??= {});
  const on = featured[spot] !== itemId;
  if (on) featured[spot] = itemId;
  else delete featured[spot];
  const where = spot === "pos" ? { en: "the POS", fa: "صندوق فروش" } : { en: "the guest menu", fa: "منوی مهمان" };
  audit(
    d,
    me(),
    on ? "menu.feature" : "menu.unfeature",
    on ? { en: `featured ${item.name.en} on ${where.en}`, fa: `${item.name.fa} را در ${where.fa} برجسته کرد` } : { en: `removed ${item.name.en} from ${where.en}`, fa: `${item.name.fa} را از ${where.fa} برداشت` },
    { type: "item", id: item.id, label: item.name.en },
  );
  return on;
}
