import type { NotificationPhrase } from "@/lib/mock/content/types"

/**
 * Forty notifications, each whole. The only thing a generator may put into one is `{ref}`, and only where the code stands
 * on its own, so the grammar around it never has to bend. No dates, amounts or names: "soon" and "a few days" instead.
 */

export const notificationPhrases: NotificationPhrase[] = [
  // ---- travellers: booking (8) ----
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Booking confirmed: {ref}", fa: "رزرو {ref} تأیید شد" },
    body: {
      en: "Your seats are secured, and the confirmation is in your inbox. The full plan is on your trip page.",
      fa: "صندلی‌هایتان قطعی شد و ایمیل تأیید در راه است. برنامهٔ کامل در صفحهٔ سفرتان است.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your documents are ready", fa: "مدارک سفرتان آماده است" },
    body: {
      en: "Your vouchers and tickets are ready to download from your trip page.",
      fa: "ووچرها و بلیت‌هایتان آماده است و از صفحهٔ سفرتان دانلود می‌شود.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your guide is confirmed", fa: "راهنمای سفرتان مشخص شد" },
    body: {
      en: "We've assigned a guide to your departure. Their details are on your trip page.",
      fa: "راهنمای این سفر تعیین شد. مشخصاتش در صفحهٔ سفرتان است.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "We need a traveller's details", fa: "مشخصات یکی از مسافران لازم است" },
    body: {
      en: "Passport details are still missing for someone on your booking. Add them from your trip page so we can issue your documents.",
      fa: "مشخصات گذرنامهٔ یکی از مسافران هنوز ثبت نشده. از صفحهٔ سفرتان وارد کنید تا مدارک صادر شود.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your trip is getting close", fa: "سفرتان نزدیک است" },
    body: {
      en: "Time to look at the packing list and the meeting point. Both are on your trip page.",
      fa: "وقت آن است که فهرست وسایل و محل قرار را ببینید. هر دو در صفحهٔ سفرتان است.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your itinerary was updated", fa: "برنامهٔ سفرتان به‌روز شد" },
    body: {
      en: "A small change was made to your itinerary. Take a look at the updated plan.",
      fa: "در برنامهٔ سفرتان تغییر کوچکی داده شد. برنامهٔ جدید را ببینید.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your departure is confirmed", fa: "تاریخ حرکت قطعی شد" },
    body: {
      en: "Good news: your departure will run. Nothing more is needed from you.",
      fa: "خبر خوب: این تاریخ حرکت برگزار می‌شود. کار دیگری از شما لازم نیست.",
    },
    target: "trip",
  },
  {
    audience: "traveler",
    kind: "booking",
    title: { en: "Your pre-trip briefing is ready", fa: "اطلاعات پیش از سفر آماده است" },
    body: {
      en: "It covers where to meet, what to bring and who to call. Please read it before you go.",
      fa: "محل قرار، وسایل لازم و شمارهٔ تماس در آن آمده. پیش از سفر بخوانیدش.",
    },
    target: "trip",
  },

  // ---- travellers: payment (8) ----
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Payment received", fa: "پرداخت‌تان رسید" },
    body: {
      en: "Thank you. We've received your payment and updated your booking. The receipt is on your payments page.",
      fa: "ممنون. پرداخت‌تان رسید و رزروتان به‌روز شد. رسید در صفحهٔ پرداخت‌هاست.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Your balance is due soon", fa: "موعد پرداخت باقی‌مانده نزدیک است" },
    body: {
      en: "The balance for your trip is due in the next few days. Pay from the payments page to keep your seats.",
      fa: "موعد پرداخت باقی‌ماندهٔ سفرتان تا چند روز دیگر است. از صفحهٔ پرداخت‌ها بپردازید تا صندلی‌هایتان بماند.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "A payment didn't go through", fa: "پرداخت انجام نشد" },
    body: {
      en: "Your last payment failed. You can try again or choose another method from the payments page.",
      fa: "آخرین پرداخت‌تان انجام نشد. می‌توانید دوباره امتحان کنید یا در صفحهٔ پرداخت‌ها روش دیگری انتخاب کنید.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Your refund is on its way", fa: "بازپرداخت‌تان در راه است" },
    body: {
      en: "Your refund has been approved and sent. It can take a few days to show in your account.",
      fa: "بازپرداخت‌تان تأیید و ارسال شد. ممکن است چند روز طول بکشد تا در حساب‌تان بنشیند.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Your invoice is ready", fa: "فاکتورتان آماده است" },
    body: {
      en: "You can download your invoice from the payments page.",
      fa: "فاکتورتان را از صفحهٔ پرداخت‌ها می‌توانید بگیرید.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Bank transfer matched", fa: "حوالهٔ بانکی‌تان تطبیق داده شد" },
    body: {
      en: "We've matched your bank transfer to your booking. Thank you.",
      fa: "حوالهٔ بانکی‌تان با رزرو تطبیق داده شد. ممنون.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Gift card applied", fa: "کارت هدیه اعمال شد" },
    body: {
      en: "Your gift card has been applied to this payment. Any value left stays on the card.",
      fa: "کارت هدیه روی این پرداخت اعمال شد. اگر مبلغی مانده باشد روی کارت می‌ماند.",
    },
    target: "payments",
  },
  {
    audience: "traveler",
    kind: "payment",
    title: { en: "Your payment schedule changed", fa: "برنامهٔ پرداخت‌تان تغییر کرد" },
    body: {
      en: "Your payment schedule has changed. Open payments to see what is due and when.",
      fa: "برنامهٔ پرداخت‌تان تغییر کرده است. در صفحهٔ پرداخت‌ها ببینید چه مبلغی و چه موقع باید بپردازید.",
    },
    target: "payments",
  },

  // ---- travellers: deals (4) ----
  {
    audience: "traveler",
    kind: "deal",
    title: { en: "A new offer is live", fa: "پیشنهاد تازه‌ای آمده" },
    body: {
      en: "A new seasonal offer has started. See which trips it covers.",
      fa: "پیشنهاد فصلی تازه‌ای شروع شده. ببینید کدام سفرها را شامل می‌شود.",
    },
    target: "deals",
  },
  {
    audience: "traveler",
    kind: "deal",
    title: { en: "A saved trip just got cheaper", fa: "سفر ذخیره‌شده‌تان ارزان‌تر شد" },
    body: {
      en: "The price of a trip on your wishlist has dropped. Take a look.",
      fa: "قیمت یکی از سفرهای علاقه‌مندی‌هایتان پایین آمده. نگاهی بیندازید.",
    },
    target: "tour",
  },
  {
    audience: "traveler",
    kind: "deal",
    title: { en: "A coupon is ending soon", fa: "یکی از کوپن‌ها رو به پایان است" },
    body: {
      en: "A coupon you can use is about to expire. Open deals to see it.",
      fa: "کوپنی که می‌توانید استفاده کنید به‌زودی تمام می‌شود. برای دیدنش به صفحهٔ تخفیف‌ها بروید.",
    },
    target: "deals",
  },
  {
    audience: "traveler",
    kind: "deal",
    title: { en: "Seats are filling on a saved trip", fa: "صندلی‌های یک سفر ذخیره‌شده کم شده" },
    body: {
      en: "A departure of a trip you saved now has fewer seats left.",
      fa: "برای یکی از سفرهای ذخیره‌شده‌تان صندلی کمتری مانده است.",
    },
    target: "tour",
  },

  // ---- travellers: system (4) ----
  {
    audience: "traveler",
    kind: "system",
    title: { en: "New sign-in to your account", fa: "ورود تازه به حساب‌تان" },
    body: {
      en: "We noticed a sign-in from a new device. If it was you, there is nothing to do. If not, secure your account in settings.",
      fa: "ورودی از یک دستگاه تازه ثبت شد. اگر خودتان بودید کاری لازم نیست؛ وگرنه از تنظیمات حساب‌تان را ایمن کنید.",
    },
    target: "settings",
  },
  {
    audience: "traveler",
    kind: "system",
    title: { en: "Your password was changed", fa: "رمز عبورتان عوض شد" },
    body: {
      en: "If this wasn't you, reset your password from settings now.",
      fa: "اگر این کار از شما نبود، همین حالا از تنظیمات رمز عبورتان را بازنشانی کنید.",
    },
    target: "settings",
  },
  {
    audience: "traveler",
    kind: "system",
    title: { en: "Your preferences were saved", fa: "تنظیمات اطلاع‌رسانی ذخیره شد" },
    body: {
      en: "We've updated how we contact you. You can change this at any time in settings.",
      fa: "نحوهٔ تماس ما با شما به‌روز شد. هر وقت خواستید از تنظیمات تغییرش بدهید.",
    },
    target: "settings",
  },
  {
    audience: "traveler",
    kind: "system",
    title: { en: "Please verify your email", fa: "ایمیلتان را تأیید کنید" },
    body: {
      en: "Verify your email address so we can reach you about your trip.",
      fa: "نشانی ایمیلتان را تأیید کنید تا بتوانیم دربارهٔ سفرتان با شما در تماس باشیم.",
    },
    target: "settings",
  },

  // ---- staff: booking (5) ----
  {
    audience: "staff",
    kind: "booking",
    title: { en: "New booking: {ref}", fa: "رزرو تازه {ref}" },
    body: {
      en: "A new booking has come in. Open it to check the details and make sure it has an owner.",
      fa: "رزروی تازه ثبت شده. جزئیاتش را ببینید و مطمئن شوید مسئولی دارد.",
    },
    target: "admin_booking",
  },
  {
    audience: "staff",
    kind: "booking",
    title: { en: "A traveller changed a booking", fa: "مسافری رزرو را تغییر داد" },
    body: {
      en: "Details on a booking were changed by the traveller. Review the change.",
      fa: "مسافر در یکی از رزروها تغییری داده است. تغییر را بررسی کنید.",
    },
    target: "admin_booking",
  },
  {
    audience: "staff",
    kind: "booking",
    title: { en: "A booking was cancelled", fa: "یک رزرو لغو شد" },
    body: {
      en: "A booking has been cancelled. Check whether a refund is due.",
      fa: "رزروی لغو شده است. ببینید بازپرداختی لازم است یا نه.",
    },
    target: "admin_booking",
  },
  {
    audience: "staff",
    kind: "booking",
    title: { en: "Seats are nearly gone", fa: "صندلی‌های یک حرکت رو به اتمام است" },
    body: {
      en: "A departure is almost full. Check its capacity before more bookings come in.",
      fa: "یکی از تاریخ‌های حرکت تقریباً پر شده. پیش از رزروهای بعدی ظرفیتش را ببینید.",
    },
    target: "admin_departures",
  },
  {
    audience: "staff",
    kind: "booking",
    title: { en: "Traveller details still missing", fa: "مشخصات مسافران ناقص است" },
    body: {
      en: "Some travellers on an approaching departure haven't added passport details. Send them a reminder.",
      fa: "بعضی مسافران یک حرکت نزدیک هنوز مشخصات گذرنامه را وارد نکرده‌اند. یادآوری بفرستید.",
    },
    target: "admin_booking",
  },

  // ---- staff: payment (4) ----
  {
    audience: "staff",
    kind: "payment",
    title: { en: "A refund request is waiting", fa: "درخواست بازپرداخت منتظر است" },
    body: {
      en: "A refund request needs a decision. Approve or reject it from the refunds queue.",
      fa: "یک درخواست بازپرداخت منتظر تصمیم شماست. از صف بازپرداخت‌ها تأیید یا ردش کنید.",
    },
    target: "admin_refunds",
  },
  {
    audience: "staff",
    kind: "payment",
    title: { en: "A payment failed", fa: "پرداختی ناموفق ماند" },
    body: {
      en: "A payment on a booking failed. Contact the traveller or offer another method.",
      fa: "پرداخت یکی از رزروها ناموفق بود. با مسافر تماس بگیرید یا روش دیگری پیشنهاد کنید.",
    },
    target: "admin_booking",
  },
  {
    audience: "staff",
    kind: "payment",
    title: { en: "A balance is overdue", fa: "پرداخت باقی‌مانده عقب افتاده" },
    body: {
      en: "A booking has a balance past its due date. Send a reminder or call the traveller.",
      fa: "باقی‌ماندهٔ یک رزرو از سررسید گذشته. یادآوری بفرستید یا با مسافر تماس بگیرید.",
    },
    target: "admin_booking",
  },
  {
    audience: "staff",
    kind: "payment",
    title: { en: "A bank transfer needs matching", fa: "حوالهٔ بانکی منتظر تطبیق است" },
    body: {
      en: "A transfer arrived without a clear reference. Match it to a booking.",
      fa: "حواله‌ای بدون شمارهٔ رزرو روشن رسیده. آن را به یک رزرو وصل کنید.",
    },
    target: "admin_booking",
  },

  // ---- staff: deal (1) ----
  {
    audience: "staff",
    kind: "deal",
    title: { en: "A lead asked about an ended coupon", fa: "درخواست‌کننده‌ای از کوپنی که تمام شده پرسید" },
    body: {
      en: "A new lead mentions a coupon that has ended. Decide whether to honour it.",
      fa: "یکی از درخواست‌کننده‌های تازه به کوپنی اشاره کرده که مهلتش گذشته. تصمیم بگیرید قبولش کنید یا نه.",
    },
    target: "admin_leads",
  },

  // ---- staff: system (6) ----
  {
    audience: "staff",
    kind: "system",
    title: { en: "A review is waiting", fa: "نظری منتظر تأیید است" },
    body: {
      en: "A new review needs approval before it appears on the site.",
      fa: "یک نظر تازه پیش از نمایش در سایت منتظر تأیید است.",
    },
    target: "admin_reviews",
  },
  {
    audience: "staff",
    kind: "system",
    title: { en: "A departure has no guide", fa: "برای یک حرکت راهنما تعیین نشده" },
    body: {
      en: "A departure that is coming up has no guide assigned yet.",
      fa: "برای یکی از حرکت‌های نزدیک هنوز راهنما تعیین نشده.",
    },
    target: "admin_departures",
  },
  {
    audience: "staff",
    kind: "system",
    title: { en: "A custom trip request arrived", fa: "درخواست سفر سفارشی رسید" },
    body: {
      en: "A new custom-trip request is waiting for an owner.",
      fa: "درخواست تازهٔ سفر سفارشی منتظر مسئول است.",
    },
    target: "admin_leads",
  },
  {
    audience: "staff",
    kind: "system",
    title: { en: "A lead is waiting for a reply", fa: "یک درخواست بی‌پاسخ مانده" },
    body: {
      en: "A lead has been waiting for a reply for a while. Answer before it goes cold.",
      fa: "یک درخواست مدتی است بی‌پاسخ مانده. پیش از سرد شدنش جواب بدهید.",
    },
    target: "admin_leads",
  },
  {
    audience: "staff",
    kind: "system",
    title: { en: "A message is waiting", fa: "پیام پشتیبانی منتظر پاسخ است" },
    body: {
      en: "A traveller wrote to the support desk and is waiting for an answer.",
      fa: "مسافری به پشتیبانی نوشته و منتظر جواب است.",
    },
    target: "admin_support",
  },
  {
    audience: "staff",
    kind: "system",
    title: { en: "An urgent ticket needs attention", fa: "تیکت فوری رسیدگی می‌خواهد" },
    body: {
      en: "An urgent ticket has been open without an answer. Please pick it up now.",
      fa: "یک تیکت فوری بی‌پاسخ مانده. لطفاً همین حالا برش دارید.",
    },
    target: "admin_support",
  },
]
