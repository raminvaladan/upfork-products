import { KarvanImage } from "@/components/media/karvan-image"
import { HeaderOverPhoto } from "@/components/site/header/header-tone"
import { TripSearchConsole } from "@/components/site/search/trip-search"

import { FixtureStoreButtons } from "./fixture-store-buttons"

/**
 * A long page to scroll the shell over, the way P4a's hero will use it: `?photo=hero-2` is the photograph at the top, `?tone=page` turns
 * the photograph off, to see the header on a plain page. Only in the fixture build (DECISIONS P2a.8).
 */
export default async function LongFixture({ searchParams }: { searchParams: Promise<{ photo?: string; tone?: string; console?: string }> }) {
  const { photo = "hero-2", tone, console: withConsole } = await searchParams
  const plain = tone === "page"
  return (
    <>
      {plain ? null : (
        <section className="relative h-[86svh] min-h-[32rem]" data-fixture-hero="">
          <HeaderOverPhoto />
          <KarvanImage id={photo} alt="" sizes="100vw" ratio="fill" priority className="absolute inset-0" />
          {withConsole === "off" ? null : (
            <div className="container-marketing absolute inset-x-0 bottom-8 z-10">
              <TripSearchConsole />
            </div>
          )}
        </section>
      )}
      {plain && withConsole !== "off" ? (
        <div className="container-marketing py-8">
          <TripSearchConsole />
        </div>
      ) : null}
      <FixtureStoreButtons />
      {Array.from({ length: 8 }, (_, section) => (
        <section key={section} className="container-marketing section-y" data-fixture-section={section}>
          <h2 className="type-h1 mb-6">Section {section + 1}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {["dest-santorini-cover", "dest-kyoto-cover", "dest-cape-town-nature", "style-beach"].map((id) => (
              <KarvanImage key={id} id={id} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" ratio="4 / 3" className="rounded-media" />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
