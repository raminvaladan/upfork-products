/**
 * Everything the hero says and does, in one place: copy, catalogue, theme, motion and the gaze calibration.
 * Components read from here and hard-code none of it.
 */
import type { IconName } from "./icons";

export type PetType = "cats" | "dogs" | "birds" | "fish" | "small-pets";

export type Category = { id: PetType; label: string; icon: IconName };

export type Product = {
  id: string;
  name: string;
  /** One line: size, the key fact, what makes it pass. */
  spec: string;
  price: number;
  currency: string;
  rating: number;
  reviews: number;
  category: PetType;
  /** A real product photo (square works best). Without one the card draws a duotone with `icon`. */
  image?: string;
  icon: IconName;
  /** The duotone's two colours, light then dark. */
  tone: [string, string];
  href: string;
};

export type HeroTheme = "dark" | "light" | "auto";

export const heroConfig = {
  brand: { name: "Commander & Co.", href: "/" }, // PLACEHOLDER — replace with real data

  copy: {
    eyebrow: "Chief Quality Officer · On duty",
    headline: ["Only the best", "passes inspection."],
    underlineWord: "best",
    sub: "Vet-formulated food, toys and gear for cats, dogs and every small boss at home — each one inspected by the toughest critic we know.",
    ctaPrimary: { label: "Shop approved picks", href: "/shop" },
    ctaSecondary: { label: "Build a monthly box", href: "/subscriptions" },
    searchLabel: "What does your pet need?",
    searchPlaceholders: [
      "Grain-free salmon kibble…",
      "A scratching post that survives him…",
      "Reflective night harness…",
      "Clumping, dust-free litter…",
    ],
    searchSubmit: "Search",
    noResults: 'Nothing passed inspection for "{q}".',
    noResultsTry: ["salmon", "harness", "litter"],
    picksTitle: "Inspected this week",
    picksLink: { label: "See every approved pick", href: "/shop" },
    approved: "Approved",
    addToCart: "Add {name} to cart",
    toastAdded: "Approved. Added to your cart.",
    cartLabel: "Cart, {count} items",
    petTypesLabel: "Shopping for",
  },

  nav: {
    links: [
      { label: "Shop", href: "/shop" },
      { label: "Cats", href: "/shop/cats" },
      { label: "Dogs", href: "/shop/dogs" },
      { label: "Subscriptions", href: "/subscriptions" },
      { label: "Vet Desk", href: "/vet-desk" },
    ],
    searchLabel: "Search the shop",
    accountLabel: "Your account",
    accountHref: "/account",
    menuLabel: "Menu",
  },

  categories: [
    { id: "cats", label: "Cats", icon: "cat" },
    { id: "dogs", label: "Dogs", icon: "dog" },
    { id: "birds", label: "Birds", icon: "bird" },
    { id: "fish", label: "Fish", icon: "fish" },
    { id: "small-pets", label: "Small pets", icon: "rabbit" },
  ] satisfies Category[],

  defaultPetType: "cats" as PetType,

  // PLACEHOLDER — replace with real data: names, specs, prices, ratings and review counts are invented.
  products: [
    { id: "salmon-kibble", name: "Wild Salmon Kibble", spec: "2 kg · grain-free · 38% protein", price: 34, currency: "USD", rating: 4.8, reviews: 1284, category: "cats", icon: "fish", tone: ["#E9A06A", "#6B3416"], href: "/shop/cats/salmon-kibble" },
    { id: "sisal-tower", name: "Sisal Tower, Heavy Base", spec: "92 cm · survives the Commander", price: 79, currency: "USD", rating: 4.7, reviews: 642, category: "cats", icon: "fence", tone: ["#CDB896", "#4A3A26"], href: "/shop/cats/sisal-tower" },
    { id: "clumping-litter", name: "Dust-Free Clumping Litter", spec: "10 L · unscented · plant-based", price: 19.5, currency: "USD", rating: 4.6, reviews: 2031, category: "cats", icon: "sprout", tone: ["#9FB7A6", "#23392F"], href: "/shop/cats/clumping-litter" },
    { id: "night-harness", name: "Reflective Night Harness", spec: "XS–XL · padded · reflective trim", price: 42, currency: "USD", rating: 4.8, reviews: 918, category: "dogs", icon: "moon", tone: ["#9DB0B5", "#1E2A2E"], href: "/shop/dogs/night-harness" },
    { id: "lamb-rice", name: "Slow-Cooked Lamb & Rice", spec: "6 kg · for sensitive stomachs", price: 58, currency: "USD", rating: 4.7, reviews: 1507, category: "dogs", icon: "wheat", tone: ["#E2B77C", "#5A3A17"], href: "/shop/dogs/lamb-rice" },
    { id: "tug-rope", name: "Triple-Knot Tug Rope", spec: "Cotton · machine washable", price: 14, currency: "USD", rating: 4.5, reviews: 733, category: "dogs", icon: "bone", tone: ["#D88A64", "#4C1F12"], href: "/shop/dogs/tug-rope" },
    { id: "hulled-seed", name: "Hulled Seed Blend", spec: "1.5 kg · no shells to sweep", price: 16, currency: "USD", rating: 4.6, reviews: 388, category: "birds", icon: "wheat", tone: ["#E5C77F", "#5C4515"], href: "/shop/birds/hulled-seed" },
    { id: "perch-set", name: "Natural Perch Set", spec: "Three woods · varied grip", price: 22, currency: "USD", rating: 4.7, reviews: 214, category: "birds", icon: "feather", tone: ["#B9C59A", "#2F3A1D"], href: "/shop/birds/perch-set" },
    { id: "forage-box", name: "Foraging Puzzle Box", spec: "Refillable · keeps beaks busy", price: 18, currency: "USD", rating: 4.5, reviews: 167, category: "birds", icon: "puzzle", tone: ["#E3A27A", "#5B2A16"], href: "/shop/birds/forage-box" },
    { id: "micro-pellets", name: "Slow-Sinking Micro Pellets", spec: "120 g · community tanks", price: 11.5, currency: "USD", rating: 4.6, reviews: 521, category: "fish", icon: "droplets", tone: ["#8FC1C3", "#123A3D"], href: "/shop/fish/micro-pellets" },
    { id: "sponge-filter", name: "Quiet Sponge Filter", spec: "Up to 60 L · near-silent", price: 27, currency: "USD", rating: 4.7, reviews: 289, category: "fish", icon: "fan", tone: ["#9FB3C8", "#1B2B3D"], href: "/shop/fish/sponge-filter" },
    { id: "plant-trio", name: "Live Plant Starter Trio", spec: "Low light · beginner-proof", price: 24, currency: "USD", rating: 4.8, reviews: 342, category: "fish", icon: "leaf", tone: ["#A6C48E", "#22381A"], href: "/shop/fish/plant-trio" },
    { id: "timothy-hay", name: "First-Cut Timothy Hay", spec: "1 kg · long, sweet strands", price: 15, currency: "USD", rating: 4.7, reviews: 604, category: "small-pets", icon: "wheat", tone: ["#CFC08A", "#46401B"], href: "/shop/small-pets/timothy-hay" },
    { id: "willow-hut", name: "Willow Hideaway Hut", spec: "Hand-woven · safe to chew", price: 21, currency: "USD", rating: 4.8, reviews: 276, category: "small-pets", icon: "house", tone: ["#D1A97C", "#4B3017"], href: "/shop/small-pets/willow-hut" },
    { id: "paper-bedding", name: "Unbleached Paper Bedding", spec: "30 L · holds three times its weight", price: 17.5, currency: "USD", rating: 4.6, reviews: 455, category: "small-pets", icon: "package", tone: ["#C8BBA6", "#3D3426"], href: "/shop/small-pets/paper-bedding" },
  ] satisfies Product[],

  // PLACEHOLDER — replace with real data: claims your shop can actually back.
  trust: [
    { label: "Free delivery", detail: "on every order over $49", icon: "truck" },
    { label: "Vet-formulated", detail: "nutrition, read label by label", icon: "stethoscope" },
    { label: "30-day returns", detail: "if they are not happy, nor are we", icon: "rotate" },
    { label: "Same-day dispatch", detail: "order before 2pm", icon: "clock" },
    { label: "Inspected in person", detail: "every product, every batch", icon: "badge" },
  ] satisfies { label: string; detail: string; icon: IconName }[],

  theme: {
    ink: "#F4EFE6",
    accent: "#E07A2F",
    accentInk: "#1A0F07",
    steel: "#A9B4B8",
    fallbackBg: "#0F3B3A",
    /** The light theme's page and ink. */
    paper: "#F2ECE1",
    paperInk: "#1B2422",
  },

  motion: {
    /** Spring stiffness; damping is always 2·√k (critically damped). */
    stiffness: 140,
    idleAfterMs: 4000,
    patrolPeriodMs: 7000,
    patrolAmplitude: 0.3,
    nodDepth: 0.18,
    nodMs: 650,
    /** Device tilt nudges the head this far at most, as a fraction of the range (touch layouts). */
    tiltRange: 0.1,
    parallaxPx: 8,
    /** "auto": blend neighbouring frames unless the device has four cores or fewer. */
    crossfade: "auto" as "auto" | boolean,
    /** The intro: look at the headline, then at the picks, then let the visitor take over. */
    introMs: 2200,
    /** Touch layouts: scrolling from the top of the hero moves the head from this fraction of the range to the last frame. */
    scrollFrom: 0.42,
  },

  /**
   * Memory for decoded frames, by the device's RAM (8 GB+, 4 GB+, less). Every second frame stays decoded plus a
   * window round the head, so the frame drawn is never more than one away from the exact one; raising `high` to
   * about 400 keeps all 90 desktop frames decoded (smoothest, heavy on integrated GPUs). One desktop frame of this
   * video is about 4.3 MB decoded, a mobile one 1.1 MB (mobile always fits all 90).
   */
  frameMemoryMB: { high: 300, mid: 220, low: 120 },

  /**
   * "auto" derives the calibration from the manifest (hero top → first frame, the eyes → neutral, hero bottom →
   * last frame). A manual table takes y as a fraction of the hero's height, sorted top to bottom.
   */
  gaze: { table: "auto" as "auto" | { y: number; frame: number }[] },

  frames: { manifest: "/hero/manifest.json" },
};

export type HeroConfig = typeof heroConfig;
export type HeroCopy = HeroConfig["copy"];
export type MotionConfig = HeroConfig["motion"];
