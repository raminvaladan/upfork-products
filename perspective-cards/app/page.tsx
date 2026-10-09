import { DemoDark, DemoHero } from "@/components/demo/DemoHero";
import { ThemeSwitch } from "@/components/demo/ThemeSwitch";

const DEFAULTS = [
  {
    name: "depth",
    value: "0.6",
    title: "Deep enough to read as space",
    body: "Cards tilt up to ±26° toward the headline, scale from 0.86 to 1.08 with depth, and the two farthest go slightly out of focus. Past 0.8 the photos start to skew; below 0.4 the scene reads as a flat collage.",
  },
  {
    name: "parallax",
    value: "0.5",
    title: "A camera move, not a chase",
    body: "Near cards travel about 20 px with the cursor, far ones about 6 px, and the headline drifts 6 px the other way. More than that and the cards seem to follow the pointer instead of the eye.",
  },
  {
    name: "tilt",
    value: "14°",
    title: "A lean you feel, not see",
    body: "The whole scene leans ±7° with the cursor; a hovered card adds its own ±8° under the pointer. Above 18 the two add up to a seasick wobble on wide screens.",
  },
];

const FEATURES = [
  ["Zero re-renders while moving", "Pointer, float and scroll run on motion values: React renders on layout and clicks only."],
  ["Keyboard and screen readers", "Cards are buttons in reading order, focus lifts a card like hover, the lightbox traps focus and announces each image."],
  ["Phones and tablets", "An arc under the headline on tablets; a fanned deck and a snap strip on phones, with opt-in tilt."],
  ["Reduced motion", "Nothing flies or drifts: cards fade in, hover changes shadows and captions, the lightbox cross-fades."],
];

const USAGE = `import PerspectiveCards from "@/components/perspective-cards";

export default function Hero() {
  return (
    <PerspectiveCards
      items={items} // { id, src, alt, title, width, height, … }[]
      headingAs="h1"
      headline={<>Everything you need,<br />in one place.</>}
      subheadline="A growing library of tools, guides and resources."
      cta={{ label: "Browse the library", href: "/library" }}
    />
  );
}`;

function Mark() {
  return (
    <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
      <rect x="3" y="7" width="13" height="15" rx="3" transform="rotate(-12 9.5 14.5)" fill="var(--demo-ink)" opacity="0.18" />
      <rect x="10" y="5" width="13" height="15" rx="3" transform="rotate(9 16.5 12.5)" fill="var(--demo-brand)" />
      <rect x="10" y="5" width="13" height="15" rx="3" transform="rotate(9 16.5 12.5)" fill="none" stroke="rgb(255 255 255 / 0.35)" />
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <header className="relative z-20 mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        <a href="#" className="demo-focus flex items-center gap-2.5 rounded-lg text-[15px] font-semibold tracking-[-0.02em] text-ink">
          <Mark />
          Perspective Cards
        </a>
        <nav aria-label="Page" className="flex items-center gap-1 sm:gap-2">
          <a href="#tuning" className="demo-focus hidden rounded-lg px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">
            Tuning
          </a>
          <a href="#dark" className="demo-focus hidden rounded-lg px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">
            Dark
          </a>
          <a href="#install" className="demo-focus hidden rounded-lg px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">
            Install
          </a>
          <span className="mx-1 hidden h-5 w-px bg-[var(--demo-line)] sm:block" aria-hidden="true" />
          <ThemeSwitch />
        </nav>
      </header>

      <main>
        <DemoHero />

        <section id="tuning" aria-labelledby="tuning-title" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-24 sm:px-8 lg:py-32">
          <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">Tuned defaults</p>
          <h2 id="tuning-title" className="mt-3 max-w-[22ch] text-balance text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
            Three numbers, set by feel.
          </h2>
          <p className="mt-4 max-w-[58ch] text-pretty text-[16px] leading-[1.6] text-ink-2">
            Each default came from moving the sliders in the Tune panel (bottom right) until the scene felt like a camera rather than a
            toy. Try them yourself, then copy the props.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {DEFAULTS.map((d) => (
              <article key={d.name} className="rounded-2xl p-6 shadow-[inset_0_0_0_1px_var(--demo-line)]">
                <p className="m-0 flex items-baseline justify-between font-mono text-[13px] text-ink-2">
                  <span>{d.name}</span>
                  <span className="text-[28px] font-medium tracking-[-0.02em] text-ink">{d.value}</span>
                </p>
                <h3 className="mt-6 text-[16px] font-semibold tracking-[-0.015em]">{d.title}</h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-2">{d.body}</p>
              </article>
            ))}
          </div>
        </section>

        <div id="dark" className="scroll-mt-0">
          <DemoDark />
        </div>

        <section id="install" aria-labelledby="install-title" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-24 sm:px-8 lg:py-32">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
            <div>
              <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">Install</p>
              <h2 id="install-title" className="mt-3 text-balance text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
                One folder, one import.
              </h2>
              <p className="mt-4 max-w-[52ch] text-pretty text-[16px] leading-[1.6] text-ink-2">
                React 18 or 19, Tailwind CSS 3 or 4 and motion. It runs in the Next.js App Router and in plain Vite; pass{" "}
                <code className="rounded bg-[var(--demo-line)] px-1.5 py-0.5 font-mono text-[13.5px] text-ink">renderImage</code> to use next/image.
              </p>
              <ul className="mt-10 grid gap-6 p-0">
                {FEATURES.map(([title, body]) => (
                  <li key={title} className="flex list-none gap-3">
                    <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                    <span>
                      <span className="block text-[15px] font-semibold tracking-[-0.01em]">{title}</span>
                      <span className="mt-1 block text-[14.5px] leading-[1.55] text-ink-2">{body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="self-start overflow-hidden rounded-2xl bg-[#0f0f12] shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_30px_80px_-40px_rgb(0_0_0/0.6)]">
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
                <span className="size-2.5 rounded-full bg-white/15" />
                <span className="size-2.5 rounded-full bg-white/15" />
                <span className="size-2.5 rounded-full bg-white/15" />
                <span className="ml-2 font-mono text-[12px] text-white/50">app/page.tsx</span>
              </div>
              <pre tabIndex={0} aria-label="Usage example" className="demo-focus m-0 overflow-x-auto p-5 font-mono text-[13px] leading-[1.7] text-[#d8d8de]">
                <code>{USAGE}</code>
              </pre>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1200px] flex-col gap-2 border-t border-[var(--demo-line)] px-5 py-8 text-[13px] text-ink-2 sm:flex-row sm:justify-between sm:px-8">
        <span>Perspective Cards — a component from UpFork.</span>
        <span>Photos from Unsplash, credited in PHOTOS.md.</span>
      </footer>
    </>
  );
}
