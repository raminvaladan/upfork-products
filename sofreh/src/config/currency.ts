import type { CurrencyCode, Localized } from "@/mock/types";

export type CurrencySpec = {
  code: CurrencyCode;
  label: Localized;
  /** Symbol in Latin and Persian text. */
  symbol: string;
  symbolFa: string;
  position: "before" | "after";
  /** Digits after the decimal point. Amounts are stored in minor units (10^decimals). */
  decimals: 0 | 2;
  /** Totals round to this many minor units (1 = exact; 1000 = to the nearest 1,000 Toman). */
  roundTo: number;
  /** Menu prices converted from the USD sample data round to this many minor units. */
  priceRoundTo: number;
  /** Cash payments round to this many minor units. */
  cashRoundTo: number;
  /** Banknotes and coins in minor units, largest first: the cash keypad and the shift count use them. */
  denominations: number[];
  /**
   * DEMO conversion from the USD seed prices. Menu prices in the sample data are written in USD;
   * switching the store currency re-creates the sample data with these rates. Set your own prices.
   */
  demoRateFromUsd: number;
};

export const currencies: Record<CurrencyCode, CurrencySpec> = {
  USD: {
    code: "USD",
    label: { en: "US dollar", fa: "دلار آمریکا" },
    symbol: "$",
    symbolFa: "$",
    position: "before",
    decimals: 2,
    roundTo: 1,
    priceRoundTo: 10,
    cashRoundTo: 1,
    denominations: [10000, 5000, 2000, 1000, 500, 100, 25, 10, 5, 1],
    demoRateFromUsd: 1,
  },
  EUR: {
    code: "EUR",
    label: { en: "Euro", fa: "یورو" },
    symbol: "€",
    symbolFa: "€",
    position: "before",
    decimals: 2,
    roundTo: 1,
    priceRoundTo: 10,
    cashRoundTo: 5,
    denominations: [10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5],
    demoRateFromUsd: 0.92,
  },
  GBP: {
    code: "GBP",
    label: { en: "Pound sterling", fa: "پوند" },
    symbol: "£",
    symbolFa: "£",
    position: "before",
    decimals: 2,
    roundTo: 1,
    priceRoundTo: 10,
    cashRoundTo: 1,
    denominations: [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1],
    demoRateFromUsd: 0.79,
  },
  AED: {
    code: "AED",
    label: { en: "UAE dirham", fa: "درهم امارات" },
    symbol: "AED",
    symbolFa: "درهم",
    position: "before",
    decimals: 2,
    roundTo: 1,
    priceRoundTo: 50,
    cashRoundTo: 25,
    denominations: [50000, 20000, 10000, 5000, 2000, 1000, 500, 100, 50, 25],
    demoRateFromUsd: 3.67,
  },
  TRY: {
    code: "TRY",
    label: { en: "Turkish lira", fa: "لیر ترکیه" },
    symbol: "₺",
    symbolFa: "لیر",
    position: "before",
    decimals: 2,
    roundTo: 100,
    priceRoundTo: 500,
    cashRoundTo: 100,
    denominations: [20000, 10000, 5000, 2000, 1000, 500, 100],
    demoRateFromUsd: 41,
  },
  IRT: {
    code: "IRT",
    label: { en: "Iranian toman", fa: "تومان" },
    symbol: "T",
    symbolFa: "تومان",
    position: "after",
    decimals: 0,
    roundTo: 1000,
    priceRoundTo: 1000,
    cashRoundTo: 1000,
    denominations: [1000000, 500000, 100000, 50000, 20000, 10000, 5000],
    demoRateFromUsd: 45000,
  },
  IRR: {
    code: "IRR",
    label: { en: "Iranian rial", fa: "ریال" },
    symbol: "IRR",
    symbolFa: "ریال",
    position: "after",
    decimals: 0,
    roundTo: 10000,
    priceRoundTo: 10000,
    cashRoundTo: 10000,
    denominations: [10000000, 5000000, 1000000, 500000, 200000, 100000, 50000],
    demoRateFromUsd: 450000,
  },
};

/** Converts a USD seed price (cents) to the given currency's minor units, rounded the currency's way. */
export function fromUsdCents(cents: number, code: CurrencyCode): number {
  const c = currencies[code];
  const major = (cents / 100) * c.demoRateFromUsd;
  const minor = major * 10 ** c.decimals;
  const step = c.priceRoundTo;
  return Math.max(0, Math.round(minor / step) * step);
}
