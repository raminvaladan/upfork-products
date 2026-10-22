"use client";

import "./demo.css";
import * as React from "react";
import { DuetSidebar } from "@/components/duet-sidebar";
import { CrimsonBloom } from "./crimson-bloom";
import { CHANNELS, SHORTS, VIDEOS } from "./data";
import { DemoSettings } from "./settings";
import { useDemoState } from "./use-demo";

const noop = () => () => {};

/**
 * Duet in a 390 px phone frame with layout="auto": the same component turns into a floating bottom dock with the mark
 * raised in its middle, and the panel becomes a bottom sheet. The frame contains the sidebar's fixed layers.
 */
export function Phone({ children }: { children?: React.ReactNode }) {
  const demo = useDemoState();
  const shown = demo.shown;
  const client = React.useSyncExternalStore(noop, () => true, () => false);
  const [sheet, setSheet] = React.useState(false);
  const view = ["home", "explore", "shorts", "subscriptions"].includes(demo.value) ? demo.value : "home";
  const label = demo.props.items!.find((i) => i.id === view)?.label ?? "";

  return (
    <div className="playtide relative grid min-h-dvh place-items-center overflow-hidden px-4 py-6" dir={demo.dir} lang={demo.lang}>
      <CrimsonBloom className="fixed inset-0" theme={shown} tint={demo.tintHex} />
      <div
        className="phone-frame relative h-[min(844px,calc(100dvh-48px))] w-[390px] max-w-full overflow-hidden rounded-[54px] bg-[var(--p-page)] shadow-[0_0_0_10px_#0d0b0c,0_0_0_11px_rgb(255_255_255/0.14),0_50px_110px_-30px_rgb(0_0_0/0.8)]"
      >
        <main className={`phone-screen absolute inset-0 ${sheet ? "overflow-hidden" : "overflow-y-auto"}`}>
          <div className="flex h-12 items-center justify-between px-8 pt-3 text-[14px] font-semibold tabular-nums">
            <span>9:41</span>
            <span aria-hidden="true" className="flex items-center gap-1.5">
              <span className="flex items-end gap-[2px]">
                {[5, 7, 9, 11].map((h) => (
                  <span key={h} className="w-[3px] rounded-[1px] bg-current" style={{ height: h }} />
                ))}
              </span>
              <span className="relative ms-1 h-[11px] w-[22px] rounded-[3px] border border-current/60 p-[1.5px]">
                <span className="block h-full w-[70%] rounded-[1.5px] bg-current" />
              </span>
            </span>
          </div>
          <div className="px-5 pt-2">
            <p className="text-[12px] font-semibold tracking-[0.16em] text-[var(--p-ink-2)] uppercase">Playtide</p>
            <h1 className="mt-0.5 text-[26px] leading-tight font-bold">{label}</h1>
          </div>
          {view === "shorts" ? (
            <div className="grid grid-cols-2 gap-3 px-5 pt-5 pb-32">
              {SHORTS.map((s) => (
                <article key={s.id} className="relative aspect-[9/16] overflow-hidden rounded-[18px] bg-[var(--p-thumb)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.thumb} alt="" width={360} height={640} loading="lazy" className="size-full object-cover" />
                  <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(0_0_0/0.7),rgb(0_0_0/0)_45%)]" />
                  <p className="absolute inset-x-0 bottom-0 p-3 text-[13px] leading-snug font-semibold text-white">{s.title}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-6 px-5 pt-5 pb-32">
              {(view === "subscriptions" ? VIDEOS.filter((v) => ["northbound", "ada", "fieldnotes", "lofi", "wren"].includes(v.channel)) : VIDEOS)
                .slice(view === "explore" ? 4 : 0)
                .slice(0, 8)
                .map((v) => (
                  <article key={v.id}>
                    <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--p-thumb)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v.thumb} alt="" width={640} height={360} loading="lazy" className="size-full object-cover" />
                      <span className="absolute end-2 bottom-2 rounded-md bg-black/78 px-1.5 py-[3px] text-[11px] leading-none font-semibold text-white tabular-nums">
                        {v.duration}
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={CHANNELS[v.channel].avatar} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0 rounded-full" />
                      <div className="min-w-0">
                        <h2 className="line-clamp-2 text-[14.5px] leading-snug font-semibold">{v.title}</h2>
                        <p className="mt-0.5 truncate text-[12.5px] text-[var(--p-ink-2)]">
                          {CHANNELS[v.channel].name} · {v.views}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </main>
        {client ? (
          <DuetSidebar
            brand={{ name: "Playtide" }}
            {...demo.props}
            items={demo.props.items!}
            theme="auto"
            layout="auto"
            onOpenChange={setSheet}
            settings={<DemoSettings demo={demo} />}
          />
        ) : null}
      </div>
      {children}
    </div>
  );
}
