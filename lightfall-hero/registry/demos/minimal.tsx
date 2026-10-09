// @upfork layout=full-page background=plain
import { LightfallHero } from "../components/lightfall-hero";

// No-WebGL posters, one per palette and theme ({palette} and {theme} are filled in by the component).
const posters = "/lightfall/";
const poster = posters + "poster-{palette}-{theme}.webp";

export default function LightfallMinimal() {
  return (
    <LightfallHero
      align="center"
      palette="tidewater"
      theme="dark"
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
      primaryCta={{ label: "Get started", href: "#" }}
      poster={poster}
    />
  );
}
