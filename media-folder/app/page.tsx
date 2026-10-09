import { DarkDesktop, HeroDesktop } from "@/components/demo/DemoDesktop";
import { ThemeSwitch } from "@/components/demo/ThemeSwitch";

const FEATURES = [
  ["Traffic lights that work", "Red flies the window back into its folder, yellow squashes it in like a genie, green grows it into an expanded view you can page through with ← and →."],
  ["Never lost off-screen", "A seeded placement engine packs every window round the folder with no overlap at any size; dragged windows always keep their title bar on the desktop."],
  ["A real window manager", "Click to bring to front, one active window, Tab through windows topmost first, arrows to nudge, Esc to step back, a badge menu to bring any window back."],
  ["Media that behave", "Videos play only while visible and uncovered, two at most. One song plays at a time, its cover turning like a record. The weather counts up; swatches copy their hex."],
  ["Phones get a deck", "Below 640px the windows land in a scrollable deck under the folder and open as a full-screen sheet you swipe down to dismiss."],
  ["Zero renders while it moves", "Dragging, hover tilt and the player's clock run on motion values and the DOM: React renders when a window opens, closes or takes focus."],
];

const KEYS = [
  ["Tab", "Focus a folder, then step through windows, topmost first"],
  ["Enter / Space", "Open or close the focused folder; Enter on a window expands it"],
  ["Esc", "Leave the window, then close the folder; closes the expanded view"],
  ["← ↑ → ↓", "Nudge a window 8px (Shift: 32px); in the expanded view, ← → change window"],
  ["Delete / ⌘W", "Close the focused window"],
];

const USAGE = `import { MediaDesktop, MediaFolder } from "@/components/media-folder";

export default function Desk() {
  return (
    <MediaDesktop>
      <MediaFolder
        id="world"
        label="My World"
        items={[
          { kind: "image", id: "brand", title: "Brand Design", src: "/brand.webp", alt: "…", width: 1600, height: 1200 },
          { kind: "video", id: "orb", title: "My World.mp4", src: "/orb.mp4", poster: "/orb.webp", alt: "…", width: 960, height: 720 },
          { kind: "audio", id: "song", title: "In My Ears Right Now", src: "/song.mp3", track: "One Night In France", cover: "/cover.webp" },
          { kind: "palette", id: "colors", title: "Colors 💜", colors: ["#ffd1dc", "#e0b0ff", "#a0e7ff"] },
        ]}
      />
    </MediaDesktop>
  );
}`;

function Mark() {
  return (
    <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
      <path d="M6 17a6 6 0 0 1 6-6h14.5a5 5 0 0 1 3.6 1.5l2.8 2.9a5 5 0 0 0 3.6 1.6H52a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="#2f86d6" />
      <rect x="5" y="25" width="54" height="29" rx="6" fill="#6cc0f8" />
      <path d="M11 25.6h42" stroke="#fff" strokeOpacity=".55" />
    </svg>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <li className="list-none rounded-full px-3 py-1.5 text-[13px] text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)]">{children}</li>;
}

export default function Home() {
  return (
    <>
      <header className="relative z-20 mx-auto flex h-16 max-w-[1680px] items-center justify-between px-4 sm:px-6">
        <a href="#" className="demo-focus flex items-center gap-2.5 rounded-lg text-[15px] font-semibold tracking-[-0.02em] text-ink">
          <Mark />
          Media Folder
        </a>
        <nav aria-label="Page" className="flex items-center gap-1 sm:gap-2">
          <a href="#features" className="demo-focus hidden rounded-lg px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">
            Features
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
        <section aria-labelledby="hero-title" className="mx-auto max-w-[1680px] px-3 pb-16 sm:px-6">
          <div className="flex flex-col gap-5 px-1 pb-6 pt-4 lg:flex-row lg:items-end lg:justify-between lg:pt-6">
            <div>
              <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">React component · motion</p>
              <h1 id="hero-title" className="mt-3 max-w-[20ch] text-balance text-[clamp(2rem,4.2vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.035em]">
                A folder that opens like a real desktop.
              </h1>
            </div>
            <div className="max-w-[46ch]">
              <p className="m-0 text-pretty text-[16px] leading-[1.6] text-ink-2">
                Photos, videos, a working music player, the weather and a palette burst out as windows you can drag, focus, minimize and
                expand. Close the folder and they all fly home.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2 p-0">
                <Hint>Click to select</Hint>
                <Hint>Click again to open</Hint>
                <Hint>Drag anything</Hint>
              </ul>
            </div>
          </div>
          <HeroDesktop />
        </section>

        <section id="features" aria-labelledby="features-title" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-20 sm:px-8 lg:py-28">
          <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">Why it feels real</p>
          <h2 id="features-title" className="mt-3 max-w-[22ch] text-balance text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
            A tiny window manager, not a picture of one.
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([title, body]) => (
              <article key={title} className="rounded-2xl p-6 shadow-[inset_0_0_0_1px_var(--demo-line)]">
                <h3 className="m-0 text-[16px] font-semibold tracking-[-0.015em]">{title}</h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-2">{body}</p>
              </article>
            ))}
          </div>
          <div className="mt-16 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <h3 className="m-0 text-[20px] font-semibold tracking-[-0.02em]">Every part works from the keyboard.</h3>
              <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.6] text-ink-2">
                Folders are buttons, windows are labelled groups with real buttons for their lights, the expanded view is a modal dialog that
                gives focus back, and every change is announced to screen readers.
              </p>
            </div>
            <dl className="m-0 grid gap-px overflow-hidden rounded-2xl bg-[var(--demo-line)] shadow-[0_0_0_1px_var(--demo-line)]">
              {KEYS.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[minmax(108px,auto)_1fr] items-baseline gap-4 bg-page px-5 py-3.5">
                  <dt className="font-mono text-[13px] text-ink">{k}</dt>
                  <dd className="m-0 text-[14px] leading-[1.5] text-ink-2">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="dark" aria-labelledby="dark-title" className="mx-auto max-w-[1680px] scroll-mt-6 px-3 pb-8 sm:px-6">
          <div className="px-1 pb-6">
            <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">theme=&quot;dark&quot; · wallpaper=&quot;mesh&quot;</p>
            <h2 id="dark-title" className="mt-3 text-balance text-[clamp(1.6rem,3vw,2.3rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
              The same desktop after dark.
            </h2>
          </div>
          <DarkDesktop />
        </section>

        <section id="install" aria-labelledby="install-title" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
            <div>
              <p className="m-0 font-mono text-[12.5px] uppercase tracking-[0.12em] text-ink-2">Install</p>
              <h2 id="install-title" className="mt-3 text-balance text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
                One folder of code, one import.
              </h2>
              <p className="mt-4 max-w-[52ch] text-pretty text-[16px] leading-[1.6] text-ink-2">
                React 18 or 19 and motion, nothing else at runtime: the window manager, drag and placement are its own. It runs in the Next.js
                App Router and in Vite, follows your <code className="rounded bg-[var(--demo-line)] px-1.5 py-0.5 font-mono text-[13.5px] text-ink">.dark</code>{" "}
                class in auto mode, and takes <code className="rounded bg-[var(--demo-line)] px-1.5 py-0.5 font-mono text-[13.5px] text-ink">renderImage</code> for
                next/image.
              </p>
            </div>
            <div className="self-start overflow-hidden rounded-2xl bg-[#0f0f12] shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_30px_80px_-40px_rgb(0_0_0/0.6)]">
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
                <span className="ml-2 font-mono text-[12px] text-white/50">app/desk.tsx</span>
              </div>
              <pre tabIndex={0} aria-label="Usage example" className="demo-focus m-0 overflow-x-auto p-5 font-mono text-[12.5px] leading-[1.7] text-[#d8d8de]">
                <code>{USAGE}</code>
              </pre>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1200px] flex-col gap-2 border-t border-[var(--demo-line)] px-5 py-8 text-[13px] text-ink-2 sm:flex-row sm:justify-between sm:px-8">
        <span>Media Folder — a component from UpFork.</span>
        <span>Photos from Unsplash, clips from Pexels, music by HoliznaCC0 (CC0): see PHOTOS.md.</span>
      </footer>
    </>
  );
}
