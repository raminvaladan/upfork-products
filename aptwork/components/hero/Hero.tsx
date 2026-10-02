"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { Mark } from "@/components/brand/Logo";
import { useContactModal } from "@/components/providers/ContactModalProvider";
import { Button } from "@/components/ui/Button";
import { RollButton } from "@/components/ui/RollButton";
import { TextReveal } from "@/components/ui/TextReveal";
import { customerLogos, hero, wallTiles } from "@/data/site";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";
import { useMediaQuery } from "@/lib/hooks";
import { LogoSlots } from "./LogoSlots";

/**
 * 300vh of scroll. A sticky night-sky card holds the headline and the glowing A; as you scroll it
 * shrinks to half size, rounding into a card, while the wall of running automations behind it
 * comes into focus. On load the emblem wipes in diagonally, the headline rises letter by letter,
 * then the header drops in and scrolling unlocks.
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const artParallaxRef = useRef<HTMLDivElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const introDone = useRef(false);
  const [titleStart, setTitleStart] = useState(false);
  const [sideStart, setSideStart] = useState(false);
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

  // intro: diagonal wipe, headline, side texts, the rest, then the header and scrolling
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
        art.style.setProperty("--reveal", "125%");
        gsap.set([art, ...fades, header].filter(Boolean), { opacity: 1 });
        setTitleStart(true);
        setSideStart(true);
        unlock();
        return;
      }

      introDone.current = false;
      lenisRef.current?.stop();
      document.documentElement.classList.add("intro-lock");
      const s = { reveal: -40 };
      const tl = gsap.timeline({ delay: 0.15 });
      tl.to(s, { reveal: 125, duration: 3.2, ease: "power2.out", onUpdate: () => art.style.setProperty("--reveal", `${s.reveal}%`) }, 0)
        .fromTo(art, { opacity: 0 }, { opacity: 1, duration: 1.5, ease: "power2.out" }, 0)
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

  // mouse parallax: the emblem drifts further than the words (desktop, fine pointers)
  useEffect(() => {
    if (tablet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    const target = { ix: 0, iy: 0, tx: 0, ty: 0 };
    const current = { ix: 0, iy: 0, tx: 0, ty: 0 };
    let raf = 0;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      target.ix = -30 * nx;
      target.iy = -30 * ny;
      target.tx = -12 * nx;
      target.ty = -12 * ny;
    };
    const loop = () => {
      if (onScreen.current) {
        (Object.keys(current) as (keyof typeof current)[]).forEach((k) => (current[k] += (target[k] - current[k]) * 0.08));
        if (artParallaxRef.current) gsap.set(artParallaxRef.current, { x: current.ix, y: current.iy });
        if (textRef.current) gsap.set(textRef.current, { x: current.tx, y: current.ty });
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

  // embers only play while the hero is on screen
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, []);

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
        <div ref={artRef} className="mask-diagonal pointer-events-none absolute inset-0 z-[1] opacity-0" aria-hidden>
          <div ref={artParallaxRef} className="absolute inset-0">
            <Image
              src="/images/hero-art.webp"
              width={2110}
              height={800}
              alt=""
              preload
              quality={85}
              sizes="(max-width: 767px) 300vw, (max-width: 1023px) 190vw, 130vw"
              className="hero-art absolute bottom-[2%] left-[35%] w-[190%] max-w-none -translate-x-1/2 select-none md:bottom-[7%] md:left-[36%] md:h-[46%] md:w-auto lg:bottom-0 lg:left-[64%] lg:h-[75%] lg:max-h-[780px]"
            />
            <video
              ref={videoRef}
              src="/videos/hero-loop.mp4"
              muted
              loop
              playsInline
              preload="metadata"
              className="hero-video absolute bottom-0 left-[80%] aspect-[3.46/1] h-[60%] max-w-none -translate-x-1/2 opacity-60 mix-blend-hard-light md:top-[-6%] md:left-[66%] md:h-[112%] lg:left-[74%]"
            />
          </div>
        </div>
        <span className="hero-cover pointer-events-none absolute inset-0 z-[2]" aria-hidden />
        {/* as the card shrinks it gains the platform cards' hairline and warm top edge */}
        <span
          data-card-ring
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[4] rounded-[inherit] opacity-0 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.12),inset_0_3px_0_0_rgba(255,142,93,0.45)]"
        />

        <div ref={textRef} className="container-page relative z-[3] flex h-full max-w-[1800px] flex-col pt-[clamp(140px,17vh,184px)] pb-[clamp(20px,4.2vh,44px)] max-lg:pt-[26vw] max-md:pt-[34vw]">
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
              <p className="shrink-0 font-mono text-[11px] tracking-[0.14em] text-fg-muted uppercase">{hero.logosLabel}</p>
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

function WallTile({ tile }: { tile: Tile }) {
  if (tile.kind === "shot") {
    return (
      <div className="relative h-[27vw] overflow-hidden rounded-[1.4vw] border border-white/10 bg-navy-900 max-lg:h-[45vw] max-md:h-[55vw]">
        <Image src={tile.src} alt="" fill loading="eager" sizes="(max-width: 1023px) 50vw, 45vw" className="object-cover" />
      </div>
    );
  }
  const running = tile.status === "Running";
  return (
    <div className="flex h-[27vw] flex-col overflow-hidden rounded-[1.4vw] border border-white/10 bg-navy-900 max-lg:h-[45vw] max-md:h-[55vw]">
      <div className="flex h-[2.6vw] shrink-0 items-center gap-[0.7vw] border-b border-white/[0.07] px-[1.1vw] text-[0.85vw] text-white/85 max-lg:h-[4.4vw] max-lg:text-[1.5vw]">
        <Mark className="size-[1vw] max-lg:size-[1.8vw]" />
        <span>{tile.title}</span>
        <span
          className={cn(
            "ml-auto flex items-center gap-[0.4vw] rounded-full px-[0.6vw] py-[0.15vw] font-mono text-[0.7vw] max-lg:text-[1.2vw]",
            running ? "bg-fire-500/15 text-fire-300" : "bg-success/12 text-success",
          )}
        >
          <span className={cn("size-[0.4vw] rounded-full", running ? "animate-[blink_1s_ease-in-out_infinite] bg-fire-300" : "bg-success")} />
          {tile.status}
          {tile.time && ` · ${tile.time}`}
        </span>
      </div>
      <div className="bg-dots relative min-h-0 flex-1">
        <img src={tile.src} alt="" loading="lazy" className="absolute inset-0 size-full scale-[1.12] object-contain" />
      </div>
    </div>
  );
}
