import { Carousel, Slide } from "@/components/marketly/ui/Carousel";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { sections } from "@/lib/marketly/data/copy";
import type { Broker } from "@/lib/marketly/data/types";
import { BrokerCard } from "./BrokerCard";

/** "Trading and brokers ›": the intro line and the brokers as a carousel, three to a row, the featured one first. */
export function TradingBrokers({ brokers }: { brokers: Broker[] }) {
  const ordered = [...brokers].sort((a, b) => Number(b.featured) - Number(a.featured));
  return (
    <section aria-labelledby="trading-brokers" className="page-gutter">
      <SectionHeading as="h2" size="category" href={sections.brokers.href}>
        <span id="trading-brokers">{sections.brokers.title}</span>
      </SectionHeading>
      <p className="mt-4 max-w-[620px] text-lead text-fg-primary">{sections.brokers.intro}</p>
      <Carousel gap={32} className="mt-5" label={sections.brokers.title}>
        {ordered.map((broker) => (
          // The top padding keeps the featured chip, which sits over the card's border, inside the carousel's clip.
          <Slide key={broker.id} basis="basis-[86%] md:basis-[calc((100%-32px)/2)] lg:basis-[calc((100%-64px)/3)]" className="pt-3">
            <BrokerCard broker={broker} />
          </Slide>
        ))}
      </Carousel>
    </section>
  );
}
