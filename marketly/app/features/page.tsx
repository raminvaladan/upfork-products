import type { Metadata } from "next";
import Image from "next/image";
import { Check } from "lucide-react";
import { GlassFrame } from "@/components/hero/SuperchartsScene";
import { Sheet } from "@/components/layout/Sheet";
import { PageHeader } from "@/components/ui/PageHeader";
import { SlashButton } from "@/components/ui/SlashButton";
import { pages } from "@/data/copy";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Features" };

/** Alternating media and text rows, then a black full-bleed band with the glass video frame. */
export default function FeaturesPage() {
  const copy = pages.features;
  return (
    <>
      <PageHeader title={copy.title} subtitle={copy.subtitle}>
        <div className="mt-8">
          <SlashButton size="lg" variant="gradient" href="/pricing">
            {copy.cta}
          </SlashButton>
        </div>
      </PageHeader>

      <Sheet className="page-gutter flex flex-col gap-20 pt-16 pb-20 lg:gap-28">
        {copy.rows.map((row, i) => (
          <section key={row.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div className={cn("overflow-hidden rounded-card border border-border-subtle bg-chip", i % 2 === 1 && "lg:order-2")}>
              <Image src={row.image} alt="" width={842} height={474} className="h-auto w-full" sizes="(min-width: 1024px) 50vw, 100vw" />
            </div>
            <div>
              <h2 className="text-h1 text-balance">{row.title}</h2>
              <p className="mt-4 text-lead text-fg-secondary">{row.text}</p>
              <ul className="mt-6 flex flex-col gap-2.5">
                {row.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-body">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-up" strokeWidth={2.5} />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </Sheet>

      <section className="bg-hero py-20 text-white lg:py-28" aria-labelledby="features-band">
        <div className="page-gutter flex flex-col items-center text-center">
          <h2 id="features-band" className="font-display text-display-m lg:text-display">{copy.bandTitle}</h2>
          <p className="mt-4 max-w-[640px] text-hero-sub text-on-dark-secondary">{copy.bandSub}</p>
          <GlassFrame className="mt-12 w-full max-w-[1117px]" />
        </div>
      </section>
    </>
  );
}
