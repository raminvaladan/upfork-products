// The room behind Maple, drawn in code: each palette's own texture (tufted leather, paper fibres, smoked glass,
// linen grain, river haze), faded out with masks, a warm pool of light on the counter under her, and a soft
// vignette. Nothing here is a box with edges; the palette cross-fades the layers.

import type { PaletteKey } from "../hero-settings";

const TEXTURES: { key: PaletteKey; layer: string }[] = [
  { key: "banquette", layer: "tufted" },
  { key: "butcher", layer: "paper" },
  { key: "tribeca", layer: "smoked" },
  { key: "gramercy", layer: "linen" },
  { key: "hudson", layer: "haze" },
];

/** Which texture layers are on: the palette in use, or for "auto" both of its candidates (CSS picks one). */
export function Atmosphere({ active }: { active: PaletteKey[] }) {
  return (
    <div className="mh-atmos" aria-hidden="true">
      {TEXTURES.map((t) => (
        <div key={t.key} className={`mh-tex mh-tex--${t.layer}`} data-palette-layer={t.key} data-on={active.includes(t.key) ? "" : undefined}>
          {t.layer === "tufted" && <Tufted />}
          {t.layer === "paper" && <Fibres />}
          {t.layer === "linen" && <Linen />}
        </div>
      ))}
      <div className="mh-vignette" />
    </div>
  );
}

/** Diamond-tufted leather: seams on the diagonals and a button dimple at every crossing. */
function Tufted() {
  return (
    <svg className="mh-tex-svg" aria-hidden="true">
      <defs>
        <pattern id="mh-tuft" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M0 32L32 0L64 32L32 64Z" className="mh-tuft-seam" />
          <path d="M0 32L32 0M32 64L64 32" className="mh-tuft-light" />
          <circle cx="32" cy="0" r="3.2" className="mh-tuft-dimple" />
          <circle cx="0" cy="32" r="3.2" className="mh-tuft-dimple" />
          <circle cx="64" cy="32" r="3.2" className="mh-tuft-dimple" />
          <circle cx="32" cy="64" r="3.2" className="mh-tuft-dimple" />
          <circle cx="31" cy="-1" r="1.2" className="mh-tuft-shine" />
          <circle cx="-1" cy="31" r="1.2" className="mh-tuft-shine" />
          <circle cx="63" cy="31" r="1.2" className="mh-tuft-shine" />
          <circle cx="31" cy="63" r="1.2" className="mh-tuft-shine" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mh-tuft)" />
    </svg>
  );
}

/** Butcher paper: long faint fibres at random angles (fixed seed, so server and client agree). */
function Fibres() {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const paths: string[] = [];
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 400;
    const y = rnd() * 400;
    const a = rnd() * Math.PI;
    const l = 10 + rnd() * 34;
    const bend = (rnd() - 0.5) * 8;
    const x2 = x + Math.cos(a) * l;
    const y2 = y + Math.sin(a) * l;
    paths.push(`M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * l * 0.5 - Math.sin(a) * bend).toFixed(1)} ${(Math.sin(a) * l * 0.5 + Math.cos(a) * bend).toFixed(1)} ${(x2 - x).toFixed(1)} ${(y2 - y).toFixed(1)}`);
  }
  return (
    <svg className="mh-tex-svg" aria-hidden="true">
      <defs>
        <pattern id="mh-fibres" width="400" height="400" patternUnits="userSpaceOnUse">
          <path d={paths.join("")} className="mh-fibre" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mh-fibres)" />
    </svg>
  );
}

/** Linen: a fine woven crosshatch with slubs. */
function Linen() {
  return (
    <svg className="mh-tex-svg" aria-hidden="true">
      <defs>
        <pattern id="mh-linen" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 1.5h6M0 4.5h6" className="mh-linen-weft" />
          <path d="M1.5 0v6M4.5 0v6" className="mh-linen-warp" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#mh-linen)" />
    </svg>
  );
}
