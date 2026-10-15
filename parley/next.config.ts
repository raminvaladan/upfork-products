import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // `npm run dev -- -H 0.0.0.0` serves the dev build to phones on the same Wi-Fi.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  images: {
    // The demo's photos and attachments are local files: next/image serves them as WebP/AVIF at the sizes asked.
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        // Rewritten under the same names only when scripts/fetch-avatars.mjs or make-media.mjs run again.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
      {
        source: "/emojibase/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, immutable" }],
      },
    ]
  },
}

export default nextConfig
