/**
 * The product's name and links, in one place. Rename the product here and every
 * wordmark, page title, invoice and e-mail follows.
 */
export const siteConfig = {
  name: "Meridian",
  description:
    "Enterprise finance dashboard: cash, investments, obligations and invoicing in one calm workspace.",
  version: "1.0.0",
  /**
   * Domain of every demo e-mail address (alex.morgan@…). `.example` is reserved (RFC 2606), so no demo address
   * can ever reach a real inbox. Put your own domain here.
   */
  emailDomain: "meridian.example",
  links: {
    /** The sidebar's "Landing page" resource. Point it at your own marketing site. */
    landing: process.env.NEXT_PUBLIC_LANDING_URL ?? "https://upfork.dev",
  },
} as const

export type SiteConfig = typeof siteConfig
