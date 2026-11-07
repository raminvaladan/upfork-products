import type { StorageKey } from "@/lib/content/types"

/**
 * Every key the template writes to a visitor's browser. `where` is what the code does: `safeStorage` and a zustand `persist` through it are local, `sessionStorage` is session. `personal` is true when a
 * person's own typed words can end up in the key, a search box included.
 */
export const storageKeys: StorageKey[] = [
  {
    key: "karvan-theme",
    where: "local",
    holds: {
      en: "How you set the site to look: light or dark, the brand colours, corners, spacing and fonts.",
      fa: "ظاهری که برای سایت انتخاب کرده‌اید: روشن یا تیره، رنگ‌ها، گوشه‌ها، فاصله‌ها و قلم‌ها.",
    },
    personal: false,
  },
  {
    key: "karvan-role",
    where: "local",
    holds: {
      en: "Whether you're signed in: as a traveler or staff, which account, and until when. 30 days if you ticked \"Keep me signed in\", 12 hours if not; a sign-out clears it. No password, code or e-mail is in it.",
      fa: "اینکه وارد شده‌اید یا نه: با حساب مسافر یا کارکنان، کدام حساب، و تا کی. اگر «مرا به خاطر بسپار» را زده باشید ۳۰ روز، وگرنه ۱۲ ساعت؛ با خروج پاک می‌شود. هیچ رمز، کد یا ایمیلی در آن نیست.",
    },
    personal: false,
  },
  {
    key: "karvan-account-rail",
    where: "local",
    holds: {
      en: "Whether you folded My Karvan's side menu down to its icons.",
      fa: "اینکه منوی کنار «کاروان من» را تا اندازهٔ آیکون‌ها جمع کرده‌اید یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan-avatar",
    where: "local",
    holds: {
      en: "The profile photo you added in My Karvan, cropped to a small square in your browser. Only here: it isn't uploaded.",
      fa: "عکس نمایه‌ای که در «کاروان من» گذاشته‌اید، در مرورگر خودتان به یک مربع کوچک بریده شده. فقط همین‌جاست و جایی فرستاده نمی‌شود.",
    },
    personal: true,
  },
  {
    key: "karvan-files",
    where: "local",
    holds: {
      en: "The scans and photos you added to My Karvan's document vault, in your browser's own database (IndexedDB). Only here: they aren't uploaded.",
      fa: "تصویرها و اسکن‌هایی که به گاوصندوق مدارک «کاروان من» اضافه کرده‌اید، در پایگاه دادهٔ خود مرورگر (IndexedDB). فقط همین‌جاست و جایی فرستاده نمی‌شود.",
    },
    personal: true,
  },
  {
    key: "karvan-wishlist",
    where: "local",
    holds: {
      en: "The tours and places you saved.",
      fa: "تورها و مقصدهایی که به علاقه‌مندی‌ها اضافه کرده‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-compare",
    where: "local",
    holds: {
      en: "The tours you picked to compare, and whether the compare tray is open.",
      fa: "تورهایی که برای مقایسه برداشته‌اید و اینکه نوار مقایسه باز است یا بسته.",
    },
    personal: false,
  },
  {
    key: "karvan-recent",
    where: "local",
    holds: {
      en: "The tours you looked at last.",
      fa: "آخرین تورهایی که دیده‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-currency",
    where: "local",
    holds: {
      en: "The currency you chose to see prices in, and the last few you used.",
      fa: "ارزی که قیمت‌ها را با آن می‌بینید و چند ارزی که اخیراً انتخاب کرده‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-consent",
    where: "local",
    holds: {
      en: "Your answers on the cookie card, and whether you have answered yet.",
      fa: "جواب‌هایتان به کارت کوکی‌ها و اینکه هنوز جواب داده‌اید یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan-announce",
    where: "local",
    holds: {
      en: "Which announcement you closed, so it doesn't come back.",
      fa: "اطلاعیه‌ای که بسته‌اید، تا دوباره نیاید.",
    },
    personal: false,
  },
  {
    key: "karvan-searches",
    where: "local",
    holds: {
      en: "Your last searches: the places you picked and the words you typed into the site's search.",
      fa: "جست‌وجوهای اخیرتان: مقصدهایی که انتخاب کرده‌اید و کلمه‌هایی که در جست‌وجوی سایت نوشته‌اید.",
    },
    personal: true,
  },
  {
    key: "karvan-saved-searches",
    where: "local",
    holds: {
      en: "The searches you saved and the price alerts you set, with the e-mail address you gave for them. No alert is sent.",
      fa: "جست‌وجوهایی که ذخیره کرده‌اید و هشدارهای قیمت، همراه ایمیلی که برایشان نوشته‌اید. هیچ هشداری فرستاده نمی‌شود.",
    },
    personal: true,
  },
  {
    key: "karvan-helpful",
    where: "local",
    holds: {
      en: "Which reviews you marked as helpful.",
      fa: "نظرهایی که مفید دانسته‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-deal-alerts",
    where: "local",
    holds: {
      en: "The e-mail address you gave for deal alerts, and the kinds of deal you chose. No alert is sent.",
      fa: "ایمیلی که برای هشدار تخفیف نوشته‌اید و نوع تخفیف‌هایی که انتخاب کرده‌اید. هیچ هشداری فرستاده نمی‌شود.",
    },
    personal: true,
  },
  {
    key: "karvan-plan-trip",
    where: "local",
    holds: {
      en: "The custom trip you are planning, step by step, with your notes, name, e-mail and phone.",
      fa: "سفر اختصاصی‌ای که قدم‌به‌قدم برنامه‌ریزی می‌کنید، با یادداشت‌ها، نام، ایمیل و تلفنتان.",
    },
    personal: true,
  },
  {
    key: "karvan-visitor-city",
    where: "local",
    holds: {
      en: "The city you said you fly from, picked from a list.",
      fa: "شهری که گفته‌اید از آن پرواز می‌کنید و از فهرست انتخابش کرده‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-track",
    where: "session",
    holds: {
      en: "The booking reference and name you typed to track a booking, in this tab only.",
      fa: "شمارهٔ رزرو و نامی که برای پیگیری رزرو نوشته‌اید، فقط در همین زبانه.",
    },
    personal: true,
  },
  {
    key: "karvan:demo-data",
    where: "local",
    holds: {
      en: "What you did in the demo, on top of its sample data: forms you filled in, bookings, reviews and messages, and an account you created: its e-mail and a salted hash of its password, never the password itself, and the travel preferences you chose.",
      fa: "کارهایی که در دمو کرده‌اید، روی داده‌های نمونه: فرم‌هایی که پر کرده‌اید، رزروها، نظرها و پیام‌ها، و حسابی که ساخته‌اید: ایمیلش و هش نمک‌زدهٔ رمزش، نه خود رمز، و سلیقه‌های سفری که انتخاب کرده‌اید.",
    },
    personal: true,
  },
  {
    key: "karvan:demo-network",
    where: "local",
    holds: {
      en: "The demo's pretend network: how long a reply waits, and whether Simulate errors is on.",
      fa: "شبکهٔ ساختگی دمو: هر جواب چقدر طول می‌کشد و اینکه «شبیه‌سازی خطا» روشن است یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan:party",
    where: "session",
    holds: {
      en: "How many adults, children, infants and rooms you searched for, carried from the tours list to a tour's page.",
      fa: "تعداد بزرگسال، کودک، نوزاد و اتاقی که جست‌وجو کرده‌اید، تا از فهرست تورها به صفحهٔ تور برسد.",
    },
    personal: false,
  },
  {
    key: "karvan:tours-position",
    where: "session",
    holds: {
      en: "How far down the tours list you were, with the list's filters, including any words you searched for.",
      fa: "جایی از فهرست تورها که بودید، با فیلترهای فهرست و کلمه‌هایی که جست‌وجو کرده‌اید.",
    },
    personal: true,
  },
  {
    key: "karvan-help-votes",
    where: "local",
    holds: {
      en: "Which help articles you marked as helpful or not.",
      fa: "مقاله‌های راهنمایی که گفته‌اید به کارتان آمده یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan-booking-draft",
    where: "session",
    holds: {
      en: "The booking you are filling in at checkout: each traveler's name, birth date, nationality and passport number and expiry, your e-mail, phone and billing address, and your choice of plan and payment method. Never a card's details. It stays in this tab, goes when the tab closes, and is deleted the moment you confirm.",
      fa: "رزروی که در مرحلهٔ پرداخت پر می‌کنید: نام، تاریخ تولد، ملیت، شماره و تاریخ انقضای گذرنامهٔ هر مسافر، ایمیل و تلفن و نشانی صورتحساب شما، و طرح و روش پرداختی که انتخاب کرده‌اید. جزئیات کارت هیچ‌وقت در آن نیست. در همین زبانه می‌ماند، با بستن زبانه از بین می‌رود و همان لحظه که رزرو را تأیید کنید پاک می‌شود.",
    },
    personal: true,
  },
  {
    key: "karvan-checkout-hold",
    where: "local",
    holds: {
      en: "When the seats you are holding at checkout stop being held, by departure, so that a reload or a second tab can't start the time again. Nothing about you.",
      fa: "زمان پایان نگه‌داشتن جاهایتان در مرحلهٔ پرداخت، به تفکیک هر حرکت، تا با تازه‌سازی صفحه یا باز کردن زبانهٔ دوم زمان از نو شروع نشود. چیزی دربارهٔ شما در آن نیست.",
    },
    personal: false,
  },
  {
    key: "karvan-checkout-done",
    where: "session",
    holds: {
      en: "The reference of the booking you just confirmed in this tab, so that going Back says it's booked and doesn't offer to book it again.",
      fa: "شمارهٔ رزروی که همین حالا در این زبانه تأیید کرده‌اید، تا اگر به صفحهٔ قبل برگردید ببینید رزرو انجام شده و دوباره پیشنهاد رزرو نگیرید.",
    },
    personal: false,
  },
  {
    key: "karvan-gift-draft",
    where: "session",
    holds: {
      en: "The gift card you were composing, with the recipient's name and e-mail and your message, until you reach checkout.",
      fa: "کارت هدیه‌ای که می‌نوشتید، با نام و ایمیل گیرنده و پیامتان، تا وقتی به مرحلهٔ پرداخت برسید.",
    },
    personal: true,
  },
  {
    key: "karvan-auth-tokens",
    where: "local",
    holds: {
      en: "A fingerprint of each sign-in link and code the demo has issued, with when it ends and whether it was used, so each works once: 15 minutes for a sign-in link or a confirmation code, 30 for a reset link, 5 for a two-step code. Entries go a day after they end. Never the link or code itself.",
      fa: "اثر انگشتی از هر پیوند و کد ورودی که دمو ساخته، با زمان پایانش و اینکه به کار رفته یا نه، تا هر کدام فقط یک بار کار کند: ۱۵ دقیقه برای پیوند ورود یا کد تأیید، ۳۰ دقیقه برای پیوند تغییر رمز، ۵ دقیقه برای کد دومرحله‌ای. هر مورد یک روز پس از پایانش پاک می‌شود. خود پیوند یا کد هرگز.",
    },
    personal: false,
  },
  {
    key: "karvan-auth-cooldown",
    where: "local",
    holds: {
      en: "When you may ask for another code or link: one moment per kind, a minute after the last request, so a reload or another tab shows the same wait.",
      fa: "زمانی که می‌توانید دوباره کد یا پیوند بخواهید: یک لحظه برای هر نوع، یک دقیقه پس از آخرین درخواست، تا بارگذاری دوباره یا زبانهٔ دیگر همان انتظار را نشان دهد.",
    },
    personal: false,
  },
  {
    key: "karvan-trusted-device",
    where: "local",
    holds: {
      en: "The accounts you ticked \"Trust this device\" for, and when each trust ends: 30 days without asking for a two-step code here.",
      fa: "حساب‌هایی که برایشان «به این دستگاه اعتماد کن» را زده‌اید، و پایان هر اعتماد: ۳۰ روز که اینجا کد دومرحله‌ای خواسته نمی‌شود.",
    },
    personal: false,
  },
  {
    key: "karvan-auth-flow",
    where: "session",
    holds: {
      en: "The sign-in you're in the middle of, in this tab only: the e-mail you typed, a sign-in waiting for its code, the demo inbox's links and codes, what you've typed on the sign-up form (never the password) and your onboarding answers until you save them.",
      fa: "ورودی که در میانه‌اش هستید، فقط در همین زبانه: ایمیلی که نوشته‌اید، ورودی که منتظر کد است، پیوندها و کدهای صندوق دمو، آنچه در فرم ثبت‌نام نوشته‌اید (هرگز رمز) و پاسخ‌های آماده‌سازی تا وقتی ذخیره‌شان کنید.",
    },
    personal: true,
  },
  {
    key: "karvan-admin-rail",
    where: "local",
    holds: {
      en: "Whether you folded the console's side menu down to its icons.",
      fa: "اینکه منوی کنار کنسول را تا اندازهٔ آیکون‌ها جمع کرده‌اید یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan-admin-width",
    where: "local",
    holds: {
      en: "How wide you made the console's side menu, in pixels.",
      fa: "پهنایی که برای منوی کنار کنسول انتخاب کرده‌اید، به پیکسل.",
    },
    personal: false,
  },
  {
    key: "karvan-admin-range",
    where: "local",
    holds: {
      en: "The date range the console's figures show, and whether they compare with the period before.",
      fa: "بازهٔ زمانی عددهای کنسول، و اینکه با دورهٔ پیش مقایسه شوند یا نه.",
    },
    personal: false,
  },
  {
    key: "karvan-admin-layout",
    where: "local",
    holds: {
      en: "The order of the dashboard's cards and which ones you hid.",
      fa: "ترتیب کارت‌های داشبورد و کارت‌هایی که پنهان کرده‌اید.",
    },
    personal: false,
  },
  {
    key: "karvan-admin-recent",
    where: "local",
    holds: {
      en: "The last six records you opened from the console's search: their kind and id, never a name.",
      fa: "شش موردی که آخر از جست‌وجوی کنسول باز کرده‌اید: نوع و شناسه‌شان، هرگز نام.",
    },
    personal: false,
  },
  {
    key: "karvan-tables",
    where: "local",
    holds: {
      en: "For each console table: the views you saved (with their filters and search words), row height, hidden and pinned columns and widths.",
      fa: "برای هر جدول کنسول: نماهایی که ذخیره کرده‌اید (با فیلترها و واژه‌های جست‌وجو)، ارتفاع ردیف‌ها، ستون‌های پنهان و سنجاق‌شده و پهنای ستون‌ها.",
    },
    personal: true,
  },
  {
    key: "karvan-table-search",
    where: "session",
    holds: {
      en: "What you typed in a console table's search box, so it's still there when you come back to the list, in this tab only.",
      fa: "آنچه در جعبهٔ جست‌وجوی جدول‌های کنسول نوشته‌اید، تا وقتی به فهرست برمی‌گردید سر جایش باشد، فقط در همین زبانه.",
    },
    personal: true,
  },
  {
    key: "karvan-form-drafts",
    where: "local",
    holds: {
      en: "Drafts of the console's forms, kept as you type until you save or discard them.",
      fa: "پیش‌نویس فرم‌های کنسول، که همان‌طور که می‌نویسید نگه داشته می‌شوند تا ذخیره یا رهایشان کنید.",
    },
    personal: true,
  },
]
