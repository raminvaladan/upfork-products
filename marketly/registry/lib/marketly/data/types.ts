/**
 * The shapes every section is fed with. Mock data lives in the JSON files next to this file; `lib/api.ts`
 * returns it with the signatures a real backend would have, so wiring real endpoints never touches a component.
 */

/** A logo: an image URL, or a disc with a short text (an index number, a currency glyph) or a named icon on it. */
export type Logo =
  | { kind: "image"; src: string }
  | { kind: "text"; text: string; bg: string; fg?: string }
  | { kind: "icon"; icon: LogoIcon; bg: string; fg?: string }
  | { kind: "flag"; country: string }
  | { kind: "flags"; countries: [string, string] };

export type LogoIcon = "droplet" | "flame" | "gold" | "copper" | "globe" | "barrel" | "bitcoin" | "chart" | "dollar" | "percent";

export interface Symbol {
  ticker: string;
  name: string;
  logo?: Logo;
  price?: number;
  changePct?: number;
  exchange?: string;
  /** Spark points (closes), oldest first. */
  spark?: number[];
  /** When the spark is one trading day: the time of the first point ("16:30") and the minutes between points. */
  session?: { start: string; stepMinutes: number };
  /** Fraction digits of the price, when the default (2, or 4 under 1) is not what the market quotes. */
  digits?: number;
  /** The unit shown after the price in small type: "POINT" for an index, a currency code, or "USD / barrel". */
  unit?: string;
  /** Delayed data (the small orange "D" after the name). */
  delayed?: boolean;
  /** Whether the market is trading now (the green dot on the big card). */
  marketOpen?: boolean;
  currency?: string;
  href?: string;
}

export interface Idea {
  id: string;
  title: string;
  excerpt: string;
  author: string;
  thumb: string;
  symbols: Logo[];
  kind: "idea" | "indicator" | "strategy";
  editorsPick: boolean;
  boosts: number;
  comments: number;
  publishedAt: string;
  direction?: "long" | "short";
}

export interface NewsItem {
  id: string;
  source: string;
  sourceLogo?: Logo;
  headline: string;
  publishedAt: string;
  href?: string;
}

export interface EarningsEvent {
  symbol: Symbol;
  when: "Today" | "Tomorrow" | string;
  session: "pre" | "after";
  actual: number | null;
  estimate: number | null;
  currency: string;
}

export interface IpoEvent {
  symbol: Symbol;
  exchange: string;
  offerPrice: string | null;
  date?: string;
}

export interface Broker {
  id: string;
  name: string;
  logo: Logo;
  category: string;
  rating: number;
  ratingLabel: string;
  verified: boolean;
  featured: boolean;
  badge?: string;
  markets?: string[];
  minDeposit?: string;
  href?: string;
}

export interface PerfRow {
  symbol: Symbol;
  /** Change in percent for each period, keyed by the PillTabs label ("1D", "1W" …). */
  byPeriod: Record<string, number>;
}

export interface CountryInflation {
  /** ISO 3166-1 numeric id as a string, the way world-atlas names countries. */
  id: string;
  name: string;
  inflationPct: number;
}

export interface CalendarEvent {
  id: string;
  day: "Today" | "Tomorrow" | string;
  time: string;
  country: string;
  event: string;
  importance: 1 | 2 | 3;
  actual: string | null;
  forecast: string | null;
  prior: string | null;
}

export interface Plan {
  id: string;
  name: string;
  monthly: number;
  yearly: number;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}

export interface MarketCategoryData {
  id: string;
  title: string;
  href: string;
  icon: Logo;
  trends: Symbol[];
  ideas: Idea[];
  lists: { title: string; href: string; rows: Symbol[]; seeAll: { label: string; href: string } }[];
  gainers?: { regular: Symbol[]; preMarket: Symbol[] };
  losers?: { regular: Symbol[]; preMarket: Symbol[] };
  earnings?: EarningsEvent[];
  ipos?: IpoEvent[];
  performance?: PerfRow[];
  news: NewsItem[];
  newsTitle: string;
}

export interface MarketSummaryData {
  hero: Symbol;
  majorIndices: Symbol[];
  /** The symbols whose one-month chart heads the three cards under the big chart: crypto, futures, economy. */
  trio: Symbol[];
  dominance: { label: string; pct: number; color: "bitcoin" | "ethereum" | "others" }[];
  crypto: Symbol[];
  commodities: Symbol[];
  inflation: {
    symbol: Symbol;
    /** One value per month, oldest first. */
    bars: number[];
    /** The value at the top gridline, and the labels of the gridlines from top to bottom. */
    yMax: number;
    yTicks: string[];
    /** Labels under the bars: `at` is the bar's index; `strong` marks a year. */
    xTicks: { at: number; label: string; strong?: boolean }[];
    rateLabel: string;
    stats: { label: string; value: string }[];
  };
}
