import type { InfallHeroProps } from "./types";

/** The demo's copy. Infall is a made-up product: swap in your own name, words and links. */
export const infallHero: InfallHeroProps = {
  brand: { name: "Infall", href: "/" },
  nav: [
    { label: "Product", href: "#product" },
    { label: "Research", href: "#research" },
    { label: "Customers", href: "#customers" },
    { label: "Pricing", href: "#pricing" },
    { label: "Docs", href: "#docs" },
  ],
  signIn: { label: "Sign in", href: "#sign-in" },
  getStarted: { label: "Get started", href: "#start" },
  eyebrow: { tag: "Infall 2.0", text: "context without a horizon", href: "#news" },
  title: "Everything falls into place.",
  highlight: "into place.",
  description:
    "Infall pulls your docs, code and conversations into one living memory, so every answer arrives with its source in under a second.",
  primaryCta: { label: "Start free", href: "#start" },
  secondaryCta: { label: "Watch the film", href: "#film" },
  hud: { label: "OBS-03", scrollCue: "Scroll to fall in" },
  backdropWord: "INFALL",
  theme: "auto",
};
