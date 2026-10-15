import { EarthSceneLazy as EarthScene } from "@/components/marketly/hero/EarthSceneLazy";
import { DarkTop } from "@/components/marketly/layout/DarkTop";
import { SlashButton } from "@/components/marketly/ui/SlashButton";
import { pages } from "@/lib/marketly/data/copy";

/** A black page with the Earth, the 56px headline and a way home. */
export function NotFound() {
  const copy = pages.notFound;
  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-hero pt-16 text-center text-white">
      <DarkTop />
      <EarthScene active className="absolute inset-0" />
      <div className="relative page-gutter flex flex-col items-center">
        <h1 className="font-display text-display-m lg:text-display">{copy.title}</h1>
        <p className="mt-4 max-w-[560px] text-hero-sub text-on-dark-secondary">{copy.subtitle}</p>
        <SlashButton size="lg" variant="light" href="/" onDark className="mt-8">
          {copy.cta}
        </SlashButton>
      </div>
    </section>
  );
}
