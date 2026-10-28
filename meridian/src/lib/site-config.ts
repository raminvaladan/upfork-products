/**
 * Domain of every demo e-mail address (avery.lund@…). `.example` is reserved (RFC 2606), so no demo address can ever
 * reach a real inbox. Put your own domain here.
 */
const emailDomain = "meridian.example"

/**
 * The product's name and links, in one place. Rename the product here and every
 * wordmark, page title, invoice and e-mail follows.
 */
export const siteConfig = {
  name: "Meridian",
  description:
    "Enterprise finance dashboard: cash, investments, obligations and invoicing in one calm workspace.",
  version: "1.0.0",
  emailDomain,
  links: {
    /** The sidebar's "Landing page" resource. Point it at your own marketing site. */
    landing: process.env.NEXT_PUBLIC_LANDING_URL ?? "https://upfork.dev",
    /** Resources → Documentation. */
    docs: process.env.NEXT_PUBLIC_DOCS_URL ?? "https://upfork.dev",
    /** Footer → Terms. */
    terms: process.env.NEXT_PUBLIC_TERMS_URL ?? "https://upfork.dev",
    /** Footer → Support (a mailbox at the demo domain until you set your own). */
    support: process.env.NEXT_PUBLIC_SUPPORT_URL ?? `mailto:support@${emailDomain}`,
  },
} as const

export type SiteConfig = typeof siteConfig
