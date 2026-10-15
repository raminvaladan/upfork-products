import { Carousel, Slide } from "@/components/marketly/ui/Carousel";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { sections } from "@/lib/marketly/data/copy";
import type { IpoEvent } from "@/lib/marketly/data/types";
import { IpoCard, IpoCardSkeleton } from "./IpoCard";

/** A carousel of upcoming listings; "See more events" shows only on phones, where the carousel ends sooner. */
export function FeaturedIpos({ events, loading = false }: { events: IpoEvent[]; loading?: boolean }) {
  return (
    <section aria-labelledby="featured-ipos" className="page-gutter">
      <SectionHeading as="h3" href={sections.featuredIpos.href}>
        <span id="featured-ipos">{sections.featuredIpos.title}</span>
      </SectionHeading>
      <Carousel gap={32} className="mt-8" label={sections.featuredIpos.title}>
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <Slide key={i} width={316}>
                <IpoCardSkeleton />
              </Slide>
            ))
          : events.map((event) => (
              <Slide key={event.symbol.ticker} width={316}>
                <IpoCard event={event} />
              </Slide>
            ))}
      </Carousel>
      <SeeAllLink href={sections.featuredIpos.href} className="mt-6 lg:hidden">
        {sections.featuredIpos.seeMore}
      </SeeAllLink>
    </section>
  );
}
