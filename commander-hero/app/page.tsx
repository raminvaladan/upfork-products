import { CommanderHero } from "@/components/hero/CommanderHero";
import { heroConfig } from "@/components/hero/hero.config";
import { TrustTicker } from "@/components/hero/TrustTicker";
import { ThemeSwitch } from "@/components/demo/ThemeSwitch";
import { SiteShell } from "@/components/site/SiteShell";

export default function Home() {
  return (
    <SiteShell>
      <main>
        {/* The demo follows its theme switch; on a site of your own pick "dark", "light" or "auto". */}
        <CommanderHero theme="auto" />
        <div className="relative z-0 pt-12 lg:pt-[72px]">
          <TrustTicker items={heroConfig.trust} />
        </div>
        <NextSection />
      </main>
      <ThemeSwitch />
    </SiteShell>
  );
}

/** PLACEHOLDER — a stand-in for the page's next section, so scrolling past the hero can be tried. */
function NextSection() {
  const tiles = [
    { title: "Nutrition, decoded", text: "Every recipe on the shelf has a vet's note and an ingredient list you can actually read." },
    { title: "The monthly box", text: "Food, litter and the toy they will destroy next, on a schedule you set and can pause any time." },
    { title: "Vet Desk", text: "Questions about a diet change or a new kitten? Ask a licensed vet, usually within the hour." },
  ];
  return (
    <section aria-labelledby="next-title" className="mx-auto max-w-[1360px] px-[clamp(20px,3.4vw,48px)] pb-28 pt-16 lg:pt-24">
      <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-muted">Placeholder section</p>
      <h2 id="next-title" className="mt-3 max-w-[18ch] font-display text-[clamp(32px,4vw,52px)] font-semibold leading-[1.04] tracking-[-0.02em] [font-variation-settings:'SOFT'_60]">
        Built for the way they actually live.
      </h2>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {tiles.map((t) => (
          <li key={t.title} className="rounded-[14px] border border-glass-border bg-glass p-6">
            <h3 className="text-[17px] font-bold">{t.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{t.text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-4 h-[50vh] rounded-[14px] border border-dashed border-glass-border" aria-hidden="true" />
    </section>
  );
}
