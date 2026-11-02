import type { TravelIconName } from "@/components/icons/travel"
import type { TravelStyle } from "@/lib/schemas/common"

/** One icon per travel style, the same in the menu, the palette and the style pages. */
export const STYLE_ICONS: Record<TravelStyle, TravelIconName> = {
  adventure: "mountain",
  cultural: "iwan",
  beach: "palm",
  honeymoon: "sunrise",
  wildlife: "binoculars",
  family: "backpack",
  wellness: "lantern",
  luxury: "ship",
}
