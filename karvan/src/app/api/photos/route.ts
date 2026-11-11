import { photoLibrary } from "@/lib/api/photos.server"

/**
 * The site's own photographs as the console's media picker reads them (P7c's gallery, P7f's media library): id, category, size and alt text
 * in both languages. A static file made once, fetched when someone opens a picker, so no client bundle carries `image-meta.json`
 * (`pnpm images:check --bundle`). The picker adds no photograph: the 60 MB budget is the repo's, and these are what the site has.
 */
export const dynamic = "force-static"

export function GET() {
  return Response.json(photoLibrary(), { headers: { "Cache-Control": "public, max-age=3600" } })
}
