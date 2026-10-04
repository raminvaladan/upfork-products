
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction, type ChromaticAberrationEffect, type DepthOfFieldEffect } from "postprocessing";
import { useMemo, useRef, type ReactElement } from "react";
import { Vector2 } from "three";
import type { SceneShared } from "@/components/orbit-gallery-cards";

// ── from package/src/Effects.tsx ─────────────────────────────────────────────────────────────────────────────────────

/** Post-processing values. Bloom only sees what is brighter than 1 (the HDR glows); photos never are. */
export const EFFECTS = {
  BLOOM_THRESHOLD: 1,
  BLOOM_SMOOTHING: 0.12,
  BLOOM_BALANCED: 0.6,
  BLOOM_CINEMATIC: 0.8,
  BLOOM_RADIUS: 0.72,
  /** Vignette darkness: the brief's 0.35 on the dark stage, gentler on paper where a dark corner reads as dirt. */
  VIGNETTE_DARK: 0.35,
  VIGNETTE_LIGHT: 0.14,
  VIGNETTE_OFFSET: 0.32,
  /** Animated film grain. */
  GRAIN: 0.035,
  /** Chromatic aberration at rest and at full speed (UV). */
  ABERRATION_BASE: 0.0006,
  ABERRATION_FAST: 0.0028,
  /** Depth of field (cinematic): bokeh size, and how deep the sharp zone round the active card is (world units). */
  BOKEH: 2,
  FOCUS_RANGE: 1.4,
  /** Depth of field renders at half resolution: a quarter of the cost, and bokeh is soft anyway. */
  DOF_RESOLUTION: 0.5,
} as const;

export type EffectsProps = {
  preset: "cinematic" | "balanced";
  /**
   * A real post-processing depth of field over the whole frame. Heavy (about 20 fps on an integrated laptop GPU at
   * 2x), so only with quality="high"; otherwise the cinematic preset defocuses the cards in their own shader, which
   * costs nothing.
   */
  bokeh: boolean;
  /** 2 high, 1 medium, 0 low: depth of field needs high; the bloom halves its resolution on low. */
  tier: number;
  shared: SceneShared;
  dark: boolean;
};

/** The post-processing presets. "off" never gets here: OrbitGallery doesn't mount a composer at all then. */
export function Effects({ preset, bokeh, tier, shared, dark }: EffectsProps) {
  const aberration = useRef<ChromaticAberrationEffect>(null);
  const depth = useRef<DepthOfFieldEffect>(null);
  const offset = useMemo(() => new Vector2(EFFECTS.ABERRATION_BASE, 0), []);
  const cinematic = preset === "cinematic";

  useFrame(() => {
    const amount = EFFECTS.ABERRATION_BASE + (EFFECTS.ABERRATION_FAST - EFFECTS.ABERRATION_BASE) * shared.speedNorm;
    aberration.current?.offset.set(amount, amount * 0.25);
    if (depth.current?.target) depth.current.target.copy(shared.activePosition);
  });

  // Built as a list: the composer takes effects as direct children, and a `false` from `cond && <X/>` isn't one.
  const effects: ReactElement[] = [
    <Bloom
      key="bloom"
      mipmapBlur
      luminanceThreshold={EFFECTS.BLOOM_THRESHOLD}
      luminanceSmoothing={EFFECTS.BLOOM_SMOOTHING}
      intensity={cinematic ? EFFECTS.BLOOM_CINEMATIC : EFFECTS.BLOOM_BALANCED}
      radius={EFFECTS.BLOOM_RADIUS}
      resolutionScale={tier === 0 ? 0.5 : 1}
    />,
  ];
  if (bokeh && tier >= 2) {
    effects.push(
      <DepthOfField
        key="dof"
        ref={depth}
        target={[0, 0, 0]}
        worldFocusRange={EFFECTS.FOCUS_RANGE}
        bokehScale={EFFECTS.BOKEH}
        resolutionScale={EFFECTS.DOF_RESOLUTION}
      />,
    );
  }
  effects.push(
    <ChromaticAberration key="ca" ref={aberration} offset={offset} radialModulation modulationOffset={0.2} />,
    <Noise key="grain" premultiply blendFunction={BlendFunction.SCREEN} opacity={EFFECTS.GRAIN} />,
    <Vignette key="vignette" offset={EFFECTS.VIGNETTE_OFFSET} darkness={dark ? EFFECTS.VIGNETTE_DARK : EFFECTS.VIGNETTE_LIGHT} />,
  );

  return (
    <EffectComposer multisampling={0} enableNormalPass={false} stencilBuffer={false}>
      {effects}
    </EffectComposer>
  );
}
