import type { OrbitItem } from "orbit-gallery";
import placeholders from "./placeholders.json";

// Twelve placeholder projects for the demo. The studio, its clients and the work are fictional; every picture is
// cover art drawn in code for this demo (demo/art), so there is nothing to license and nothing to swap before
// launch except for your own work.
const media = (name: keyof typeof placeholders) => ({ image: `/media/${name}.webp`, placeholder: placeholders[name] });

export const items: OrbitItem[] = [
  {
    id: "low-orbit",
    title: "Low Orbit",
    subtitle: "Immersive exhibition · 2026",
    description:
      "A planetarium dome that becomes the window of a station at dawn. The sun breaks the horizon every eleven minutes, and the room goes quiet each time.",
    tags: ["Exhibition", "WebGL", "Sound"],
    featured: true,
    ...media("orbit"),
  },
  {
    id: "atrium",
    title: "Atrium",
    subtitle: "Spatial identity · 2025",
    description:
      "Wayfinding and a light-led identity for a civic library under a single coffered dome. Every sign takes its proportions from the oculus.",
    tags: ["Identity", "Wayfinding"],
    featured: true,
    ...media("atrium"),
  },
  {
    id: "undertow",
    title: "Undertow",
    subtitle: "Editorial site · 2025",
    description:
      "A long-read magazine about the sea, set like an engraving. Its lines drift with the scroll the way a current moves through water.",
    tags: ["Editorial", "Motion"],
    ...media("undertow"),
  },
  {
    id: "borealis",
    title: "Borealis",
    subtitle: "Data visualisation · 2026",
    description:
      "Twenty years of solar wind readings turned into curtains of light you can scrub through, for the visitor centre of a northern research station.",
    tags: ["Data", "Installation"],
    featured: true,
    ...media("borealis"),
  },
  {
    id: "dune-sessions",
    title: "Dune Sessions",
    subtitle: "Campaign · 2025",
    description:
      "An outdoor clothing campaign shot at the hour the dunes split into light and shadow, with a site that keeps the sun moving as you read.",
    tags: ["Campaign", "Art direction"],
    featured: true,
    ...media("dune"),
  },
  {
    id: "monolith",
    title: "Monolith",
    subtitle: "Brand system · 2024",
    description:
      "A black-glass mark for an architecture practice, and a system that sets it into any landscape at the right time of day.",
    tags: ["Brand", "3D"],
    ...media("monolith"),
  },
  {
    id: "halo",
    title: "Halo",
    subtitle: "Product launch · 2026",
    description: "A launch film and a live page for a ring light that dims with the room: one eclipse, ten seconds, on a loop.",
    tags: ["Launch", "Film"],
    featured: true,
    video: "/media/halo.mp4",
    ...media("halo"),
  },
  {
    id: "drift",
    title: "Drift",
    subtitle: "Aquarium app · 2024",
    description:
      "A companion app for a deep-sea exhibit. Hold your phone up to a tank and the animals behind the glass tell you where they live.",
    tags: ["App", "AR"],
    ...media("drift"),
  },
  {
    id: "slot-canyon",
    title: "Slot Canyon",
    subtitle: "Hospitality website · 2025",
    description: "Booking for a desert lodge whose rooms are named after the light they get, graded to the colour of the rock at noon.",
    tags: ["Website", "Hospitality"],
    ...media("canyon"),
  },
  {
    id: "lattice",
    title: "Lattice",
    subtitle: "Pavilion · 2024",
    description:
      "A temporary pavilion of triangulated glass, and the digital twin visitors used to plan their routes beneath its canopy.",
    tags: ["Architecture", "Digital twin"],
    ...media("lattice"),
  },
  {
    id: "nightfall",
    title: "Nightfall",
    subtitle: "Motion identity · 2025",
    description: "Idents for a late-night radio station: every hour opens with the sky turned a little further round the pole.",
    tags: ["Motion", "Broadcast"],
    ...media("nightfall"),
  },
  {
    id: "chroma",
    title: "Chroma",
    subtitle: "Brand film · 2026",
    description: "Thin-film colour as the brand language of a paint maker: every swatch is a frame of a bubble that never bursts.",
    tags: ["Film", "Colour"],
    featured: true,
    video: "/media/chroma.mp4",
    ...media("chroma"),
  },
];
