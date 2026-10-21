// Structured data for search engines: the restaurant as a schema.org Restaurant, from the hero's settings.
// Put it once on the page that shows the hero: <SteakhouseJsonLd settings={heroSettings} />.

import type { HeroSettings } from "./hero-settings";

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function SteakhouseJsonLd({ settings, url }: { settings: HeroSettings; url?: string }) {
  const { brand } = settings;
  const data = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: brand.name,
    servesCuisine: brand.cuisine,
    priceRange: brand.priceRange,
    acceptsReservations: true,
    hasMenu: absolute(settings.menuUrl, url),
    telephone: brand.phone,
    foundingDate: String(brand.est),
    address: {
      "@type": "PostalAddress",
      streetAddress: brand.address.street,
      addressLocality: brand.address.locality,
      addressRegion: brand.address.region,
      postalCode: brand.address.postalCode,
      addressCountry: brand.address.country,
    },
    openingHoursSpecification: brand.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days.map((d) => DAY[d]),
      opens: h.open,
      closes: h.close === "24:00" ? "23:59" : h.close,
    })),
    ...(url ? { url } : {}),
  };
  // Escape "<" so the JSON can never close the script element.
  const json = JSON.stringify(data).replace(/</g, "\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

function absolute(href: string, base?: string): string {
  if (!base || /^https?:/.test(href)) return href;
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}
