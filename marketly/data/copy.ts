/**
 * Every piece of copy on the site, in one place: reword or translate here, never inside a component.
 */
export const brand = {
  name: "Marketly",
  tagline: ["CLEAR CHARTS /", "BOLD MOVES."],
  legalName: "Marketly, Inc.",
  year: 2026,
};

export const header = {
  search: "Search (Ctrl+K)",
  searchShort: "Search",
  language: "EN",
  cta: "Get started",
  ctaHref: "/pricing",
  signIn: "Sign in",
  helpCenter: "Help Center",
  whatsNew: "What's new",
  darkTheme: "Dark theme",
  languageLabel: "Language",
  menu: "Menu",
  close: "Close",
  back: "Back",
  account: "Account",
};

export const hero = {
  title: "Every market, in sharp focus",
  subtitle: "Charts, ideas and market data for traders and investors who plan every move.",
  cta: "Get started for free",
  ctaHref: "/pricing",
  note: "Free plan, no credit card needed",
  story: { title: "Watch our story", sub: "Two minutes with the founders", href: "/features" },
  showcaseTitle: ["One screen.", "Every signal."],
  explore: { title: "Explore all features", sub: "From quick looks to deep dives", href: "/features" },
  /** Video placeholders: when a file is missing the poster shows on its own. Drop your clips into /public/video. */
  platformDemo: { poster: "/hero/platform-poster.png", mp4: null as string | null, webm: null as string | null },
  earthFallback: { poster: "/hero/earth-poster.jpg", mp4: null as string | null, webm: null as string | null },
  avatar: "/avatars/placeholder.svg",
};

export const sections = {
  marketSummary: { title: "Market summary", href: "/markets" },
  majorIndices: { title: "Major indices", seeAll: "See all major indices", href: "/markets" },
  dominance: { title: "Bitcoin dominance", seeAll: "See all crypto coins", href: "/markets" },
  commodities: { title: "Commodities", seeAll: "See all futures", href: "/markets" },
  economy: { title: "Economy", seeAll: "See all economic indicators", href: "/markets" },
  oneMonth: "1 month",
  featuredIpos: { title: "Featured IPOs", href: "/markets", seeMore: "See more events" },
  communityIdeas: { title: "Community ideas", href: "/ideas", tabs: ["Editors' picks", "Popular"] },
  indicators: { title: "Indicators and strategies", href: "/ideas", tabs: ["Editors' picks", "Popular"] },
  topStories: { title: "Top stories", href: "/news", keepReading: "Keep reading" },
  communityTrends: "Community trends",
  tradeIdeas: { title: "Trade ideas" },
  gainers: { title: "Stock gainers", tabs: ["Regular hours", "Pre-market"], seeAll: "See all stocks with largest daily growth" },
  losers: { title: "Stock losers", tabs: ["Regular hours", "Pre-market"], seeAll: "See all stocks with largest daily drop" },
  earnings: { title: "Earnings Calendar", seeAll: "See all events" },
  ipoCalendar: { title: "IPO Calendar", seeAll: "See all events" },
  forexPerformance: { title: "Forex performance", periods: ["1D", "1W", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"], seeAll: "See all rates" },
  economyBlock: { title: "Economy", href: "/markets" },
  inflationMap: { title: "Global inflation map", href: "/markets", legend: "Annual inflation" },
  economicCalendar: { title: "Economic Calendar", href: "/markets", seeAll: "See all market events", columns: ["Actual", "Forecast", "Prior"] },
  brokers: {
    title: "Trading and brokers",
    href: "/brokers",
    intro: "Trade straight from your charts with brokers we have vetted and traders have rated.",
    open: "Open account",
    featured: "Featured",
  },
  empty: "No data here yet",
  actual: "Actual",
  estimate: "Estimate",
  exchange: "Exchange",
  offerPrice: "Offer price",
  by: "by",
  loadMore: "Load more",
};

export const footer = {
  madeBy: "Built for traders",
  language: "English",
  /** Placeholders: name your own data providers here. */
  legal: [
    { text: "Market data provided by ", link: { label: "your data provider", href: "#" }, after: "." },
    { text: "Quotes are delayed by at least 15 minutes unless marked as real-time." },
    { text: "Nothing on this site is investment advice. Trading involves risk, including the loss of your capital." },
    { text: "Company filings provided by ", link: { label: "your filings provider", href: "#" }, after: "." },
    { text: `© ${brand.year} ${brand.legalName}` },
  ],
};

export const pages = {
  pricing: {
    title: "A plan for every kind of trader",
    subtitle: "Start free, upgrade when the market asks for more. Cancel anytime.",
    billing: ["Monthly", "Yearly (save 16%)"],
    mostPopular: "Most popular",
    perMonth: "/month",
    billedYearly: "billed yearly",
    choose: "Choose plan",
    start: "Start for free",
    compare: "Compare plans",
    faq: "Frequently asked questions",
  },
  markets: {
    title: "Markets",
    subtitle: "Every asset class, every region, one view.",
    regions: ["Entire world", "USA", "Europe", "Asia", "Middle East", "Americas", "Africa"],
    onThisPage: "On this page",
  },
  ideas: {
    title: "Community ideas",
    subtitle: "Analysis, forecasts and scripts from traders around the world.",
    tabs: ["Editors' picks", "Popular", "Recent", "Education", "Videos"],
    filters: ["All", "Stocks", "Crypto", "Forex", "Futures", "Indices"],
  },
  brokers: {
    title: "Brokers",
    subtitle: "Trade from the chart with a broker we have verified and traders have reviewed.",
    filters: ["All", "Forex", "Crypto", "Futures", "Stocks"],
    compare: "Compare brokers",
    columns: ["Broker", "Rating", "Markets", "Min. deposit", ""],
  },
  features: {
    title: `${brand.name} Charts`,
    subtitle: "Charting, analysis and trading on one screen, for every market you follow.",
    bandTitle: "See it in motion",
    bandSub: "Every tool, every market, at the speed of your decisions.",
    cta: `Try ${brand.name} Charts free`,
    rows: [
      {
        title: "Charts that keep up with you",
        text: "Candles, bars, Renko, Kagi, point and figure, and more, on any timeframe from a second to a year. Every drawing tool you know, synced across layouts.",
        bullets: ["100+ built-in indicators", "Market replay on every plan", "Layouts that sync across devices"],
        image: "/ideas/idea-02.png",
      },
      {
        title: "Analysis in depth",
        text: "Volume profile, TPO, footprint and order flow sit next to the chart, not in another app. Scripts from the community extend what the platform does out of the box.",
        bullets: ["Volume and TPO profiles", "Thousands of community scripts", "Alerts on anything you can plot"],
        image: "/ideas/idea-01.png",
      },
      {
        title: "Trade where you analyze",
        text: "Connect a verified broker and place, move or close orders on the chart itself. Positions, orders and P&L are drawn where they happen.",
        bullets: ["Broker integration", "One-click order entry", "Paper trading to practice"],
        image: "/ideas/idea-04.png",
      },
    ],
  },
  news: {
    title: "News",
    subtitle: "What moves the markets, as it happens.",
    tabs: ["Top", "Stocks", "Crypto", "Forex", "Economy", "Earnings"],
    topStories: "Top stories",
  },
  signin: {
    title: "Sign in",
    oauth: ["Google", "Apple", "Facebook", "X"],
    or: "or",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    create: "Create account",
    forgot: "Forgot password?",
    continueWith: "Continue with",
  },
  notFound: {
    title: "Page not found",
    subtitle: "The page you asked for drifted out of orbit.",
    cta: "Back to Earth",
  },
};
