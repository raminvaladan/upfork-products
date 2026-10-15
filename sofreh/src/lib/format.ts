/**
 * Locale-aware formatting for money, numbers, dates and durations. English uses Gregorian dates;
 * Persian uses the Jalali calendar («۲۳ مهر ۱۴۰۵») and Persian digits by default (Latin digits are a setting).
 * Times are 24-hour everywhere, as on a kitchen ticket.
 */
import { currencies } from "@/config/currency";
import type { CurrencyCode, Localized } from "@/mock/types";

export type FormatOptions = {
  locale: "en" | "fa";
  digits: "native" | "latin";
  calendar: "gregorian" | "jalali";
  timeZone?: string;
  currency: CurrencyCode;
};

const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat | Intl.RelativeTimeFormat>();
function cached<T extends Intl.NumberFormat | Intl.DateTimeFormat | Intl.RelativeTimeFormat>(key: string, make: () => T): T {
  let f = cache.get(key) as T | undefined;
  if (!f) {
    f = make();
    cache.set(key, f);
  }
  return f;
}

export type DateStyle = "short" | "medium" | "long" | "full" | "monthDay" | "weekday" | "weekdayShort" | "month" | "monthYear" | "dayNum";

export function createFormat(o: FormatOptions) {
  const fa = o.locale === "fa";
  const nu = fa ? (o.digits === "latin" ? "latn" : "arabext") : "latn";
  const numLocale = fa ? `fa-IR-u-nu-${nu}` : "en-US";
  const ca = o.calendar === "jalali" ? "persian" : "gregory";
  const dateLocale = fa ? `fa-IR-u-ca-${ca}-nu-${nu}` : `en-US-u-ca-${ca}`;
  const tz = o.timeZone || undefined;
  const spec = currencies[o.currency];

  const num = (opts: Intl.NumberFormatOptions = {}) => cached(`n|${numLocale}|${JSON.stringify(opts)}`, () => new Intl.NumberFormat(numLocale, opts));
  const dt = (opts: Intl.DateTimeFormatOptions) => cached(`d|${dateLocale}|${tz}|${JSON.stringify(opts)}`, () => new Intl.DateTimeFormat(dateLocale, { timeZone: tz, ...opts }));
  const toDate = (v: number | string | Date) => (v instanceof Date ? v : new Date(v));

  const dateOpts: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    short: { day: "numeric", month: "numeric", year: "2-digit" },
    medium: { day: "numeric", month: "short", year: "numeric" },
    long: { day: "numeric", month: "long", year: "numeric" },
    full: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    monthDay: { day: "numeric", month: "short" },
    weekday: { weekday: "long" },
    weekdayShort: { weekday: "short" },
    month: { month: "long" },
    monthYear: { month: "long", year: "numeric" },
    dayNum: { day: "numeric" },
  };

  /** Major units → formatted with the store currency's rules. */
  function money(minor: number, opts: { compact?: boolean; sign?: boolean; code?: CurrencyCode } = {}): string {
    const c = opts.code ? currencies[opts.code] : spec;
    const major = minor / 10 ** c.decimals;
    const signDisplay = opts.sign ? "exceptZero" : "auto";
    if (c.code === "IRT" || c.code === "IRR") {
      const n = num({ maximumFractionDigits: 0, notation: opts.compact ? "compact" : "standard", signDisplay }).format(major);
      const unit = c.code === "IRT" ? (fa ? "تومان" : "Toman") : fa ? "ریال" : "IRR";
      return `${n} ${unit}`;
    }
    return num({
      style: "currency",
      currency: c.code,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: opts.compact ? 0 : c.decimals,
      maximumFractionDigits: opts.compact ? 1 : c.decimals,
      notation: opts.compact ? "compact" : "standard",
      signDisplay,
    }).format(major);
  }

  return {
    locale: o.locale,
    currency: o.currency,
    money,
    /** Money as a plain number without the symbol (inputs, tables). */
    moneyNumber: (minor: number) => num({ minimumFractionDigits: spec.decimals, maximumFractionDigits: spec.decimals }).format(minor / 10 ** spec.decimals),
    number: (n: number, opts: Intl.NumberFormatOptions = {}) => num({ maximumFractionDigits: 2, ...opts }).format(n),
    integer: (n: number) => num({ maximumFractionDigits: 0 }).format(n),
    compact: (n: number) => num({ notation: "compact", maximumFractionDigits: 1 }).format(n),
    percent: (ratio: number, digits = 0) => num({ style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(ratio),
    signedPercent: (ratio: number, digits = 0) => num({ style: "percent", maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(ratio),
    // ICU's Persian patterns keep a Latin comma ("…۲۳, پنجشنبه"); Persian text uses "،".
    date: (v: number | string | Date, style: DateStyle = "medium") => (fa ? dt(dateOpts[style]).format(toDate(v)).replace(/,/g, "،") : dt(dateOpts[style]).format(toDate(v))),
    time: (v: number | string | Date) => dt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(toDate(v)),
    dateTime: (v: number | string | Date) => dt({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(toDate(v)),
    hour: (h: number) => num({ minimumIntegerDigits: 2 }).format(h) + (fa ? "" : ":00"),
    /** "3 min ago", "in 12 min", "yesterday". */
    relative(v: number | string | Date, now: number): string {
      const diff = (toDate(v).getTime() - now) / 1000;
      const rtf = cached(`r|${numLocale}`, () => new Intl.RelativeTimeFormat(fa ? `fa-u-nu-${nu}` : "en", { numeric: "auto", style: "short" })) as Intl.RelativeTimeFormat;
      const abs = Math.abs(diff);
      if (abs < 45) return rtf.format(0, "second");
      if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
      if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
      if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
      return rtf.format(Math.round(diff / (86400 * 30)), "month");
    },
    /** 72 → "1 h 12 min". */
    duration(minutes: number): string {
      const m = Math.max(0, Math.round(minutes));
      const h = Math.floor(m / 60);
      const r = m % 60;
      const n = (x: number) => num({ maximumFractionDigits: 0 }).format(x);
      if (fa) return h ? `${n(h)} ساعت${r ? ` و ${n(r)} دقیقه` : ""}` : `${n(r)} دقیقه`;
      return h ? `${n(h)} h${r ? ` ${n(r)} min` : ""}` : `${n(r)} min`;
    },
    /** Seconds → "mm:ss" (or "h:mm:ss"), tabular. */
    clock(seconds: number): string {
      const s = Math.max(0, Math.floor(seconds));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const two = (x: number) => num({ minimumIntegerDigits: 2, useGrouping: false }).format(x);
      return h ? `${num({ useGrouping: false }).format(h)}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
    },
    /** Converts Latin digits in a string to the active digit set (for mixed strings like "Table 4"). */
    digits(s: string | number): string {
      const str = String(s);
      if (!fa || o.digits === "latin") return str;
      return str.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
    },
    l: (x: Localized | undefined) => (x ? x[o.locale] || x.en : ""),
  };
}

export type Format = ReturnType<typeof createFormat>;

/** The current locale's half of a Localized value. */
export const loc = (x: Localized | undefined, locale: string) => (x ? (locale === "fa" ? x.fa || x.en : x.en) : "");
