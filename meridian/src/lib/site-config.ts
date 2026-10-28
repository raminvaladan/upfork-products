/**
 * The product's name and links, in one place. Rename the product here and every
 * wordmark, page title, invoice and e-mail follows.
 */
export const siteConfig = {
  name: "Meridian",
  description:
    "Enterprise finance dashboard: cash, investments, obligations and invoicing in one calm workspace.",
  version: "1.0.0",
  links: {
    /** The sidebar's "Landing page" resource. Point it at your own marketing site. */
    landing: process.env.NEXT_PUBLIC_LANDING_URL ?? "https://upfork.dev",
  },
} as const

export type SiteConfig = typeof siteConfig
