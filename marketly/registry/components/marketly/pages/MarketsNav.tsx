"use client";

import { useEffect, useState } from "react";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { pages } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/** The region tabs under the page title (a template: they only record the choice). */
export function RegionTabs() {
  const [region, setRegion] = useState(pages.markets.regions[0]);
  return <PillTabs tabs={pages.markets.regions} value={region} onChange={setRegion} label="Regions" />;
}

/** The sticky anchor list beside the market blocks (from the xl breakpoint): the block in view is blue. */
export function MarketsAnchors({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id)?.closest("section")).filter((s): s is HTMLElement => Boolean(s));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          const heading = visible.target.querySelector("[id]");
          if (heading) setActive(heading.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label={pages.markets.onThisPage} className="sticky top-24 hidden self-start xl:block">
      <p className="text-label uppercase text-fg-secondary">{pages.markets.onThisPage}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className={cn("text-meta no-underline transition-colors", active === item.id ? "font-semibold text-link" : "text-fg-primary hover:text-link")}>
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
