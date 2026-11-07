/**
 * The one place the product name is written (docs/BUILD-RULES.md). Everything else reads it from here, so a buyer
 * renames the template by editing this file. The company and all its details are fictional.
 */
export const siteConfig = {
  name: { en: "Karvan", fa: "کاروان" },
  tagline: { en: "Journeys, beautifully orchestrated.", fa: "سفرهایی که زیبا هماهنگ شده‌اند." },
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:6600",
  company: {
    legalName: { en: "Karvan Journeys Ltd.", fa: "شرکت سفرهای کاروان" },
    /** The operator's name in the console's workspace switcher (§10.1: "Karvan Journeys — Istanbul office"). */
    shortName: { en: "Karvan Journeys", fa: "سفرهای کاروان" },
    // Fictional. The operator sits in Istanbul (brief §10.1); phone numbers use the reserved 555-01xx range (DECISIONS B13).
    address: {
      en: "Meşrutiyet Caddesi 41, Beyoğlu, 34430 İstanbul",
      fa: "استانبول، بی‌اوغلو، خیابان مشروطیت، شمارهٔ ۴۱",
    },
    phone: "+1 555 0142",
    whatsapp: "+1 555 0143",
    email: "hello@karvan.example",
    /** Invented, and in no real body's format: nothing here may read as a claim about a real licensing body. */
    licence: "KJ-20418",
    /** The founder's `joinedYearsAgo` in the book. About's timeline counts from it. */
    foundedYearsAgo: 9,
    /** What the footer says, as data: the contact page's slots and its open-now line read these. Days are 0 Sunday to 6 Saturday. */
    hours: { days: [1, 2, 3, 4, 5, 6], open: 9, close: 18, zone: "Europe/Istanbul" },
    /** The desk's reply time, DECISIONS P2a.11. */
    replyWorkingDays: 1,
    offices: [
      {
        id: "istanbul",
        name: { en: "Istanbul, head office", fa: "استانبول، دفتر مرکزی" },
        address: { en: "Meşrutiyet Caddesi 41, Beyoğlu, 34430 İstanbul", fa: "استانبول، بی‌اوغلو، خیابان مشروطیت، شمارهٔ ۴۱" },
        phone: "+1 555 0142",
        lat: 41.0312,
        lng: 28.9744,
      },
      {
        id: "isfahan",
        name: { en: "Isfahan, trip desk", fa: "اصفهان، میز طراحی سفر" },
        address: { en: "Chaharbagh Abbasi Street 212, Isfahan", fa: "اصفهان، خیابان چهارباغ عباسی، شمارهٔ ۲۱۲" },
        phone: "+1 555 0144",
        lat: 32.6465,
        lng: 51.6673,
      },
    ],
  },
  /**
   * Where money would go. **Sample values, deliberately broken:** the address and the IBAN each fail their own checksum (`tests/unit/checkout.spec.ts` proves it), so a buyer who forgets to change them can't send anybody's money to a real wallet or account. Replace both, and only then is this a live site.
   */
  payment: {
    usdtTrc20: "TSAMPLEADDRESSDoNotSendKarvanDemo1",
    bank: {
      iban: "TR00 SAMP LE00 0000 0000 0000 00",
      beneficiary: { en: "Karvan Journeys Ltd.", fa: "شرکت سفرهای کاروان" },
      bankName: { en: "Sample Bank (not a real bank)", fa: "بانک نمونه (بانک واقعی نیست)" },
    },
  },
  social: {
    instagram: "https://www.instagram.com/",
    youtube: "https://www.youtube.com/",
    tiktok: "https://www.tiktok.com/",
    x: "https://x.com/",
    pinterest: "https://www.pinterest.com/",
    whatsapp: "https://www.whatsapp.com/",
  },
  links: {
    get: process.env.NEXT_PUBLIC_LANDING_URL || "https://upfork.dev/products/nextjs-travel-agency-booking-template",
    /** A real status page, if the site has one: the error page links to it. Null shows no status link rather than an invented one. */
    status: (process.env.NEXT_PUBLIC_STATUS_URL || null) as string | null,
  },
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
} as const
