import type { BuildContext } from "@/lib/data/build/context"
import { money } from "@/lib/data/seed"
import type {
  BondHolding,
  BondRating,
  BondType,
  CryptoCategory,
  CryptoHolding,
  EquityHolding,
  EquitySector,
  FnoPosition,
  FnoSegment,
  FundCategory,
  FundHolding,
  FundSector,
  OiChange,
  PayoutType,
  WatchItem,
} from "@/types/finance"

/**
 * Investments (§12.9–§12.14). Every company, fund, coin, index and ticker is invented. Each book is built so its
 * totals land on the brief's targets for Holdings: one "balancing" holding takes whatever return makes the current
 * value add up, and another takes the day's change, so the KPIs (computed from the holdings) come out right.
 */

const round6 = (value: number) => Math.round(value * 1e6) / 1e6
const round3 = (value: number) => Math.round(value * 1e3) / 1e3

// ---------------------------------------------------------------------------------------------------------------
// Equities: invested $106.65K · current $119.61K · day −$1.09K

type EquitySeed = [name: string, ticker: string, sector: EquitySector, country: string, invested: number, ret: number | null, price: number, day: number | null, boughtDaysAgo: number]

const equitySeeds: EquitySeed[] = [
  ["Payloop", "PYLP", "Technology", "US", 8400, -16.42, 68.4, -1.9, 610],
  ["Quantara Health", "QTRH", "Healthcare", "US", 7900, 18.4, 152.3, -0.6, 880],
  ["Pomona Devices", "PMNA", "Technology", "US", 6000, 37.6, 228.1, -1.2, 1320],
  ["Socialis", "SCLS", "Telecommunication", "US", 4000, 76.9, 590.5, -1.6, 1010],
  ["Cobalt Systems", "CBSY", "Technology", "US", 10600, 22.1, 512.3, -0.8, 1180],
  ["Voltaic Semiconductor", "VLTC", "Technology", "US", 12900, null, 141.2, -2.4, 240],
  ["Halcyon Tech 100 ETF", "HTCX", "ETF", "US", 5000, 55.48, 498.6, -1.1, 1390],
  ["Halcyon Total Market ETF", "HLTM", "ETF", "US", 9700, 33.07, 538.2, null, 1450],
  ["Aurelia Gold ETF", "AUGD", "ETF", "IN", 3100, 40.68, 7.84, 0.4, 720],
  ["Deccan Commercial Bank", "DCBK", "Other", "IN", 2600, 6.2, 19.42, -0.3, 540],
  ["Indus Codeworks", "INCW", "Technology", "IN", 3300, -14.29, 18.2, -0.9, 460],
  ["Hanseo Electronics", "HNSO", "Technology", "KR", 4200, -13.69, 54.6, -1.3, 390],
  ["Storefront Labs", "STFL", "Technology", "CA", 3400, 9.6, 104.8, -1.7, 300],
  ["Lyricast Media", "LYRC", "Telecommunication", "SE", 3900, -15.34, 312.4, -0.7, 520],
  ["Tenjin Networks", "TNJN", "Telecommunication", "CN", 4800, -4.8, 22.1, 0.2, 430],
  ["Kuroshio Devices", "KRSH", "Technology", "JP", 4100, 27.83, 23.6, -0.5, 960],
  ["Rhenwerk Software", "RHNW", "Technology", "DE", 3500, -12.92, 236.4, -0.4, 350],
  ["Reelhouse Streaming", "RLHS", "Telecommunication", "IE", 3600, -14.39, 742.1, -1.0, 480],
  ["Galvane Motors", "GLVN", "Other", "NL", 5650, -7.5, 248.5, -2.0, 280],
]

export function buildEquities(ctx: BuildContext): EquityHolding[] {
  const s = ctx.profile.scale
  const targetValue = 119_610 * s
  const targetDay = -1_090 * s
  const others = equitySeeds.filter((seed) => seed[5] !== null)
  const balancingValue = targetValue - others.reduce((sum, seed) => sum + seed[4] * s * (1 + seed[5]! / 100), 0)

  const holdings = equitySeeds.map(([name, ticker, sector, country, invested, ret, priceGuess, , boughtDaysAgo]) => {
    const cost = invested * s
    const value = ret === null ? balancingValue : cost * (1 + ret / 100)
    const quantity = Math.max(1, Math.round(value / priceGuess))
    const price = money(value / quantity)
    return {
      id: ctx.id("eq", ticker.toLowerCase()),
      entityId: ctx.entityId,
      name,
      ticker,
      sector,
      country,
      quantity,
      // six decimals, so quantity × average cost gives back what was paid to the cent
      avgPrice: round6(cost / quantity),
      price,
      prevClose: price,
      purchasedOn: ctx.day(-boughtDaysAgo),
    }
  })

  // The day's change: each holding moves by its own %, the one marked null takes the rest of −$1.09K.
  let dayOthers = 0
  equitySeeds.forEach((seed, index) => {
    const day = seed[7]
    if (day === null) return
    const holding = holdings[index]
    holding.prevClose = money(holding.price / (1 + day / 100))
    dayOthers += (holding.price - holding.prevClose) * holding.quantity
  })
  const balancing = holdings[equitySeeds.findIndex((seed) => seed[7] === null)]
  balancing.prevClose = money(balancing.price - (targetDay - dayOthers) / balancing.quantity)
  return holdings
}

// ---------------------------------------------------------------------------------------------------------------
// Crypto: invested $72.59K · current $108.81K · day +$1.95K (24/7 market)

type CryptoSeed = [name: string, symbol: string, category: CryptoCategory, invested: number | null, ret: number | null, price: number, day: number | null, boughtDaysAgo: number]

const cryptoSeeds: CryptoSeed[] = [
  ["Basalt", "BSLT", "Blue chip", 26500, 61.56, 68240, null, 1200],
  ["Prism", "PRSM", "Blue chip", 14000, 51.33, 3412.5, 1.6, 1090],
  ["Solenne", "SOLN", "Alt coins", 6500, 109.09, 168.4, 3.4, 640],
  ["Beacon", "BCNX", "Blue chip", 4200, 89.11, 612.3, 1.2, 760],
  // Sub-cent prices need adaptive precision (D18): bought at $0.0000121.
  ["Pupcoin", "PUPC", "Meme coins", 1200, 50.41, 0.0000182, 4.1, 410],
  ["Barkcoin", "BRKC", "Meme coins", 1500, 100, 0.1642, 2.8, 520],
  ["Cardinal", "CRDL", "Alt coins", 900, -22.41, 0.4512, -1.1, 300],
  ["Orbitum", "ORBM", "Alt coins", 1800, -22.15, 6.12, -0.8, 350],
  ["Swapfield", "SWPF", "DeFi", 1600, -21.87, 7.84, 0.6, 280],
  ["Silverleaf", "SLVF", "Alt coins", 2000, -19.1, 78.3, 0.9, 330],
  ["Tessellate", "TSLT", "Alt coins", 1700, -18.31, 0.5214, -0.4, 310],
  ["Ripplet", "RPLT", "Alt coins", 1200, -17.57, 0.5832, 1.4, 290],
  ["Algoria", "ALGR", "Alt coins", 1100, 12, 0.1893, 2.2, 450],
  ["Phantasm", "PHSM", "Alt coins", 900, 8, 0.4215, 1.9, 420],
  ["Nearline", "NRLN", "Alt coins", 2300, 24, 4.912, 2.6, 380],
  ["Linkwell", "LNKW", "DeFi", 2600, 31, 14.23, 1.8, 700],
  ["Patchwork", "PTCH", "DeFi", 1400, -9, 5.214, 0.7, 260],
  ["Archlight", "ARCL", "Alt coins", null, null, 0.7412, 1.5, 200],
]

export function buildCrypto(ctx: BuildContext): CryptoHolding[] {
  const s = ctx.profile.scale
  const investedTotal = 72_590 * s
  const valueTotal = 108_810 * s
  const dayTotal = 1_950 * s
  const fixed = cryptoSeeds.filter((seed) => seed[3] !== null)
  const restInvested = investedTotal - fixed.reduce((sum, seed) => sum + seed[3]! * s, 0)
  const restValue = valueTotal - fixed.reduce((sum, seed) => sum + seed[3]! * s * (1 + seed[4]! / 100), 0)

  const holdings = cryptoSeeds.map(([name, symbol, category, invested, ret, price, , boughtDaysAgo]) => {
    const cost = invested === null ? restInvested : invested * s
    const value = ret === null ? restValue : cost * (1 + ret / 100)
    const quantity = price < 0.01 ? Math.round(value / price) : round6(value / price)
    return {
      id: ctx.id("cr", symbol.toLowerCase()),
      entityId: ctx.entityId,
      name,
      symbol,
      category,
      quantity,
      avgPrice: price < 0.01 ? price / (1 + (ret ?? 0) / 100) : round6(cost / quantity),
      price,
      prevClose: price,
      purchasedOn: ctx.day(-boughtDaysAgo),
    }
  })
  // Sub-cent coins: keep the brief's average price exactly (the quantity carries the cost).
  holdings.forEach((holding) => {
    if (holding.price < 0.01) holding.avgPrice = Number(holding.avgPrice.toPrecision(3))
  })

  let dayOthers = 0
  cryptoSeeds.forEach((seed, index) => {
    const day = seed[6]
    if (day === null) return
    const holding = holdings[index]
    holding.prevClose = holding.price < 0.01 ? Number((holding.price / (1 + day / 100)).toPrecision(3)) : round6(holding.price / (1 + day / 100))
    dayOthers += (holding.price - holding.prevClose) * holding.quantity
  })
  const balancing = holdings[cryptoSeeds.findIndex((seed) => seed[6] === null)]
  balancing.prevClose = money(balancing.price - (dayTotal - dayOthers) / balancing.quantity)
  return holdings
}

// ---------------------------------------------------------------------------------------------------------------
// Mutual funds: invested $430.07K · current $469.73K · day +$1.73K

type FundSeed = [name: string, amc: string, category: FundCategory, sector: FundSector, invested: number | null, ret: number | null, nav: number, day: number | null, sip: [amount: number, inDays: number] | null, boughtDaysAgo: number]

const fundSeeds: FundSeed[] = [
  ["Ferngrove Small Cap Growth", "Ferngrove", "Equity", "Technology", 28000, 25.2, 64.8, 0.5, [350, 13], 1450],
  ["Ferngrove Contrarian", "Ferngrove", "Equity", "Financial services", 24500, 24.69, 142.35, 0.4, null, 1310],
  ["Tidewell Balanced Advantage", "Tidewell", "Hybrid", "Corporate debt", 31000, 24.3, 156.6, 0.3, [300, 4], 1520],
  ["Bramblewood Gold Miners", "Bramblewood", "Equity", "Other", 12800, 23.87, 38.92, 1.1, null, 880],
  ["Halcyon 500 Index", "Halcyon", "Index", "Technology", 46000, 19.18, 512.4, null, [500, 8], 1600],
  ["Marrow & Pike Flexi Cap", "Marrow & Pike", "Equity", "Financial services", 26500, 19.05, 88.14, 0.4, [250, 6], 1240],
  ["Cobaltline Small Cap Equity", "Cobaltline", "Equity", "FMCG", 14200, -15.54, 41.27, -0.6, null, 420],
  ["Bramblewood Global Allocation", "Bramblewood", "International", "Other", 18600, -15.49, 17.85, -0.3, null, 610],
  ["Bramblewood Technology Opportunities", "Bramblewood", "Equity", "Technology", 15300, -13.59, 58.1, -0.9, null, 530],
  ["Tidewell Emerging Markets", "Tidewell", "International", "Other", 16800, -13.3, 29.66, -0.4, null, 700],
  ["Tidewell Mid-Cap Index", "Tidewell", "Index", "FMCG", 19400, -13.08, 33.15, -0.2, [200, 12], 480],
  ["Ferngrove Government Income", "Ferngrove", "Debt", "Corporate debt", 22000, -8.1, 9.71, 0.1, null, 900],
  ["Halcyon Growth Fund", "Halcyon", "Equity", "Technology", 38500, 14.2, 74.88, 0.6, [400, 10], 1380],
  ["Cobaltline Dividend Growth", "Cobaltline", "Equity", "FMCG", 21700, 8.4, 52.3, 0.2, null, 990],
  ["Marrow & Pike Bond Plus", "Marrow & Pike", "Debt", "Corporate debt", 25600, 3.1, 11.42, 0.05, null, 820],
  ["Halcyon International Equity", "Halcyon", "International", "Other", 20900, 6.7, 26.35, 0.3, null, 760],
  ["Ferngrove Blue Chip Growth", "Ferngrove", "Equity", "Financial services", 27600, 11.6, 152.34, 0.4, null, 1100],
  ["Halcyon Equity Savings", "Halcyon", "Hybrid", "Other", null, null, 10.86, 0.1, null, 640],
]

export function buildFunds(ctx: BuildContext): FundHolding[] {
  const s = ctx.profile.scale
  const fixed = fundSeeds.filter((seed) => seed[4] !== null)
  const restInvested = 430_070 * s - fixed.reduce((sum, seed) => sum + seed[4]! * s, 0)
  const restValue = 469_730 * s - fixed.reduce((sum, seed) => sum + seed[4]! * s * (1 + seed[5]! / 100), 0)

  const holdings = fundSeeds.map(([name, amc, category, sector, invested, ret, nav, , sip, boughtDaysAgo]) => {
    const cost = invested === null ? restInvested : invested * s
    const value = ret === null ? restValue : cost * (1 + ret / 100)
    const units = round3(value / nav)
    return {
      id: ctx.id("mf", name.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
      entityId: ctx.entityId,
      name,
      amc,
      category,
      sector,
      units,
      avgNav: round6(cost / units),
      nav,
      prevNav: nav,
      sip: sip ? { amount: ctx.amount(sip[0]), nextDate: ctx.day(sip[1]) } : null,
      purchasedOn: ctx.day(-boughtDaysAgo),
    }
  })

  let dayOthers = 0
  fundSeeds.forEach((seed, index) => {
    const day = seed[7]
    if (day === null) return
    holdings[index].prevNav = round3(holdings[index].nav / (1 + day / 100))
    dayOthers += (holdings[index].nav - holdings[index].prevNav) * holdings[index].units
  })
  const balancing = holdings[fundSeeds.findIndex((seed) => seed[7] === null)]
  balancing.prevNav = round3(balancing.nav - (1_730 * s - dayOthers) / balancing.units)
  return holdings
}

// ---------------------------------------------------------------------------------------------------------------
// Bonds & T-Bills: 10 securities, invested $207.49K. Ratings AAA (6) · AA (2) · BBB (1) · BB (1).

type BondSeed = [key: string, name: string, issuer: string, type: BondType, rating: BondRating, face: number, invested: number, coupon: number, yieldPct: number, payout: PayoutType, maturityIn: number, nextPayoutIn: number, boughtDaysAgo: number, price: number]

const bondSeeds: BondSeed[] = [
  ["tb13", "13-Week T-Bill", "Treasury", "Treasury bill", "AAA", 40000, 39500, 0, 5.12, "At maturity", 31, 31, 60, 0],
  ["tb26", "26-Week T-Bill", "Treasury", "Treasury bill", "AAA", 30000, 29256, 0, 5.05, "At maturity", 120, 120, 62, 0],
  ["tn31", "Treasury Note 4.25% 2031", "Treasury", "Government bond", "AAA", 25000, 24625, 4.25, 4.48, "Half-yearly", 1857, 31, 420, 99.6],
  ["tips30", "Inflation-Linked Note 1.75% 2030", "Treasury", "Inflation-linked", "AAA", 19000, 18620, 1.75, 2.1, "Half-yearly", 1281, 61, 300, 99.0],
  ["zero33", "Zero-Coupon Treasury 2033", "Treasury", "Zero-coupon", "AAA", 10000, 7046, 0, 4.4, "At maturity", 2563, 2563, 380, 0],
  ["pomona27", "Pomona Devices 3.85% Notes 2027", "Pomona Devices", "Corporate bond", "AAA", 20000, 20000, 3.85, 4.2, "Half-yearly", 457, 0, 640, 100.4],
  ["calder31", "Calder County GO 3.50% 2031", "Calder County", "Municipal bond", "AA", 21000, 21340, 3.5, 3.18, "Half-yearly", 1700, 95, 510, 101.2],
  ["marlow27", "Port of Marlow Revenue 4.00% 2027", "Port of Marlow", "Municipal bond", "AA", 15000, 15075, 4, 3.86, "Quarterly", 400, 34, 330, 100.3],
  ["cobalt31", "Cobalt Systems 4.10% Notes 2031", "Cobalt Systems", "Corporate bond", "BBB", 13000, 13230, 4.1, 4.62, "Half-yearly", 1750, 0, 260, 101.1],
  ["galvane27", "Galvane Motors 6.10% Notes 2027", "Galvane Motors", "Corporate bond", "BB", 20000, 18800, 6.1, 9.85, "Half-yearly", 215, 31, 190, 96.8],
]

export function buildBonds(ctx: BuildContext): BondHolding[] {
  return bondSeeds.map(([key, name, issuer, type, rating, face, invested, coupon, yieldPct, payout, maturityIn, nextPayoutIn, boughtDaysAgo, price]) => {
    const cost = ctx.amount(invested)
    const faceValue = ctx.amount(face)
    // Discount instruments accrete towards face value; coupon bonds are marked at a clean price.
    const value =
      price === 0
        ? money(cost + (faceValue - cost) * (boughtDaysAgo / (boughtDaysAgo + maturityIn)))
        : money((faceValue * price) / 100)
    return {
      id: ctx.id("bd", key),
      entityId: ctx.entityId,
      name,
      issuer,
      type,
      rating,
      face: faceValue,
      invested: cost,
      value,
      coupon,
      yield: yieldPct,
      payout,
      units: Math.round(faceValue / 1000),
      maturity: ctx.day(maturityIn),
      nextPayout: ctx.day(nextPayoutIn),
      purchasedOn: ctx.day(-boughtDaysAgo),
    }
  })
}

/** Coupons a year by payout type. */
export const couponsPerYear: Record<PayoutType, number> = { "Half-yearly": 2, Quarterly: 4, Yearly: 1, "At maturity": 0 }

// ---------------------------------------------------------------------------------------------------------------
// F&O: 17 open positions on invented indices (CORE50, BANKX, FINX), stocks and generic commodities.

type FnoSeed = [contract: string, underlying: string, segment: FnoSegment, type: "CE" | "PE" | "FUT", strike: number | null, direction: "long" | "short", lots: number, lotSize: number, avg: number, ltp: number, prev: number, expiryIn: number]

const fnoSeeds: FnoSeed[] = [
  ["IRONVALE 165 CE", "IRONVALE", "Stock", "CE", 165, "long", 4, 5500, 4.2, 6.85, 5.9, 1],
  ["CORE50 25200 CE", "CORE50", "Index", "CE", 25200, "long", 6, 75, 142.5, 188.3, 161.2, 1],
  ["BANKX 52000 CE", "BANKX", "Index", "CE", 52000, "short", 3, 35, 312, 268.4, 281.9, 8],
  ["FINX 24500 CE", "FINX", "Index", "CE", 24500, "long", 5, 65, 96.8, 121.4, 109.7, 8],
  ["INDUSCW 1600 PE", "INDUSCW", "Stock", "PE", 1600, "long", 3, 400, 28.4, 22.1, 24.6, 29],
  ["CORE50 24800 PE", "CORE50", "Index", "PE", 24800, "short", 4, 75, 118.2, 84.6, 97.3, 1],
  ["BANKX 51000 PE", "BANKX", "Index", "PE", 51000, "long", 2, 35, 264, 291.5, 255.2, 8],
  ["USDINR 87.5 PE", "USDINR", "Currency", "PE", 87.5, "long", 10, 1000, 0.42, 0.51, 0.47, 29],
  ["GOLD FUT", "GOLD", "Commodity", "FUT", null, "long", 2, 100, 2612.4, 2688.1, 2671.5, 29],
  ["SILVER FUT", "SILVER", "Commodity", "FUT", null, "long", 3, 1000, 30.84, 31.62, 31.2, 29],
  ["CRUDEOIL FUT", "CRUDEOIL", "Commodity", "FUT", null, "short", 4, 1000, 71.2, 69.85, 70.4, 22],
  ["NATURALGAS FUT", "NATURALGAS", "Commodity", "FUT", null, "long", 5, 10000, 2.84, 2.97, 2.91, 22],
  ["COPPER FUT", "COPPER", "Commodity", "FUT", null, "long", 2, 25000, 4.38, 4.46, 4.41, 57],
  ["NICKEL FUT", "NICKEL", "Commodity", "FUT", null, "short", 1, 6000, 7.62, 7.8, 7.71, 57],
  ["CORE50 FUT", "CORE50", "Index", "FUT", null, "long", 2, 75, 25040, 25310, 25190, 29],
  ["BANKX FUT", "BANKX", "Index", "FUT", null, "short", 1, 35, 51820, 51640, 51700, 29],
  ["IRONVALE FUT", "IRONVALE", "Stock", "FUT", null, "long", 2, 5500, 158.4, 163.9, 162.1, 29],
]

export function buildFno(ctx: BuildContext): FnoPosition[] {
  // Lots scale with the entity; prices are the market's.
  const lots = (value: number) => Math.max(1, Math.round(value * ctx.profile.scale))
  // Opened within the contract's life: 3–40 days ago, never before a month-long contract was listed.
  const rng = ctx.rng("fno-opened")
  return fnoSeeds.map(([contract, underlying, segment, type, strike, direction, lotCount, lotSize, avg, ltp, prev, expiryIn], index) => ({
    id: ctx.id("fno", index + 1),
    entityId: ctx.entityId,
    contract,
    underlying,
    segment,
    instrument: type === "FUT" ? "future" : "option",
    optionType: type === "FUT" ? undefined : type,
    strike: strike ?? undefined,
    direction,
    lots: lots(lotCount),
    lotSize,
    avgPrice: avg,
    ltp,
    prevClose: prev,
    expiry: ctx.day(expiryIn),
    openedOn: ctx.day(-rng.int(3, Math.max(3, Math.min(40, 90 - expiryIn)))),
  }))
}

/** Open-interest changes (market data, the same for every entity). */
export const oiChanges: OiChange[] = [
  { instrument: "IRONVALE", contract: "IRONVALE FUT", change: 22.6 },
  { instrument: "BANKX", contract: "BANKX 52000 CE", change: 18.7 },
  { instrument: "NATURALGAS", contract: "NATURALGAS FUT", change: 15.2 },
  { instrument: "CORE50", contract: "CORE50 25200 CE", change: 12.4 },
  { instrument: "SILVER", contract: "SILVER FUT", change: 9.1 },
  { instrument: "COPPER", contract: "COPPER FUT", change: 7.3 },
  { instrument: "INDUSCW", contract: "INDUSCW 1600 PE", change: -8.9 },
  { instrument: "CORE50", contract: "CORE50 24800 PE", change: -6.1 },
  { instrument: "FINX", contract: "FINX 24500 CE", change: -5.8 },
  { instrument: "USDINR", contract: "USDINR 87.5 PE", change: -4.3 },
  { instrument: "NICKEL", contract: "NICKEL FUT", change: -4.1 },
  { instrument: "CRUDEOIL", contract: "CRUDEOIL FUT", change: -3.6 },
]

// ---------------------------------------------------------------------------------------------------------------
// Watchlists (symbols not held) with their prices and day changes.

export type WatchSeed = WatchItem & { price: number; day: number }

export const watchlists: Record<"equity" | "crypto" | "fund", WatchSeed[]> = {
  equity: [
    { symbol: "SKYH", name: "Skyhaven Air", kind: "equity", price: 248.5, day: 1.8 },
    { symbol: "BFRG", name: "Brightforge Retail", kind: "equity", price: 141.2, day: -2.1 },
    { symbol: "MRLW", name: "Marlow Entertainment", kind: "equity", price: 218.75, day: 0.6 },
    { symbol: "PXMT", name: "Pixelmint Creative", kind: "equity", price: 512.3, day: 0.9 },
    { symbol: "TDPL", name: "Tidepool Parks", kind: "equity", price: 96.4, day: -0.4 },
    { symbol: "INKW", name: "Inkwell Software", kind: "equity", price: 412.9, day: 1.2 },
  ],
  crypto: [
    { symbol: "DRFT", name: "Driftwood", kind: "crypto", price: 1.24, day: 3.2 },
    { symbol: "OPTM", name: "Optima", kind: "crypto", price: 2.86, day: -1.4 },
    { symbol: "ATLO", name: "Atollo", kind: "crypto", price: 8.42, day: 0.8 },
    { symbol: "NBLA", name: "Nebulae", kind: "crypto", price: 5.67, day: 2.1 },
    { symbol: "APXC", name: "Apex Chain", kind: "crypto", price: 9.15, day: -2.7 },
    { symbol: "SUIR", name: "Suiren", kind: "crypto", price: 3.98, day: 4.4 },
  ],
  fund: [
    { symbol: "LMSF", name: "Larchmont Stock Fund", kind: "fund", price: 268.15, day: 0.74 },
    { symbol: "FGTR", name: "Ferngrove Total Return Bond", kind: "fund", price: 9.84, day: -0.12 },
    { symbol: "BWIN", name: "Bramblewood Innovation", kind: "fund", price: 45.62, day: -2.85 },
    { symbol: "TWWB", name: "Tidewell Wellspring Balanced", kind: "fund", price: 78.9, day: 0.41 },
    { symbol: "CLBC", name: "Cobaltline Blue Chip", kind: "fund", price: 152.34, day: 1.23 },
    { symbol: "MPDG", name: "Marrow & Pike Dividend Growth", kind: "fund", price: 68.47, day: -0.38 },
  ],
}
