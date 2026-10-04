import { InfallHero } from "@/components/infall-hero";
import { infallHero } from "@/components/infall-hero-data";

/* Demo only: the fonts the design was made with. Installed, the hero uses next/font's --font-geist, --font-geist-mono
   and --font-instrument-serif when your site sets them, or these families when it loads them. */
const FONTS = `@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300..600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap");`;

const COPY = {
  eyebrow: "Past the horizon",
  title: "Every answer arrives",
  highlight: "with its source.",
  features: [
    ["Pulls in everything", "Docs, repositories, tickets and threads, kept in step as they change. Nothing to export, nothing to tag."],
    ["Answers in a second", "Ask in plain words. Every answer comes with the line it came from, so you can check it in one click."],
    ["Stays yours", "It runs in your cloud, and every answer respects who could read the source in the first place."],
  ],
};

/* An AI product's landing hero. Scroll down: the camera falls into the black hole. */
export default function InfallDemo() {
  return (
    // its own scrolling layer over the whole preview, so the hero runs edge to edge
    <main className="fixed inset-0 overflow-y-auto" style={{ fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{FONTS}</style>
      <InfallHero {...infallHero} theme="auto" />
      <After />
    </main>
  );
}

/* Demo only: the section the dive lands in, on the page's own background. */
function After() {
  return (
    <section className="flex min-h-svh flex-col justify-center bg-[#f3eee6] px-6 py-24 text-[#17110b] sm:px-12 dark:bg-[#020203] dark:text-[#f6eee4]">
      <div className="mx-auto w-full max-w-6xl">
        <p className="font-mono text-[11px] tracking-[0.18em] text-[#a24f16] uppercase dark:text-[#ffc37a]">{COPY.eyebrow}</p>
        <h2 className="mt-5 max-w-3xl text-[clamp(2.4rem,4vw+0.6rem,4.4rem)] leading-[1.04]" style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>
          {COPY.title} <em className="text-[#a24f16] dark:text-[#ffc37a]">{COPY.highlight}</em>
        </h2>
        <div className="mt-16 grid gap-10 sm:grid-cols-3 sm:gap-8">
          {COPY.features.map(([title, text]) => (
            <div key={title} className="border-t border-[#17110b]/15 pt-6 dark:border-white/12">
              <h3 className="text-[17px] font-medium">{title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed opacity-70">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
