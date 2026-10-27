/**
 * The header's menus, the languages, the mobile drawer and the footer's columns. Icons are names resolved in
 * `components/ui/Icon.tsx`, so a menu row never imports an icon itself.
 */

import { brand } from "./copy";

export type IconName =
  | "shield" | "trophy" | "globe" | "star" | "help" | "scan" | "calendar" | "newspaper" | "briefcase" | "trending"
  | "options" | "map" | "bag" | "lightbulb" | "layers" | "users" | "flag" | "download" | "building" | "compare"
  | "plus-square" | "award" | "more" | "user" | "search" | "menu" | "close" | "chevron-right" | "chevron-left"
  | "chevron-down" | "sun" | "moon" | "check" | "external" | "star-filled" | "verified" | "bookmark" | "comment"
  | "boost" | "features" | "circle-dot";

export interface MenuRow {
  label: string;
  href: string;
  icon?: IconName;
  sub?: string;
  highlighted?: boolean;
  children?: { label: string; href: string }[];
}

export interface MenuSection {
  label?: string;
  rows: MenuRow[];
}

export interface FeaturedBroker {
  name: string;
  rating: number;
  logo: { text: string; bg: string; fg?: string };
}

export interface NavItem {
  label: string;
  /** Read by screen readers (and search engines) after the visible label, when the label alone says little. */
  srSuffix?: string;
  href: string;
  sections: MenuSection[];
  featuredBrokers?: { label: string; brokers: FeaturedBroker[] };
}

const m = (label: string, href = "/markets") => ({ label, href });

export const nav: NavItem[] = [
  {
    label: "Products",
    href: "/features",
    sections: [
      { rows: [{ label: `${brand.name} Charts`, href: "/features", icon: "shield", sub: "Charts, analysis and trading in one place", highlighted: true }] },
      {
        label: "Individual tools",
        rows: [
          { label: "Screeners", href: "/markets", icon: "scan", children: [m("Stock screener"), m("ETF screener"), m("Crypto screener"), m("Forex screener"), m("Bond screener")] },
          { label: "Calendars", href: "/markets", icon: "calendar", children: [m("Economic"), m("Earnings"), m("Dividends"), m("IPOs")] },
          { label: "Live news", href: "/news", icon: "newspaper" },
          { label: "Portfolios", href: "/features", icon: "briefcase" },
          { label: "Yield Curves", href: "/markets", icon: "trending" },
          { label: "Options", href: "/features", icon: "options" },
          { label: "Economy maps", href: "/markets", icon: "map" },
        ],
      },
      { label: "About", rows: [m("Pricing", "/pricing"), m("Features", "/features"), m("What's new", "/news"), m("Market data")] },
    ],
  },
  {
    label: "Community",
    href: "/ideas",
    sections: [
      {
        rows: [
          { label: "Trading cup", href: "/ideas", icon: "trophy", sub: "Monthly contests with real prizes", highlighted: true },
          { label: "Script library", href: "/ideas", icon: "bag", sub: "Indicators from verified authors" },
        ],
      },
      {
        label: "Created by traders",
        rows: [
          { label: "Trading ideas", href: "/ideas", icon: "lightbulb" },
          { label: "Indicators and strategies", href: "/ideas", icon: "layers" },
          { label: "Community contests", href: "/ideas", icon: "users" },
        ],
      },
      { label: "About", rows: [m("Community guide", "/ideas")] },
    ],
  },
  {
    label: "Markets",
    href: "/markets",
    sections: [
      {
        rows: [
          { label: "Entire world", href: "/markets", icon: "globe", highlighted: true },
          { label: "Countries", href: "/markets", icon: "flag", children: [m("United States"), m("United Kingdom"), m("Germany"), m("Japan"), m("India"), m("Brazil"), m("All countries")] },
          { label: "News", href: "/news", icon: "newspaper", children: [m("Top stories", "/news"), m("Stocks", "/news"), m("Crypto", "/news"), m("Forex", "/news"), m("Economy", "/news")] },
        ],
      },
      {
        label: "Assets",
        rows: [
          { label: "Indices", href: "/markets", children: [m("Major indices"), m("US indices"), m("European indices"), m("Asian indices")] },
          { label: "Stocks", href: "/markets", children: [m("Most active"), m("Gainers"), m("Losers"), m("Large caps"), m("Dividend stocks")] },
          { label: "Crypto", href: "/markets", children: [m("Coins"), m("CEX pairs"), m("DEX pairs"), m("Market cap")] },
          { label: "Futures", href: "/markets", children: [m("Energy"), m("Metals"), m("Agricultural"), m("Index futures")] },
          { label: "Forex", href: "/markets", children: [m("Major pairs"), m("Minor pairs"), m("Exotic pairs"), m("Currency indices")] },
          { label: "Government bonds", href: "/markets", children: [m("US Treasuries"), m("Eurozone"), m("Yield curves")] },
          { label: "Corporate bonds", href: "/markets", children: [m("Investment grade"), m("High yield")] },
          { label: "ETFs", href: "/markets", children: [m("Largest ETFs"), m("Sector ETFs"), m("Bond ETFs")] },
          { label: "Economy", href: "/markets", children: [m("Inflation"), m("Interest rates"), m("GDP"), m("Unemployment")] },
        ],
      },
    ],
  },
  {
    label: "Brokers",
    href: "/brokers",
    sections: [
      {
        rows: [
          { label: "Top brokers", href: "/brokers", icon: "star", highlighted: true },
          { label: "Compare brokers", href: "/brokers", icon: "compare" },
          { label: "Open an account", href: "/brokers", icon: "plus-square" },
          { label: "Awarded brokers", href: "/brokers", icon: "award" },
        ],
      },
      { label: "About", rows: [m("How trading works", "/brokers")] },
    ],
    featuredBrokers: {
      label: "Featured brokers",
      brokers: [
        { name: "Oakfield FX", rating: 4.5, logo: { text: "O", bg: "#1b2a4a" } },
        { name: "Nimbus Trader", rating: 4.5, logo: { text: "N", bg: "#ff5a1f" } },
        { name: "FX Point", rating: 4.5, logo: { text: "F", bg: "#1a9c5a" } },
        { name: "Xentra", rating: 4.4, logo: { text: "X", bg: "#000000" } },
        { name: "TradeHaven", rating: 4.3, logo: { text: "T", bg: "#0f3f8a" } },
      ],
    },
  },
  {
    label: "More",
    srSuffix: `about ${brand.name}`,
    href: "/features",
    sections: [
      {
        rows: [
          { label: "Help Center", href: "/features", icon: "help", highlighted: true },
          { label: "Downloads", href: "/features", icon: "download", children: [m("Desktop app", "/features"), m("iOS app", "/features"), m("Android app", "/features")] },
          { label: "For business", href: "/features", icon: "building", children: [m("Widgets", "/features"), m("Charting libraries", "/features"), m("Advertising", "/features")] },
        ],
      },
      {
        label: "Company",
        rows: [
          m("About", "/features"), m(`#${brand.name}`, "/ideas"), m("Our mission", "/features"), m("Careers", "/features"),
          m("Blog and news", "/news"), m("Media kit", "/features"), m("Accessibility statement", "/features"),
          { label: "Merch", href: "/features", children: [m("Store", "/features"), m("Gift cards", "/features")] },
        ],
      },
    ],
  },
];

export const languages = [
  "English", "English (India)", "Deutsch", "Français", "Español", "Italiano", "Polski", "Türkçe", "Русский", "Português",
  "Bahasa Indonesia", "Bahasa Melayu", "ภาษาไทย", "Tiếng Việt", "日本語", "한국어", "简体中文", "繁體中文", "العربية", "فارسی",
];

export interface FooterGroup {
  label: string;
  links: { label: string; href: string }[];
}

const l = (label: string, href = "#") => ({ label, href });

export const footerColumns: FooterGroup[][] = [
  [
    { label: "Platform", links: [l(`${brand.name} Charts`, "/features")] },
    { label: "Screeners", links: [l("Stocks", "/markets"), l("ETFs", "/markets"), l("Bonds", "/markets"), l("Crypto coins", "/markets"), l("CEX pairs", "/markets"), l("DEX pairs", "/markets"), l("Custom")] },
    { label: "Heatmaps", links: [l("Stocks", "/markets"), l("ETFs", "/markets"), l("Crypto coins", "/markets")] },
    { label: "Calendars", links: [l("Economic", "/markets"), l("Earnings", "/markets"), l("Dividends", "/markets"), l("IPOs", "/markets")] },
    { label: "More products", links: [l("Live news", "/news"), l("Portfolios"), l("Fundamentals"), l("Yield Curves", "/markets"), l("Options"), l("Economy maps", "/markets"), l("Scripting"), l("Developer API")] },
    { label: "Apps", links: [l("Mobile"), l("Desktop")] },
  ],
  [
    { label: "Tools & subscriptions", links: [l("Features", "/features"), l("Pricing", "/pricing"), l("Market data", "/markets"), l("Gift plans", "/pricing")] },
    { label: "Trading", links: [l("Overview", "/brokers"), l("Brokers", "/brokers"), l("Brokers comparison", "/brokers"), l("Trading cup", "/ideas")] },
    { label: "Special offers", links: [l("Futures data"), l("European markets"), l("US stocks bundle")] },
    { label: "About company", links: [l("Who we are"), l("Our mission"), l("Blog", "/news"), l("Help Center"), l("Careers"), l("Media kit")] },
    { label: "Merch", links: [l("Store"), l("Gift cards"), l("Limited editions")] },
    { label: "Policies & security", links: [l("Terms of Use"), l("Disclaimer"), l("Privacy Policy"), l("Cookies Policy"), l("Accessibility Statement"), l("Security tips"), l("Bug Bounty program"), l("Status page")] },
  ],
  [
    { label: "Community", links: [l("Social network", "/ideas"), l("Member stories"), l("Refer a friend"), l("Creator program"), l("Community rules"), l("Moderators")] },
    { label: "Ideas", links: [l("Trading", "/ideas"), l("Education", "/ideas"), l("Editors' picks", "/ideas")] },
    { label: "Scripts", links: [l("Indicators & strategies", "/ideas"), l("Script experts"), l("Freelancers"), l("Marketplace")] },
  ],
  [
    { label: "Business solutions", links: [l("Widgets"), l("Charting libraries"), l("Embeddable charts"), l("Charting SDK"), l("White-label platform")] },
    { label: "Growth opportunities", links: [l("Advertising"), l("Brokerage integration"), l("Partner program"), l("Education program")] },
  ],
];

export const socials = ["x", "facebook", "youtube", "instagram", "linkedin", "telegram", "tiktok", "reddit"] as const;
export type Social = (typeof socials)[number];
