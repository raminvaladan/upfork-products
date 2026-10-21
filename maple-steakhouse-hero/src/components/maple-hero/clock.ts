// The restaurant's own clock: whether it is open now, and the time on the kitchen ticket, in its time zone.
// A minute ticker shared by every reader, through useSyncExternalStore (the server renders a fixed text).

import type { HeroSettings } from "./hero-settings";

type Hours = HeroSettings["brand"]["hours"];

export interface ZonedNow {
  /** 0 = Sunday */
  day: number;
  /** Minutes since midnight. */
  minutes: number;
}

/** The weekday and time of day in `timeZone` at `date`. */
export function zonedNow(date: Date, timeZone: string): ZonedNow {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { day: days.indexOf(get("weekday")), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** "17:00" → "5 PM", "22:30" → "10:30 PM", "24:00" → "12 AM". */
export function formatTime(hhmm: string): string {
  const total = toMinutes(hhmm) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const suffix = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * The status pill's text: "Open now · last seating 10:30 PM", "Opens at 5 PM" (later today), or
 * "Opens Tuesday at 5 PM". Closing at "24:00" or later is past midnight.
 */
export function openStatus(
  now: ZonedNow,
  hours: Hours,
  copy: { openNow: string; opensAt: string; opensDay: string },
): { open: boolean; text: string } {
  const today = hours.find((h) => h.days.includes(now.day));
  // Past midnight, still inside yesterday's late hours?
  const yesterday = hours.find((h) => h.days.includes((now.day + 6) % 7));
  if (yesterday && toMinutes(yesterday.close) > 24 * 60 && now.minutes < toMinutes(yesterday.close) - 24 * 60) {
    return { open: true, text: copy.openNow.replace("{time}", formatTime(yesterday.lastSeating)) };
  }
  if (today) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (now.minutes >= open && now.minutes < close) {
      return { open: true, text: copy.openNow.replace("{time}", formatTime(today.lastSeating)) };
    }
    if (now.minutes < open) return { open: false, text: copy.opensAt.replace("{time}", formatTime(today.open)) };
  }
  for (let d = 1; d <= 7; d++) {
    const day = (now.day + d) % 7;
    const h = hours.find((x) => x.days.includes(day));
    if (h) {
      const text = d === 1 ? copy.opensAt.replace("{time}", `${formatTime(h.open)} tomorrow`) : copy.opensDay.replace("{day}", DAY_NAMES[day]).replace("{time}", formatTime(h.open));
      return { open: false, text };
    }
  }
  return { open: false, text: "" };
}

/** "21:14" in the restaurant's time zone. */
export function ticketTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

// --- a shared minute ticker ------------------------------------------------------------------------------------

let minute = 0;
const subscribers = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function tick() {
  minute = Math.floor(Date.now() / 60000);
  for (const fn of subscribers) fn();
  timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}

export function subscribeMinute(fn: () => void): () => void {
  subscribers.add(fn);
  if (!timer) tick();
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size && timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
}

/** The current minute (a number that changes once a minute), for useSyncExternalStore. */
export function getMinute(): number {
  return minute || Math.floor(Date.now() / 60000);
}

/** The server has no visitor clock: it renders a fixed minute, and the client corrects it after hydration. */
export function getServerMinute(): number {
  return 0;
}
