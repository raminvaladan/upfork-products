import type { PartnerContent } from "@/lib/content/types"

/** The same text in all three tiers: agents are paid the sum of their commissions on completed trips, once a month. */
const payout = { en: "Monthly, after the trip", fa: "ماهانه، پس از پایان سفر" }

/** For travel agents and affiliates. The commission percentages are the book's: the page computes them, so none is typed here. */
export const partnerContent: PartnerContent = {
  lead: {
    en: "For travel agents and affiliates who send us bookings. The client stays yours. We design the trip, run it and answer for it.",
    fa: "برای آژانس‌ها و همکارانی که مسافر به ما می‌فرستند. مشتری مال خودتان می‌ماند؛ طراحی و اجرای سفر و جواب دادن بابتش با ما.",
  },

  benefits: [
    {
      id: "named-designer",
      title: { en: "A named designer behind every enquiry", fa: "پشت هر پرسش، طراحی که اسمش را می‌دانید" },
      body: {
        en: "Your enquiry goes to the person who designed the trip, and you get their name. You won't be chasing a shared inbox.",
        fa: "پرسشتان به دست کسی می‌رسد که همان سفر را طراحی کرده و اسمش را هم می‌دانید. لازم نیست دنبال یک صندوق پیام مشترک بدوید.",
      },
    },
    {
      id: "monthly-commission",
      title: { en: "Commission paid monthly", fa: "کمیسیون ماهانه" },
      body: {
        en: "Each month we pay the commission on trips completed by then, with a list of what it covers, trip by trip.",
        fa: "هر ماه کمیسیون سفرهایی را که تا آن موقع تمام شده‌اند می‌پردازیم، با فهرستی سفربه‌سفر که نشان می‌دهد این مبلغ بابت چیست.",
      },
    },
    {
      id: "both-languages",
      title: { en: "Materials in both languages", fa: "مطالب به هر دو زبان" },
      body: {
        en: "Itineraries, photographs and trip notes in English and Persian. The Persian was written in Persian, so you can hand it straight to a client.",
        fa: "برنامهٔ سفر، عکس و یادداشت‌های سفر به انگلیسی و فارسی. متن فارسی از اول فارسی نوشته شده و می‌توانید همان را به مشتری بدهید.",
      },
    },
    {
      id: "a-real-person",
      title: { en: "A real person on the phone", fa: "آدمی واقعی پشت تلفن" },
      body: {
        en: "You reach someone who knows the trip and can change it, and when a client is on the road, someone picks up.",
        fa: "با کسی حرف می‌زنید که سفر را می‌شناسد و می‌تواند تغییرش بدهد، و وقتی مشتری‌تان در راه است، کسی گوشی را برمی‌دارد.",
      },
    },
  ],

  rows: [
    { en: "Named designer on every enquiry", fa: "طراح مشخص برای هر پرسش" },
    { en: "One contact for your whole account", fa: "یک نفر رابط برای همهٔ کارهایتان" },
    { en: "Payout", fa: "تسویه" },
    { en: "Co-branded itineraries", fa: "برنامهٔ سفر با نام شما" },
    { en: "Early access to new departures", fa: "دیدن زودتر حرکت‌های تازه" },
    { en: "A place on a route check", fa: "جا در بازبینی مسیر" },
  ],

  tiers: [
    {
      id: "bronze",
      name: { en: "Bronze", fa: "برنز" },
      reach: { en: "Your first bookings", fa: "از اولین رزروهایتان" },
      cells: [true, false, payout, false, false, false],
    },
    {
      id: "silver",
      name: { en: "Silver", fa: "نقره" },
      reach: { en: "A steady few trips a season", fa: "هر فصل چند سفر، به‌طور مرتب" },
      cells: [true, true, payout, true, { en: "A few days ahead", fa: "چند روز زودتر" }, false],
    },
    {
      id: "gold",
      name: { en: "Gold", fa: "طلا" },
      reach: { en: "Trips in most seasons, over several years", fa: "چند سال پشت سر هم، در بیشتر فصل‌ها سفر" },
      cells: [true, true, payout, true, { en: "A week ahead", fa: "یک هفته زودتر" }, { en: "When a seat is free", fa: "هر وقت جا باشد" }],
    },
  ],

  afterApplying: {
    en: "A person reads every application within five working days. If it looks right, one of us rings you, and you will have a name to write to before your first enquiry.",
    fa: "هر درخواست را آدمی ظرف پنج روز کاری می‌خواند. اگر مناسب بود، یکی از ما با شما تماس می‌گیرد و پیش از اولین پرسشتان می‌دانید برای چه کسی بنویسید.",
  },

  questions: [
    {
      id: "when-paid",
      question: { en: "When do we get paid?", fa: "کی تسویه می‌کنید؟" },
      answer: {
        en: "Monthly, after the trip is completed. Commission is worked out on the booking's total once the trip has finished, not on the day it is sold.",
        fa: "ماهانه، پس از پایان سفر. کمیسیون روی جمع کل رزرو حساب می‌شود، آن هم وقتی سفر تمام شده باشد، نه روزی که فروخته می‌شود.",
      },
    },
    {
      id: "client-cancels",
      question: { en: "What happens if a client cancels?", fa: "اگر مشتری لغو کند چه می‌شود؟" },
      answer: {
        en: "The client gets back what the cancellation terms say, the same as anyone booking with us. Commission is paid on completed trips only, so a cancelled booking earns none. If we cancel a departure and your client moves to another date, the commission follows the new trip.",
        fa: "مشتری همان مبلغی را پس می‌گیرد که شرایط لغو می‌گوید، مثل هر کس دیگری که از ما رزرو می‌کند. کمیسیون فقط به سفرهای تمام‌شده تعلق می‌گیرد، پس رزرو لغوشده کمیسیونی ندارد. اگر ما حرکتی را لغو کنیم و مشتری‌تان تاریخ دیگری بگیرد، کمیسیون به سفر جدید منتقل می‌شود.",
      },
    },
    {
      id: "who-talks",
      question: { en: "Who talks to the client?", fa: "چه کسی با مشتری حرف می‌زند؟" },
      answer: {
        en: "You do, unless you ask us to. The designer talks to you. Once your client is on the road, the guide and our phone deal with them directly, and we tell you what happened.",
        fa: "خودتان، مگر اینکه از ما بخواهید. طراح با شما حرف می‌زند. وقتی مشتری‌تان در راه است، راهنما و تلفن ما مستقیم با او کار می‌کنند و ماجرا را به شما هم می‌گوییم.",
      },
    },
    {
      id: "move-up",
      question: { en: "How do we move up a tier?", fa: "چطور به سطح بالاتر می‌رسیم؟" },
      answer: {
        en: "Once a year we go through your completed trips together and say where you stand. There is no form to fill in, and one quiet season won't move you down.",
        fa: "سالی یک بار سفرهای تمام‌شده‌تان را با هم مرور می‌کنیم و می‌گوییم کجا ایستاده‌اید. فرمی در کار نیست و یک فصل کم‌کار هم شما را پایین نمی‌آورد.",
      },
    },
  ],
}
