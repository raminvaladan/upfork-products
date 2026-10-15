import { SlashButton } from "@/components/marketly/ui/SlashButton";
import { hero } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/** Scene 1's copy: headline, subhead, the light slash CTA and the small note. */
export function HeroCopy({ className }: { className?: string }) {
  return (
    <div className={cn("page-gutter flex flex-col items-center text-center text-white", className)}>
      <h1 className="max-w-[1000px] font-display text-display-m text-balance lg:text-display">{hero.title}</h1>
      <p className="mt-4 max-w-[720px] text-lead text-on-dark-secondary text-balance lg:text-hero-sub">{hero.subtitle}</p>
      <SlashButton size="lg" variant="light" href={hero.ctaHref} onDark className="mt-8 w-full max-w-[calc(100vw-32px)] sm:w-auto">
        {hero.cta}
      </SlashButton>
      <p className="mt-3 text-tiny text-white">{hero.note}</p>
    </div>
  );
}
