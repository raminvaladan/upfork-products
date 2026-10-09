import type { CarouselSlide } from "@/components/dynamic-carousel";
import { inkStudy, photos } from "./media";

/*
 * Demo content. The photographs are from Unsplash and the clip from Pexels (credits in PHOTOS.md); every word
 * here is written for this demo. Swap in your own slides: the component takes any mix of kinds.
 */

const img = (p: (typeof photos)[keyof typeof photos]) => ({
  src: p.src,
  srcSet: p.srcSet,
  width: p.width,
  height: p.height,
  blurDataURL: p.blur,
});

export const editorial: CarouselSlide[] = [
  {
    kind: "image",
    id: "night-shift",
    ...img(photos.nightShift),
    alt: "A woman in a green knit sweater leans on a wall at night, lit orange from one side and teal from the other",
    tag: "Portrait",
    title: "Night shift",
    caption: "One streetlight, one neon sign and a collar turned up against the cold.",
    description:
      "Shot in the ten minutes between the last bus and the first rain. We kept the light exactly as the street gave it: a sodium lamp on one side, a shop sign on the other, nothing added.",
    href: "#work",
    cta: "See the series",
  },
  {
    kind: "statement",
    id: "echo",
    bg: "#3B4C7A",
    fg: "#F1EDE4",
    word: "Echo",
    subtitle: "Made once, remembered long after",
    description: "Identity work for brands that would rather be recognised than repeated: a mark, a voice and a palette that still sound like themselves in ten years.",
  },
  {
    kind: "image",
    id: "open-late",
    ...img(photos.openLate),
    alt: "A man in a grey jacket stands by a brick wall under a red neon café sign",
    tag: "Street",
    title: "Open late",
    caption: "A red sign, a borrowed jacket and the hour after closing.",
    description: "Part of a street series made after hours across six cities. Each frame uses only the light that was already there.",
  },
  {
    kind: "text",
    id: "fresh-angle",
    bg: "#E8E3DA",
    fg: "#1E1B17",
    title: "A Fresh Angle",
    titleFont: "script",
    body: "Turn a familiar idea a few degrees and it starts to look like something nobody has seen. Good work keeps that small surprise long after the first glance.",
    description: "An essay from the studio journal on reframing: why the most useful question in a brief is usually the one nobody wrote down, and how a few degrees of turn can make a tired subject feel new.",
    href: "#journal",
    cta: "Read the essay",
  },
  {
    kind: "image",
    id: "match-point",
    ...img(photos.matchPoint),
    alt: "A single yellow tennis ball and its shadow on a rust-red court",
    tag: "Still life",
    title: "Match point",
    caption: "Colour first. Everything else can wait.",
    description: "A study in one colour against another: the whole picture is the ball, its shadow and the court's grain.",
  },
  {
    kind: "statement",
    id: "drift",
    bg: "#752100",
    fg: "#F6E7DA",
    word: "Drift",
    subtitle: "Good ideas live a little off the map",
    align: "top",
    description: "Our research sprints start with the question nobody put in the brief. Two weeks, one small team, and permission to wander before anything is decided.",
  },
  {
    kind: "stat",
    id: "first-draft",
    bg: "#DFC24A",
    fg: "#1D1A10",
    value: "48%",
    label: "faster to first draft",
    delta: "+12 pts",
    description: "Across forty projects last year, teams that started from a shared moodboard reached a first draft in roughly half the time.",
  },
  {
    kind: "video",
    id: "ink-study",
    src: inkStudy.src,
    poster: inkStudy.poster,
    blurDataURL: inkStudy.blur,
    alt: "Orange and black ink blooming slowly through clear water",
    tag: "Motion",
    title: "Ink study",
    caption: "Two colours, one glass of water, no second take.",
    description: "Filmed in a single pass at high speed and slowed down: the orange settles while the black climbs. Turn the sound on for the room tone.",
  },
  {
    kind: "text",
    id: "craft",
    bg: "#141417",
    fg: "#EDEAE4",
    title: "Notes on craft",
    titleFont: "serif",
    body: "We sand the edges nobody asked about. Spacing, timing, the weight of a shadow: the details you never notice are the reason the whole thing feels right.",
    description: "Every project ends with a week we call the sanding: no new ideas, only spacing, timing and the weight of shadows, until nothing catches the eye for the wrong reason.",
  },
  {
    kind: "image",
    id: "knit-red",
    ...img(photos.knitRed),
    alt: "A person in a red hand-knitted hood covered in pom-poms, against a pale background",
    tag: "Fashion",
    title: "Knit, red",
    caption: "Two hundred hand-made pom-poms and a very patient model.",
    description: "A collaboration with a knitwear studio: every pom-pom was tied by hand over three weekends, then photographed in a single afternoon.",
  },
];

export const glass: CarouselSlide[] = [
  { kind: "image", id: "ember-ring", ...img(photos.emberRing), alt: "A glass ring glowing blue and amber on black", tag: "No. 01", title: "Ember Ring", caption: "Heat-shift glass · 24 cm · edition of 40", description: "Blue at rest, amber where it catches the light. Each ring is rendered once and numbered.", href: "#drop", cta: "Reserve · $240" },
  { kind: "image", id: "rosewater", ...img(photos.rosewater), alt: "An iridescent pink and silver glass ring on black", tag: "No. 02", title: "Rosewater", caption: "Iridescent glass · 22 cm · edition of 40", description: "A softer twin of the Ember Ring, with a pearl finish that shifts from rose to silver as it turns.", href: "#drop", cta: "Reserve · $240" },
  { kind: "image", id: "orbit-chain", ...img(photos.orbitChain), alt: "A chain of twisted glass links forming a ring on deep blue", tag: "No. 03", title: "Orbit Chain", caption: "Twelve hand-set links · edition of 25", description: "Twelve twisted links, each set by hand, closing into a single loop that never quite repeats.", href: "#drop", cta: "Reserve · $320" },
  { kind: "image", id: "delta", ...img(photos.delta), alt: "A rounded glass triangle with green edges on black", tag: "No. 04", title: "Delta", caption: "Prism glass · 30 cm · edition of 25", description: "A rounded triangle of prism glass whose edges turn green where they are thickest.", href: "#drop", cta: "Reserve · $280" },
  { kind: "image", id: "aurora-loop", ...img(photos.auroraLoop), alt: "A thick iridescent glass torus with rainbow reflections on black", tag: "No. 05", title: "Aurora Loop", caption: "Dichroic glass · 34 cm · edition of 15", description: "Dichroic layers split the light into every colour at once; no two angles look alike.", href: "#drop", cta: "Reserve · $390" },
  { kind: "image", id: "undertow", ...img(photos.undertow), alt: "Dark green folds of light curving across black", tag: "No. 06", title: "Undertow", caption: "Tinted resin · wall piece · edition of 10", description: "A wall piece in tinted resin: a single wave caught at the moment it turns.", href: "#drop", cta: "Reserve · $460" },
  { kind: "image", id: "nightfall", ...img(photos.nightfall), alt: "Dark metallic ribbons with thin blue highlights on black", tag: "No. 07", title: "Nightfall", caption: "Anodised steel · 40 cm · edition of 10", description: "Anodised steel ribbons that read black until a lamp finds their thin blue edges.", href: "#drop", cta: "Reserve · $520" },
];

export const rooms: CarouselSlide[] = [
  { kind: "image", id: "landing", ...img(photos.landing), alt: "A pale plaster staircase rising to a landing with a small vase", title: "Landing", caption: "Lime plaster, oak treads." },
  { kind: "image", id: "arcade", ...img(photos.arcade), alt: "A long white corridor of arches above a flight of steps", title: "Arcade", caption: "Eleven arches, one light." },
  { kind: "image", id: "ribs", ...img(photos.ribs), alt: "Curved white structural ribs in light and shadow", title: "Ribs", caption: "The rhythm of a roof." },
  { kind: "image", id: "three-jars", ...img(photos.threeJars), alt: "Three rough white ceramic jars on a white plinth", title: "Three jars", caption: "Unglazed stoneware." },
  { kind: "image", id: "loop-vase", ...img(photos.loopVase), alt: "A cream ceramic vase shaped like a ring on a cream background", title: "Loop vase", caption: "Thrown, then cut." },
  { kind: "image", id: "linen", ...img(photos.linen), alt: "A white ceramic vase in front of a draped linen curtain", title: "Linen", caption: "Morning, north window." },
  { kind: "image", id: "dune", ...img(photos.dune), alt: "Golden sand dunes with small tufts of grass and long shadows", title: "Dune", caption: "Late light, no wind." },
  { kind: "image", id: "edge", ...img(photos.edge), alt: "A white concrete building's sharp corner against a pale sky", title: "Edge", caption: "Concrete meets sky." },
];
