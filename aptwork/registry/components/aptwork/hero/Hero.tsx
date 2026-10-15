"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { Mark } from "@/components/aptwork/brand/Logo";
import { useContactModal } from "@/components/aptwork/providers/ContactModalProvider";
import { Button } from "@/components/aptwork/ui/Button";
import { RollButton } from "@/components/aptwork/ui/RollButton";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { customerLogos, hero, wallCode, wallLog, wallTiles } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";
import { useMediaQuery } from "@/lib/aptwork/hooks";
import { DataTerrain } from "./DataTerrain";
import { LogoSlots } from "./LogoSlots";

/**
 * 300vh of scroll. A sticky night-sky card holds the headline over a 3D landscape of light (the data
 * terrain); as you scroll it shrinks to half size, rounding into a card, while the wall of running
 * automations behind it comes into focus. On load the terrain rises out of a flat field, the
 * headline rises letter by letter, then the header drops in and scrolling unlocks.
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const introDone = useRef(false);
  const [titleStart, setTitleStart] = useState(false);
  const [sideStart, setSideStart] = useState(false);
  const [terrainPlay, setTerrainPlay] = useState(false);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);
  const tablet = useMediaQuery("(max-width: 1023px)");
  const { openModal } = useContactModal();

  // keep the intro's scroll lock in sync once Lenis exists
  useEffect(() => {
    if (lenis && !introDone.current) lenis.stop();
  }, [lenis]);

  // intro: the terrain rises, headline, side texts, the rest, then the header and scrolling
  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const art = artRef.current!;
      const header = document.getElementById("site-header");
      const fades = sectionRef.current!.querySelectorAll(".hero-fade");
      // a link to a section (/#pricing) skips the locked intro; otherwise the page always starts at the top
      const deepLink = window.location.hash.length > 1;
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      if (!deepLink) window.scrollTo(0, 0);

      const unlock = () => {
        introDone.current = true;
        lenisRef.current?.start();
        document.documentElement.classList.remove("intro-lock");
      };

      if (reduced || deepLink) {
        gsap.set([art, ...fades, header].filter(Boolean), { opacity: 1 });
        setTerrainPlay(true);
        setTitleStart(true);
        setSideStart(true);
        unlock();
        return;
      }

      introDone.current = false;
      lenisRef.current?.stop();
      document.documentElement.classList.add("intro-lock");
      const tl = gsap.timeline({ delay: 0.15 });
      tl.call(() => setTerrainPlay(true), undefined, 0)
        .fromTo(art, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power2.out" }, 0)
        .call(() => setTitleStart(true), undefined, 0.55)
        .call(() => setSideStart(true), undefined, 0.95)
        .fromTo(fades, { y: 25, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.13, duration: 0.6, ease: "power2.out" }, 1.05);
      if (header) {
        tl.fromTo(
          header,
          { yPercent: -50, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.8, ease: "power3.out", onComplete: unlock },
          1.45,
        );
      } else {
        tl.call(unlock, undefined, 1.6);
      }
      // never leave the page locked, whatever happens to the timeline
      const safety = window.setTimeout(unlock, 3200);
      return () => {
        window.clearTimeout(safety);
        unlock();
        setTitleStart(false);
        setSideStart(false);
        setTerrainPlay(false);
      };
    },
    { scope: sectionRef },
  );

  // scroll: the card shrinks into a rounded card, the wall sharpens behind it
  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const card = cardRef.current!;
      const wall = wallRef.current!;
      const tl = gsap.timeline({
        scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom bottom", scrub: reduced ? false : true, invalidateOnRefresh: true },
      });
      gsap.set(card, { boxShadow: "0 0px 0px 0px rgba(0,0,0,0)" });
      tl.to(card, { scale: 0.5, borderRadius: "4vw", boxShadow: "0 80px 160px -40px rgba(0,0,0,0.85)", ease: "power2.inOut", duration: 1 }, 0);
      tl.fromTo(card.querySelector("[data-card-ring]"), { opacity: 0 }, { opacity: 1, ease: "power1.in", duration: 0.6 }, 0.2);
      gsap.set(wall, { filter: "blur(24px)", opacity: 0.35 });
      tl.to(wall, { filter: "blur(0px)", opacity: 1, ease: "power2.out", duration: 0.18 }, 0.32);
    },
    { scope: sectionRef },
  );

  // the wall's columns only move while the hero is on screen
  const onScreen = useRef(true);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
      section.querySelectorAll<HTMLElement>(".wall-col-a, .wall-col-b").forEach((c) => {
        c.style.animationPlayState = entry.isIntersecting ? "running" : "paused";
      });
    });
    io.observe(section);
    return () => io.disconnect();
  }, [tablet]);

  // mouse parallax for the words (the emblem runs its own, deeper one)
  useEffect(() => {
    if (tablet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      target.x = -12 * ((e.clientX / window.innerWidth) * 2 - 1);
      target.y = -12 * ((e.clientY / window.innerHeight) * 2 - 1);
    };
    const loop = () => {
      if (onScreen.current && textRef.current) {
        current.x += (target.x - current.x) * 0.08;
        current.y += (target.y - current.y) * 0.08;
        gsap.set(textRef.current, { x: current.x, y: current.y });
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [tablet]);

  const colA = [wallTiles[0], wallTiles[1], wallTiles[2], wallTiles[3]];
  const colB = [wallTiles[4], wallTiles[5], wallTiles[3], wallTiles[1]];
  const tabletTiles = [...wallTiles, wallTiles[0], wallTiles[2]];

  return (
    <section ref={sectionRef} id="top" className="relative h-[300vh] w-full" aria-label="Introduction">
      {/* the card */}
      <div
        ref={cardRef}
        className="hero-card-bg sticky top-0 z-[2] h-[100svh] w-full origin-center overflow-hidden will-change-transform"
      >
        <div ref={artRef} className="pointer-events-none absolute inset-0 z-[1] opacity-0" aria-hidden>
          <DataTerrain play={terrainPlay} palette={hero.scene} />
        </div>
        <span className="hero-cover pointer-events-none absolute inset-0 z-[2]" aria-hidden />
        {/* as the card shrinks it gains the platform cards' hairline and warm top edge */}
        <span
          data-card-ring
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[4] rounded-[inherit] opacity-0 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.12),inset_0_3px_0_0_rgba(255,142,93,0.45)]"
        />

        <div ref={textRef} className="container-page relative z-[3] flex h-full flex-col pt-[clamp(140px,17vh,184px)] pb-[clamp(20px,4.2vh,44px)] max-lg:pt-[26vw] max-md:pt-[34vw]">
          <div className="flex w-full justify-between gap-8 max-lg:flex-col">
            <div className="w-[56%] max-lg:w-[88%] max-md:w-full">
              <TextReveal start={titleStart} onScroll={false} stagger={0.016} duration={0.7}>
                <h1 className="text-display font-normal">
                  <span className="tone-dim">{hero.title.dim}</span>
                  <br />
                  <span className="text-white">{hero.title.bright}</span>
                </h1>
              </TextReveal>
            </div>
            <div className="flex w-[13%] flex-col justify-between py-[1.4vw] text-right text-[clamp(14px,1.15vw,19px)] leading-[1.2] text-white max-lg:hidden">
              <TextReveal by="lines" start={sideStart} onScroll={false}>
                <p>
                  {hero.sideTop[0]}
                  <br />
                  {hero.sideTop[1]}
                </p>
              </TextReveal>
            </div>
          </div>

          <div className="hero-fade js-reveal mt-[clamp(18px,3.4vh,40px)] max-w-[30rem] max-md:mt-5">
            <p className="text-[clamp(15px,1.2vw,19px)] leading-[1.55] font-light text-fg-soft max-md:text-[4.1vw]">{hero.description}</p>
          </div>
          <div className="hero-fade js-reveal mt-[clamp(18px,3.4vh,36px)] flex items-center gap-3">
            <RollButton href="#pricing" size="lg" className="max-sm:flex-1 max-sm:px-4">
              {hero.primary}
            </RollButton>
            <Button
              variant="tertiary"
              size="lg"
              arrow
              onClick={(e) => {
                e.preventDefault();
                openModal();
              }}
              className="max-sm:flex-1 max-sm:px-4"
            >
              {hero.secondary}
            </Button>
          </div>

          <div className="mt-auto flex w-full items-end justify-between gap-8 max-md:mt-8">
            <div className="hero-fade js-reveal flex w-full max-w-[860px] flex-col gap-3 lg:flex-row lg:items-center lg:gap-10">
              <p className="shrink-0 font-code text-[11px] tracking-[0.14em] text-fg-muted uppercase">{hero.logosLabel}</p>
              <LogoSlots logos={customerLogos} />
            </div>
            <div className="hidden w-[13%] shrink-0 text-right text-[clamp(14px,1.15vw,19px)] leading-[1.2] text-white lg:block">
              <TextReveal by="lines" start={sideStart} onScroll={false} delay={0.15}>
                <p>
                  {hero.sideBottom[0]}
                  <br />
                  {hero.sideBottom[1]}
                </p>
              </TextReveal>
            </div>
          </div>
        </div>
      </div>

      {/* the wall of automations behind it */}
      <div ref={wallRef} className="absolute inset-0 z-[1] h-full w-full bg-ink-deep" aria-hidden>
        <div className="sticky top-0 flex h-[100svh] w-full gap-[2.5vw] overflow-hidden px-[4vw]">
          {tablet ? (
            <>
              <WallColumn tiles={tabletTiles} className="wall-col-a" />
              <WallColumn tiles={[...tabletTiles].reverse()} className="wall-col-b" />
            </>
          ) : (
            <>
              <WallColumn tiles={colA} className="wall-col-a" />
              <WallColumn tiles={colB} className="wall-col-b" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

type Tile = (typeof wallTiles)[number];

function WallColumn({ tiles, className }: { tiles: readonly Tile[]; className: string }) {
  const doubled = [...tiles, ...tiles];
  return (
    <div className={cn("flex h-fit w-1/2 flex-col", className)}>
      {doubled.map((tile, i) => (
        <div key={i} className="pb-[2.5vw]">
          <WallTile tile={tile} />
        </div>
      ))}
    </div>
  );
}

const CODE_TONE: Record<string, string> = {
  kw: "text-[#c792ea]",
  id: "text-white/85",
  fn: "text-[#82aaff]",
  op: "text-white/55",
  num: "text-[#ff9b5a]",
  str: "text-[#c3e88d]",
};

function WallTile({ tile }: { tile: Tile }) {
  const running = tile.status === "Running";
  const draft = tile.status === "Draft";
  return (
    <div className="flex h-[27vw] flex-col overflow-hidden rounded-[1.4vw] border border-white/10 bg-navy-900 max-lg:h-[45vw] max-md:h-[55vw]">
      <div className="flex h-[2.6vw] shrink-0 items-center gap-[0.7vw] border-b border-white/[0.07] px-[1.1vw] text-[0.85vw] text-white/85 max-lg:h-[4.4vw] max-lg:text-[1.5vw]">
        <Mark className="size-[1.1vw] text-white max-lg:size-[2vw]" />
        <span>{tile.title}</span>
        <span
          className={cn(
            "ml-auto flex items-center gap-[0.4vw] rounded-full px-[0.6vw] py-[0.15vw] font-code text-[0.7vw] max-lg:text-[1.2vw]",
            running ? "bg-fire-500/15 text-fire-300" : draft ? "bg-white/10 text-white/60" : "bg-success/12 text-success",
          )}
        >
          <span className={cn("size-[0.4vw] rounded-full", running ? "animate-[blink_1s_ease-in-out_infinite] bg-fire-300" : draft ? "bg-white/50" : "bg-success")} />
          {tile.status}
          {tile.time && ` · ${tile.time}`}
        </span>
      </div>
      {tile.kind === "flow" && (
        <div className="bg-dots relative min-h-0 flex-1">
          <img src={tile.src} alt="" loading="lazy" className="absolute inset-0 size-full scale-[1.12] object-contain" />
        </div>
      )}
      {tile.kind === "code" && (
        <div className="grid min-h-0 flex-1 grid-cols-[0.8fr_1.6fr] gap-[0.8vw] p-[1vw]">
          <div className="rounded-[0.6vw] border border-white/[0.07] bg-white/[0.02] p-[0.8vw]">
            <p className="mb-[0.6vw] font-code text-[0.6vw] tracking-[0.12em] text-white/40">INPUT</p>
            {[
              ["email", "dana@lumen.io"],
              ["plan", "pro"],
              ["seats", "64"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-t border-white/[0.06] py-[0.45vw] text-[0.72vw]">
                <span className="text-white/45">{k}</span>
                <span className={k === "seats" ? "text-[#ff9b5a]" : "text-white/80"}>{v}</span>
              </div>
            ))}
          </div>
          <div className="rounded-[0.6vw] border border-fire-600/40 bg-black/20 p-[0.9vw] font-code text-[0.72vw] leading-[1.75]">
            {wallCode.map((line, i) => (
              <div key={i} className="whitespace-pre">
                {line.map(([tone, text], j) => (
                  <span key={j} className={CODE_TONE[tone]}>
                    {text}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      {tile.kind === "log" && (
        <div className="min-h-0 flex-1 p-[1vw]">
          <div className="h-full rounded-[0.6vw] border border-white/[0.07] bg-black/20">
            <div className="flex justify-between px-[1vw] py-[0.8vw] font-code text-[0.62vw] tracking-[0.12em] text-white/40">
              <span>EXECUTION LOG</span>
              <span className="text-success">Succeeded in 1.9 s</span>
            </div>
            {wallLog.map((r) => (
              <div key={r.step} className="flex items-center gap-[0.7vw] border-t border-white/[0.06] px-[1vw] py-[0.62vw] text-[0.78vw]">
                <span className="flex size-[0.95vw] items-center justify-center rounded-full border border-success/70 text-[0.55vw] text-success">✓</span>
                <span className="text-white/85">{r.step}</span>
                <span className="ml-auto font-code text-white/45">{r.took}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
