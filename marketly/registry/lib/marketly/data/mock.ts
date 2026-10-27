// The mock data the data layer (lib/marketly/api.ts) serves, one export per file of the template's data/ folder.
// Swap the data layer's function bodies for fetches and this file can go.

// data/brokers.json
export const brokers = [
  { "id": "xentra", "name": "Xentra", "logo": { "kind": "text", "text": "✕", "bg": "#000000" }, "category": "Crypto", "rating": 4.4, "ratingLabel": "Very Good", "verified": true, "featured": true, "markets": ["Crypto", "Futures"], "minDeposit": "$0", "href": "#" },
  { "id": "oakfield", "name": "Oakfield FX", "logo": { "kind": "text", "text": "O", "bg": "#1b2a4a" }, "category": "Forex", "rating": 4.5, "ratingLabel": "Great", "verified": true, "featured": false, "badge": "Best 2023", "markets": ["Forex", "Indices", "Commodities"], "minDeposit": "$0", "href": "#" },
  { "id": "nimbus", "name": "Nimbus Trader", "logo": { "kind": "text", "text": "N", "bg": "#ff5a1f" }, "category": "Futures", "rating": 4.5, "ratingLabel": "Great", "verified": true, "featured": false, "markets": ["Futures", "Forex"], "minDeposit": "$50", "href": "#" },
  { "id": "fxpoint", "name": "FX Point", "logo": { "kind": "text", "text": "F", "bg": "#1a9c5a" }, "category": "Forex", "rating": 4.5, "ratingLabel": "Great", "verified": true, "featured": false, "markets": ["Forex", "Indices", "Stocks"], "minDeposit": "$100", "href": "#" },
  { "id": "tradehaven", "name": "TradeHaven", "logo": { "kind": "text", "text": "T", "bg": "#0f3f8a" }, "category": "Stocks", "rating": 4.3, "ratingLabel": "Very Good", "verified": true, "featured": false, "markets": ["Stocks", "Options", "Futures"], "minDeposit": "$0", "href": "#" },
  { "id": "insight", "name": "Insight Brokers", "logo": { "kind": "text", "text": "IB", "bg": "#d81e2c" }, "category": "Stocks", "rating": 4.2, "ratingLabel": "Very Good", "verified": true, "featured": false, "markets": ["Stocks", "Options", "Futures", "Forex", "Bonds"], "minDeposit": "$0", "href": "#" },
  { "id": "bytewave", "name": "Bytewave", "logo": { "kind": "text", "text": "B", "bg": "#f7a600" }, "category": "Crypto", "rating": 4.3, "ratingLabel": "Very Good", "verified": true, "featured": false, "markets": ["Crypto"], "minDeposit": "$0", "href": "#" },
  { "id": "pinegate", "name": "Pinegate", "logo": { "kind": "text", "text": "P", "bg": "#1c1c1c" }, "category": "Forex", "rating": 4.4, "ratingLabel": "Very Good", "verified": true, "featured": false, "markets": ["Forex", "Indices", "Commodities", "Crypto"], "minDeposit": "$200", "href": "#" },
  { "id": "arrowhead", "name": "Arrowhead Futures", "logo": { "kind": "text", "text": "A", "bg": "#00529b" }, "category": "Futures", "rating": 4.1, "ratingLabel": "Good", "verified": true, "featured": false, "markets": ["Futures"], "minDeposit": "$100", "href": "#" }
];

// data/economy.json
export const economy = {
  "inflation": [
    { "id": "840", "name": "United States", "inflationPct": 2.9 },
    { "id": "124", "name": "Canada", "inflationPct": 1.9 },
    { "id": "484", "name": "Mexico", "inflationPct": 3.6 },
    { "id": "076", "name": "Brazil", "inflationPct": 5.1 },
    { "id": "032", "name": "Argentina", "inflationPct": 33.6 },
    { "id": "152", "name": "Chile", "inflationPct": 4.0 },
    { "id": "170", "name": "Colombia", "inflationPct": 5.2 },
    { "id": "604", "name": "Peru", "inflationPct": 1.4 },
    { "id": "826", "name": "United Kingdom", "inflationPct": 3.8 },
    { "id": "276", "name": "Germany", "inflationPct": 2.2 },
    { "id": "250", "name": "France", "inflationPct": 1.2 },
    { "id": "380", "name": "Italy", "inflationPct": 1.6 },
    { "id": "724", "name": "Spain", "inflationPct": 2.9 },
    { "id": "620", "name": "Portugal", "inflationPct": 2.4 },
    { "id": "528", "name": "Netherlands", "inflationPct": 2.7 },
    { "id": "056", "name": "Belgium", "inflationPct": 2.1 },
    { "id": "756", "name": "Switzerland", "inflationPct": 0.2 },
    { "id": "040", "name": "Austria", "inflationPct": 4.1 },
    { "id": "752", "name": "Sweden", "inflationPct": 3.2 },
    { "id": "578", "name": "Norway", "inflationPct": 3.5 },
    { "id": "208", "name": "Denmark", "inflationPct": 2.0 },
    { "id": "246", "name": "Finland", "inflationPct": 0.6 },
    { "id": "616", "name": "Poland", "inflationPct": 2.9 },
    { "id": "203", "name": "Czechia", "inflationPct": 2.5 },
    { "id": "348", "name": "Hungary", "inflationPct": 4.3 },
    { "id": "642", "name": "Romania", "inflationPct": 9.9 },
    { "id": "300", "name": "Greece", "inflationPct": 3.1 },
    { "id": "792", "name": "Türkiye", "inflationPct": 33.0 },
    { "id": "643", "name": "Russia", "inflationPct": 8.1 },
    { "id": "804", "name": "Ukraine", "inflationPct": 13.2 },
    { "id": "364", "name": "Iran", "inflationPct": 39.2 },
    { "id": "682", "name": "Saudi Arabia", "inflationPct": 2.3 },
    { "id": "784", "name": "United Arab Emirates", "inflationPct": 1.8 },
    { "id": "818", "name": "Egypt", "inflationPct": 12.0 },
    { "id": "566", "name": "Nigeria", "inflationPct": 20.1 },
    { "id": "710", "name": "South Africa", "inflationPct": 3.3 },
    { "id": "404", "name": "Kenya", "inflationPct": 4.6 },
    { "id": "231", "name": "Ethiopia", "inflationPct": 13.9 },
    { "id": "012", "name": "Algeria", "inflationPct": 3.8 },
    { "id": "504", "name": "Morocco", "inflationPct": 0.3 },
    { "id": "356", "name": "India", "inflationPct": 2.1 },
    { "id": "586", "name": "Pakistan", "inflationPct": 3.0 },
    { "id": "050", "name": "Bangladesh", "inflationPct": 8.3 },
    { "id": "156", "name": "China", "inflationPct": -0.4 },
    { "id": "392", "name": "Japan", "inflationPct": 2.7 },
    { "id": "410", "name": "South Korea", "inflationPct": 1.7 },
    { "id": "360", "name": "Indonesia", "inflationPct": 2.3 },
    { "id": "764", "name": "Thailand", "inflationPct": -0.8 },
    { "id": "704", "name": "Vietnam", "inflationPct": 3.2 },
    { "id": "608", "name": "Philippines", "inflationPct": 1.5 },
    { "id": "458", "name": "Malaysia", "inflationPct": 1.3 },
    { "id": "036", "name": "Australia", "inflationPct": 3.0 },
    { "id": "554", "name": "New Zealand", "inflationPct": 2.7 },
    { "id": "398", "name": "Kazakhstan", "inflationPct": 12.2 },
    { "id": "860", "name": "Uzbekistan", "inflationPct": 8.8 },
    { "id": "368", "name": "Iraq", "inflationPct": 2.8 },
    { "id": "376", "name": "Israel", "inflationPct": 2.9 },
    { "id": "862", "name": "Venezuela", "inflationPct": 180.0 },
    { "id": "068", "name": "Bolivia", "inflationPct": 23.3 },
    { "id": "858", "name": "Uruguay", "inflationPct": 4.3 },
    { "id": "600", "name": "Paraguay", "inflationPct": 4.1 },
    { "id": "218", "name": "Ecuador", "inflationPct": 1.4 },
    { "id": "408", "name": "North Korea", "inflationPct": 0 },
    { "id": "104", "name": "Myanmar", "inflationPct": 25.0 },
    { "id": "024", "name": "Angola", "inflationPct": 19.2 },
    { "id": "834", "name": "Tanzania", "inflationPct": 3.4 },
    { "id": "288", "name": "Ghana", "inflationPct": 11.5 },
    { "id": "180", "name": "DR Congo", "inflationPct": 8.4 },
    { "id": "729", "name": "Sudan", "inflationPct": 118.0 },
    { "id": "434", "name": "Libya", "inflationPct": 2.1 },
    { "id": "496", "name": "Mongolia", "inflationPct": 7.9 },
    { "id": "004", "name": "Afghanistan", "inflationPct": -5.1 },
    { "id": "352", "name": "Iceland", "inflationPct": 4.2 },
    { "id": "372", "name": "Ireland", "inflationPct": 2.0 },
    { "id": "428", "name": "Latvia", "inflationPct": 4.0 },
    { "id": "440", "name": "Lithuania", "inflationPct": 3.7 },
    { "id": "233", "name": "Estonia", "inflationPct": 5.2 },
    { "id": "112", "name": "Belarus", "inflationPct": 7.0 },
    { "id": "688", "name": "Serbia", "inflationPct": 4.5 },
    { "id": "191", "name": "Croatia", "inflationPct": 4.1 },
    { "id": "100", "name": "Bulgaria", "inflationPct": 5.3 }
  ],
  "calendar": [
    { "id": "e1", "day": "Today", "time": "08:30", "country": "us", "event": "Nonfarm Payrolls (Sep)", "importance": 3, "actual": null, "forecast": "52K", "prior": "22K" },
    { "id": "e2", "day": "Today", "time": "08:30", "country": "us", "event": "Unemployment Rate (Sep)", "importance": 3, "actual": null, "forecast": "4.3%", "prior": "4.3%" },
    { "id": "e3", "day": "Today", "time": "10:00", "country": "us", "event": "ISM Services PMI (Sep)", "importance": 2, "actual": null, "forecast": "51.7", "prior": "52.0" },
    { "id": "e4", "day": "Today", "time": "09:00", "country": "eu", "event": "ECB President speaks", "importance": 2, "actual": null, "forecast": null, "prior": null },
    { "id": "e5", "day": "Today", "time": "04:30", "country": "gb", "event": "Services PMI Final (Sep)", "importance": 1, "actual": "50.8", "forecast": "51.9", "prior": "51.9" },
    { "id": "e6", "day": "Tomorrow", "time": "09:30", "country": "au", "event": "RBA Interest Rate Decision", "importance": 3, "actual": null, "forecast": "3.85%", "prior": "3.60%" },
    { "id": "e7", "day": "Tomorrow", "time": "19:50", "country": "jp", "event": "Household Spending YoY (Aug)", "importance": 1, "actual": null, "forecast": "1.2%", "prior": "1.4%" },
    { "id": "e8", "day": "Tomorrow", "time": "02:00", "country": "de", "event": "Factory Orders MoM (Aug)", "importance": 2, "actual": null, "forecast": "1.3%", "prior": "-2.9%" }
  ]
};

// data/ideas.json
export const ideas = {
  "community": {
    "editorsPicks": [
      {
        "id": "idea-1", "kind": "idea", "editorsPick": true, "boosts": 412, "comments": 38, "publishedAt": "2026-10-01T06:10:00Z",
        "title": "MVRX: record memory sales, a sleepy stock",
        "excerpt": "Mervex just posted a record quarter and the stock barely moved. Memory prices are firm and high-bandwidth memory is sold out into next year, yet price keeps hugging the 20-day average. Here's what that usually means.",
        "author": "Marketly", "thumb": "/ideas/idea-01.png", "symbols": [{ "kind": "text", "text": "MVRX", "bg": "#1f3a7a" }]
      },
      {
        "id": "idea-2", "kind": "idea", "editorsPick": true, "boosts": 286, "comments": 21, "publishedAt": "2026-10-01T04:40:00Z",
        "title": "AUD/USD: a rate hike the market shrugged off",
        "excerpt": "The RBA raised rates by 25 bps and the Aussie still slipped. With US yields holding firm, carry keeps favoring the dollar. The level to watch is 0.6480.",
        "author": "AussieDesk", "thumb": "/ideas/idea-02.png", "symbols": [{ "kind": "flags", "countries": ["au", "us"] }]
      },
      {
        "id": "idea-3", "kind": "idea", "editorsPick": true, "boosts": 198, "comments": 17, "publishedAt": "2026-09-30T21:15:00Z",
        "title": "EUR/USD: stretched at a yearly low",
        "excerpt": "The dollar rally has pushed DXY toward resistance at 101.80, and EUR/USD now shows its most oversold daily RSI in months. Moves this stretched rarely last, but they can run further than you think.",
        "author": "EuroWatch", "thumb": "/ideas/idea-03.png", "symbols": [{ "kind": "flags", "countries": ["eu", "us"] }]
      },
      {
        "id": "idea-4", "kind": "idea", "editorsPick": true, "boosts": 171, "comments": 9, "publishedAt": "2026-09-30T18:00:00Z",
        "title": "Gold: the breakout nobody wanted to chase",
        "excerpt": "Gold cleared 3,800 with barely a pullback. Positioning is crowded, but every dip since July has been bought within two sessions. A measured move from the summer base points to 4,050.",
        "author": "Marketly", "thumb": "/ideas/idea-04.png", "symbols": [{ "kind": "icon", "icon": "gold", "bg": "#e0a200" }]
      },
      {
        "id": "idea-5", "kind": "idea", "editorsPick": true, "boosts": 143, "comments": 12, "publishedAt": "2026-09-30T15:30:00Z",
        "title": "NVRA: consolidation under the all-time high, again",
        "excerpt": "Third week inside a tight range below 190. Volume is drying up, which is what you want to see before a continuation. Invalidation is a daily close under 176.",
        "author": "ChartMind", "thumb": "/ideas/idea-05.png", "symbols": [{ "kind": "text", "text": "NV", "bg": "#76b900" }]
      },
      {
        "id": "idea-6", "kind": "idea", "editorsPick": true, "boosts": 120, "comments": 6, "publishedAt": "2026-09-30T12:00:00Z",
        "title": "BTC: 110k is the line in the sand",
        "excerpt": "Bitcoin reclaimed the weekly open after a shallow dip to 109,800. Funding reset to neutral, open interest flushed. The structure favors a retest of the highs as long as 110k holds on a daily close.",
        "author": "CryptoCartographer", "thumb": "/ideas/idea-06.png", "symbols": [{ "kind": "text", "text": "₿", "bg": "#f7931a" }]
      }
    ],
    "popular": [
      {
        "id": "idea-7", "kind": "idea", "editorsPick": false, "boosts": 1204, "comments": 211, "publishedAt": "2026-09-29T09:00:00Z",
        "title": "TLVO: the wedge that decides Q4",
        "excerpt": "A rising wedge into robotaxi headlines. Either the market pays for the story or the pattern resolves lower. Levels: 430 resistance, 395 support, 368 invalidation.",
        "author": "WaveRider", "thumb": "/ideas/idea-07.png", "symbols": [{ "kind": "text", "text": "T", "bg": "#e82127" }]
      },
      {
        "id": "idea-8", "kind": "idea", "editorsPick": false, "boosts": 988, "comments": 143, "publishedAt": "2026-09-29T07:30:00Z",
        "title": "ETH/BTC: the ratio turns",
        "excerpt": "ETH/BTC printed its first higher high on the weekly since 2023. Rotation trades take time, but the ratio chart rarely lies this early in a cycle.",
        "author": "LayerTwo", "thumb": "/ideas/idea-08.png", "symbols": [{ "kind": "text", "text": "Ξ", "bg": "#5b6ad0" }, { "kind": "text", "text": "₿", "bg": "#f7931a" }]
      },
      {
        "id": "idea-9", "kind": "idea", "editorsPick": false, "boosts": 802, "comments": 97, "publishedAt": "2026-09-28T20:00:00Z",
        "title": "USD/JPY: 150 and the intervention zone",
        "excerpt": "Every approach to 150 since 2022 has met official pushback. Price is there again. Short-dated vols are rising, which is the market saying it remembers.",
        "author": "MacroMatt", "thumb": "/ideas/idea-09.png", "symbols": [{ "kind": "flags", "countries": ["us", "jp"] }]
      }
    ]
  },
  "indicators": {
    "editorsPicks": [
      {
        "id": "ind-1", "kind": "indicator", "editorsPick": true, "boosts": 2310, "comments": 164, "publishedAt": "2026-09-27T10:00:00Z",
        "title": "Adaptive Trailing Stop",
        "excerpt": "A trailing stop that switches between ATR, percentage and swing modes for each market. The guide walks through every mode and how to tune it for your timeframe.",
        "author": "StopLogic", "thumb": "/ideas/idea-04.png", "symbols": [{ "kind": "text", "text": "A", "bg": "#f23645" }]
      },
      {
        "id": "ind-2", "kind": "indicator", "editorsPick": true, "boosts": 1876, "comments": 120, "publishedAt": "2026-09-26T14:00:00Z",
        "title": "Conviction Trend Ribbon",
        "excerpt": "A moving-average ribbon that colors by trend strength and projects targets from the latest swing, with risk-to-reward levels drawn right on the chart.",
        "author": "RibbonWorks", "thumb": "/ideas/idea-05.png", "symbols": [{ "kind": "text", "text": "C", "bg": "#089981" }]
      },
      {
        "id": "ind-3", "kind": "strategy", "editorsPick": true, "boosts": 1402, "comments": 88, "publishedAt": "2026-09-25T09:00:00Z",
        "title": "Wyckoff Phase Mapper",
        "excerpt": "Marks Wyckoff accumulation and distribution phases as they form, labels each event on the chart, and alerts you when a spring or an upthrust appears.",
        "author": "PhaseFinder", "thumb": "/ideas/idea-06.png", "symbols": [{ "kind": "text", "text": "W", "bg": "#2962ff" }]
      }
    ],
    "popular": [
      {
        "id": "ind-4", "kind": "indicator", "editorsPick": false, "boosts": 5120, "comments": 402, "publishedAt": "2026-09-20T09:00:00Z",
        "title": "Volume Profile Visible Range Pro",
        "excerpt": "A visible-range volume profile with value area, POC and naked levels carried forward. Fast on intraday charts, configurable row count and alerts for POC touches.",
        "author": "ProfileLabs", "thumb": "/ideas/idea-07.png", "symbols": [{ "kind": "text", "text": "V", "bg": "#9c27b0" }]
      },
      {
        "id": "ind-5", "kind": "strategy", "editorsPick": false, "boosts": 3980, "comments": 310, "publishedAt": "2026-09-19T09:00:00Z",
        "title": "Mean Reversion Bands Strategy",
        "excerpt": "Enters against two-sigma extensions with a volatility filter and exits at the mean. Backtested across 40 liquid symbols; parameters are exposed for walk-forward testing.",
        "author": "QuantNook", "thumb": "/ideas/idea-08.png", "symbols": [{ "kind": "text", "text": "M", "bg": "#00bcd4" }]
      },
      {
        "id": "ind-6", "kind": "indicator", "editorsPick": false, "boosts": 2744, "comments": 199, "publishedAt": "2026-09-18T09:00:00Z",
        "title": "Session Levels & Opening Range",
        "excerpt": "Plots Asia, London and New York session highs and lows, the opening range and its extensions. Everything is toggleable, nothing repaints.",
        "author": "SessionCraft", "thumb": "/ideas/idea-09.png", "symbols": [{ "kind": "text", "text": "S", "bg": "#ff9800" }]
      }
    ]
  }
};

// data/ipos.json
export const ipos = [
  { "symbol": { "ticker": "ARCLIGHT", "name": "Arclight Labs PBC", "logo": { "kind": "text", "text": "A", "bg": "#d97757" } }, "exchange": "NOVEX", "offerPrice": null, "date": "2026-10-14" },
  { "symbol": { "ticker": "VANTIRO", "name": "Vantiro Group", "logo": { "kind": "text", "text": "V", "bg": "#0f0f0f" } }, "exchange": "UNEX", "offerPrice": null, "date": "2026-10-16" },
  { "symbol": { "ticker": "HALCYARD", "name": "Halcyard Industries", "logo": { "kind": "text", "text": "HA", "bg": "#2e2e2e" } }, "exchange": "UNEX", "offerPrice": "48.00 USD", "date": "2026-10-21" },
  { "symbol": { "ticker": "PAYLUME", "name": "Paylume Ltd.", "logo": { "kind": "text", "text": "P", "bg": "#191c1f" } }, "exchange": "LNDX", "offerPrice": "—", "date": "2026-10-23" },
  { "symbol": { "ticker": "LEDGERLY", "name": "Ledgerly, Inc.", "logo": { "kind": "text", "text": "L", "bg": "#635bff" } }, "exchange": "NOVEX", "offerPrice": null, "date": "2026-10-28" },
  { "symbol": { "ticker": "DATASTRATA", "name": "Datastrata, Inc.", "logo": { "kind": "text", "text": "D", "bg": "#ff3621" } }, "exchange": "NOVEX", "offerPrice": "92.00 USD", "date": "2026-11-04" },
  { "symbol": { "ticker": "COLORBOX", "name": "Colorbox Pty Ltd", "logo": { "kind": "text", "text": "C", "bg": "#00c4cc" } }, "exchange": "NOVEX", "offerPrice": null, "date": "2026-11-06" },
  { "symbol": { "ticker": "STYLEVINE", "name": "Stylevine Group", "logo": { "kind": "text", "text": "SV", "bg": "#0f0f0f" } }, "exchange": "PACX", "offerPrice": "—", "date": "2026-11-12" }
];

// data/market-summary.json
export const marketSummary = {
  "hero": {
    "ticker": "US500",
    "name": "US 500",
    "logo": {
      "kind": "text",
      "text": "500",
      "bg": "#cc2f3c"
    },
    "price": 6712.2,
    "changePct": 0.41,
    "spark": [6696.79, 6698.14, 6701.64, 6705.73, 6709.91, 6713.76, 6715.62, 6715.35, 6713.03, 6709.7, 6707.78, 6708.26, 6707.14, 6705.47, 6704.16, 6702.74, 6700.6, 6700.34, 6697.98, 6697.65, 6696.12, 6695.58, 6692.08, 6690.59, 6685.5, 6685.14, 6684.26, 6682.86, 6682.32, 6681.91, 6683.4, 6679.52, 6680.32, 6676.66, 6677.63, 6677.24, 6673.57, 6670.4, 6670.57, 6673.07, 6671.08, 6669.78, 6673.92, 6675.48, 6677.75, 6677.32, 6676.42, 6678.79, 6677.61, 6679.34, 6677.88, 6677.18, 6677.66, 6680.64, 6674.76, 6673, 6670.58, 6668.45, 6671.8, 6670.16, 6670, 6665.62, 6663.74, 6666.38, 6667.14, 6668.09, 6663.95, 6663.92, 6665.98, 6664.59, 6664.63, 6663.92, 6667.01, 6666.35, 6668.81, 6671.81, 6668.43, 6667.17, 6669.52, 6671.2, 6673.5, 6672.68, 6669.95, 6671.08, 6674.34, 6674.69, 6676.33, 6680.62, 6678.56, 6680.07, 6677.95, 6675.63, 6679.01, 6680.09, 6678.92, 6679.97, 6681.64, 6681.95, 6680.59, 6682.38, 6681.85, 6684.67, 6684.25, 6685.24, 6683.43, 6685.92, 6685.67, 6684, 6682.35, 6682.15, 6682.4, 6683.73, 6683.93, 6686.28, 6683.3, 6684.77, 6682.99, 6681.65, 6682.94, 6684.49, 6685.67, 6688.81, 6688.34, 6692.79, 6696.17, 6695.66, 6696.17, 6696.95, 6695.61, 6695.33, 6695.48, 6702.92, 6707.68, 6708.45, 6711.63, 6716.14, 6718.6, 6719.42, 6717.15, 6716.38, 6716.11, 6711.12, 6708.07, 6707.93, 6703.98, 6703.6, 6703.53, 6700.71, 6695.61, 6696.73, 6691.96, 6691.7, 6691.42, 6690.2, 6692.09, 6693.22, 6694.3, 6695.93, 6698, 6701.58, 6704.75, 6706.83, 6707.44, 6704.32, 6709.12, 6710.86, 6711.47, 6711.63, 6711.84, 6711.81, 6712.2, 6712.11, 6713.13, 6714.32, 6715.97, 6717.77, 6717.16, 6713.36, 6712.28, 6708.72, 6707.4, 6708.33, 6709.88, 6711.53, 6709.76, 6710.14, 6710.8, 6711.49, 6711.66, 6711.17, 6711.27, 6712.13, 6712.39, 6712.38, 6712.38, 6712.2],
    "unit": "POINT",
    "delayed": true,
    "marketOpen": true,
    "session": {
      "start": "16:30",
      "stepMinutes": 2
    }
  },
  "majorIndices": [
    {
      "ticker": "USTEC",
      "name": "US Tech 100",
      "logo": {
        "kind": "text",
        "text": "100",
        "bg": "#0b7bd8"
      },
      "price": 24731.5,
      "changePct": 0.62,
      "unit": "POINT",
      "delayed": true
    },
    {
      "ticker": "JP225",
      "name": "Japan 225",
      "logo": {
        "kind": "text",
        "text": "225",
        "bg": "#1f3a7a"
      },
      "price": 44932.6,
      "changePct": -0.18,
      "unit": "JPY",
      "delayed": false
    },
    {
      "ticker": "CNCMP",
      "name": "China Composite",
      "logo": {
        "kind": "text",
        "text": "SSE",
        "bg": "#1f1f1f"
      },
      "price": 3882.8,
      "changePct": 0.52,
      "unit": "POINT",
      "delayed": true
    },
    {
      "ticker": "UK100",
      "name": "UK 100",
      "logo": {
        "kind": "text",
        "text": "100",
        "bg": "#1e4a8c"
      },
      "price": 9428.3,
      "changePct": 0.27,
      "unit": "POINT",
      "delayed": true
    },
    {
      "ticker": "GER40",
      "name": "Germany 40",
      "logo": {
        "kind": "text",
        "text": "X",
        "bg": "#0a66c2"
      },
      "price": 24118.1,
      "changePct": -0.34,
      "unit": "POINT",
      "delayed": true
    },
    {
      "ticker": "FRA40",
      "name": "France 40",
      "logo": {
        "kind": "text",
        "text": "40",
        "bg": "#1a9c5a"
      },
      "price": 7975.4,
      "changePct": 0.11,
      "unit": "POINT",
      "delayed": true
    }
  ],
  "trio": [
    {
      "ticker": "TOTAL",
      "name": "Crypto market cap",
      "logo": {
        "kind": "icon",
        "icon": "globe",
        "bg": "#2962ff"
      },
      "changePct": 8.43,
      "spark": [3.735, 3.737, 3.742, 3.742, 3.748, 3.755, 3.757, 3.76, 3.757, 3.757, 3.757, 3.767, 3.767, 3.775, 3.764, 3.746, 3.767, 3.746, 3.755, 3.758, 3.759, 3.776, 3.756, 3.752, 3.747, 3.74, 3.741, 3.743, 3.748, 3.757, 3.749, 3.737, 3.733, 3.722, 3.721, 3.7, 3.713, 3.699, 3.706, 3.715, 3.717, 3.714, 3.71, 3.701, 3.691, 3.677, 3.695, 3.69, 3.7, 3.717, 3.712, 3.709, 3.697, 3.706, 3.698, 3.693, 3.704, 3.722, 3.745, 3.741, 3.766, 3.777, 3.787, 3.779, 3.779, 3.813, 3.821, 3.845, 3.859, 3.865, 3.88, 3.879, 3.857, 3.892, 3.916, 3.949, 3.942, 3.97, 3.989, 3.985, 4, 4.01, 4.002, 4.004, 4.014, 4.005, 4.005, 4.007, 3.981, 3.983, 3.976, 3.971, 3.991, 3.997, 3.998, 3.987, 3.99, 4.018, 4.028, 4.041, 4.039, 4.024, 4.021, 4.008, 4.032, 4.035, 4.018, 4.027, 4.042, 4.058, 4.073, 4.058, 4.05, 4.043, 4.045, 4.045, 4.046, 4.046, 4.046, 4.05],
      "unit": "T USD",
      "digits": 2,
      "price": 4.05
    },
    {
      "ticker": "DXY",
      "name": "US Dollar index",
      "logo": {
        "kind": "icon",
        "icon": "dollar",
        "bg": "#089950"
      },
      "changePct": 2.39,
      "spark": [96.123, 96.12, 96.116, 96.139, 96.144, 96.179, 96.188, 96.216, 96.232, 96.273, 96.322, 96.364, 96.333, 96.252, 96.193, 96.259, 96.287, 96.241, 96.163, 96.091, 96.136, 96.104, 96.042, 95.919, 95.939, 96.017, 95.982, 96.028, 96.05, 95.986, 95.925, 95.961, 96.059, 96.045, 96.045, 96.036, 96.021, 96.079, 96.054, 96.055, 96.065, 96.084, 96.108, 96.199, 96.313, 96.33, 96.376, 96.515, 96.559, 96.562, 96.602, 96.67, 96.69, 96.658, 96.631, 96.619, 96.66, 96.619, 96.604, 96.654, 96.71, 96.861, 96.822, 96.885, 96.97, 97.018, 96.928, 97.001, 97.032, 97.024, 97.084, 97.18, 97.153, 97.189, 97.199, 97.162, 97.261, 97.359, 97.365, 97.45, 97.49, 97.404, 97.362, 97.385, 97.413, 97.464, 97.361, 97.376, 97.44, 97.345, 97.437, 97.386, 97.41, 97.511, 97.59, 97.494, 97.586, 97.52, 97.531, 97.593, 97.589, 97.656, 97.672, 97.783, 97.836, 97.945, 98.038, 98.014, 98.126, 98.157, 98.16, 98.203, 98.147, 98.147, 98.17, 98.263, 98.331, 98.399, 98.413, 98.42],
      "unit": "USD",
      "digits": 3,
      "price": 98.42
    },
    {
      "ticker": "US10Y",
      "name": "US 10Y yield",
      "logo": {
        "kind": "flag",
        "country": "us"
      },
      "changePct": 11.1,
      "spark": [3.738, 3.738, 3.737, 3.738, 3.739, 3.745, 3.745, 3.756, 3.763, 3.772, 3.763, 3.76, 3.761, 3.759, 3.761, 3.771, 3.768, 3.764, 3.765, 3.761, 3.762, 3.765, 3.761, 3.747, 3.761, 3.742, 3.744, 3.739, 3.749, 3.744, 3.75, 3.746, 3.738, 3.752, 3.756, 3.769, 3.769, 3.764, 3.774, 3.772, 3.775, 3.8, 3.788, 3.793, 3.794, 3.793, 3.814, 3.817, 3.805, 3.802, 3.815, 3.806, 3.824, 3.829, 3.837, 3.842, 3.843, 3.851, 3.839, 3.833, 3.836, 3.834, 3.835, 3.839, 3.829, 3.838, 3.833, 3.832, 3.823, 3.84, 3.834, 3.845, 3.859, 3.853, 3.86, 3.875, 3.891, 3.913, 3.915, 3.929, 3.946, 3.964, 3.963, 3.988, 3.99, 4.002, 4.001, 4, 4.011, 4.019, 4.033, 4.02, 4.023, 4.038, 4.043, 4.042, 4.04, 4.048, 4.047, 4.04, 4.054, 4.072, 4.084, 4.11, 4.112, 4.125, 4.134, 4.139, 4.144, 4.15, 4.152, 4.151, 4.139, 4.143, 4.141, 4.142, 4.146, 4.146, 4.151, 4.153],
      "unit": "%",
      "digits": 3,
      "price": 4.153
    }
  ],
  "dominance": [
    {
      "label": "Bitcoin",
      "pct": 57.83,
      "color": "bitcoin"
    },
    {
      "label": "Ethereum",
      "pct": 13.12,
      "color": "ethereum"
    },
    {
      "label": "Others",
      "pct": 29.05,
      "color": "others"
    }
  ],
  "crypto": [
    {
      "ticker": "BTCUSD",
      "name": "Bitcoin",
      "logo": {
        "kind": "text",
        "text": "₿",
        "bg": "#f7931a"
      },
      "price": 117420,
      "changePct": 2.1,
      "unit": "USD"
    },
    {
      "ticker": "ETHUSD",
      "name": "Ethereum",
      "logo": {
        "kind": "text",
        "text": "Ξ",
        "bg": "#5b6ad0"
      },
      "price": 4215.6,
      "changePct": 3.4,
      "unit": "USD"
    }
  ],
  "commodities": [
    {
      "ticker": "CL1!",
      "name": "Light crude oil",
      "logo": {
        "kind": "icon",
        "icon": "droplet",
        "bg": "#0f0f0f"
      },
      "price": 62.41,
      "changePct": -0.8,
      "unit": "USD / barrel",
      "delayed": true
    },
    {
      "ticker": "NG1!",
      "name": "Natural gas",
      "logo": {
        "kind": "icon",
        "icon": "flame",
        "bg": "#2a8df5"
      },
      "price": 3.31,
      "changePct": 1.2,
      "unit": "USD / million BTUs",
      "delayed": true,
      "digits": 3
    },
    {
      "ticker": "GC1!",
      "name": "Gold",
      "logo": {
        "kind": "icon",
        "icon": "gold",
        "bg": "#e0a200"
      },
      "price": 3871.2,
      "changePct": 0.6,
      "unit": "USD / troy ounce",
      "delayed": true
    },
    {
      "ticker": "HG1!",
      "name": "Copper",
      "logo": {
        "kind": "icon",
        "icon": "copper",
        "bg": "#c2572b"
      },
      "price": 4.86,
      "changePct": -0.3,
      "unit": "USD / pound",
      "delayed": true,
      "digits": 4
    }
  ],
  "inflation": {
    "symbol": {
      "ticker": "USIRYY",
      "name": "US annual inflation rate",
      "price": 2.9,
      "changePct": 0
    },
    "bars": [3, 3.1, 2.8, 2.8, 2.5, 2.5, 3.3, 3.8, 4.2, 3.5, 3.4, 3.4],
    "rateLabel": "US interest rate",
    "stats": [
      {
        "label": "Actual",
        "value": "4.25%"
      },
      {
        "label": "Forecast",
        "value": "—"
      },
      {
        "label": "Next release",
        "value": "Oct 28, 2026"
      }
    ],
    "yMax": 4,
    "yTicks": [
      "4%",
      "2%",
      "0%"
    ],
    "xTicks": [
      {
        "at": 0,
        "label": "Sep"
      },
      {
        "at": 4,
        "label": "2026",
        "strong": true
      },
      {
        "at": 7,
        "label": "Apr"
      },
      {
        "at": 10,
        "label": "Jul"
      }
    ]
  }
};

// data/markets/crypto.json
export const crypto = {
  "id": "crypto",
  "title": "Crypto",
  "href": "/markets",
  "icon": { "kind": "text", "text": "₿", "bg": "#f7931a" },
  "trends": [
    { "ticker": "ZYRUSDT.P", "name": "ZYR / USD Stablecoin PERPETUAL CONTRACT", "logo": { "kind": "text", "text": "Z", "bg": "#53cbc8" } },
    { "ticker": "WVLUSDT", "name": "Wavel / USD Stablecoin", "logo": { "kind": "text", "text": "W", "bg": "#fc6432" } },
    { "ticker": "ELNUSDT.P", "name": "ELN / USD Stablecoin PERPETUAL CONTRACT", "logo": { "kind": "text", "text": "◆", "bg": "#836ef9" } },
    { "ticker": "OWLTUSDT.P", "name": "OWLT / USD Stablecoin PERPETUAL CONTRACT", "logo": { "kind": "text", "text": "O", "bg": "#0f0f0f" } },
    { "ticker": "CRTXUSDT", "name": "Cortexa / USD Stablecoin", "logo": { "kind": "text", "text": "C", "bg": "#1f2a7a" } }
  ],
  "ideas": [
    {
      "id": "cr-i1", "kind": "idea", "editorsPick": false, "boosts": 322, "comments": 44, "publishedAt": "2026-10-01T05:30:00Z", "direction": "long",
      "title": "BTC: holding the 114k shelf",
      "excerpt": "Bitcoin keeps closing above the 114k shelf after a sharp rejection from the highs. While that floor holds, the range favors another run at 118k; a daily close below it opens the way to 111k.",
      "author": "ClearCharts", "thumb": "/ideas/idea-04.png", "symbols": [{ "kind": "text", "text": "₿", "bg": "#f7931a" }]
    },
    {
      "id": "cr-i2", "kind": "idea", "editorsPick": false, "boosts": 211, "comments": 19, "publishedAt": "2026-10-01T02:30:00Z", "direction": "long",
      "title": "ETH/USDT: a pause inside the uptrend",
      "excerpt": "Ether has spent two weeks between 4,100 and 4,300 without losing its higher lows. A break above the range targets the previous high; below 4,100 the pause turns into a deeper pullback.",
      "author": "RangeRider", "thumb": "/ideas/idea-05.png", "symbols": [{ "kind": "text", "text": "Ξ", "bg": "#5b6ad0" }]
    },
    {
      "id": "cr-i3", "kind": "idea", "editorsPick": false, "boosts": 148, "comments": 11, "publishedAt": "2026-09-30T21:30:00Z", "direction": "short",
      "title": "BTC: sellers defend the highs again",
      "excerpt": "On the hourly chart the supply zone near the highs held for a third time and the short-term trend has turned down. A retest of 112k looks likely before buyers try again.",
      "author": "TrendTeller", "thumb": "/ideas/idea-06.png", "symbols": [{ "kind": "text", "text": "₿", "bg": "#f7931a" }]
    }
  ],
  "lists": [
    {
      "title": "Crypto gainers", "href": "/markets",
      "rows": [
        { "ticker": "ZYRUSDT", "name": "Zyral", "logo": { "kind": "text", "text": "Z", "bg": "#53cbc8" }, "changePct": 42.1 },
        { "ticker": "WVLUSDT", "name": "Wavel", "logo": { "kind": "text", "text": "W", "bg": "#fc6432" }, "changePct": 18.4 },
        { "ticker": "CRTXUSDT", "name": "Cortexa", "logo": { "kind": "text", "text": "C", "bg": "#1f2a7a" }, "changePct": 12.9 },
        { "ticker": "PXLRUSDT", "name": "Pixelar", "logo": { "kind": "text", "text": "P", "bg": "#0f0f0f" }, "changePct": 9.7 },
        { "ticker": "SYNQUSDT", "name": "Synqo", "logo": { "kind": "text", "text": "S", "bg": "#00f2fe", "fg": "#0f0f0f" }, "changePct": 8.1 },
        { "ticker": "ORBTUSDT", "name": "Orbita", "logo": { "kind": "text", "text": "O", "bg": "#4da2ff" }, "changePct": 6.3 }
      ],
      "seeAll": { "label": "See all crypto gainers", "href": "/markets" }
    },
    {
      "title": "Crypto losers", "href": "/markets",
      "rows": [
        { "ticker": "OWLTUSDT", "name": "Owlet", "logo": { "kind": "text", "text": "O", "bg": "#0f0f0f" }, "changePct": -21.6 },
        { "ticker": "ELNUSDT", "name": "Elanor", "logo": { "kind": "text", "text": "◆", "bg": "#836ef9" }, "changePct": -14.2 },
        { "ticker": "BLEPUSDT", "name": "Blep", "logo": { "kind": "text", "text": "B", "bg": "#3d8a2e" }, "changePct": -9.8 },
        { "ticker": "BNIEUSDT", "name": "beaniecat", "logo": { "kind": "text", "text": "B", "bg": "#b5835a" }, "changePct": -7.4 },
        { "ticker": "ARCWUSDT", "name": "Arcwell", "logo": { "kind": "text", "text": "A", "bg": "#2d374b" }, "changePct": -5.1 },
        { "ticker": "RSWYUSDT", "name": "Riseway", "logo": { "kind": "text", "text": "RW", "bg": "#ff0420" }, "changePct": -4.6 }
      ],
      "seeAll": { "label": "See all crypto losers", "href": "/markets" }
    }
  ],
  "newsTitle": "Crypto news",
  "news": []
};

// data/markets/forex.json
export const forex = {
  "id": "forex",
  "title": "Forex and currencies",
  "href": "/markets",
  "icon": { "kind": "icon", "icon": "globe", "bg": "#2962ff" },
  "trends": [
    { "ticker": "EURUSD", "name": "Euro / U.S. Dollar", "logo": { "kind": "flags", "countries": ["eu", "us"] } },
    { "ticker": "USDJPY", "name": "U.S. Dollar / Japanese Yen", "logo": { "kind": "flags", "countries": ["us", "jp"] } },
    { "ticker": "GBPUSD", "name": "British Pound / U.S. Dollar", "logo": { "kind": "flags", "countries": ["gb", "us"] } },
    { "ticker": "AUDUSD", "name": "Australian Dollar / U.S. Dollar", "logo": { "kind": "flags", "countries": ["au", "us"] } },
    { "ticker": "USDCHF", "name": "U.S. Dollar / Swiss Franc", "logo": { "kind": "flags", "countries": ["us", "ch"] } }
  ],
  "ideas": [
    {
      "id": "fx-i1", "kind": "idea", "editorsPick": false, "boosts": 203, "comments": 27, "publishedAt": "2026-10-01T05:20:00Z", "direction": "short",
      "title": "EUR/USD: the trendline finally gave way",
      "excerpt": "Six touches since April and now a daily close below. Measured move points to 1.1480; a close back above 1.1720 would invalidate.",
      "author": "PipPatrol", "thumb": "/ideas/idea-01.png", "symbols": [{ "kind": "flags", "countries": ["eu", "us"] }]
    },
    {
      "id": "fx-i2", "kind": "idea", "editorsPick": false, "boosts": 141, "comments": 16, "publishedAt": "2026-10-01T02:20:00Z", "direction": "long",
      "title": "USD/JPY: buying the dip into 147.50",
      "excerpt": "Rate differentials still favor the dollar and the BOJ is in no hurry. Expect intervention chatter near 150, but structure is higher lows all the way up.",
      "author": "TokyoTape", "thumb": "/ideas/idea-02.png", "symbols": [{ "kind": "flags", "countries": ["us", "jp"] }]
    },
    {
      "id": "fx-i3", "kind": "idea", "editorsPick": false, "boosts": 96, "comments": 9, "publishedAt": "2026-09-30T19:50:00Z", "direction": "long",
      "title": "GBP/USD: a base forming above 1.33",
      "excerpt": "Cable absorbed the gilt volatility without breaking the weekly support. Looking for a reclaim of 1.3450 to confirm the base.",
      "author": "CableCartel", "thumb": "/ideas/idea-03.png", "symbols": [{ "kind": "flags", "countries": ["gb", "us"] }]
    }
  ],
  "lists": [],
  "performance": [
    { "symbol": { "ticker": "EURUSD", "name": "Euro / U.S. Dollar", "logo": { "kind": "flags", "countries": ["eu", "us"] } }, "byPeriod": { "1D": -0.41, "1W": -1.2, "1M": -2.3, "3M": -0.8, "6M": 4.1, "YTD": 12.4, "1Y": 6.2, "5Y": -0.9, "All": 32.1 } },
    { "symbol": { "ticker": "JPYUSD", "name": "Japanese Yen / U.S. Dollar", "logo": { "kind": "flags", "countries": ["jp", "us"] } }, "byPeriod": { "1D": -0.54, "1W": -0.9, "1M": -1.8, "3M": -2.6, "6M": 1.2, "YTD": 5.1, "1Y": -2.3, "5Y": -28.4, "All": -42.0 } },
    { "symbol": { "ticker": "GBPUSD", "name": "British Pound / U.S. Dollar", "logo": { "kind": "flags", "countries": ["gb", "us"] } }, "byPeriod": { "1D": -0.35, "1W": -0.7, "1M": -1.1, "3M": 0.4, "6M": 3.8, "YTD": 7.6, "1Y": 1.9, "5Y": 4.2, "All": -18.5 } },
    { "symbol": { "ticker": "AUDUSD", "name": "Australian Dollar / U.S. Dollar", "logo": { "kind": "flags", "countries": ["au", "us"] } }, "byPeriod": { "1D": -0.03, "1W": 0.6, "1M": 1.2, "3M": 2.1, "6M": 6.4, "YTD": 7.0, "1Y": -3.1, "5Y": -7.8, "All": -12.6 } },
    { "symbol": { "ticker": "CHFUSD", "name": "Swiss Franc / U.S. Dollar", "logo": { "kind": "flags", "countries": ["ch", "us"] } }, "byPeriod": { "1D": -0.07, "1W": -0.3, "1M": -0.6, "3M": 1.1, "6M": 5.9, "YTD": 13.8, "1Y": 6.9, "5Y": 15.4, "All": 48.2 } },
    { "symbol": { "ticker": "CADUSD", "name": "Canadian Dollar / U.S. Dollar", "logo": { "kind": "flags", "countries": ["ca", "us"] } }, "byPeriod": { "1D": -0.1, "1W": -0.4, "1M": -0.9, "3M": -1.4, "6M": 2.6, "YTD": 3.4, "1Y": -2.8, "5Y": -4.6, "All": -9.1 } },
    { "symbol": { "ticker": "NZDUSD", "name": "New Zealand Dollar / U.S. Dollar", "logo": { "kind": "flags", "countries": ["nz", "us"] } }, "byPeriod": { "1D": -0.44, "1W": -1.1, "1M": -2.2, "3M": -3.0, "6M": 1.4, "YTD": 3.2, "1Y": -8.4, "5Y": -12.7, "All": -16.3 } },
    { "symbol": { "ticker": "CNYUSD", "name": "Chinese Yuan / U.S. Dollar", "logo": { "kind": "flags", "countries": ["cn", "us"] } }, "byPeriod": { "1D": 0.0, "1W": 0.2, "1M": 0.5, "3M": 1.3, "6M": 2.4, "YTD": 2.6, "1Y": 1.1, "5Y": -4.9, "All": -14.2 } }
  ],
  "newsTitle": "Forex news",
  "news": []
};

// data/markets/futures.json
export const futures = {
  "id": "futures",
  "title": "Futures and commodities",
  "href": "/markets",
  "icon": { "kind": "icon", "icon": "barrel", "bg": "#3d3d3d" },
  "trends": [
    { "ticker": "GC1!", "name": "Gold Futures", "logo": { "kind": "icon", "icon": "gold", "bg": "#e0a200" } },
    { "ticker": "CL1!", "name": "Light Crude Oil Futures", "logo": { "kind": "icon", "icon": "droplet", "bg": "#0f0f0f" } },
    { "ticker": "ES1!", "name": "Mini US 500 Futures", "logo": { "kind": "text", "text": "500", "bg": "#cc2f3c" } },
    { "ticker": "NG1!", "name": "Natural Gas Futures", "logo": { "kind": "icon", "icon": "flame", "bg": "#2a8df5" } },
    { "ticker": "SI1!", "name": "Silver Futures", "logo": { "kind": "text", "text": "Ag", "bg": "#9c9c9c" } }
  ],
  "ideas": [
    {
      "id": "fu-i1", "kind": "idea", "editorsPick": false, "boosts": 176, "comments": 22, "publishedAt": "2026-10-01T05:40:00Z", "direction": "long",
      "title": "Gold: 4,000 is a magnet, not a ceiling",
      "excerpt": "Momentum has not diverged once since the summer breakout. Pullbacks to the 10-day have been bought every time. Target 4,050, then reassess.",
      "author": "MetalsDesk", "thumb": "/ideas/idea-07.png", "symbols": [{ "kind": "icon", "icon": "gold", "bg": "#e0a200" }]
    },
    {
      "id": "fu-i2", "kind": "idea", "editorsPick": false, "boosts": 128, "comments": 13, "publishedAt": "2026-10-01T01:10:00Z", "direction": "short",
      "title": "Crude: the range is the trade",
      "excerpt": "WTI has spent eight weeks between 60 and 66. Until OPEC+ changes its tune, selling the top of the range with a tight stop has paid every time.",
      "author": "BarrelCount", "thumb": "/ideas/idea-08.png", "symbols": [{ "kind": "icon", "icon": "droplet", "bg": "#0f0f0f" }]
    },
    {
      "id": "fu-i3", "kind": "idea", "editorsPick": false, "boosts": 84, "comments": 7, "publishedAt": "2026-09-30T20:30:00Z", "direction": "long",
      "title": "ES: quarter-end flows and the gap above",
      "excerpt": "Mini futures left an unfilled gap at 6,740. Dealers are long gamma into the print, which should keep dips shallow until Friday's payrolls.",
      "author": "GammaGuide", "thumb": "/ideas/idea-09.png", "symbols": [{ "kind": "text", "text": "500", "bg": "#cc2f3c" }]
    }
  ],
  "lists": [
    {
      "title": "Energy futures", "href": "/markets",
      "rows": [
        { "ticker": "CL1!", "name": "Light Crude Oil", "logo": { "kind": "icon", "icon": "droplet", "bg": "#0f0f0f" }, "price": 62.41, "changePct": -0.8 },
        { "ticker": "BRN1!", "name": "Brent Crude Oil", "logo": { "kind": "icon", "icon": "droplet", "bg": "#2e2e2e" }, "price": 66.12, "changePct": -0.6 },
        { "ticker": "NG1!", "name": "Natural Gas", "logo": { "kind": "icon", "icon": "flame", "bg": "#2a8df5" }, "price": 3.31, "changePct": 4.2 },
        { "ticker": "RB1!", "name": "RBOB Gasoline", "logo": { "kind": "icon", "icon": "droplet", "bg": "#f23645" }, "price": 1.92, "changePct": -1.1 },
        { "ticker": "HO1!", "name": "Heating Oil", "logo": { "kind": "icon", "icon": "droplet", "bg": "#ff9800" }, "price": 2.28, "changePct": -0.4 },
        { "ticker": "TTF1!", "name": "Dutch TTF Gas", "logo": { "kind": "icon", "icon": "flame", "bg": "#1a9c5a" }, "price": 32.4, "changePct": 1.7 }
      ],
      "seeAll": { "label": "See all energy futures", "href": "/markets" }
    },
    {
      "title": "Metals futures", "href": "/markets",
      "rows": [
        { "ticker": "GC1!", "name": "Gold", "logo": { "kind": "icon", "icon": "gold", "bg": "#e0a200" }, "price": 3871.2, "changePct": 0.6 },
        { "ticker": "SI1!", "name": "Silver", "logo": { "kind": "text", "text": "Ag", "bg": "#9c9c9c" }, "price": 47.1, "changePct": 1.4 },
        { "ticker": "HG1!", "name": "Copper", "logo": { "kind": "icon", "icon": "copper", "bg": "#c2572b" }, "price": 4.86, "changePct": -0.3 },
        { "ticker": "PL1!", "name": "Platinum", "logo": { "kind": "text", "text": "Pt", "bg": "#636363" }, "price": 1588.4, "changePct": 2.2 },
        { "ticker": "PA1!", "name": "Palladium", "logo": { "kind": "text", "text": "Pd", "bg": "#4a4a4a" }, "price": 1264.5, "changePct": 1.1 },
        { "ticker": "ALI1!", "name": "Aluminum", "logo": { "kind": "text", "text": "Al", "bg": "#808080" }, "price": 2674.0, "changePct": 0.8 }
      ],
      "seeAll": { "label": "See all metals futures", "href": "/markets" }
    }
  ],
  "newsTitle": "Futures news",
  "news": []
};

// data/markets/us-stocks.json
export const usStocks = {
  "id": "us-stocks",
  "title": "US stocks",
  "href": "/markets",
  "icon": { "kind": "flag", "country": "us" },
  "trends": [
    { "ticker": "MVRX", "name": "Mervex Memory Technologies, Inc.", "logo": { "kind": "text", "text": "MV", "bg": "#1f3a7a" } },
    { "ticker": "GLVC", "name": "Galvan Holdings Inc Class C", "logo": { "kind": "text", "text": "G", "bg": "#4285f4" } },
    { "ticker": "HLVN", "name": "Halvorn Enterprise Company", "logo": { "kind": "text", "text": "H", "bg": "#01a982" } },
    { "ticker": "TGRV", "name": "The Grove Essentials Group", "logo": { "kind": "text", "text": "TG", "bg": "#2e2e2e" } },
    { "ticker": "TLRN", "name": "Talern Medical, Inc.", "logo": { "kind": "text", "text": "T", "bg": "#8c8c8c" } }
  ],
  "ideas": [
    {
      "id": "us-i1", "kind": "idea", "editorsPick": false, "boosts": 254, "comments": 31, "publishedAt": "2026-10-01T05:00:00Z", "direction": "long",
      "title": "RDGL: breakout or blow-off?",
      "excerpt": "Two strong legs up have put the bulls in charge, but the move still counts as three waves. Holding above the last breakout keeps the trend intact; losing it would make this a blow-off top.",
      "author": "WaveCounter", "thumb": "/ideas/idea-01.png", "symbols": [{ "kind": "text", "text": "R", "bg": "#ff6a00" }]
    },
    {
      "id": "us-i2", "kind": "idea", "editorsPick": false, "boosts": 189, "comments": 14, "publishedAt": "2026-10-01T03:00:00Z", "direction": "long",
      "title": "AVRN: the rising trendline still holds",
      "excerpt": "Avren keeps printing higher highs and higher lows along its rising trendline. The liquidity above 380 is the obvious magnet; a close below the line would put that view on hold.",
      "author": "LiquidityLens", "thumb": "/ideas/idea-02.png", "symbols": [{ "kind": "text", "text": "A", "bg": "#0f0f0f" }]
    },
    {
      "id": "us-i3", "kind": "idea", "editorsPick": false, "boosts": 97, "comments": 8, "publishedAt": "2026-09-30T22:00:00Z", "direction": "long",
      "title": "WRDN: a textbook base after the IPO",
      "excerpt": "An inverse head and shoulders is forming right at the IPO price, with the stock resting on its moving averages on light volume. A push through the neckline would confirm the base.",
      "author": "PatternPilot", "thumb": "/ideas/idea-03.png", "symbols": [{ "kind": "text", "text": "W", "bg": "#ff9800" }]
    }
  ],
  "lists": [
    {
      "title": "Highest volume stocks", "href": "/markets",
      "rows": [
        { "ticker": "MVRX", "name": "Mervex Memory Technologies, Inc.", "logo": { "kind": "text", "text": "MV", "bg": "#1f3a7a" } },
        { "ticker": "NVRA", "name": "Novara Corporation", "logo": { "kind": "text", "text": "N", "bg": "#76b900" } },
        { "ticker": "AVRN", "name": "Avren Inc.", "logo": { "kind": "text", "text": "A", "bg": "#0f0f0f" } },
        { "ticker": "MIRL", "name": "Mirelo Platforms, Inc.", "logo": { "kind": "text", "text": "M", "bg": "#0866ff" } },
        { "ticker": "MRLW", "name": "Marlow Systems Corporation", "logo": { "kind": "text", "text": "MS", "bg": "#737373" } },
        { "ticker": "TLVO", "name": "Teluvo, Inc.", "logo": { "kind": "text", "text": "T", "bg": "#e82127" } }
      ],
      "seeAll": { "label": "See all most actively traded stocks", "href": "/markets" }
    },
    {
      "title": "Most volatile stocks", "href": "/markets",
      "rows": [
        { "ticker": "LRVX", "name": "Larvex Corporation", "logo": { "kind": "text", "text": "L", "bg": "#2962ff" } },
        { "ticker": "NXFR", "name": "Nexfera Group Limited", "logo": { "kind": "text", "text": "N", "bg": "#8c8c8c" } },
        { "ticker": "TGRV", "name": "The Grove Essentials Group", "logo": { "kind": "text", "text": "TG", "bg": "#2e2e2e" } },
        { "ticker": "CDMT", "name": "Cadmere Media & Community Trust", "logo": { "kind": "text", "text": "C", "bg": "#5a3b1a" } },
        { "ticker": "GVN", "name": "Gavion Energy Technology", "logo": { "kind": "text", "text": "G", "bg": "#8c8c8c" } },
        { "ticker": "CHLA", "name": "Chalice Agents Corporation", "logo": { "kind": "text", "text": "C", "bg": "#8c8c8c" } }
      ],
      "seeAll": { "label": "See all stocks with biggest price changes", "href": "/markets" }
    }
  ],
  "gainers": {
    "regular": [
      { "ticker": "LRVX", "name": "Larvex Corporation", "logo": { "kind": "text", "text": "L", "bg": "#2962ff" }, "price": 24.18, "changePct": 31.4 },
      { "ticker": "ARVB", "name": "Arvelle Bio, Inc.", "logo": { "kind": "text", "text": "A", "bg": "#089981" }, "price": 41.02, "changePct": 18.9 },
      { "ticker": "RDGL", "name": "Ridgeline Platforms, Inc.", "logo": { "kind": "text", "text": "R", "bg": "#ff6a00" }, "price": 19.77, "changePct": 12.6 },
      { "ticker": "WRDN", "name": "Wardane Holding Corp.", "logo": { "kind": "text", "text": "W", "bg": "#ff9800" }, "price": 38.9, "changePct": 9.8 },
      { "ticker": "HLVN", "name": "Halvorn Enterprise", "logo": { "kind": "text", "text": "H", "bg": "#01a982" }, "price": 25.31, "changePct": 7.2 }
    ],
    "preMarket": [
      { "ticker": "NRLO", "name": "Norlo, Inc.", "logo": { "kind": "text", "text": "N", "bg": "#0f0f0f" }, "price": 74.3, "changePct": 6.1 },
      { "ticker": "ALDM", "name": "Aldryn Micro Devices", "logo": { "kind": "text", "text": "A", "bg": "#ed1c24" }, "price": 168.2, "changePct": 3.4 },
      { "ticker": "BWNG", "name": "The Brightwing Company", "logo": { "kind": "text", "text": "B", "bg": "#0a66c2" }, "price": 221.5, "changePct": 2.9 },
      { "ticker": "CRTW", "name": "Cartwell Wholesale", "logo": { "kind": "text", "text": "C", "bg": "#e31837" }, "price": 942.1, "changePct": 1.8 },
      { "ticker": "MVRX", "name": "Mervex Memory Technologies, Inc.", "logo": { "kind": "text", "text": "MV", "bg": "#1f3a7a" }, "price": 171.4, "changePct": 1.2 }
    ]
  },
  "losers": {
    "regular": [
      { "ticker": "NXFR", "name": "Nexfera Group Limited", "logo": { "kind": "text", "text": "N", "bg": "#8c8c8c" }, "price": 0.84, "changePct": -27.3 },
      { "ticker": "CDMT", "name": "Cadmere Media & Community Trust", "logo": { "kind": "text", "text": "C", "bg": "#5a3b1a" }, "price": 2.11, "changePct": -19.6 },
      { "ticker": "GVN", "name": "Gavion Energy Technology", "logo": { "kind": "text", "text": "G", "bg": "#8c8c8c" }, "price": 3.42, "changePct": -15.2 },
      { "ticker": "CHLA", "name": "Chalice Agents Corporation", "logo": { "kind": "text", "text": "C", "bg": "#8c8c8c" }, "price": 1.07, "changePct": -12.8 },
      { "ticker": "STBR", "name": "Stonebrew Corporation", "logo": { "kind": "text", "text": "S", "bg": "#00704a" }, "price": 83.6, "changePct": -4.1 }
    ],
    "preMarket": [
      { "ticker": "TLVO", "name": "Teluvo, Inc.", "logo": { "kind": "text", "text": "T", "bg": "#e82127" }, "price": 428.7, "changePct": -2.4 },
      { "ticker": "MIRL", "name": "Mirelo Platforms, Inc.", "logo": { "kind": "text", "text": "M", "bg": "#0866ff" }, "price": 731.2, "changePct": -1.6 },
      { "ticker": "GSG", "name": "The Garnet Strand Group", "logo": { "kind": "text", "text": "GS", "bg": "#7399c6" }, "price": 784.5, "changePct": -1.1 },
      { "ticker": "JVK", "name": "Jorvik Capital & Co.", "logo": { "kind": "text", "text": "J", "bg": "#5a3b1a" }, "price": 312.3, "changePct": -0.9 },
      { "ticker": "XNR", "name": "Xenara Oil Corporation", "logo": { "kind": "text", "text": "X", "bg": "#f23645" }, "price": 112.8, "changePct": -0.7 }
    ]
  },
  "earnings": [
    { "symbol": { "ticker": "AQLT", "name": "Aqualite Inc.", "logo": { "kind": "text", "text": "A", "bg": "#3d3d3d" } }, "when": "Today", "session": "pre", "actual": 5.77, "estimate": 5.57, "currency": "USD" },
    { "symbol": { "ticker": "MRBY", "name": "Morrowby & Company, Incorporated", "logo": { "kind": "text", "text": "Mo", "bg": "#c8102e" } }, "when": "Today", "session": "pre", "actual": 0.86, "estimate": 0.76, "currency": "USD" },
    { "symbol": { "ticker": "ARDC", "name": "Ardent Consulting plc", "logo": { "kind": "text", "text": ">", "bg": "#a100ff" } }, "when": "Today", "session": "pre", "actual": 3.03, "estimate": 3.18, "currency": "USD" },
    { "symbol": { "ticker": "VLMR", "name": "Valmora Auto Ltd.", "logo": { "kind": "text", "text": "V", "bg": "#4a5a7a" } }, "when": "Today", "session": "after", "actual": null, "estimate": -0.27, "currency": "USD" }
  ],
  "ipos": [
    { "symbol": { "ticker": "ARCLIGHT", "name": "Arclight Labs PBC", "logo": { "kind": "text", "text": "A", "bg": "#d97757" } }, "exchange": "NOVEX", "offerPrice": null, "date": "2026-10-14" },
    { "symbol": { "ticker": "VANTIRO", "name": "Vantiro Group", "logo": { "kind": "text", "text": "V", "bg": "#0f0f0f" } }, "exchange": "UNEX", "offerPrice": null, "date": "2026-10-16" },
    { "symbol": { "ticker": "HALCYARD", "name": "Halcyard Industries", "logo": { "kind": "text", "text": "HA", "bg": "#2e2e2e" } }, "exchange": "UNEX", "offerPrice": "48.00 USD", "date": "2026-10-21" },
    { "symbol": { "ticker": "LEDGERLY", "name": "Ledgerly, Inc.", "logo": { "kind": "text", "text": "L", "bg": "#635bff" } }, "exchange": "NOVEX", "offerPrice": null, "date": "2026-10-28" }
  ],
  "newsTitle": "US stocks news",
  "news": []
};

// data/news.json
export const news = {
  "top": [
    { "id": "n1", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Stocks edge higher as investors weigh the latest round of Fed speakers before Friday's jobs report", "publishedAt": "2026-10-01T06:20:00Z" },
    { "id": "n2", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Gold extends record run as central banks keep buying and real yields drift lower", "publishedAt": "2026-10-01T05:50:00Z" },
    { "id": "n3", "source": "CapWire", "sourceLogo": { "kind": "text", "text": "C", "bg": "#0a66c2" }, "headline": "Mervex shares slip despite record HBM revenue; analysts point to a stretched valuation", "publishedAt": "2026-10-01T05:05:00Z" },
    { "id": "n4", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Oil steadies near $62 as OPEC+ signals another modest supply increase for November", "publishedAt": "2026-10-01T04:30:00Z" },
    { "id": "n5", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "What to watch today: ISM services, Fed speakers and the start of Q3 earnings previews", "publishedAt": "2026-10-01T04:00:00Z" },
    { "id": "n6", "source": "Finance Tribune", "sourceLogo": { "kind": "text", "text": "FT", "bg": "#fcd0b1", "fg": "#0f0f0f" }, "headline": "European banks rally after ECB officials hint the rate-cutting cycle is nearly complete", "publishedAt": "2026-10-01T03:40:00Z" },
    { "id": "n7", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Bitcoin holds above $115,000 as spot ETF inflows return for a fourth straight session", "publishedAt": "2026-10-01T03:10:00Z" },
    { "id": "n8", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Yen weakens past 149 as the BOJ keeps policy on hold and warns on wage growth", "publishedAt": "2026-10-01T02:45:00Z" },
    { "id": "n9", "source": "Westbrook", "sourceLogo": { "kind": "text", "text": "W", "bg": "#0f0f0f" }, "headline": "Novara, Marlow and the $100 billion question hanging over the AI build-out", "publishedAt": "2026-10-01T02:00:00Z" },
    { "id": "n10", "source": "CapWire", "sourceLogo": { "kind": "text", "text": "C", "bg": "#0a66c2" }, "headline": "Treasury yields tick higher ahead of a heavy week of auctions and the September payrolls report", "publishedAt": "2026-10-01T01:30:00Z" },
    { "id": "n11", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Copper climbs to a six-week high on Chilean supply worries and firmer Chinese demand data", "publishedAt": "2026-10-01T00:50:00Z" },
    { "id": "n12", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Earnings season preview: the five charts that matter most going into Q3 reports", "publishedAt": "2026-09-30T23:30:00Z" }
  ],
  "stocks": [
    { "id": "s1", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Avren supplier shares climb after a report of stronger-than-expected Avren 18 orders", "publishedAt": "2026-10-01T06:00:00Z" },
    { "id": "s2", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Teluvo deliveries beat a lowered bar; the stock's reaction says expectations were lower still", "publishedAt": "2026-10-01T05:20:00Z" },
    { "id": "s3", "source": "CapWire", "sourceLogo": { "kind": "text", "text": "C", "bg": "#0a66c2" }, "headline": "Norlo jumps as turnaround plan shows early traction in North America", "publishedAt": "2026-10-01T04:45:00Z" },
    { "id": "s4", "source": "Westbrook", "sourceLogo": { "kind": "text", "text": "W", "bg": "#0f0f0f" }, "headline": "Big banks prepare investors for softer trading revenue in the third quarter", "publishedAt": "2026-10-01T04:00:00Z" },
    { "id": "s5", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Small caps lead for a third day as rate-cut bets broaden the rally", "publishedAt": "2026-10-01T03:20:00Z" },
    { "id": "s6", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Brightwing wins a 60-jet order from a Gulf carrier, its largest this year", "publishedAt": "2026-10-01T02:30:00Z" },
    { "id": "s7", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Aldryn shares rise on a new data-center partnership announcement", "publishedAt": "2026-10-01T01:50:00Z" },
    { "id": "s8", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Mirelo's capex guidance is now the number every AI investor is watching", "publishedAt": "2026-10-01T01:00:00Z" },
    { "id": "s9", "source": "CapWire", "sourceLogo": { "kind": "text", "text": "C", "bg": "#0a66c2" }, "headline": "Cartwell membership fee hike lands with little pushback from shoppers", "publishedAt": "2026-10-01T00:30:00Z" },
    { "id": "s10", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Dividend aristocrats quietly hit a record as the market rotates toward quality", "publishedAt": "2026-09-30T23:00:00Z" },
    { "id": "s11", "source": "Westbrook", "sourceLogo": { "kind": "text", "text": "W", "bg": "#0f0f0f" }, "headline": "Stonebrew closes stores and cuts jobs in a sweeping reset under its new CEO", "publishedAt": "2026-09-30T22:00:00Z" },
    { "id": "s12", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Lithium miners surge as prices rebound from a two-year slump", "publishedAt": "2026-09-30T21:00:00Z" }
  ],
  "crypto": [
    { "id": "c1", "source": "Chain Daily", "sourceLogo": { "kind": "text", "text": "CD", "bg": "#f7931a" }, "headline": "Bitcoin ETF inflows top $1.2 billion in a week as institutions return", "publishedAt": "2026-10-01T06:10:00Z" },
    { "id": "c2", "source": "Token Brief", "sourceLogo": { "kind": "text", "text": "TB", "bg": "#0f0f0f" }, "headline": "Ethereum staking queue grows to its longest since the Shanghai upgrade", "publishedAt": "2026-10-01T05:30:00Z" },
    { "id": "c3", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Stablecoin supply crosses $300 billion as payment firms roll out new rails", "publishedAt": "2026-10-01T04:50:00Z" },
    { "id": "c4", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "A rival layer-1's network revenue overtakes Ethereum's for a second month", "publishedAt": "2026-10-01T04:00:00Z" },
    { "id": "c5", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Tokenized treasuries pass $10 billion as asset managers expand on-chain funds", "publishedAt": "2026-10-01T03:15:00Z" },
    { "id": "c6", "source": "Chain Daily", "sourceLogo": { "kind": "text", "text": "CD", "bg": "#f7931a" }, "headline": "Miners' reserves fall to a five-year low after the halving squeezes margins", "publishedAt": "2026-10-01T02:30:00Z" },
    { "id": "c7", "source": "Token Brief", "sourceLogo": { "kind": "text", "text": "TB", "bg": "#0f0f0f" }, "headline": "A major exchange lists its first tokenized stock pairs for European users", "publishedAt": "2026-10-01T01:40:00Z" },
    { "id": "c8", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Regulators finalize stablecoin rules, setting a 2027 compliance deadline", "publishedAt": "2026-10-01T00:50:00Z" },
    { "id": "c9", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Funding rates reset: what the derivatives market says about the next leg", "publishedAt": "2026-09-30T23:20:00Z" },
    { "id": "c10", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Crypto treasuries at listed companies now hold 4% of all bitcoin", "publishedAt": "2026-09-30T22:10:00Z" },
    { "id": "c11", "source": "Chain Daily", "sourceLogo": { "kind": "text", "text": "CD", "bg": "#f7931a" }, "headline": "Layer-2 fees drop 80% after the latest data-availability upgrade", "publishedAt": "2026-09-30T21:00:00Z" },
    { "id": "c12", "source": "Token Brief", "sourceLogo": { "kind": "text", "text": "TB", "bg": "#0f0f0f" }, "headline": "DEX volumes hit a monthly record as perpetuals move on-chain", "publishedAt": "2026-09-30T20:00:00Z" }
  ],
  "futures": [
    { "id": "f1", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Brent holds near $66 as traders weigh OPEC+ supply against softer Chinese imports", "publishedAt": "2026-10-01T06:00:00Z" },
    { "id": "f2", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Gold's record run draws the biggest ETF inflows in three years", "publishedAt": "2026-10-01T05:10:00Z" },
    { "id": "f3", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Wheat slides to a five-year low on bumper Black Sea harvests", "publishedAt": "2026-10-01T04:20:00Z" },
    { "id": "f4", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Natural gas futures jump 4% as early cold forecasts hit the Midwest", "publishedAt": "2026-10-01T03:30:00Z" },
    { "id": "f5", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Copper's six-week high: supply disruptions meet a restocking cycle", "publishedAt": "2026-10-01T02:40:00Z" },
    { "id": "f6", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Silver outpaces gold this quarter as industrial demand adds to the bid", "publishedAt": "2026-10-01T01:50:00Z" },
    { "id": "f7", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Coffee futures spike as Brazil's frost damage comes into focus", "publishedAt": "2026-10-01T01:00:00Z" },
    { "id": "f8", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "US 500 futures flat before the open as the market waits on ISM services", "publishedAt": "2026-10-01T00:10:00Z" },
    { "id": "f9", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Cocoa retreats from records as West African weather improves", "publishedAt": "2026-09-30T23:00:00Z" },
    { "id": "f10", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Aluminum rises as European smelters curb output on power costs", "publishedAt": "2026-09-30T22:00:00Z" },
    { "id": "f11", "source": "Delta Journal", "sourceLogo": { "kind": "text", "text": "DJ", "bg": "#1f1f1f" }, "headline": "Soybeans gain on fresh Chinese purchases after trade talks resume", "publishedAt": "2026-09-30T21:00:00Z" },
    { "id": "f12", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Volatility futures curve flattens: hedging demand fades into quarter-end", "publishedAt": "2026-09-30T20:00:00Z" }
  ],
  "forex": [
    { "id": "x1", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Dollar firms for a fourth day as traders trim bets on an October rate cut", "publishedAt": "2026-10-01T06:05:00Z" },
    { "id": "x2", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Yen slides past 149 as BOJ holds and signals patience on the next hike", "publishedAt": "2026-10-01T05:15:00Z" },
    { "id": "x3", "source": "FX Pulse", "sourceLogo": { "kind": "text", "text": "FX", "bg": "#1a9c5a" }, "headline": "EUR/USD tests 1.16 as eurozone inflation cools to 1.9%", "publishedAt": "2026-10-01T04:25:00Z" },
    { "id": "x4", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "GBP/USD steadies after a volatile week for gilts", "publishedAt": "2026-10-01T03:35:00Z" },
    { "id": "x5", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Aussie dips despite RBA hike as iron ore slumps", "publishedAt": "2026-10-01T02:45:00Z" },
    { "id": "x6", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Swiss franc hits a record on safe-haven flows; SNB warns on strength", "publishedAt": "2026-10-01T01:55:00Z" },
    { "id": "x7", "source": "FX Pulse", "sourceLogo": { "kind": "text", "text": "FX", "bg": "#1a9c5a" }, "headline": "USD/CAD climbs as oil weakens and Canadian GDP misses", "publishedAt": "2026-10-01T01:05:00Z" },
    { "id": "x8", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Emerging-market currencies: who benefits from a softer Fed path", "publishedAt": "2026-10-01T00:15:00Z" },
    { "id": "x9", "source": "Ridgeway", "sourceLogo": { "kind": "text", "text": "R", "bg": "#ff8000" }, "headline": "Yuan strengthens to a one-year high on export data and PBOC fixings", "publishedAt": "2026-09-30T23:05:00Z" },
    { "id": "x10", "source": "Baystone", "sourceLogo": { "kind": "text", "text": "B", "bg": "#0f0f0f" }, "headline": "Kiwi outperforms as New Zealand's dairy prices rebound", "publishedAt": "2026-09-30T22:05:00Z" },
    { "id": "x11", "source": "FX Pulse", "sourceLogo": { "kind": "text", "text": "FX", "bg": "#1a9c5a" }, "headline": "Options market prices the busiest week for USD/JPY since July", "publishedAt": "2026-09-30T21:05:00Z" },
    { "id": "x12", "source": "Marketly", "sourceLogo": { "kind": "text", "text": "M", "bg": "#2962ff" }, "headline": "Why the dollar smile is back: a quick guide to the current regime", "publishedAt": "2026-09-30T20:05:00Z" }
  ]
};

// data/plans.json
export const plans = {
  "plans": [
    { "id": "starter", "name": "Starter", "monthly": 12.49, "yearly": 10.49, "tagline": "For the trader who is getting serious.", "features": ["2 charts per layout", "5 indicators per chart", "25 price alerts", "5K historical bars", "Volume profile", "Ad-free experience"] },
    { "id": "trader", "name": "Trader", "monthly": 24.99, "yearly": 20.99, "tagline": "More screens, more signals, more speed.", "features": ["4 charts per layout", "12 indicators per chart", "150 price alerts", "15K historical bars", "Custom timeframes", "Market replay on intraday", "Multiple watchlists"], "highlighted": true },
    { "id": "pro", "name": "Pro", "monthly": 49.99, "yearly": 41.99, "tagline": "The full terminal for professionals.", "features": ["6 charts per layout", "30 indicators per chart", "500 price alerts", "30K historical bars", "Seconds charts", "Alerts that never expire", "Priority support"] },
    { "id": "elite", "name": "Elite", "monthly": 149.99, "yearly": 125.99, "tagline": "Every tool, no limits.", "features": ["12 charts per layout", "60 indicators per chart", "1500 price alerts", "50K historical bars", "Tick charts", "Dedicated servers", "Early access to features"] }
  ],
  "comparison": [
    { "feature": "Charts per layout", "values": ["2", "4", "6", "12"] },
    { "feature": "Indicators per chart", "values": ["5", "12", "30", "60"] },
    { "feature": "Price alerts", "values": ["25", "150", "500", "1500"] },
    { "feature": "Historical bars", "values": ["5K", "15K", "30K", "50K"] },
    { "feature": "Custom timeframes", "values": ["—", "✓", "✓", "✓"] },
    { "feature": "Seconds charts", "values": ["—", "—", "✓", "✓"] },
    { "feature": "Tick charts", "values": ["—", "—", "—", "✓"] },
    { "feature": "Market replay", "values": ["Daily", "Intraday", "Intraday", "Intraday"] },
    { "feature": "Volume profile", "values": ["✓", "✓", "✓", "✓"] },
    { "feature": "Export chart data", "values": ["—", "✓", "✓", "✓"] },
    { "feature": "Priority support", "values": ["—", "—", "✓", "✓"] },
    { "feature": "Dedicated servers", "values": ["—", "—", "—", "✓"] }
  ],
  "faq": [
    { "q": "Can I try a plan before paying?", "a": "Yes. Every paid plan starts with a 30-day free trial. You can cancel at any time during the trial and you won't be charged." },
    { "q": "What happens when I downgrade?", "a": "Your plan changes at the end of the current billing period. Charts, alerts and layouts above the new plan's limits are kept but become read-only until you remove some." },
    { "q": "Do you offer refunds?", "a": "Yearly plans can be refunded within 14 days of purchase. Monthly plans are not refundable, but you keep access until the period ends." },
    { "q": "Is market data included?", "a": "Delayed data for every exchange is included in all plans. Real-time data for specific exchanges is sold separately, priced by the exchange." },
    { "q": "Can I pay with crypto?", "a": "Yearly plans can be paid in major stablecoins. Monthly plans require a card." }
  ]
};

// data/search.json
export const search = {
  "tabs": ["All", "Stocks", "Funds", "Futures", "Forex", "Crypto", "Indices", "Bonds", "Economy"],
  "recent": [
    { "ticker": "US500", "name": "US 500", "exchange": "MKLY", "logo": { "kind": "text", "text": "500", "bg": "#cc2f3c" } },
    { "ticker": "BTCUSD", "name": "Bitcoin / U.S. Dollar", "exchange": "CRYPTEX", "logo": { "kind": "text", "text": "₿", "bg": "#f7931a" } },
    { "ticker": "EURUSD", "name": "Euro / U.S. Dollar", "exchange": "FX", "logo": { "kind": "flags", "countries": ["eu", "us"] } }
  ],
  "trending": [
    { "ticker": "NVRA", "name": "Novara Corporation", "exchange": "NOVEX", "logo": { "kind": "text", "text": "N", "bg": "#76b900" } },
    { "ticker": "MVRX", "name": "Mervex Memory Technologies, Inc.", "exchange": "NOVEX", "logo": { "kind": "text", "text": "MV", "bg": "#1f3a7a" } },
    { "ticker": "TLVO", "name": "Teluvo, Inc.", "exchange": "NOVEX", "logo": { "kind": "text", "text": "T", "bg": "#e82127" } },
    { "ticker": "GC1!", "name": "Gold Futures", "exchange": "METEX", "logo": { "kind": "icon", "icon": "gold", "bg": "#e0a200" } },
    { "ticker": "ETHUSD", "name": "Ethereum / U.S. Dollar", "exchange": "TOKENHUB", "logo": { "kind": "text", "text": "Ξ", "bg": "#5b6ad0" } },
    { "ticker": "USDJPY", "name": "U.S. Dollar / Japanese Yen", "exchange": "FX", "logo": { "kind": "flags", "countries": ["us", "jp"] } },
    { "ticker": "US10Y", "name": "US Government Bonds 10 YR Yield", "exchange": "XMKT", "logo": { "kind": "flag", "country": "us" } },
    { "ticker": "AVRN", "name": "Avren Inc.", "exchange": "NOVEX", "logo": { "kind": "text", "text": "A", "bg": "#0f0f0f" } }
  ]
};
