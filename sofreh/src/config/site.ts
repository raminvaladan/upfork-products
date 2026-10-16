/**
 * Everything a buyer changes first: the product name, links, demo behaviour and the sample-data seed.
 */
export const site = {
  name: "Sofreh",
  nameFa: "سفره",
  tagline: { en: "The restaurant operating system", fa: "سیستم عامل رستوران" },
  description: {
    en: "Back office, POS, kitchen display, floor plan, reservations, menu, inventory, guests and finance — in one warm, bilingual interface.",
    fa: "دفتر، صندوق فروش، نمایشگر آشپزخانه، نقشهٔ سالن، رزرو، منو، انبار، مهمانان و امور مالی — در یک رابط گرم و دوزبانه.",
  },
  version: "1.0",
  url: "https://sofreh.example",
  /** Where "Get this template" points. */
  purchaseUrl: "https://upfork.dev/products/sofreh-restaurant-pos-template",
  supportEmail: "support@sofreh.example",
  demo: {
    /** Shows the live pill, the demo panel (Shift + D), demo credentials and the simulation. */
    enabled: true,
    /** The seed for the sample restaurant: the same number always builds the same data. */
    seed: 1405,
    /** The demo opens mid-service at this local time on today's date ("HH:mm"); null = the real time. */
    startTime: "20:12" as string | null,
    defaultSpeed: 1 as 1 | 5 | 20,
    credentials: { email: "sara@golnar.example", password: "saffron-hour" },
  },
  /** Show the "Pages" group (auth, errors, onboarding, design system) in the sidebar. */
  showcasePages: true,
  /** Bump when the shape of the sample data changes: saved demo data from an older version is dropped. */
  dataVersion: 3,
} as const;

export type Site = typeof site;
