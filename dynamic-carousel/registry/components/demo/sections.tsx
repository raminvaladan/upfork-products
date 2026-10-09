import type { CSSProperties, ReactNode } from "react";
import DynamicCarousel, { type DynamicCarouselProps } from "@/components/dynamic-carousel";
import { editorial, glass, rooms } from "./slides";

/*
 * The demo's sections, in plain Tailwind (no theme of their own): the demo page, and the live previews on UpFork,
 * are built from these. Dark mode follows a .dark class on <html>, as shadcn projects do.
 */

const serif: CSSProperties = { fontFamily: "var(--dc-font-serif)" };
const mono: CSSProperties = { fontFamily: "var(--dc-font-mono)" };
const gutter = "px-[clamp(16px,5vw,64px)]";
const muted = "text-[#151515]/65 dark:text-[#f2f1ed]/60";

const HINTS = ["Drag", "Flick", "Scroll", "← →", "Space", "Enter"];

function Eyebrow({ children, className }: { children: ReactNode; className: string }) {
  return (
    <p style={mono} className={`text-[11.5px] tracking-[0.16em] uppercase ${className}`}>
      {children}
    </p>
  );
}

export type Feel = Pick<DynamicCarouselProps, "depth" | "tilt" | "parallax" | "gap" | "cardWidth" | "autoplay">;

/** No background of the carousel's own: it sits on whatever page it is on. */
const clear = { "--dc-bg": "transparent" } as CSSProperties;

/** Ten mixed slides at the default feel, following the page's light or dark theme. */
export function EditorialSection({ feel, heading = true, bare = false }: { feel?: Feel; heading?: boolean; bare?: boolean }) {
  return (
    <section id="work" aria-labelledby={heading ? "work-title" : undefined} aria-label={heading ? undefined : "Selected work"} className={heading ? "pt-[clamp(20px,3.4vw,44px)]" : ""}>
      {heading && (
        <div className={`grid gap-8 ${gutter} md:grid-cols-[1.5fr_1fr] md:items-end`}>
          <div>
            <Eyebrow className={muted}>Selected work · 2026</Eyebrow>
            <h1 id="work-title" className="mt-4 max-w-[14ch] text-[clamp(40px,5vw,72px)] leading-[0.96] font-semibold tracking-[-0.045em] text-balance">
              Work that stays{" "}
              <span style={serif} className="font-normal tracking-[-0.02em] italic">
                in the room.
              </span>
            </h1>
          </div>
          <div className="max-w-[420px] md:justify-self-end">
            <p className={`text-[16px] leading-[1.55] text-pretty ${muted}`}>
              Portraits, objects, words and motion from the studio, on one rail. Drag it, flick it, scroll over it, or open a
              card to see it larger.
            </p>
            <ul aria-label="Ways to move the carousel" className="mt-5 flex flex-wrap gap-2">
              {HINTS.map((h) => (
                <li key={h} style={mono} className={`rounded-full border border-[#151515]/10 px-3 py-1.5 text-[11.5px] tracking-[0.06em] dark:border-[#f2f1ed]/12 ${muted}`}>
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <DynamicCarousel
        className={heading ? "mt-[clamp(0px,1vw,12px)]" : "py-[clamp(8px,2vw,24px)]"}
        label="Selected work"
        slides={editorial}
        style={bare ? clear : undefined}
        {...feel}
      />
    </section>
  );
}

/** Seven pictures at full strength on a dark band: steeper arc, harder lean, a cyan accent, its own slideshow. */
export function GlassSection({ priority = false }: { priority?: boolean }) {
  return (
    <section id="objects" aria-labelledby="objects-title" className="relative overflow-hidden bg-[#08090b] text-[#f2f1ed]">
      {/* A glow that fades out inside its own box, so it never shows an edge. */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[34%] left-1/2 h-[760px] w-[min(1200px,140vw)] -translate-x-1/2"
        style={{
          background:
            "radial-gradient(closest-side, rgb(34 211 238 / 0.13), rgb(34 211 238 / 0.07) 38%, rgb(34 211 238 / 0.025) 66%, rgb(34 211 238 / 0))",
        }}
      />
      <div className={`relative grid gap-6 ${gutter} pt-[clamp(56px,8vw,104px)] md:grid-cols-[1.5fr_1fr] md:items-end`}>
        <div>
          <Eyebrow className="text-[#22d3ee]">Drop 04 · Rendered glass</Eyebrow>
          <h2 id="objects-title" className="mt-5 max-w-[16ch] text-[clamp(34px,4.6vw,64px)] leading-[0.98] font-semibold tracking-[-0.04em] text-balance">
            Seven objects,{" "}
            <span style={serif} className="font-normal italic">
              lit from inside.
            </span>
          </h2>
        </div>
        <p className="max-w-[400px] text-[15.5px] leading-[1.55] text-white/65 md:justify-self-end">
          The same component at full depth: the arc is steeper, cards lean harder into a flick, and the slideshow runs on its
          own until you take over.
        </p>
      </div>
      <DynamicCarousel
        className="mt-[clamp(8px,2vw,20px)] pb-[clamp(40px,6vw,80px)]"
        style={clear}
        label="Drop 04, rendered glass"
        slides={glass}
        theme="dark"
        depth={0.8}
        tilt={0.9}
        accent="#22d3ee"
        autoplay={{ interval: 4000, pauseOnHover: true }}
        priority={priority}
      />
    </section>
  );
}

/** Everything turned down: a straight, flat rail with the ordinary pointer and no detail view. */
export function RoomsSection({ priority = false, bare = false }: { priority?: boolean; bare?: boolean }) {
  return (
    <section id="journal" aria-labelledby="rooms-title" className="pt-[clamp(56px,8vw,112px)]">
      <div className={`grid gap-6 ${gutter} md:grid-cols-[1.5fr_1fr] md:items-end`}>
        <div>
          <Eyebrow className={muted}>Quiet rooms</Eyebrow>
          <h2 id="rooms-title" className="mt-5 max-w-[18ch] text-[clamp(30px,3.8vw,52px)] leading-[1] font-semibold tracking-[-0.035em] text-balance">
            Plaster, stone,{" "}
            <span style={serif} className="font-normal italic">
              and late light.
            </span>
          </h2>
        </div>
        <p className={`max-w-[400px] text-[15.5px] leading-[1.55] md:justify-self-end ${muted}`}>
          And with everything turned down: no loop, no depth, the ordinary pointer and no detail view. It is still the same
          engine underneath, so it still lands on every card.
        </p>
      </div>
      <DynamicCarousel
        className="mt-[clamp(8px,2vw,20px)]"
        label="Quiet rooms"
        slides={rooms}
        style={bare ? clear : undefined}
        loop={false}
        depth={0}
        tilt={0}
        parallax={0.35}
        align="start"
        cursor="native"
        expandOnClick={false}
        autoplay={false}
        cardWidth={340}
        gap={16}
        priority={priority}
      />
    </section>
  );
}

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className={`relative z-10 flex h-[72px] items-center justify-between ${gutter}`}>
      <a href="#top" className="flex items-baseline gap-1.5 text-[17px] tracking-[-0.01em]">
        <span className="font-semibold">Atelier</span>
        <span style={serif} className="text-[20px] italic">
          Morrow
        </span>
      </a>
      <nav aria-label="Main" className={`hidden items-center gap-8 text-[14px] md:flex ${muted}`}>
        {["Work", "Objects", "Journal", "Studio"].map((n) => (
          <a key={n} href={`#${n.toLowerCase()}`} className="transition-colors hover:text-[#151515] dark:hover:text-[#f2f1ed]">
            {n}
          </a>
        ))}
      </nav>
      {children ?? <span />}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer id="studio" className={`mt-[clamp(40px,6vw,88px)] border-t border-[#151515]/10 py-10 text-[13px] dark:border-[#f2f1ed]/10 ${gutter} ${muted}`}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p>
          <span className="text-[#151515] dark:text-[#f2f1ed]">Dynamic Carousel</span> — demo page. Photographs from Unsplash,
          the ink clip from Pexels; all copy and names are invented.
        </p>
        <p style={mono} className="text-[11.5px] tracking-[0.06em]">
          depth 0.55 · tilt 0.6 · parallax 0.5 · snap 170 / 26 / 1.1
        </p>
      </div>
    </footer>
  );
}

/** The page's own colours: they match the carousel's light and dark backgrounds, so there is no seam. */
export const pageColors = "bg-[#fafaf8] text-[#151515] dark:bg-[#0b0b0c] dark:text-[#f2f1ed]";
/** Text colours only, for a section that sits on someone else's page (UpFork's preview frame). */
export const inkColors = "text-[#151515] dark:text-[#f2f1ed]";

/** The whole demo page: header, the three carousels, footer. */
export function AtelierPage({ feel, headerAction }: { feel?: Feel; headerAction?: ReactNode }) {
  return (
    <div className={`min-h-svh antialiased ${pageColors}`}>
      <SiteHeader>{headerAction}</SiteHeader>
      <main id="top">
        <EditorialSection feel={feel} />
        <div className="mt-[clamp(48px,8vw,112px)]">
          <GlassSection />
        </div>
        <RoomsSection />
      </main>
      <SiteFooter />
    </div>
  );
}
