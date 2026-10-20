"use client";

import { Info, Play, Plus, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { resolveAccent, VelvetSidebar, type VelvetNotification, type VelvetTheme } from "@/components/velvet-sidebar";
import { baseNotifications, pic, profiles, search, sections, show, shows, type Show } from "./data";
import "./demo.css";

type Page = {
  feature: string;
  eyebrow: string;
  rows: { title: string; items: Show[]; look: "poster" | "wide" | "rank" }[];
};

const byKind = (k: Show["kind"]) => shows.filter((s) => s.kind === k);

const PAGES: Record<string, Page> = {
  home: {
    feature: "meridian",
    eyebrow: "Kinora Original · New episode Friday",
    rows: [
      { title: "Trending now", items: shows.filter((s) => s.kind !== "game").slice(0, 10), look: "poster" },
      { title: "Because you watched Glass Harbor", items: [show("static"), show("corridor"), show("neon"), show("ashfall"), show("tide"), show("kestrel"), show("orchard"), show("sun")], look: "poster" },
    ],
  },
  continue: {
    feature: "harbor",
    eyebrow: "Pick up where you left off",
    rows: [{ title: "Continue watching", items: shows.filter((s) => s.progress), look: "wide" }],
  },
  list: {
    feature: "satellites",
    eyebrow: "On your list · 2 new",
    rows: [{ title: "My List", items: [show("harbor"), show("satellites"), show("ember"), show("kestrel"), show("saltwater"), show("chrome"), show("orchard")], look: "poster" }],
  },
  series: {
    feature: "static",
    eyebrow: "Series · Final season",
    rows: [{ title: "Series", items: byKind("series"), look: "poster" }],
  },
  movies: {
    feature: "ember",
    eyebrow: "Film · New this month",
    rows: [{ title: "Movies", items: byKind("film"), look: "poster" }],
  },
  games: {
    feature: "arcade",
    eyebrow: "Play on your TV or phone",
    rows: [{ title: "Games", items: byKind("game"), look: "wide" }],
  },
  releases: {
    feature: "sun",
    eyebrow: "Coming 7 November",
    rows: [{ title: "New this week", items: [show("sun"), show("saltwater"), show("ashfall"), show("satellites"), show("meridian"), show("ember")], look: "poster" }],
  },
  popular: {
    feature: "neon",
    eyebrow: "#1 in series today",
    rows: [{ title: "Top 10 today", items: [show("neon"), show("meridian"), show("harbor"), show("static"), show("ember"), show("tide"), show("corridor"), show("kestrel"), show("chrome"), show("orchard")], look: "rank" }],
  },
};

function Poster({ s, i, look }: { s: Show; i: number; look: Page["rows"][number]["look"] }) {
  if (look === "wide") {
    return (
      <motion.a
        href="#"
        onClick={(e) => e.preventDefault()}
        className="group relative block w-[264px] shrink-0 overflow-hidden rounded-xl bg-black/20 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--vs-accent,#e00616)]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.03 * i, type: "spring", stiffness: 300, damping: 30 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pic(s.photo, "thumb")} alt="" width={512} height={288} loading="lazy" className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        <span className="absolute right-3 bottom-3 left-3">
          <span className="block text-[14px] font-semibold text-white">{s.title}</span>
          <span className="mt-0.5 block text-[12px] text-white/70">{s.meta}</span>
          {s.progress ? (
            <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-white/25">
              <span className="block h-full rounded-full bg-[var(--app-accent)]" style={{ width: `${s.progress * 100}%` }} />
            </span>
          ) : null}
        </span>
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white/90 text-black opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100">
          <Play className="size-4 translate-x-[1px]" fill="currentColor" />
        </span>
      </motion.a>
    );
  }
  return (
    <motion.a
      href="#"
      onClick={(e) => e.preventDefault()}
      className={`group relative flex shrink-0 items-end outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--vs-accent,#e00616)] ${look === "rank" ? "w-[188px]" : "w-[150px]"}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.03 * i, type: "spring", stiffness: 300, damping: 30 }}
    >
      {look === "rank" ? (
        <span
          className="pointer-events-none -mr-5 shrink-0 text-[112px] leading-[0.82] font-extrabold tracking-[-0.06em] text-transparent select-none"
          style={{ WebkitTextStroke: "2px var(--app-rank)" }}
          aria-hidden="true"
        >
          {i + 1}
        </span>
      ) : null}
      <span className="relative block w-[150px] shrink-0">
        <span className="relative block overflow-hidden rounded-xl bg-black/20 shadow-[0_14px_30px_-16px_rgb(0_0_0/0.6)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pic(s.photo, "poster")} alt="" width={400} height={600} loading="lazy" className="aspect-[2/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent" />
          <span className="absolute right-2.5 bottom-2.5 left-2.5 text-[13px] leading-tight font-semibold text-white">{s.title}</span>
          {s.year === 2026 && look !== "rank" ? (
            <span className="absolute top-2 left-2 rounded-md bg-[var(--app-accent)] px-1.5 py-0.5 text-[9px] font-bold tracking-[0.06em] text-[var(--app-accent-ink)] uppercase">New</span>
          ) : null}
        </span>
        <span className="mt-2 block truncate text-[12px] text-[var(--k-ink-2)]">{s.meta}</span>
      </span>
    </motion.a>
  );
}

function SettingsPage() {
  const groups = [
    { title: "Playback", rows: [["Autoplay next episode", true], ["Autoplay previews", false], ["Skip intros", true]] as const },
    { title: "Language", rows: [["Audio · English (original)", true], ["Subtitles · Off", false]] as const },
    { title: "Downloads", rows: [["Smart downloads", true], ["Download on Wi-Fi only", true]] as const },
  ];
  return (
    <div className="grid max-w-[880px] gap-4 md:grid-cols-3">
      {groups.map((g) => (
        <section key={g.title} className="rounded-2xl border border-[var(--k-line)] bg-[var(--k-card)] p-4 backdrop-blur-xl">
          <h3 className="mb-2 text-[13px] font-semibold text-[var(--k-ink)]">{g.title}</h3>
          <ul className="space-y-1">
            {g.rows.map(([label, on]) => (
              <li key={label} className="flex items-center justify-between gap-3 py-1.5 text-[13px] text-[var(--k-ink-2)]">
                <span>{label}</span>
                <span className={`relative h-[18px] w-8 shrink-0 rounded-full ${on ? "bg-[var(--app-accent)]" : "bg-[var(--k-track)]"}`} aria-hidden="true">
                  <span className={`absolute top-[2px] size-[14px] rounded-full bg-white shadow ${on ? "left-[16px]" : "left-[2px]"}`} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Velvet docked in a small streaming app: the billboard and rows follow the sidebar, so navigating visibly does
 * something. The billboard runs under the sidebar, which is what its glass blurs.
 */
export function InApp({
  theme = "auto",
  defaultCollapsed,
  peekOnHover,
  accent = "crimson",
}: {
  theme?: VelvetTheme;
  defaultCollapsed?: boolean;
  peekOnHover?: boolean;
  accent?: string;
}) {
  const [value, setValue] = React.useState("home");
  const [notes] = React.useState<VelvetNotification[]>(baseNotifications);
  const page = PAGES[value] ?? PAGES.home;
  const feature = show(page.feature);
  const isSettings = value === "settings";
  const tone = resolveAccent(accent);

  return (
    <div
      className="kinora relative min-h-svh"
      data-k-theme={theme === "auto" ? undefined : theme}
      style={{
        ["--app-accent" as string]: tone.base,
        ["--app-accent-ink" as string]: tone.ink,
        ["--app-rank" as string]: "color-mix(in oklab, var(--k-ink) 50%, transparent)",
      }}
    >
      {/* The billboard spans the whole width, under the sidebar too: its glass has something to blur. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[78vh] min-h-[520px] overflow-hidden" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.img
            key={feature.photo}
            src={feature.id === "meridian" ? pic("meridian", "hero") : pic(feature.photo, "wide")}
            alt=""
            className="absolute inset-0 size-full object-cover"
            style={{ maskImage: "linear-gradient(180deg, #000 0%, #000 52%, rgb(0 0 0 / 0.55) 72%, transparent 100%)" }}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
          />
        </AnimatePresence>
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(90deg, rgb(0 0 0 / 0.62) 0%, rgb(0 0 0 / 0.28) 46%, transparent 72%)", maskImage: "linear-gradient(180deg, #000 0%, #000 60%, transparent 100%)" }}
        />
      </div>

      <div className="relative flex min-h-svh">
        <VelvetSidebar
          brand={{ name: "Kinora", monogram: "K" }}
          sections={sections}
          value={value}
          onValueChange={setValue}
          defaultCollapsed={defaultCollapsed}
          peekOnHover={peekOnHover}
          profiles={profiles}
          defaultProfileId="dorian"
          notifications={notes}
          search={search}
          accent={accent}
          theme={theme}
          placement="docked"
          persistKey={defaultCollapsed ? "velvet-demo-rail" : "velvet-demo-app"}
          onLogout={() => new Promise<void>((r) => setTimeout(r, 900))}
        />

        <main className="relative min-w-0 flex-1 px-6 pt-[clamp(120px,24vh,220px)] pb-16 max-md:pt-28 md:px-10 lg:px-14">
          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={value}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
            >
              {isSettings ? (
                <>
                  <p className="mb-2 text-[12px] font-semibold tracking-[0.18em] text-white/70 uppercase">Account</p>
                  <h1 className="mb-8 text-[44px] leading-none font-bold tracking-[-0.03em] text-white">Settings</h1>
                  <SettingsPage />
                </>
              ) : (
                <>
                  <div className="max-w-[560px]">
                    <p className="mb-3 text-[12px] font-semibold tracking-[0.18em] text-white/75 uppercase">{page.eyebrow}</p>
                    <h1 className="text-[clamp(40px,5.4vw,72px)] leading-[0.95] font-bold tracking-[-0.035em] text-white">{feature.title}</h1>
                    <p className="mt-4 flex flex-wrap items-center gap-x-2 text-[14px] text-white/80">
                      <span className="inline-flex items-center gap-1 font-semibold text-white">
                        <Star className="size-3.5" fill="currentColor" /> 4.8
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{feature.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{feature.meta}</span>
                      <span className="rounded border border-white/35 px-1.5 text-[11px] leading-[18px] font-semibold">16+</span>
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <button className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[14px] font-semibold text-black transition-transform active:scale-[0.98]">
                        <Play className="size-4" fill="currentColor" /> Play
                      </button>
                      <button className="inline-flex h-11 items-center gap-2 rounded-full bg-white/18 px-5 text-[14px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/26">
                        <Info className="size-4" /> More info
                      </button>
                      <button className="grid size-11 place-items-center rounded-full border border-white/35 text-white backdrop-blur-md transition-colors hover:bg-white/12" aria-label="Add to My List">
                        <Plus className="size-5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-[clamp(56px,12vh,120px)] space-y-10">
                    {page.rows.map((row) => (
                      <div key={row.title}>
                        <h2 className="mb-4 text-[18px] font-semibold tracking-[-0.01em] text-[var(--k-ink)]">{row.title}</h2>
                        <div className="k-no-scrollbar -mx-2 flex gap-4 overflow-x-auto px-2 pb-2">
                          {row.items.map((s, i) => (
                            <Poster key={s.id} s={s} i={i} look={row.look} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.section>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
