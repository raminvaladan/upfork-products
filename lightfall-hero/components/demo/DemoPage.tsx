"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createMockTickerStream } from "@/components/lightfall-hero/adapters/mockTickerStream";
import {
  LightfallHero,
  PALETTES,
  type LightfallHandle,
  type LightfallStat,
} from "@/components/lightfall-hero";
import { DemoNav, HaldenMark } from "./DemoNav";
import { DEFAULTS, TunePanel, type Tuning } from "./TunePanel";

const STATS: LightfallStat[] = [
  { label: "24h volume", value: 4.2, prefix: "$", suffix: "B", decimals: 1 },
  { label: "Markets", value: 480, suffix: "+" },
  { label: "Settled", value: 1.1, suffix: "M tx", decimals: 1 },
  { label: "Uptime", value: 99.99, suffix: "%", decimals: 2 },
];

const icon = (d: string) => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TRUST = [
  {
    label: "SOC 2 Type II",
    logo: icon(
      "M8 1.5l5 2v4c0 3.2-2.1 5.6-5 7-2.9-1.4-5-3.8-5-7v-4z M5.8 8l1.6 1.6L10.5 6.5",
    ),
  },
  {
    label: "Proof of reserves, every block",
    logo: icon("M2.5 13.5h11M4 11V7M8 11V4.5M12 11V7"),
  },
  {
    label: "ISO 27001",
    logo: icon("M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v6.5h-9z"),
  },
  {
    label: "98% in cold storage",
    logo: icon("M8 1.5v13M3 4.5l10 7M13 4.5l-10 7"),
  },
];

function Feature({
  n,
  title,
  children,
  action,
}: {
  n: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl p-6 shadow-[inset_0_0_0_1px_var(--demo-line)]">
      <span className="font-mono text-[12px] text-ink-3">{n}</span>
      <h3 className="m-0 text-[19px] font-semibold tracking-[-0.02em] text-ink">
        {title}
      </h3>
      <p className="m-0 text-[15px] leading-[1.6] text-ink-2">{children}</p>
      {action && <div className="mt-auto pt-2">{action}</div>}
    </div>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre
      tabIndex={0}
      aria-label="Code example"
      className="demo-focus m-0 overflow-x-auto rounded-2xl bg-[color-mix(in_srgb,var(--demo-ink)_4%,transparent)] p-5 font-mono text-[13px] leading-[1.7] text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)]"
    >
      <code>{children}</code>
    </pre>
  );
}

const USAGE = `import { LightfallHero } from "@/components/lightfall-hero";
import { createMockTickerStream } from "@/components/lightfall-hero/adapters/mockTickerStream";

const market = createMockTickerStream(); // or your websocket adapter

export default function Hero() {
  return (
    <LightfallHero
      palette="ledger"
      headline={<>Trade at the speed of <span data-accent>light</span>.</>}
      subheadline="Spot, perps and on-chain swaps on one order book."
      primaryCta={{ label: "Start trading", href: "/signup" }}
      secondaryCta={{ label: "View markets", href: "/markets" }}
      stats={[{ label: "24h volume", value: 4.2, prefix: "$", suffix: "B", decimals: 1 }]}
      ticker={market}
      theme="auto"
    />
  );
}`;

const PULSE = `const lf = useLightfall();

// A real trade arrives: a burst of light falls down its lane.
socket.on("trade", (t) => lf.pulse(Math.min(1, t.size / 10)));

return <LightfallHero ref={lf.ref} … />;`;

/** Demo only: the whole page, three heroes in three modes and what sits between them. */
export function DemoPage() {
  const hero = useRef<LightfallHandle>(null);
  const [market] = useState(() => createMockTickerStream());
  const [tune, setTune] = useState<Tuning>(DEFAULTS);
  const [palette, setPalette] = useState("ledger");
  const [showTune, setShowTune] = useState(
    process.env.NODE_ENV !== "production",
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
    if (new URLSearchParams(location.search).has("tune")) setShowTune(true);
    // For the capture and test scripts: the top hero's handle.
    (window as Window & { lightfall?: typeof hero }).lightfall = hero;
  }, []);

  const choose = (id: string) => {
    setPalette(id);
    hero.current?.setPalette(id);
  };

  return (
    <>
      <main>
        <LightfallHero
          ref={hero}
          nav={<DemoNav />}
          palette="ledger"
          onPaletteChange={setPalette}
          theme="auto"
          headline={
            <>
              Trade at the speed of <span data-accent>light</span>.
            </>
          }
          subheadline="Spot, perps and on-chain swaps on one order book. Sub-millisecond matching, proof-of-reserves every block, self-custody always optional."
          primaryCta={{ label: "Start trading", href: "#start" }}
          secondaryCta={{ label: "View markets", href: "#markets" }}
          stats={STATS}
          ticker={market}
          trust={TRUST}
          intensity={tune.intensity}
          density={tune.density}
          speed={tune.speed}
          horizon={tune.horizon}
          columnWidth={tune.columnWidth}
          blockInterval={tune.blockInterval}
          quality={tune.quality}
          poster="/lightfall/poster-{palette}-{theme}.webp"
        />

        <div id="markets" className="relative z-10 bg-page">
          <section className="mx-auto grid max-w-[1200px] gap-12 px-5 py-24 sm:px-8 sm:py-32">
            <div className="grid max-w-[760px] gap-4">
              <p className="m-0 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-3">
                What the light means
              </p>
              <h2 className="m-0 text-[clamp(30px,4vw,46px)] font-semibold leading-[1.05] tracking-[-0.035em] text-balance text-ink">
                A background that knows what the market is doing.
              </h2>
              <p className="m-0 max-w-[60ch] text-[17px] leading-[1.6] text-ink-2 text-pretty">
                No coins, no rockets, no charts with arrows. The blockchain is
                in how the light behaves: order flow falling into the book,
                blocks settling like a heartbeat, prices answered by light.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <Feature n="01" title="Order flow, falling">
                Every streak is an order on its way to the book. The column is
                the book, the horizon is where it settles, and the floor is
                finality racing toward you.
              </Feature>
              <Feature
                n="02"
                title="A block, every heartbeat"
                action={
                  <button
                    type="button"
                    onClick={() => {
                      hero.current?.block();
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="demo-focus h-9 rounded-full px-4 text-[13.5px] font-medium text-ink shadow-[inset_0_0_0_1px_var(--demo-line)] transition-colors hover:bg-[color-mix(in_srgb,var(--demo-ink)_6%,transparent)]"
                  >
                    Settle a block ↑
                  </button>
                }
              >
                Every few seconds the lanes draw in, a bar of light flashes at
                the horizon and a ring crosses the floor, while the block count
                above the headline ticks. You notice it the second or third
                time.
              </Feature>
              <Feature
                n="03"
                title="Prices move, the light answers"
                action={
                  <button
                    type="button"
                    onClick={() => {
                      hero.current?.pulse(1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="demo-focus h-9 rounded-full bg-ink px-4 text-[13.5px] font-medium text-page transition-opacity hover:opacity-90"
                  >
                    Drop a pulse ↑
                  </button>
                }
              >
                Each price change in the ticker drops a pulse down that
                pair&apos;s own lane and ripples the floor. Wire your trade feed
                to{" "}
                <code className="font-mono text-[14px] text-ink">pulse()</code>{" "}
                and the light is your market.
              </Feature>
            </div>

            <div className="grid items-start gap-8 rounded-3xl p-6 shadow-[inset_0_0_0_1px_var(--demo-line)] sm:p-8 lg:grid-cols-[1fr_1.15fr]">
              <div className="grid gap-4">
                <h3 className="m-0 text-[22px] font-semibold tracking-[-0.02em] text-ink">
                  Six palettes, crossfaded in OKLab
                </h3>
                <p className="m-0 text-[15px] leading-[1.6] text-ink-2">
                  Pick one here or in the hero&apos;s own chip. The shader, the
                  gradient headline, the sparklines and the focus rings all fade
                  together over 900 ms, and the choice is remembered. Make your
                  own from four colours and an accent.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Palette"
                  className="flex flex-wrap gap-2"
                >
                  {PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={palette === p.id}
                      onClick={() => choose(p.id)}
                      className={`demo-focus flex h-9 items-center gap-2 rounded-full pl-2 pr-3.5 text-[13.5px] transition-colors ${
                        palette === p.id
                          ? "bg-ink text-page"
                          : "text-ink-2 shadow-[inset_0_0_0_1px_var(--demo-line)] hover:text-ink"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-6 rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${p.colors[1]}, ${p.colors[2]}, ${p.colors[3]})`,
                        }}
                      />
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
              <Code>{PULSE}</Code>
            </div>
          </section>
        </div>

        <LightfallHero
          align="center"
          palette="orchid"
          density={0.8}
          blockInterval={6}
          theme="auto"
          headingAs="h2"
          eyebrow={<span>Mainnet · finality in 2.1 s</span>}
          headline={
            <>
              The chain that <span data-accent>settles</span>.
            </>
          }
          subheadline="Finality in two seconds, fees in fractions of a cent, and a validator set anyone can audit. Built for applications that can't wait."
          primaryCta={{ label: "Read the docs", href: "#docs" }}
          showHash={false}
          poster="/lightfall/poster-{palette}-{theme}.webp"
        />

        <section id="docs" className="relative z-10 bg-page">
          <div className="mx-auto grid max-w-[1200px] items-start gap-10 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="grid gap-4">
              <p className="m-0 font-mono text-[12px] uppercase tracking-[0.14em] text-ink-3">
                Use it
              </p>
              <h2 className="m-0 text-[clamp(28px,3.4vw,40px)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
                One component. Your copy, your feed.
              </h2>
              <p className="m-0 text-[16px] leading-[1.6] text-ink-2">
                Raw WebGL2 and hand-written GLSL, no 3D library. Under 22 kB
                gzipped with its shaders. It renders at your page&apos;s pace,
                steps its resolution down on slow GPUs, sleeps off screen, and
                falls back to a still poster without WebGL.
              </p>
              <ul className="m-0 grid list-none gap-2 p-0 text-[14.5px] text-ink-2">
                {[
                  "Light, dark and auto themes",
                  "Reduced motion, low battery, reduced data",
                  "Keyboard-operable picker and ticker",
                  "Ticker from an array, a stream or a fetcher",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      className="text-brand"
                    >
                      <path
                        d="M3.5 8.5l3 3 6-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <Code>{USAGE}</Code>
          </div>
        </section>

        <LightfallHero
          align="center"
          palette="tidewater"
          theme="auto"
          headingAs="h2"
          showPalettePicker={false}
          interact={false}
          scrollReact={false}
          blockInterval={0}
          grid={false}
          showHash={false}
          eyebrow={<span>The plain background mode</span>}
          headline={
            <>
              Your market, <span data-accent>in a new light</span>.
            </>
          }
          subheadline="No picker, no pointer, no heartbeat: just the light, behind whatever you put on it."
          primaryCta={{ label: "Get Lightfall", href: "#" }}
          secondaryCta={{ label: "Read the guide", href: "#docs" }}
          poster="/lightfall/poster-{palette}-{theme}.webp"
        />
      </main>

      <footer className="relative z-10 bg-page">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-10 text-[13px] text-ink-3 sm:px-8">
          <span className="flex items-center gap-2.5 text-ink-2">
            <span className="text-ink">
              <HaldenMark size={22} />
            </span>
            Halden is a made-up exchange for this demo.
          </span>
          <span>Lightfall · a hero for React, WebGL2 and motion</span>
        </div>
      </footer>

      {showTune && (
        <TunePanel
          hero={hero}
          value={tune}
          onChange={setTune}
          palette={palette}
          onPalette={choose}
        />
      )}
    </>
  );
}
