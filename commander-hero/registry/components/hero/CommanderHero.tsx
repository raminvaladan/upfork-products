import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import "./commander-hero.css";
import { toStageManifest, type HeroManifest } from "./engine/manifest";
import { GazeProvider } from "./GazeProvider";
import { GazeTarget } from "./GazeTarget";
import { heroConfig, type HeroConfig, type HeroTheme, type Product } from "./hero-config";
import { HeroHeadline } from "./HeroHeadline";
import { heroManifest } from "./hero-manifest";
import { HeroLoadBar } from "./HeroLoadBar";
import { HeroSearch } from "./HeroSearch";
import { HeroStage } from "./HeroStage";
import { InspectedPicks } from "./InspectedPicks";
import { PetTypeChips, PetTypeProvider } from "./PetTypeChips";
import { PillRing } from "./PillRing";

export type CommanderHeroProps = {
  /** The catalogue the picks and the search draw from: pass your own, server-side. Defaults to the config's placeholders. */
  products?: readonly Product[];
  /** "dark" (default) is full-bleed; "light" frames him on paper; "auto" follows a .dark class or data-theme="dark" above. */
  theme?: HeroTheme;
  /** Override any part of the config. */
  config?: HeroConfig;
  /** The frame manifest written by `npm run hero:frames` (components/hero/hero-manifest.ts). */
  manifest?: HeroManifest;
  id?: string;
};

const gradient = (colors: readonly string[]) =>
  `linear-gradient(to bottom, ${colors.map((c, i) => `${c} ${((i / Math.max(1, colors.length - 1)) * 100).toFixed(1)}%`).join(", ")})`;

/**
 * The Commander: a pet-shop hero whose mascot follows your attention. Server component: layout, copy and the
 * poster are in the first HTML; the stage, the chips, the search and the picks hydrate on their own.
 */
export function CommanderHero({
  products,
  theme = "dark",
  config = heroConfig,
  manifest = heroManifest,
  id = "top",
}: CommanderHeroProps) {
  const { copy } = config;
  const catalogue = products ?? config.products;
  // "Chief Quality Officer · On duty": the part after the dot is set apart.
  const [eyebrowLead, eyebrowTail] = copy.eyebrow.split(" · ");
  const m = manifest;

  const style = {
    "--cmd-hero-bg": m.bg || config.theme.fallbackBg,
    "--cmd-ar": (m.source.width / m.source.height).toFixed(5),
    "--cmd-head-left": m.head.left,
    "--cmd-head-right": m.head.right,
    "--cmd-edge-intro": gradient(m.edges.intro),
    "--cmd-edge-neutral": gradient(m.edges.neutral),
  } as CSSProperties;

  return (
    <GazeProvider id={id} className="cmd-hero" style={style} data-cmd-theme={theme} aria-label={config.brand.name}>
      <HeroStage
        manifest={toStageManifest(m)}
        poster={{ ...m.posters, blurDataURL: m.blurDataURL }}
        motion={config.motion}
        gazeTable={config.gaze.table}
        frameMemoryMB={config.frameMemoryMB}
      />
      <div className="cmd-grain-clip" aria-hidden="true">
        <div className="cmd-grain" />
      </div>

      <PetTypeProvider initial={config.defaultPetType} ids={config.categories.map((c) => c.id)}>
        <div className="cmd-content" data-cmd-parallax="">
          <div className="cmd-container">
            <div className="cmd-col cmd-stack">
              <p className="cmd-eyebrow">
                <PillRing id="cmd-ring-eyebrow" radius={17.25} />
                <span className="cmd-pulse" aria-hidden="true" />
                {eyebrowLead}
                {eyebrowTail && (
                  <>
                    <span className="cmd-eyebrow-sep" aria-hidden="true" />
                    <span className="cmd-eyebrow-muted">{eyebrowTail}</span>
                  </>
                )}
              </p>
              <GazeTarget name="headline" className="!mt-[clamp(16px,calc(var(--cmd-vh)*2.6),26px)]">
                <div data-cmd-gaze="headline">
                  <HeroHeadline lines={copy.headline} underlineWord={copy.underlineWord} />
                </div>
              </GazeTarget>
              <p className="cmd-sub">{copy.sub}</p>
              <div style={{ "--cmd-space": "clamp(20px, calc(var(--cmd-vh) * 3.4), 34px)" } as CSSProperties}>
                <PetTypeChips categories={config.categories} label={copy.petTypesLabel} />
              </div>
              <div style={{ "--cmd-space": "12px" } as CSSProperties}>
                <HeroSearch products={catalogue} categories={config.categories} copy={copy} />
              </div>
              <GazeTarget name="ctas" className="cmd-ctas !mt-[clamp(14px,calc(var(--cmd-vh)*2.4),22px)]">
                <a href={copy.ctaPrimary.href} className="cmd-btn cmd-btn-primary">
                  {copy.ctaPrimary.label}
                  <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </a>
                <a href={copy.ctaSecondary.href} className="cmd-btn cmd-btn-ghost">
                  <PillRing id="cmd-ring-ghost" radius={25.25} comet />
                  {copy.ctaSecondary.label}
                </a>
              </GazeTarget>
            </div>
          </div>
        </div>
        <InspectedPicks products={catalogue} copy={copy} />
      </PetTypeProvider>
      <HeroLoadBar />
    </GazeProvider>
  );
}
