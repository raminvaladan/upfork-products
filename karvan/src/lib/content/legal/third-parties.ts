import type { LocalizedText } from "@/lib/schemas/common"

/** Every outside host a browser on this site calls by itself. A unit test reads the source for hosts a page fetches from and fails if one isn't here. Links a person chooses to follow aren't calls, and Privacy says so in words. */
export const THIRD_PARTIES: { host: string; what: LocalizedText; when: LocalizedText }[] = [
  {
    host: "tiles.openfreemap.org",
    what: { en: "The live map's style and tiles, drawn from OpenStreetMap data", fa: "ظاهر و کاشی‌های نقشهٔ زنده، از داده‌های OpenStreetMap" },
    when: { en: "Only when a live map opens on a page. Until then the map is a picture drawn by this site. That server sees your IP address, as any server you connect to does.", fa: "فقط وقتی نقشهٔ زنده در صفحه باز شود. تا آن موقع نقشه تصویری است که خود این سایت کشیده. آن سرور نشانی IP شما را می‌بیند، مثل هر سروری که به آن وصل می‌شوید." },
  },
]
