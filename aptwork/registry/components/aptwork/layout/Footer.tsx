"use client";

import { useRef } from "react";
import { Logo } from "@/components/aptwork/brand/Logo";
import { useContactModal } from "@/components/aptwork/providers/ContactModalProvider";
import { Button } from "@/components/aptwork/ui/Button";
import { RollButton } from "@/components/aptwork/ui/RollButton";
import { TextReveal } from "@/components/aptwork/ui/TextReveal";
import { brand, footer, footerCta } from "@/lib/aptwork/data/site";
import { fadeUp, revealNow } from "@/lib/aptwork/anim";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";

/**
 * The closing call to action rises out of a fire-lit horizon with drifting stars; under it a glass
 * card holds the big wordmark, a second way in, contacts, socials and the link columns.
 */
export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const { openModal } = useContactModal();

  const talk = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    openModal();
  };

  useGSAP(
    () => {
      const root = footerRef.current!;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        revealNow(".fcta-actions", root);
        gsap.set(".footer-stars", { xPercent: -50 });
        return;
      }
      gsap.timeline({ scrollTrigger: { trigger: root.querySelector(".fcta"), start: "top 75%" } }).add(fadeUp(".fcta-actions", root));
      gsap.fromTo(
        ".footer-stars",
        { yPercent: -10, xPercent: -50, opacity: 0.8 },
        { yPercent: 10, xPercent: -50, opacity: 0.45, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: true } },
      );
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1025px)", () => {
        gsap.fromTo(cardRef.current, { yPercent: 16 }, { yPercent: 0, ease: "power1.out", scrollTrigger: { trigger: cardRef.current, start: "top bottom", end: "bottom bottom", scrub: true } });
      });
    },
    { scope: footerRef },
  );

  const columns = [0, 1, 2].map((c) => footer.links.filter((_, i) => i % 3 === c));

  return (
    <footer ref={footerRef} className="relative w-full overflow-hidden text-white">
      {/* closing call to action */}
      <div className="fcta relative z-20 mx-auto flex max-w-layout flex-col items-center gap-10 px-4 pt-[8vw] pb-[6vw] text-center max-lg:pt-[16vw]">
        <TextReveal stagger={0.014}>
          <h2 className="text-section font-normal">
            <span className="tone-dim">{footerCta.title.dim}</span>
            <br />
            <span className="text-white">{footerCta.title.bright}</span>
          </h2>
        </TextReveal>
        <div className="fcta-actions js-reveal flex flex-col items-center gap-8">
          <p className="text-lead max-w-xl font-light text-fg-soft">{footerCta.text}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <RollButton href="#pricing" size="lg">
              {footerCta.primary}
            </RollButton>
            <Button variant="tertiary" size="lg" arrow onClick={talk}>
              {footerCta.secondary}
            </Button>
          </div>
        </div>
      </div>

      {/* the horizon, its stars and the glass card */}
      <div className="relative isolate px-2 pb-6 md:px-6 lg:px-[4vw]">
        <span className="footer-horizon" aria-hidden />
        <FooterWave />
        <img
          src="/images/stars-footer.svg"
          width={1115}
          height={284}
          alt=""
          aria-hidden
          className="footer-stars pointer-events-none absolute top-[-10rem] left-1/2 z-10 w-[1500px] max-w-none -translate-x-1/2 xl:w-full"
        />

        <div ref={cardRef} className="relative z-20 mx-auto w-full">
          <div className="flex flex-col gap-14 rounded-[2rem] border border-white/25 bg-black/[0.08] px-12 py-12 backdrop-blur-2xl max-lg:gap-10 max-lg:px-8 max-lg:py-14 max-md:px-6">
            <div className="flex items-start justify-between gap-16 max-lg:flex-col-reverse max-lg:items-center max-lg:gap-10">
              <Logo href="#top" size="1em" className="text-[13vw] lg:text-[clamp(56px,7.6vw,148px)]" />
              <div className="flex flex-col items-end gap-[2vw] max-lg:items-center max-lg:text-center max-md:gap-6">
                <p className="w-[80%] text-right text-[3.1vw] leading-[1.12] tracking-[-0.03em] text-white max-lg:w-full max-lg:text-center max-lg:text-[5vw] max-md:text-[7.5vw]">
                  {footer.pitch}
                </p>
                <RollButton variant="light" onClick={talk}>
                  {footer.pitchCta}
                </RollButton>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-10 border-t border-white/15 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
              <div className="flex flex-col gap-8 max-lg:items-center max-lg:text-center">
                <div>
                  <h6 className="mb-4 font-code text-[12px] tracking-[0.14em] text-white/60 uppercase">{footer.reachOut}</h6>
                  <ul className="space-y-2 text-[clamp(17px,1.4vw,22px)]">
                    <li>
                      <a href={`mailto:${brand.email}`} className="under-grow">
                        {brand.email}
                      </a>
                    </li>
                    <li>
                      <a href="#" onClick={(e) => e.preventDefault()} className="under-grow">
                        {brand.phone}
                      </a>
                    </li>
                  </ul>
                </div>
                <ul className="flex gap-3">
                  {footer.socials.map((s) => (
                    <li key={s.label} className="group">
                      <a
                        href={s.href}
                        aria-label={s.label}
                        className="relative block overflow-hidden rounded-full border border-white/70 bg-white/5 p-2.5 transition-transform duration-300 ease-in-out group-hover:scale-95"
                      >
                        <span className="relative z-[1] flex size-5 items-center justify-center">
                          <img src={s.icon} width={20} height={20} alt="" className="size-full object-contain transition duration-300 ease-in-out group-hover:invert" />
                        </span>
                        <span className="absolute inset-0 origin-center scale-0 rounded-full bg-white transition-transform duration-300 ease-in-out group-hover:scale-100" />
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="text-md text-white/55">{footer.tagline}</p>
              </div>
              <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 sm:gap-x-8">
                {columns.map((col, c) => (
                  <div key={c} className="flex flex-col gap-y-2 max-sm:contents">
                    {col.map((l) => (
                      <a key={l.label} href={l.href} className="flex items-center gap-2 text-md text-white/80 transition-colors duration-300 hover:text-white">
                        {l.label}
                        {l.hint && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] leading-tight text-slate-blue">{l.hint}</span>}
                      </a>
                    ))}
                  </div>
                ))}
              </nav>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 py-8 text-ap-sm text-white/75 sm:flex-row">
            <p>
              © {brand.year} {brand.legalName} {footer.rights}
            </p>
            <div className="flex flex-wrap justify-center">
              {footer.bottomLinks.map((l, i) => (
                <a key={l.label} href={l.href} className="transition-colors hover:text-white">
                  {i > 0 && <span className="mx-3 text-white/30">|</span>}
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** A blurred orange wave with red strokes, sitting under the glass card. */
function FooterWave() {
  return (
    <svg
      viewBox="0 0 1920 900"
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute right-0 bottom-0 left-0 z-0 h-[75%] w-full max-md:h-[60%]"
    >
      <defs>
        <filter id="fw-blur" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="90" />
        </filter>
        <linearGradient id="fw-fill" x1="0" y1="0" x2="1920" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f26b0d" />
          <stop offset="1" stopColor="#e61416" />
        </linearGradient>
      </defs>
      <g filter="url(#fw-blur)">
        <path d="M-300 520C-40 430 260 400 520 520s560 160 860 0 520-200 840-40V1100H-300z" fill="url(#fw-fill)" opacity="0.85" />
        <path d="M-300 470C-40 380 260 350 520 470s560 160 860 0 520-200 840-40" fill="none" stroke="#e61216" strokeWidth="64" opacity="0.8" />
      </g>
    </svg>
  );
}
