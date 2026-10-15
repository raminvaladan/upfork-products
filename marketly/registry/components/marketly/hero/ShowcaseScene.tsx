import { hero } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";
import { FloatingPill } from "./FloatingPill";
import { PlatformVideo } from "./PlatformVideo";

/** Scene 2's headline, two lines in the display font. */
export function ShowcaseTitle({ className }: { className?: string }) {
  return (
    <h2 className={cn("text-center font-display text-display-m text-white lg:text-display", className)}>
      {hero.showcaseTitle.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </h2>
  );
}

/** Scene 2's glass frame with the platform demo inside and the "Explore all features" pill over its lower edge. */
export function GlassFrame({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <div className="glass-frame overflow-hidden">
        <PlatformVideo className="block h-auto w-full rounded-[12px]" />
      </div>
      <FloatingPill
        title={hero.explore.title}
        sub={hero.explore.sub}
        href={hero.explore.href}
        icon="features"
        className="absolute bottom-4 left-1/2 w-[calc(100%-32px)] -translate-x-1/2 sm:w-[320px]"
      />
    </div>
  );
}
