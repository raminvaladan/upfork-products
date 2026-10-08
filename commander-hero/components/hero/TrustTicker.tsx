import type { IconName } from "./icons";
import { icons } from "./icons";

/**
 * A slow, endless strip of the shop's promises. It pauses under the pointer and stands still under reduced motion.
 * The list is written twice so the loop has no seam; the copy is hidden from screen readers.
 */
export function TrustTicker({ items, label = "Why shop with us" }: { items: readonly { label: string; icon: IconName }[]; label?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={hidden || undefined}>
      {items.map((item) => {
        const Icon = icons[item.icon];
        return (
          <li key={item.label} className="flex items-center gap-3 whitespace-nowrap text-[14px] font-semibold text-ink-muted">
            <Icon size={17} strokeWidth={2} className="text-accent-text" aria-hidden="true" />
            {item.label}
          </li>
        );
      })}
    </ul>
  );
  return (
    <section
      aria-label={label}
      className="cmd-ticker group relative overflow-hidden py-5 [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]"
    >
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}
