import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** The back-office app. The POS, kitchen display and guest menu install separately (public/manifest-*.webmanifest). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: site.name,
    short_name: site.name,
    description: site.description.en,
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#1C1713",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "POS", url: "/pos", icons: [{ src: "/icons/shortcut-pos.png", sizes: "96x96" }] },
      { name: "Kitchen display", url: "/kds", icons: [{ src: "/icons/shortcut-kds.png", sizes: "96x96" }] },
      { name: "Guest menu", url: "/m/t-04", icons: [{ src: "/icons/shortcut-menu.png", sizes: "96x96" }] },
    ],
  };
}
