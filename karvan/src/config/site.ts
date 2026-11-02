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
    // Fictional. The operator sits in Istanbul (brief §10.1); phone numbers use the reserved 555-01xx range (DECISIONS B13).
    address: {
      en: "Meşrutiyet Caddesi 41, Beyoğlu, 34430 İstanbul",
      fa: "استانبول، بی‌اوغلو، خیابان مشروطیت، شمارهٔ ۴۱",
    },
    phone: "+1 555 0142",
    whatsapp: "+1 555 0143",
    email: "hello@karvan.example",
    tursabLicense: "TRSB-20418",
    iataNumber: "33-2 0418 7",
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
  },
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
} as const
