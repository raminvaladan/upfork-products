/**
 * The catalog's states and views (P7c), with no imports: the console's pages and the book's selectors both read them, and a page may not
 * import the book (brief §0.1).
 */
export type TourState = "published" | "draft" | "scheduled" | "archived"
export const TOUR_VIEWS = ["all", "published", "draft", "scheduled", "signature", "archived"] as const
export type TourView = (typeof TOUR_VIEWS)[number]
