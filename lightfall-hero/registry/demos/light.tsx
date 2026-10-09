// @upfork layout=full-page background=plain
import { LightfallHero } from "../components/lightfall-hero";

// No-WebGL posters, one per palette and theme ({palette} and {theme} are filled in by the component).
const posters = "/lightfall/";
const poster = posters + "poster-{palette}-{theme}.webp";

export default function LightfallDaylight() {
  return (
    <LightfallHero
      theme="light"
      palette="glacier"
      headline={
        <>
          Self-custody, <span data-accent>in daylight</span>.
        </>
      }
      subheadline={'theme="light" draws the same lanes as ink on paper: strokes deepen where they cross and keep their colour.'}
      primaryCta={{ label: "Create a wallet", href: "#" }}
      secondaryCta={{ label: "How it works", href: "#" }}
      stats={[
        { label: "Wallets", value: 2.4, suffix: "M", decimals: 1 },
        { label: "Chains", value: 40, suffix: "+" },
        { label: "Keys we hold", value: "0" },
      ]}
      poster={poster}
    />
  );
}
