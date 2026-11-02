import type { DestinationCore } from "@/lib/schemas/catalog"

export const oceaniaCore: DestinationCore[] = [
  {
    id: "dst-queenstown",
    slug: "queenstown",
    region: "oceania",
    name: { en: "Queenstown", fa: "کوئینزتاون" },
    country: { en: "New Zealand", fa: "نیوزیلند" },
    countryCode: "nz",
    coords: { lat: -45.0312, lng: 168.6626 },
    currency: "NZD",
    language: { en: "English and Māori", fa: "انگلیسی و مائوری" },
    timezone: "Pacific/Auckland",
    bestMonths: [1, 2, 3, 4, 7, 8, 12],
    tagline: {
      en: "A lake town under the Remarkables, a long day's drive from Milford Sound.",
      fa: "شهری کنار دریاچه و پای کوه، با یک روز رانندگی تا میلفورد ساوند.",
    },
    costPerDayUsd: 360,
  },
  {
    id: "dst-sydney",
    slug: "sydney",
    region: "oceania",
    name: { en: "Sydney", fa: "سیدنی" },
    country: { en: "Australia", fa: "استرالیا" },
    countryCode: "au",
    coords: { lat: -33.8688, lng: 151.2093 },
    currency: "AUD",
    language: { en: "English", fa: "انگلیسی" },
    timezone: "Australia/Sydney",
    bestMonths: [3, 4, 5, 9, 10, 11, 12],
    tagline: {
      en: "A city that commutes by ferry and swims before work.",
      fa: "شهری که با قایق سر کار می‌رود و پیش از کار شنا می‌کند.",
    },
    costPerDayUsd: 380,
  },
]
