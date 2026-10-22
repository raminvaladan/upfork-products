// Everything the hero says and shows lives here: brand, copy, menu, palettes, Maple's lines, gaze calibration and
// timings. Components only read it. "Copperhorn" is an invented restaurant: every brand fact, price, count, address
// and phone number below is marked PLACEHOLDER and is meant to be replaced with the real restaurant's data.
// This file has no imports, so the frame pipeline (Node) can read the palettes straight from it.

export type PaletteKey = "banquette" | "butcher" | "tribeca" | "gramercy" | "hudson";
export type PaletteChoice = PaletteKey | "auto";
export type Units = "F" | "C";
export type DonenessKey = "blue" | "rare" | "medium-rare" | "medium" | "medium-well" | "well-done";
export type CutId = "porterhouse" | "ribeye" | "strip" | "filet" | "tomahawk" | "wagyu";
export type Texture = "tufted" | "paper" | "smoked" | "linen" | "haze";

export interface Palette {
  key: PaletteKey;
  name: string;
  /** One line for the switcher's tooltip and the README. */
  note: string;
  mode: "dark" | "light";
  texture: Texture;
  colors: {
    /** The page behind everything; the hero's own background runs from `bg` to `bg2`. */
    bg: string;
    bg2: string;
    /** The pattern's lines, drawn at low contrast and faded out with a mask. */
    pattern: string;
    ink: string;
    inkMuted: string;
    accent: string;
    /** Text on the accent (the Book button). */
    onAccent: string;
    /** The doneness card: leather-brown glass on dark palettes, bone paper on light ones. */
    card: string;
    cardEdge: string;
    /** The warm pool of light on the counter under Maple. */
    glow: string;
    /** Shadows under Maple and the plates, tinted to the palette. */
    shadow: string;
    /** The vignette at the hero's edges. */
    vignette: string;
    /** Focus rings. */
    focus: string;
  };
  /** The light along Maple's silhouette (from the upper left), 0–0.5. */
  rim: { color: string; strength: number };
  /** The scarf's new colour; null keeps the native mustard. */
  scarf: string | null;
}

export interface Cut {
  id: CutId;
  name: string;
  /** e.g. "24 oz · 680 g" */
  weight: string;
  /** The weight on the ticket. */
  ticketWeight: string;
  price: number;
  aging: string;
  /** The small badge on the plate, e.g. "DRY-AGED 35 D". */
  badge: string;
  serves: number;
  grade: string;
  note: string;
  chefsDoneness: DonenessKey;
  /** "9 left tonight" */
  leftTonight: number;
  /** The kitchen ticket's third line, e.g. "AGED  35 DAYS DRY". */
  ticketNote: string;
  /** What the photo and its code-drawn stand-in show. */
  shape: "porterhouse" | "ribeye" | "strip" | "filet" | "tomahawk" | "wagyu";
}

export interface Doneness {
  key: DonenessKey;
  label: string;
  /** Under the probe rail, where six labels share the width. */
  short: string;
  f: number;
  c: number;
  description: string;
  /** The probe rail's colour at this stop. */
  rail: string;
}

export const palettes: Record<PaletteKey, Palette> = {
  banquette: {
    key: "banquette",
    name: "Red Banquette",
    note: "Oxblood leather, brass, low light",
    mode: "dark",
    texture: "tufted",
    colors: {
      bg: "#3D0B10",
      bg2: "#561419",
      pattern: "#8A2A31",
      ink: "#F7ECDD",
      inkMuted: "#D9C2AC",
      accent: "#C9A35B",
      onAccent: "#2A0A0D",
      card: "#4A1A15",
      cardEdge: "#7A4A32",
      glow: "#B4532C",
      shadow: "#140204",
      vignette: "#1C0306",
      focus: "#E8C67F",
    },
    rim: { color: "#FFD9A8", strength: 0.32 },
    scarf: null,
  },
  butcher: {
    key: "butcher",
    name: "Butcher Paper",
    note: "Cream paper, oxblood ink",
    mode: "light",
    texture: "paper",
    colors: {
      bg: "#F1E7D6",
      bg2: "#E8DAC3",
      pattern: "#B79E7E",
      ink: "#2A1714",
      inkMuted: "#5E4638",
      accent: "#7A1F22",
      onAccent: "#FBF3E6",
      card: "#F8F0E2",
      cardEdge: "#CDB89A",
      glow: "#F6D7A8",
      shadow: "#5A3A26",
      vignette: "#CDB89A",
      focus: "#7A1F22",
    },
    rim: { color: "#FFF4E0", strength: 0.18 },
    scarf: "#7A1F22",
  },
  tribeca: {
    key: "tribeca",
    name: "Tribeca Night",
    note: "Charcoal, smoked glass, ember",
    mode: "dark",
    texture: "smoked",
    colors: {
      bg: "#151312",
      bg2: "#221E1B",
      pattern: "#5B4B40",
      ink: "#F2EBE3",
      inkMuted: "#C2B6AA",
      // Ember, lifted from #E2622B so its small caps hold 4.5:1 on the charcoal card.
      accent: "#F07A45",
      onAccent: "#1A0C06",
      card: "#2A221D",
      cardEdge: "#5A4536",
      glow: "#A8461F",
      shadow: "#000000",
      vignette: "#070606",
      focus: "#F08A5A",
    },
    rim: { color: "#FFB27A", strength: 0.38 },
    scarf: "#D9622B",
  },
  gramercy: {
    key: "gramercy",
    name: "Gramercy Sage",
    note: "Sage linen, forest green",
    mode: "light",
    texture: "linen",
    colors: {
      bg: "#AEBBA2",
      bg2: "#A1B095",
      pattern: "#6F8064",
      ink: "#1F2A20",
      inkMuted: "#33402F",
      // Forest, deepened from #2F4A35 so the eyebrow's small caps hold 4.5:1 on sage.
      accent: "#243B2A",
      onAccent: "#F1EFE2",
      card: "#E9E6D6",
      cardEdge: "#8D9C80",
      glow: "#E6E1C2",
      shadow: "#24301F",
      vignette: "#8C9B80",
      focus: "#1F3524",
    },
    rim: { color: "#FFF8E6", strength: 0.22 },
    scarf: null,
  },
  hudson: {
    key: "hudson",
    name: "Hudson Smoke",
    note: "River-smoke blue, navy",
    mode: "light",
    texture: "haze",
    colors: {
      bg: "#9DB0BA",
      bg2: "#90A4AF",
      pattern: "#5F7682",
      ink: "#142027",
      inkMuted: "#26353D",
      accent: "#1E3442",
      onAccent: "#EEF2F3",
      card: "#E6E9E6",
      cardEdge: "#7E939E",
      glow: "#DCE3E0",
      shadow: "#14232C",
      vignette: "#7E939E",
      focus: "#132733",
    },
    rim: { color: "#F4FAFF", strength: 0.24 },
    scarf: "#EFE4CF",
  },
};

export const paletteOrder: PaletteKey[] = ["banquette", "butcher", "tribeca", "gramercy", "hudson"];

export const heroSettings = {
  brand: {
    name: "Copperhorn", // PLACEHOLDER — replace with real data
    eyebrow: "Copperhorn · Tribeca, New York · Since 1926", // PLACEHOLDER — replace with real data
    est: 1926, // PLACEHOLDER — replace with real data
    address: {
      street: "26 Copper Lane", // PLACEHOLDER — replace with real data
      locality: "New York",
      region: "NY",
      postalCode: "10013", // PLACEHOLDER — replace with real data
      country: "US",
      neighbourhood: "Tribeca",
    },
    phone: "+1 212-555-0126", // PLACEHOLDER — replace with real data
    /** Opening hours in the restaurant's own time zone, 24 h clock; Sunday is 0. */
    hours: [
      { days: [1, 2, 3, 4], open: "17:00", close: "23:00", lastSeating: "22:30" }, // PLACEHOLDER — replace with real data
      { days: [5, 6], open: "17:00", close: "24:00", lastSeating: "23:00" }, // PLACEHOLDER — replace with real data
      { days: [0], open: "16:00", close: "22:00", lastSeating: "21:30" }, // PLACEHOLDER — replace with real data
    ],
    timeZone: "America/New_York",
    priceRange: "$$$$",
    cuisine: "Steakhouse",
  },
  copy: {
    h1: "Maple has opinions about your steak.",
    sub: "Dry-aged up to 45 days in our own aging room, seared over white oak at 1,600°F, carved at your table. Pick a cut below. She'll weigh in.",
    primaryCta: "Book a table",
    secondaryCta: "See the full menu",
    nav: [
      { label: "Menu", href: "#menu" },
      { label: "The Aging Room", href: "#aging-room" },
      { label: "Private Dining", href: "#private-dining" },
      { label: "Gift Cards", href: "#gift-cards" },
    ],
    boardTitle: "The Board, tonight",
    boardHint: "Point at a cut. Maple will look.",
    donenessTitle: "How would you like it?",
    chefsPick: "Chef's pick",
    yourCut: "Your cut",
    reserveCut: "Reserve this cut with your table",
    ticketHeader: "Copperhorn · Kitchen",
    ticketStamp: "Maple approved",
    srMaple: "Maple, the house cow, watches the board.",
    menuButton: "Menu",
    openNow: "Open now · last seating {time}",
    opensAt: "Opens at {time}",
    opensDay: "Opens {day} at {time}",
  },
  /** Prices in US dollars. */
  cuts: [
    {
      id: "porterhouse",
      name: "Porterhouse for Two",
      weight: "42 oz · 1.19 kg",
      ticketWeight: "42 OZ",
      price: 168, // PLACEHOLDER — replace with real data
      aging: "Dry-aged 45 days",
      badge: "Dry-aged 45 d",
      serves: 2,
      grade: "USDA Prime",
      note: "The strip and the filet on one bone, finished in brown butter.",
      chefsDoneness: "medium-rare",
      leftTonight: 6, // PLACEHOLDER — replace with real data
      shape: "porterhouse",
      ticketNote: "AGED  45 DAYS DRY",
    },
    {
      id: "ribeye",
      name: "Bone-in Ribeye",
      weight: "24 oz · 680 g",
      ticketWeight: "24 OZ",
      price: 96, // PLACEHOLDER — replace with real data
      aging: "Dry-aged 35 days",
      badge: "Dry-aged 35 d",
      serves: 1,
      grade: "USDA Prime",
      note: "The richest cut on the board: a cap of fat that melts into the eye.",
      chefsDoneness: "medium-rare",
      leftTonight: 9, // PLACEHOLDER — replace with real data
      shape: "ribeye",
      ticketNote: "AGED  35 DAYS DRY",
    },
    {
      id: "strip",
      name: "New York Strip",
      weight: "16 oz · 454 g",
      ticketWeight: "16 OZ",
      price: 74, // PLACEHOLDER — replace with real data
      aging: "Dry-aged 28 days",
      badge: "Dry-aged 28 d",
      serves: 1,
      grade: "USDA Prime",
      note: "Tight grain and a clean, beefy bite. The city's own.",
      chefsDoneness: "medium-rare",
      leftTonight: 14, // PLACEHOLDER — replace with real data
      shape: "strip",
      ticketNote: "AGED  28 DAYS DRY",
    },
    {
      id: "filet",
      name: "Filet Mignon",
      weight: "10 oz · 284 g",
      ticketWeight: "10 OZ",
      price: 69, // PLACEHOLDER — replace with real data
      aging: "Wet-aged 21 days",
      badge: "Wet-aged 21 d",
      serves: 1,
      grade: "USDA Prime",
      note: "Lean and butter-soft, with béarnaise on the side.",
      chefsDoneness: "rare",
      leftTonight: 11, // PLACEHOLDER — replace with real data
      shape: "filet",
      ticketNote: "AGED  21 DAYS WET",
    },
    {
      id: "tomahawk",
      name: "Tomahawk",
      weight: "38 oz · 1.08 kg",
      ticketWeight: "38 OZ",
      price: 185, // PLACEHOLDER — replace with real data
      aging: "Dry-aged 40 days",
      badge: "Dry-aged 40 d",
      serves: 2,
      grade: "USDA Prime",
      note: "A long-bone ribeye over white oak, brought to the table on the bone.",
      chefsDoneness: "medium-rare",
      leftTonight: 4, // PLACEHOLDER — replace with real data
      shape: "tomahawk",
      ticketNote: "AGED  40 DAYS DRY",
    },
    {
      id: "wagyu",
      name: "A5 Wagyu Striploin",
      weight: "4 oz · 113 g",
      ticketWeight: "4 OZ",
      price: 148, // PLACEHOLDER — replace with real data
      aging: "Kagoshima, Japan",
      badge: "A5 · BMS 11",
      serves: 1,
      grade: "A5 · BMS 11",
      note: "Forty seconds a side on a hot iron. Eat it slowly.",
      chefsDoneness: "medium-rare",
      leftTonight: 7, // PLACEHOLDER — replace with real data
      shape: "wagyu",
      ticketNote: "FROM  KAGOSHIMA, JP",
    },
  ] satisfies Cut[] as Cut[],
  defaultCut: "ribeye" as CutId,
  /** Finished temperature after resting. */
  doneness: [
    { key: "blue", label: "Blue", short: "Blue", f: 115, c: 46, description: "Seared hard; cool, deep red inside.", rail: "#6B1F3A" },
    { key: "rare", label: "Rare", short: "Rare", f: 125, c: 52, description: "Cool, bright red centre.", rail: "#A3242C" },
    { key: "medium-rare", label: "Medium rare", short: "Med rare", f: 135, c: 57, description: "Warm red centre, rosy to the edge.", rail: "#C8414A" },
    { key: "medium", label: "Medium", short: "Medium", f: 145, c: 63, description: "Warm pink centre.", rail: "#D8737A" },
    { key: "medium-well", label: "Medium well", short: "Med well", f: 150, c: 66, description: "A thin blush of pink.", rail: "#A47A6A" }, // #B88A78 had Medium's lightness: a plateau on the rail
    { key: "well-done", label: "Well done", short: "Well", f: 160, c: 71, description: "Cooked through, no pink.", rail: "#8A6A55" },
  ] satisfies Doneness[] as Doneness[],
  maple: {
    /** Signed under her lines. */
    name: "Maple",
    lines: {
      intro: "Hi, I'm Maple. Don't worry, I'm the critic, not the special.",
      chefsPick: "That's exactly how the chef would do it.",
      doneness: {
        blue: "Blue? You're braver than the bull next door.",
        rare: "Rare. The chef just smiled.",
        "medium-rare": "Medium rare. Now we're friends.",
        medium: "Medium. Solid. Respectable.",
        "medium-well": "Medium well… I'll allow it.",
        "well-done": "Well done? I'll tell the chef gently.",
      } satisfies Record<DonenessKey, string>,
      cuts: {
        porterhouse: "Bring a friend. Or don't, I won't tell.",
        ribeye: "The fat cap is the whole point.",
        strip: "Very New York of you.",
        filet: "Tender. Like me.",
        tomahawk: "That bone is longer than my tail.",
        wagyu: "Four ounces. Trust me, it's enough.",
      } satisfies Record<CutId, string>,
    },
  },
  palette: "banquette" as PaletteChoice,
  units: "F" as Units,
  reservationsUrl: "#reserve", // PLACEHOLDER — replace with real data
  menuUrl: "#menu", // PLACEHOLDER — replace with real data
  /**
   * Which axis frame Maple shows for a point on the page. θ is the angle from her muzzle to the point (0 = straight
   * down, negative = towards the screen's left); it maps linearly from `angleFarLeft` (the axis's first frame) to
   * `angleAxisEnd` (its last). Calibrated in Chrome at 1440×900 and 1519×629 so her nose meets the plate.
   */
  gaze: {
    angleFarLeft: -76,
    angleAxisEnd: 14,
    /** The pointer above the board (headline, nav, buttons) for this long → she looks up and smiles. */
    dwellMs: 450,
    /** On touch screens, this long after the last touch → smile. */
    touchIdleMs: 2500,
    /**
     * The spring along her track (the gaze axis, then the lift into the smile), in source frames: stiffness, top
     * speed on the axis and top acceleration, so every move starts and ends gently. On the lift the top speed is
     * timings.riseSpeed / riseReverseSpeed.
     */
    spring: { k: 120, maxSpeed: 70, maxAccel: 420 },
  },
  render: {
    /**
     * Contrast-adaptive sharpening of Maple's frames in WebGL (0 = off). The frames come from a 720p video; on a
     * laptop screen at 125–150% they are drawn larger than they are, and this keeps the fur and the knit crisp.
     */
    sharpness: 0.65,
  },
  timings: {
    intro: {
      /** Starts once this much of the hero is in view and the first frames are in (or after maxWait s). */
      visible: 0.5,
      maxWait: 2.5,
      idle: 0.4,
      lowerSpeed: 1.6,
      junctionFrames: 4,
      scanLeft: 1.1,
      scanBack: 1.0,
    },
    riseSpeed: 2.6,
    riseReverseSpeed: 2.6,
    /** Turning towards the smile (a pick, a doneness), she moves along the axis this many times faster. */
    smileTurn: 2,
    /** After an approval she holds the smile this long before she follows the pointer again (s). */
    approvalHold: 2.2,
    nod: { frames: 10, ms: 500 },
    typingMsPerChar: 22,
    bubbleHideMs: 6000,
    paletteFadeMs: 600,
    lensFadeMs: 400,
    /** The temperature readout counts between values in this long. */
    countMs: 520,
    boardStaggerMs: 60,
    embers: { min: 26, max: 38, ms: 1250 },
  },
};

export type HeroSettings = typeof heroSettings;
