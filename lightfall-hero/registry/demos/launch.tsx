// @upfork layout=full-page background=plain
import { LightfallHero } from "../components/lightfall-hero";

// No-WebGL posters, one per palette and theme ({palette} and {theme} are filled in by the component).
const posters = "/lightfall/";
const poster = posters + "poster-{palette}-{theme}.webp";

export default function LightfallLaunch() {
  return (
    <LightfallHero
      align="center"
      palette="orchid"
      density={0.8}
      blockInterval={6}
      theme="dark"
      eyebrow={<span>Mainnet · finality in 2.1 s</span>}
      headline={
        <>
          The chain that <span data-accent>settles</span>.
        </>
      }
      subheadline="Finality in two seconds, fees in fractions of a cent, and a validator set anyone can audit. Built for applications that can't wait."
      primaryCta={{ label: "Read the docs", href: "#" }}
      showHash={false}
      poster={poster}
    />
  );
}
