"use client";

import "./demo.css";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { DuetSidebar } from "@/components/duet-sidebar";
import { CrimsonBloom } from "./crimson-bloom";
import { CHANNELS, SHORTS, subscriptions, VIDEOS, type Lang, type Video } from "./data";
import { useGoKeys } from "./go-keys";
import { DemoSettings } from "./settings";
import { useDemoState } from "./use-demo";

const CATEGORY: Record<string, string> = {
  northbound: "Cooking",
  fieldnotes: "Travel",
  tidewater: "Travel",
  ada: "Code",
  lofi: "Music",
  deepfield: "Space",
  wren: "Craft",
};
const CHIPS = ["All", "Cooking", "Travel", "Code", "Music", "Space", "Craft"];

/** The page's own words in the demo's languages (video titles stay as uploaded). */
const PAGE: Record<Lang, { home: string; explore: string; shorts: string; subs: string; trending: string; views: string; chips: Record<string, string> }> = {
  en: { home: "Picked for you, from the channels you watch.", explore: "What everyone is watching this week.", shorts: "Vertical, quick, on repeat.", subs: "The newest from the channels you follow.", trending: "Trending #1", views: "views", chips: {} },
  fa: {
    home: "برگزیده برای شما، از کانال‌هایی که تماشا می‌کنید.",
    explore: "آنچه این هفته همه تماشا می‌کنند.",
    shorts: "عمودی، کوتاه، بارها و بارها.",
    subs: "تازه‌ترین‌ها از کانال‌هایی که دنبال می‌کنید.",
    trending: "داغ‌ترین شماره ۱",
    views: "بازدید",
    chips: { All: "همه", Cooking: "آشپزی", Travel: "سفر", Code: "کدنویسی", Music: "موسیقی", Space: "فضا", Craft: "هنر دستی" },
  },
  de: {
    home: "Für dich ausgewählt, aus Kanälen, die du schaust.",
    explore: "Was diese Woche alle schauen.",
    shorts: "Hochkant, kurz, in Dauerschleife.",
    subs: "Das Neueste aus deinen Abos.",
    trending: "Trend Nr. 1",
    views: "Aufrufe",
    chips: { All: "Alle", Cooking: "Kochen", Travel: "Reisen", Code: "Code", Music: "Musik", Space: "Weltall", Craft: "Handwerk" },
  },
  es: {
    home: "Elegido para ti, de los canales que ves.",
    explore: "Lo que todos ven esta semana.",
    shorts: "Vertical, rápido, en bucle.",
    subs: "Lo más nuevo de tus suscripciones.",
    trending: "Tendencia n.º 1",
    views: "vistas",
    chips: { All: "Todo", Cooking: "Cocina", Travel: "Viajes", Code: "Código", Music: "Música", Space: "Espacio", Craft: "Artesanía" },
  },
};
const PageWords = React.createContext(PAGE.en);
const SUBSCRIBED = new Set(["northbound", "ada", "fieldnotes", "lofi", "wren"]);

/** Duet pinned in a small Playtide app: choosing a destination really changes the page. */
export function InApp({ theme = "dark", pinned = false, children }: { theme?: "light" | "dark" | "system"; pinned?: boolean; children?: React.ReactNode }) {
  const demo = useDemoState({ pinned, theme });
  const shown = demo.shown;
  useGoKeys(demo.setValue);
  const view = ["home", "explore", "shorts", "subscriptions"].includes(demo.value) ? demo.value : "home";
  const label = demo.props.items!.find((i) => i.id === view)?.label ?? "";

  return (
    <div className="playtide relative min-h-dvh" data-p-theme={shown} dir={demo.dir} lang={demo.lang}>
      <CrimsonBloom className="bloom-side pointer-events-none fixed inset-y-0 start-0 w-[min(1180px,100vw)]" theme={shown} tint={demo.tintHex} />
      <div className="relative flex min-h-dvh">
        <DuetSidebar brand={{ name: "Playtide" }} {...demo.props} items={demo.props.items!} theme={shown} settings={<DemoSettings demo={demo} />} />
        <motion.main
          layout="position"
          transition={{ type: "spring", stiffness: 300, damping: 34 }}
          className="relative min-w-0 flex-1 px-5 pt-8 pb-28 sm:px-8 lg:pe-10"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <PageWords.Provider value={PAGE[demo.lang]}>
                <h1 className="text-[30px] leading-tight font-bold tracking-[-0.01em]">{label}</h1>
                {view === "home" ? <Home /> : null}
                {view === "explore" ? <Explore /> : null}
                {view === "shorts" ? <Shorts /> : null}
                {view === "subscriptions" ? <Subscriptions channel={demo.channel} setChannel={demo.setChannel} /> : null}
              </PageWords.Provider>
            </motion.div>
          </AnimatePresence>
        </motion.main>
      </div>
      {children}
    </div>
  );
}

function Chips({ value, onChange, items }: { value: string; onChange: (v: string) => void; items: string[] }) {
  const w = React.useContext(PageWords);
  return (
    <div role="radiogroup" aria-label="Topics" className="p-scroll-x -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1">
      {items.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          onClick={() => onChange(c)}
          className="p-focus h-9 shrink-0 rounded-full bg-[var(--p-chip)] px-4 text-[13.5px] font-medium transition-colors hover:bg-[var(--p-chip-hover)] aria-checked:bg-[var(--p-chip-on)] aria-checked:text-[var(--p-chip-on-ink)]"
        >
          {w.chips[c] ?? c}
        </button>
      ))}
    </div>
  );
}

function Grid({ videos }: { videos: Video[] }) {
  return (
    <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-5 gap-y-8">
      <AnimatePresence initial={false} mode="popLayout">
        {videos.map((v) => (
          <motion.div
            key={v.id}
            layout
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
          >
            <Card v={v} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Card({ v }: { v: Video }) {
  const ch = CHANNELS[v.channel];
  return (
    <article className="group">
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--p-thumb)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.thumb} alt="" width={640} height={360} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]" />
        <span className="absolute end-2 bottom-2 rounded-md bg-black/78 px-1.5 py-[3px] text-[11.5px] leading-none font-semibold text-white tabular-nums">{v.duration}</span>
      </div>
      <div className="mt-3 flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ch.avatar} alt="" width={36} height={36} loading="lazy" className="size-9 shrink-0 rounded-full object-cover" />
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-[15px] leading-snug font-semibold">{v.title}</h2>
          <p className="mt-1 truncate text-[13px] text-[var(--p-ink-2)]">{ch.name}</p>
          <p className="text-[13px] text-[var(--p-ink-2)]">
            {v.views} · {v.age}
          </p>
        </div>
      </div>
    </article>
  );
}

function Home() {
  const w = React.useContext(PageWords);
  const [chip, setChip] = React.useState("All");
  const videos = chip === "All" ? VIDEOS : VIDEOS.filter((v) => CATEGORY[v.channel] === chip);
  return (
    <>
      <p className="mt-1 text-[15px] text-[var(--p-ink-2)]">{w.home}</p>
      <Chips value={chip} onChange={setChip} items={CHIPS} />
      <Grid videos={videos} />
    </>
  );
}

function Explore() {
  const w = React.useContext(PageWords);
  const ranked = [...VIDEOS].sort((a, b) => parseViews(b.views) - parseViews(a.views));
  const [top, ...rest] = ranked;
  const ch = CHANNELS[top.channel];
  return (
    <>
      <p className="mt-1 text-[15px] text-[var(--p-ink-2)]">{w.explore}</p>
      <article className="relative mt-6 overflow-hidden rounded-3xl bg-[var(--p-thumb)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={top.thumb} alt="" width={640} height={360} className="aspect-[21/9] w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.78),rgb(0_0_0/0.35)_45%,rgb(0_0_0/0)_75%)]" />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-6 text-white sm:p-8">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold tracking-[0.16em] uppercase opacity-80">{w.trending}</p>
            <h2 className="mt-1 text-[24px] leading-tight font-bold sm:text-[30px]">{top.title}</h2>
            <p className="mt-2 flex items-center gap-2 text-[14px] opacity-90">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ch.avatar} alt="" width={24} height={24} className="size-6 rounded-full" />
              {ch.name} · {top.views}
            </p>
          </div>
        </div>
      </article>
      <Grid videos={rest} />
    </>
  );
}

function parseViews(s: string) {
  const n = parseFloat(s);
  return s.includes("M") ? n * 1e6 : s.includes("K") ? n * 1e3 : n;
}

function Shorts() {
  const w = React.useContext(PageWords);
  return (
    <>
      <p className="mt-1 text-[15px] text-[var(--p-ink-2)]">{w.shorts}</p>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
        {SHORTS.map((s) => (
          <article key={s.id} className="group relative aspect-[9/16] overflow-hidden rounded-[22px] bg-[var(--p-thumb)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.thumb} alt="" width={360} height={640} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.72),rgb(0_0_0/0)_45%)]" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <h2 className="text-[15px] leading-snug font-semibold">{s.title}</h2>
              <p className="mt-1 text-[12.5px] opacity-85">
                {s.views} {w.views}
              </p>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Subscriptions({ channel, setChannel }: { channel: string | null; setChannel: (c: string | null) => void }) {
  const w = React.useContext(PageWords);
  const subs = subscriptions(false);
  const videos = VIDEOS.filter((v) => (channel ? v.channel === channel : SUBSCRIBED.has(v.channel)));
  return (
    <>
      <p className="mt-1 text-[15px] text-[var(--p-ink-2)]">{w.subs}</p>
      <div className="p-scroll-x -mx-1 mt-6 flex gap-5 overflow-x-auto px-1 pb-2">
        <ChannelChip label={w.chips.All ?? "All"} active={!channel} onClick={() => setChannel(null)} />
        {subs.map((c) => (
          <ChannelChip key={c.id} label={c.name} avatar={c.avatar} live={c.live} active={channel === c.id} onClick={() => setChannel(channel === c.id ? null : c.id)} />
        ))}
      </div>
      <Grid videos={videos} />
    </>
  );
}

function ChannelChip({ label, avatar, live, active, onClick }: { label: string; avatar?: string; live?: boolean; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="p-focus group flex w-[84px] shrink-0 flex-col items-center gap-2 rounded-2xl pt-1 pb-0.5">
      <span
        className={`relative grid size-16 place-items-center rounded-full transition-shadow ${active ? "shadow-[0_0_0_2px_var(--p-page),0_0_0_4px_var(--p-ink)]" : ""}`}
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt="" width={64} height={64} className="size-16 rounded-full object-cover" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full bg-[var(--p-chip)] text-[13px] font-semibold">{label}</span>
        )}
        {live ? (
          <span className="absolute -bottom-1 rounded-[5px] bg-[var(--p-live)] px-1.5 py-[3px] text-[9px] leading-none font-bold tracking-[0.08em] text-white uppercase">Live</span>
        ) : null}
      </span>
      <span className="w-full truncate text-center text-[12.5px] font-medium text-[var(--p-ink-2)] group-aria-pressed:text-[var(--p-ink)]">{label}</span>
    </button>
  );
}
