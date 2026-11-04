import type { GiftContent } from "@/lib/content/types"

/**
 * The gift card page. It agrees with `hlp-gift-cards-and-coupons` and `faq-gift-card-any-tour` in support-content.ts, and the
 * 24 months is the book's own: `buildGiftCards` sets a card's expiry 730 days after it is issued.
 */
export const giftContent: GiftContent = {
  lead: {
    en: "For someone who keeps talking about a trip and not booking it. A Karvan gift card goes towards any trip, reaches them by email on the day you choose, and carries a few words from you.",
    fa: "برای کسی که مدام از سفری حرف می‌زند و رزروش نمی‌کند. کارت هدیهٔ کاروان روی هر سفری خرج می‌شود، روزی که شما بگویید با ایمیل می‌رسد و چند کلمه هم از طرف خودتان همراه دارد.",
  },

  designs: [
    {
      id: "route",
      name: { en: "The Route", fa: "مسیر" },
      line: { en: "Somewhere you've been meaning to go.", fa: "همان جایی که سال‌هاست می‌گویی باید رفت." },
    },
    {
      id: "stamp",
      name: { en: "The Stamp", fa: "مهر" },
      line: { en: "Your passport has room for one more.", fa: "گذرنامه‌ات جای یک مهر دیگر دارد." },
    },
    {
      id: "topo",
      name: { en: "The Contours", fa: "خطوط کوه" },
      line: { en: "Take the long way round.", fa: "راه دورتر را برو؛ قشنگ‌تر است." },
    },
    {
      id: "night",
      name: { en: "The Night Sky", fa: "آسمان شب" },
      line: { en: "The same stars, from somewhere else.", fa: "همین ستاره‌ها را از جای دیگری هم باید دید." },
    },
  ],

  terms: [
    {
      en: "Pays towards any tour or extra: the deposit, the balance or the whole trip.",
      fa: "روی هر تور یا خدمت اضافه‌ای خرج می‌شود: بیعانه، مانده‌حساب یا کل سفر.",
    },
    {
      en: "Valid for 24 months from the day it is issued. The expiry date is printed on the card.",
      fa: "از روز صدور تا ۲۴ ماه اعتبار دارد و تاریخ انقضا روی خود کارت نوشته شده است.",
    },
    {
      en: "What's left stays on the card until then. It can't be turned into cash.",
      fa: "هرچه خرج نشود تا آن روز روی کارت می‌ماند، ولی به پول نقد تبدیل نمی‌شود.",
    },
  ],

  steps: [
    {
      id: "choose",
      title: { en: "Choose it and write it", fa: "انتخاب کنید و بنویسید" },
      body: {
        en: "Pick a design and an amount, and write a few words of your own.",
        fa: "طرح و مبلغ را انتخاب کنید و چند کلمه از خودتان بنویسید.",
      },
    },
    {
      id: "send",
      title: { en: "We send it on the day", fa: "همان روز می‌فرستیم" },
      body: {
        en: "Choose the date, and the code reaches their inbox that day.",
        fa: "تاریخی را انتخاب کنید و کد همان روز به ایمیل گیرنده می‌رسد.",
      },
    },
    {
      id: "use",
      title: { en: "They use it at checkout", fa: "موقع پرداخت خرجش می‌کنند" },
      body: {
        en: "They enter the code under Gift card or coupon, and if it doesn't cover the whole trip, they pay the rest another way.",
        fa: "کد را موقع پرداخت در بخش «کارت هدیه یا کد تخفیف» وارد می‌کنند و اگر کل مبلغ را پوشش ندهد، بقیه را با روش دیگری می‌پردازند.",
      },
    },
  ],
}
