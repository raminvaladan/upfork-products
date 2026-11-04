import type { MetadataRoute } from "next"

import { alternatesOf, publicEntries } from "@/lib/site/sitemap-data.server"

/** Every public page in both languages with its `hreflang` pair, from the registry: nothing here is typed, and `next start` serves it as a file the proxy's matcher leaves alone. */
export const revalidate = 86_400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await publicEntries()
  return entries.flatMap(({ path }) => {
    const languages = alternatesOf(path)
    return [
      { url: languages.en, alternates: { languages: { ...languages, "x-default": languages.en } } },
      { url: languages.fa, alternates: { languages: { ...languages, "x-default": languages.en } } },
    ]
  })
}
