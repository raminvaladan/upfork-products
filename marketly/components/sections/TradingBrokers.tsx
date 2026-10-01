import { SectionHeading } from "@/components/ui/SectionHeading";
import { sections } from "@/data/copy";
import type { Broker } from "@/data/types";
import { BrokerCard } from "./BrokerCard";

/** "Trading and brokers ›": the intro line and three broker cards, the first featured. */
export function TradingBrokers({ brokers }: { brokers: Broker[] }) {
  const shown = [...brokers].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  return (
    <section aria-labelledby="trading-brokers" className="page-gutter">
      <SectionHeading as="h2" size="category" href={sections.brokers.href}>
        <span id="trading-brokers">{sections.brokers.title}</span>
      </SectionHeading>
      <p className="mt-4 max-w-[620px] text-lead text-fg-primary">{sections.brokers.intro}</p>
      <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((broker) => (
          <BrokerCard key={broker.id} broker={broker} />
        ))}
      </div>
    </section>
  );
}
