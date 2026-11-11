"use client";
// @upfork layout=full-page background=plain

// Ellund: the full store page. A top bar with the store's name, the category switch, the bag and a pull-cord
// for the lights; the rail and its panel below it, one screen tall.
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/fraunces";
import "../ellund/ellund.css";
import "../ellund/looks.css";
import Hangline from "../hangline/hangline";
import { useState } from "react";
import type { HanglineStill } from "../hangline/types";
import { accessories } from "../ellund/accessories";
import { garments } from "../ellund/garments";

/** The light's pull cord: a fine cord and a turned bead. It gives a little under the pointer and pulls down when
 * pressed, and it switches the store between day and evening (polish: it used to do nothing in the demo). */
export function PullCord({ dark, onToggle }: { dark: boolean; onToggle?: () => void }) {
  return (
    <button type="button" className="ell-cord" aria-pressed={dark} aria-label={dark ? "Lights on" : "Lights off"} onClick={onToggle}>
      <svg width="16" height="40" viewBox="0 0 16 40" aria-hidden="true" focusable="false">
        <line x1="8" y1="0" x2="8" y2="26" stroke="currentColor" strokeWidth="1" />
        <path d="M8 25.5c2.2 0 3.6 1.8 3.6 4.3 0 3-1.6 5.4-3.6 5.4s-3.6-2.4-3.6-5.4c0-2.5 1.4-4.3 3.6-4.3z" className="ell-cord-bead" />
      </svg>
    </button>
  );
}

// Persian labels and prices, for the right-to-left check (and as an example of labels)
const FA = {
  rail: "رگال", previous: "قبلی", next: "بعدی", seePiece: "دیدن از نزدیک", backToRail: "برگشت به رگال", worn: "پوشیده", back: "پشت",
  upClose: "از نزدیک", sizeGuide: "راهنمای سایز", chooseSize: "سایز را انتخاب کنید", addToBag: "افزودن به سبد", adding: "در حال افزودن",
  inYourBag: "در سبد شماست", addFailed: "افزوده نشد. دوباره امتحان کنید", yourBag: "سبد شما", bagEmpty: "سبد شما هنوز خالی است.",
  subtotal: "جمع", checkout: "پرداخت", remove: "حذف", quantity: "تعداد", clothing: "لباس", accessories: "اکسسوری", colour: "رنگ", size: "سایز",
  soldOut: "تمام شده", material: "جنس", care: "نگهداری", wearItWith: "همراهش بپوشید", save: "ذخیره", saved: "ذخیره شد", close: "بستن",
  demoLine: "فروشگاه نمایشی. چیزی فروخته نمی‌شود.", trayHeading: "تکمیل استایل.", trayLine: "کلاه، زنجیر و کیف‌های کوچک، روی میز کنار رگال.",
  counter: (i: number, n: number) => `${i.toLocaleString("fa-IR")} / ${n.toLocaleString("fa-IR")}`,
  live: (i: number, n: number, name: string, price: string) => `${i.toLocaleString("fa-IR")} از ${n.toLocaleString("fa-IR")}، ${name}، ${price}`,
};
const faPrice = (amount: number) => `${(amount * 1).toLocaleString("fa-IR")} یورو`;

/** The review's three looks (polish): "a" is the component's own; "b" and "c" are set by looks.css. */
export type Look = "a" | "b" | "c";

export default function Store({ theme: initial = "light", still, failAdds, rtl, look = "a" }: { theme?: "light" | "dark" | "auto"; still?: HanglineStill; failAdds?: boolean; rtl?: boolean; look?: Look }) {
  const [theme, setTheme] = useState(initial);
  return (
    <div className="ell-page" data-theme={theme} data-look={look}>
      <Hangline
        garments={garments}
        accessories={accessories}
        theme={theme}
        storeName="Ellund"
        eyebrow="New in, picked to wear now."
        heading="Fresh on the rail."
        wall={{ src: "/hangline/room/wall-relief.webp" }}
        tray={{ src: "/hangline/room/tray.webp" }}
        wheel="rail"
        syncUrl
        dir={rtl ? "rtl" : undefined}
        labels={rtl ? FA : undefined}
        formatPrice={rtl ? faPrice : undefined}
        onAddToBag={failAdds ? () => new Promise<void>((_, no) => setTimeout(() => no(new Error("demo failure")), 400)) : undefined}
        still={still}
        barExtra={<PullCord dark={theme === "dark"} onToggle={() => setTheme(theme === "dark" ? "light" : "dark")} />}
      />
    </div>
  );
}
