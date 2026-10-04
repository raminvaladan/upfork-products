import type { InfallHeroProps } from "@/components/infall-hero-types";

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

/** The same hero, another use: a launch page with a waiting list. Darkwell is made up too. */
export const launchHero: InfallHeroProps = {
  brand: { name: "Darkwell", href: "/" },
  nav: [
    { label: "Manifesto", href: "#manifesto" },
    { label: "Team", href: "#team" },
    { label: "Press", href: "#press" },
  ],
  getStarted: { label: "Join the list", href: "#waitlist" },
  eyebrow: { tag: "Spring 2027", text: "the waiting list is open", href: "#waitlist" },
  title: "Something massive is coming.",
  highlight: "is coming.",
  description:
    "We're building a place where everything your team has ever learned is one question away. Join the list to be first through.",
  primaryCta: { label: "Join the waitlist", href: "#waitlist" },
  secondaryCta: { label: "Read the letter", href: "#letter" },
  hud: { label: "T-148 days", scrollCue: "Scroll to fall in" },
  backdropWord: "SOON",
  theme: "auto",
};

/** And a studio's front page. Lensmark is made up as well. */
export const studioHero: InfallHeroProps = {
  brand: { name: "Lensmark", href: "/" },
  nav: [
    { label: "Work", href: "#work" },
    { label: "Studio", href: "#studio" },
    { label: "Journal", href: "#journal" },
    { label: "Contact", href: "#contact" },
  ],
  getStarted: { label: "Start a project", href: "#contact" },
  eyebrow: { tag: "Now booking", text: "two projects for the new year", href: "#contact" },
  title: "We bend attention.",
  highlight: "bend attention.",
  description: "Lensmark is a design and motion studio. We make launches, products and brands that people can't look away from.",
  primaryCta: { label: "See the work", href: "#work" },
  secondaryCta: { label: "Watch the reel", href: "#reel" },
  hud: { label: "Lensmark / 2026", scrollCue: "Scroll to fall in" },
  backdropWord: "LENSMARK",
  theme: "auto",
};
