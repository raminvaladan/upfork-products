import type { PerspectiveCardItem } from "@/components/perspective-cards";
import { photos } from "./photos";

/** The demo's ten cards: the reference's titles, our own photos (credits in PHOTOS.md) and copy. */
const cards: Omit<PerspectiveCardItem, "src" | "srcSet" | "width" | "height" | "blurDataURL">[] = [
  {
    id: "studio-kit",
    title: "Studio Kit",
    alt: "Three ceramic vases, one dark and two ribbed, on a ledge against a burnt-orange wall crossed by window shadows",
    description: "Lights, surfaces and props for product shots that look art-directed.",
    href: "#studio-kit",
    hrefLabel: "Open Studio Kit",
  },
  {
    id: "field-notes",
    title: "Field Notes",
    alt: "A blank spiral notebook and a pen lying beside a white keyboard on a white desk",
    description: "Interview guides, research logs and the notes in between.",
    href: "#field-notes",
    hrefLabel: "Open Field Notes",
  },
  {
    id: "sequence-lab",
    title: "Sequence Lab",
    alt: "Layers of orange paper folding over one another in soft waves",
    description: "Motion presets and timing curves for transitions that feel physical.",
    href: "#sequence-lab",
    hrefLabel: "Open Sequence Lab",
  },
  {
    id: "live-insights",
    title: "Live Insights",
    alt: "A glossy black ribbon shape twisting through a dark grey space",
    description: "Dashboards that read live data without the noise.",
    href: "#live-insights",
    hrefLabel: "Open Live Insights",
  },
  {
    id: "signal-board",
    title: "Signal Board",
    alt: "A single black light bulb resting on grey paper",
    description: "A board for the ideas worth chasing, ranked by signal.",
    href: "#signal-board",
    hrefLabel: "Open Signal Board",
  },
  {
    id: "pattern-pack",
    title: "Pattern Pack",
    alt: "A curved facade of woven copper bands rising toward a pale sky",
    description: "Seamless patterns drawn from architecture and nature.",
    href: "#pattern-pack",
    hrefLabel: "Open Pattern Pack",
  },
  {
    id: "texture-set",
    title: "Texture Set",
    alt: "Wind-carved ripples running across pale sand",
    description: "High-resolution grain, sand, plaster and paper scans.",
    href: "#texture-set",
    hrefLabel: "Open Texture Set",
  },
  {
    id: "essentials",
    title: "Essentials",
    alt: "Fine sand pouring from a spoon into one of two small stone pots",
    description: "The starter set every project needs on day one.",
    href: "#essentials",
    hrefLabel: "Open Essentials",
  },
  {
    id: "quick-start",
    title: "Quick Start",
    alt: "An empty room painted bright orange with a dark open doorway",
    description: "Step-by-step guides from a blank page to your first release.",
    href: "#quick-start",
    hrefLabel: "Open Quick Start",
  },
  {
    id: "form-study",
    title: "Form Study",
    alt: "Black, tan and brown cut-paper arches and half circles standing on a beige surface",
    description: "Proportion and balance studies for layouts that hold together.",
    href: "#form-study",
    hrefLabel: "Open Form Study",
  },
];

export const demoItems: PerspectiveCardItem[] = cards.map((c) => ({ ...c, ...photos[c.id as keyof typeof photos] }));
