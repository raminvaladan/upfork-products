/**
 * Every font the Theme Customizer offers. next/font self-hosts them; only Geist, Geist Mono and Instrument Serif
 * are preloaded, the others download the first time a visitor picks them (or reads Persian / Arabic: Vazirmatn).
 */
import { GeistMono } from "geist/font/mono"
import { GeistPixelSquare } from "geist/font/pixel"
import { GeistSans } from "geist/font/sans"
import {
  DM_Sans,
  Figtree,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Lora,
  Merriweather,
  Noto_Sans,
  Noto_Serif,
  Nunito_Sans,
  Outfit,
  Playfair_Display,
  Public_Sans,
  Raleway,
  Roboto,
  Roboto_Slab,
  Vazirmatn,
} from "next/font/google"

const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-dm-sans" })
const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-figtree" })
const inter = Inter({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-inter" })
const notoSans = Noto_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-noto-sans" })
const nunitoSans = Nunito_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-nunito-sans" })
const outfit = Outfit({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-outfit" })
const publicSans = Public_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-public-sans" })
const raleway = Raleway({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-raleway" })
const roboto = Roboto({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-roboto" })
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-jetbrains-mono" })
const lora = Lora({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-lora" })
const merriweather = Merriweather({ subsets: ["latin"], display: "swap", preload: false, weight: ["400", "700"], variable: "--font-merriweather" })
const notoSerif = Noto_Serif({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-noto-serif" })
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-playfair-display" })
const robotoSlab = Roboto_Slab({ subsets: ["latin"], display: "swap", preload: false, variable: "--font-roboto-slab" })
const vazirmatn = Vazirmatn({ subsets: ["arabic", "latin"], display: "swap", preload: false, variable: "--font-vazirmatn" })
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", variable: "--font-instrument-serif" })

/** The class names that define every --font-* variable, for <html>. */
export const fontVariables = [
  GeistSans.variable,
  GeistMono.variable,
  GeistPixelSquare.variable,
  dmSans.variable,
  figtree.variable,
  inter.variable,
  notoSans.variable,
  nunitoSans.variable,
  outfit.variable,
  publicSans.variable,
  raleway.variable,
  roboto.variable,
  jetbrainsMono.variable,
  lora.variable,
  merriweather.variable,
  notoSerif.variable,
  playfair.variable,
  robotoSlab.variable,
  vazirmatn.variable,
  instrumentSerif.variable,
].join(" ")
