import type { LegalDoc } from "@/lib/content/types"
import { BANK_HOLD_WORKING_DAYS, HOLD_MINUTES } from "@/lib/pricing"

const persian = (value: number) => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string)
const WORKING_DAYS_FA: Record<number, string> = { 1: "یک", 2: "دو", 3: "سه", 4: "چهار", 5: "پنج" }

/**
 * The fictional operator's rules, agreeing with the help centre and `lib/pricing`. The cancellation tiers are not written here: the `refunds` table draws them from the code, so the two can't disagree.
 */
export const bookingConditionsDoc: LegalDoc = {
  slug: "booking-conditions",
  title: { en: "Booking conditions", fa: "شرایط رزرو" },
  lead: {
    en: "How a booking works with Karvan Journeys: what you pay and when, what comes back if plans change, and who does what.",
    fa: "رزرو در سفرهای کاروان چطور پیش می‌رود: چه مبلغی را کی می‌پردازید، اگر برنامه عوض شد چه چیزی برمی‌گردد و هر کاری با کیست.",
  },
  updatedDaysAgo: 41,
  sections: [
    {
      id: "sample-text",
      title: { en: "Before anything else", fa: "پیش از هر چیز" },
      blocks: [
        {
          type: "note",
          text: {
            en: "No one can book a real trip here. These are sample conditions for Karvan Journeys Ltd., an operator that exists only in this template, written so that you can see the page filled in. Before selling a real trip on this template, get a lawyer to write conditions for your own business.",
            fa: "اینجا کسی نمی‌تواند سفر واقعی رزرو کند. این‌ها شرایط نمونه‌اند برای شرکت سفرهای کاروان، شرکتی که فقط در همین قالب وجود دارد، و نوشته شده‌اند تا صفحه را پر ببینید. اگر می‌خواهید با این قالب سفر واقعی بفروشید، پیش از آن بدهید وکیل شرایط کسب‌وکار خودتان را بنویسد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The rest of this page is written as the company would write it, so “we” means Karvan Journeys.",
            fa: "بقیهٔ صفحه به زبان خود شرکت نوشته شده، پس «ما» یعنی شرکت سفرهای کاروان.",
          },
        },
      ],
    },
    {
      id: "whats-in-the-price",
      title: { en: "What's in the price, and taxes and fees", fa: "چه چیزی در قیمت هست، و مالیات و عوارض" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "A tour's price is per adult, with two people sharing a room. Each tour page lists what is included and what isn't, and that list is what you are buying. Meals, hotels and guides differ from tour to tour, so read it.",
            fa: "قیمت تور برای هر بزرگسال و بر پایهٔ دو نفر در یک اتاق است. در صفحهٔ هر تور نوشته شده چه چیزهایی در قیمت هست و چه چیزهایی نیست، و آنچه می‌خرید همان فهرست است. وعده‌های غذایی، هتل‌ها و راهنماها از توری به تور دیگر فرق می‌کند، پس فهرست را بخوانید.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Most tours don't include international flights. You book your own and send us your arrival details.",
              fa: "بیشتر تورها پرواز بین‌المللی ندارند؛ بلیت را خودتان می‌گیرید و جزئیات ورودتان را برایمان می‌فرستید.",
            },
            {
              en: "Visa fees, travel insurance, tips and personal shopping are usually not included.",
              fa: "هزینهٔ ویزا، بیمهٔ مسافرتی، انعام و خریدهای شخصی معمولاً در قیمت نیست.",
            },
            {
              en: "A room to yourself adds the single supplement, which you see before you pay.",
              fa: "اتاق جدا برای خودتان هزینهٔ اتاق یک‌نفره دارد که پیش از پرداخت آن را می‌بینید.",
            },
            {
              en: "Extras such as transfers or insurance are added to the booking and priced on it.",
              fa: "خدمات اضافه، مثل ترانسفر یا بیمه، به رزرو اضافه می‌شوند و قیمتشان همان‌جا نوشته شده است.",
            },
          ],
        },
        {
          type: "paragraph",
          text: {
            en: "Taxes and fees are 8% of everything in the booking, extras included, after any coupon. They are itemised at checkout, so you see the total before you pay. Prices are set in US dollars.",
            fa: "مالیات و عوارض ۸ درصد است و روی همهٔ مبلغ رزرو حساب می‌شود، با خدمات اضافه و بعد از کسر کد تخفیف. این مبلغ در مرحلهٔ پرداخت جدا نوشته شده، پس پیش از پرداخت جمع کل را می‌بینید. قیمت‌ها به دلار آمریکا تعیین شده‌اند.",
          },
        },
      ],
    },
    {
      id: "deposit-and-balance",
      title: { en: "Deposit and balance", fa: "بیعانه و مانده‌حساب" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "To confirm a booking you pay a deposit of 25% of the total. The balance is due 60 days before departure. If you book inside those 60 days, the full price is due when you book.",
            fa: "برای قطعی شدن رزرو، بیعانهٔ ۲۵ درصد از مبلغ کل را می‌پردازید. مانده‌حساب ۶۰ روز پیش از حرکت سررسید می‌شود. اگر در همین ۶۰ روز رزرو کنید، کل مبلغ همان موقع پرداخت می‌شود.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "We e-mail a reminder before the due date. If the date passes unpaid, we write to you before doing anything to your booking. You can pay in full whenever you like, and paying early doesn't change your cancellation terms.",
            fa: "پیش از سررسید ایمیل یادآوری می‌فرستیم. اگر تاریخ گذشت و پرداخت نشد، پیش از هر اقدامی دربارهٔ رزرو برایتان می‌نویسیم. هر وقت بخواهید می‌توانید یک‌جا تسویه کنید و زودتر پرداختن شرایط لغو را عوض نمی‌کند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: `Your seats are held for ${HOLD_MINUTES} minutes at checkout. A bank transfer holds them for ${BANK_HOLD_WORKING_DAYS} working days while the money arrives, and the booking is confirmed when we see it.`,
            fa: `جایتان در مرحلهٔ پرداخت ${persian(HOLD_MINUTES)} دقیقه نگه داشته می‌شود. با انتقال بانکی، تا رسیدن پول ${WORKING_DAYS_FA[BANK_HOLD_WORKING_DAYS]} روز کاری نگهش می‌داریم و به‌محض دیدن واریزی، رزرو تأیید می‌شود.`,
          },
        },
      ],
    },
    {
      id: "children-and-infants",
      title: { en: "Children and infants", fa: "کودک و نوزاد" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Children up to 11 pay 75% of the adult price, and infants under 2 pay 10%. The booking page shows each price before you pay.",
            fa: "کودک تا ۱۱ سال ۷۵ درصد قیمت بزرگسال را می‌پردازد و نوزاد زیر ۲ سال ۱۰ درصد. پیش از پرداخت، مبلغ هرکدام را در صفحهٔ رزرو می‌بینید.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Every booking needs at least one adult, and no more infants than adults.",
              fa: "هر رزرو دست‌کم یک بزرگسال می‌خواهد و تعداد نوزادها نباید از بزرگسال‌ها بیشتر باشد.",
            },
            {
              en: "Every tour page shows a minimum age, and a trek sets it higher than a city tour does.",
              fa: "در صفحهٔ هر تور حداقل سن نوشته شده و در تور کوهنوردی بالاتر از تور شهری است.",
            },
            {
              en: "Children share a room with an adult.",
              fa: "کودک در اتاق بزرگسال همراهش می‌ماند.",
            },
            {
              en: "Tell us each child's age when you book. Hotels, flights and entry tickets count ages differently.",
              fa: "هنگام رزرو سن هر کودک را بنویسید؛ هتل و پرواز و بلیت‌ها هرکدام سن را جور دیگری حساب می‌کنند.",
            },
          ],
        },
      ],
    },
    {
      id: "if-you-cancel",
      title: { en: "If you cancel", fa: "اگر شما لغو کنید" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "What comes back depends on how far ahead of departure you cancel, counting back from the day the tour starts. The percentage applies to what you have paid so far. Cancel from My Trips or write to us; the date of your request is the one that counts.",
            fa: "مبلغی که برمی‌گردد به این بستگی دارد که چه مدت پیش از حرکت لغو کنید و از روز شروع تور به عقب شمرده می‌شود. درصد روی مبلغی حساب می‌شود که تا آن روز پرداخته‌اید. لغو را از «سفرهای من» انجام دهید یا برایمان بنویسید؛ ملاک، تاریخ درخواست شماست.",
          },
        },
        { type: "table", table: "refunds" },
        {
          type: "paragraph",
          text: {
            en: "The exception is a tour marked Free cancellation, which you can cancel at no cost until 7 days before departure. Inside those last 7 days there is no refund, even if you have already paid the balance.",
            fa: "تورهایی که نشان «لغو رایگان» دارند استثنا هستند: تا ۷ روز پیش از حرکت بدون هزینه لغو می‌شوند. در این ۷ روز آخر مبلغی برنمی‌گردد، حتی اگر مانده‌حساب را از قبل پرداخته باشید.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "A refund goes back the way the money came. Our desk reviews your request within 2 working days and tells you the amount, and banks show it in 5 to 10 working days. A refund is worked out in dollars, so if you paid in another currency, a small difference from the exchange rate is normal.",
            fa: "بازپرداخت از همان راهی انجام می‌شود که پول آمده است. دفتر ما ظرف دو روز کاری درخواست را بررسی می‌کند و مبلغ را به شما می‌گوید و بانک‌ها آن را در پنج تا ده روز کاری نشان می‌دهند. بازپرداخت به دلار محاسبه می‌شود؛ اگر با ارز دیگری پرداخته باشید، کمی تفاوت به‌خاطر نرخ تبدیل طبیعی است.",
          },
        },
      ],
    },
    {
      id: "changing-dates-or-travelers",
      title: { en: "Changing your dates or travelers", fa: "تغییر تاریخ یا مسافران" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Correcting a name, a passport number or a dietary note is free at any time. If your tour includes flights, tell us at once, because airlines are strict about names.",
            fa: "اصلاح نام، شمارهٔ گذرنامه یا توضیح دربارهٔ غذا هر زمان رایگان است. اگر تور پرواز دارد، همان لحظه خبرمان کنید، چون شرکت‌های هواپیمایی دربارهٔ نام سخت‌گیرند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Moving to another departure of the same tour is possible when there are free seats. Before the balance is due it costs only any difference in price. After that, we treat it as a cancellation and a new booking, under the cancellation terms above. Your terms then count from the new date.",
            fa: "جابه‌جایی به تاریخ دیگری از همان تور، اگر جا باشد، تا پیش از سررسید مانده‌حساب فقط اختلاف قیمت دارد. بعد از آن، تغییر را لغو و رزرو تازه حساب می‌کنیم و شرایط لغو بالا اعمال می‌شود. از آن پس شرایط لغو از روی تاریخ جدید حساب می‌شود.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Adding a traveler is easiest early, because rooms and flights get harder to extend as the date comes closer.",
            fa: "برای اضافه کردن مسافر هم زودتر بهتر است؛ هرچه به حرکت نزدیک‌تر شوید، جا در اتاق‌ها و پروازها سخت‌تر پیدا می‌شود.",
          },
        },
      ],
    },
    {
      id: "if-we-cancel",
      title: { en: "If we cancel", fa: "اگر ما لغو کنیم" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Every tour has a minimum group size, written on its page, and a departure is guaranteed once enough seats are sold. If we have to cancel one, because too few people booked or the situation on the ground is unsafe, we write to you as soon as we know. The choice is yours.",
            fa: "هر تور حداقل تعداد مسافر دارد که در صفحه‌اش نوشته شده و حرکت از وقتی که به آن تعداد برسیم قطعی است. اگر مجبور شویم حرکتی را لغو کنیم، چون رزروها کم بوده یا اوضاع محل امن نیست، به‌محض اینکه بدانیم برایتان می‌نویسیم. انتخاب با شماست.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Move to another departure of the same tour, or to a different tour, and settle any price difference.",
              fa: "به تاریخ دیگری از همان تور یا تور دیگری بروید و اختلاف قیمت را تسویه کنید.",
            },
            {
              en: "Take a full refund of everything you have paid us, extras included.",
              fa: "تمام مبلغی را که به ما پرداخته‌اید، از جمله خدمات اضافه، پس بگیرید.",
            },
          ],
        },
        {
          type: "paragraph",
          text: {
            en: "The cancellation percentages apply only when you cancel. When we do, none of them applies.",
            fa: "درصدهای لغو فقط وقتی اعمال می‌شود که خود شما لغو کنید. اگر ما لغو کنیم، هیچ‌کدام اعمال نمی‌شود.",
          },
        },
      ],
    },
    {
      id: "documents-and-visas",
      title: { en: "Documents and visas", fa: "مدارک و ویزا" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "A visa is the traveler's responsibility. The rules depend on the passport you hold and the country you enter, and they change. Before you pay, tell us your nationality and we will tell you what your passport needs. We send what the consulate asks for, and we don't promise an outcome.",
            fa: "گرفتن ویزا به عهدهٔ خود مسافر است. شرایطش به گذرنامه‌ای که دارید و کشوری که وارد آن می‌شوید بستگی دارد و گاهی عوض می‌شود. پیش از پرداخت، ملیت‌تان را بگویید تا بگوییم گذرنامه‌تان چه چیزی لازم دارد. آنچه کنسولگری بخواهد می‌فرستیم، ولی نتیجه را تضمین نمی‌کنیم.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "If a visa is refused, tell us straight away. It counts as a cancellation on the day you tell us, under the usual terms, so an early application protects your money. The visa fee goes to the government, not to us.",
            fa: "اگر ویزایتان رد شد، همان موقع خبرمان کنید. این مثل لغو رزرو در همان روز حساب می‌شود و همان شرایط همیشگی را دارد؛ برای همین درخواست زودهنگام از پولتان محافظت می‌کند. هزینهٔ ویزا هم به دولت پرداخت می‌شود، نه به ما.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Your passport should be valid for at least six months after the day you return, and the name on your booking must match it exactly. About 2 weeks before departure, if your balance is paid, your trip pack arrives with your vouchers and final details.",
            fa: "گذرنامه‌تان باید دست‌کم شش ماه پس از روز بازگشت اعتبار داشته باشد و نام روی رزرو باید دقیقاً با آن یکی باشد. حدود دو هفته پیش از حرکت، اگر مانده‌حساب پرداخت شده باشد، بستهٔ سفر با واچرها و جزئیات نهایی به دستتان می‌رسد.",
          },
        },
      ],
    },
    {
      id: "insurance",
      title: { en: "Insurance", fa: "بیمه" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "You can add insurance at three levels when you book. The booking page lists what each level covers and where its limits are, so read it as you would a contract. Insurance is a separate product with its own terms.",
            fa: "هنگام رزرو می‌توانید بیمه را در سه سطح اضافه کنید. صفحهٔ رزرو نشان می‌دهد هر سطح چه چیزهایی را پوشش می‌دهد و سقف‌هایش کجاست؛ آن را مثل یک قرارداد بخوانید. بیمه محصولی جداست و شرایط خودش را دارد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "It is compulsory for entry to Iran, and we strongly recommend it everywhere else: a hospital bill abroad or a cancelled flight costs far more than the premium. If you bought your own policy elsewhere, that is fine. Upload the certificate under Travelers & Documents so we have it on file.",
            fa: "بیمهٔ مسافرتی برای ورود به ایران الزامی است و برای هر مقصد دیگر هم قویاً توصیه می‌کنیم: هزینهٔ بیمارستان در خارج از کشور یا یک پرواز لغوشده بسیار بیشتر از حق بیمه است. اگر بیمه‌نامهٔ خودتان را از جای دیگری گرفته‌اید مشکلی نیست؛ گواهی را در «مسافران و مدارک» بارگذاری کنید تا در پرونده باشد.",
          },
        },
      ],
    },
    {
      id: "complaints",
      title: { en: "When something goes wrong, and complaints", fa: "وقتی چیزی به‌هم می‌ریزد، و شکایت" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "If something goes wrong on the trip, call your guide or the desk first, before you rebook or pay for anything. We can often fix it in one call. In an emergency, call the local emergency number first, then us.",
            fa: "اگر در سفر چیزی به‌هم ریخت، پیش از آنکه بلیت تازه بخرید یا چیزی بپردازید، اول به راهنما یا دفتر ما زنگ بزنید. اغلب با یک تماس حل می‌شود. در شرایط اضطراری اول با شمارهٔ اورژانس همان کشور تماس بگیرید، بعد با ما.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Keep every receipt, and photograph any damaged luggage.",
              fa: "همهٔ رسیدها را نگه دارید و از چمدان آسیب‌دیده عکس بگیرید.",
            },
            {
              en: "Ask the airline for a written report on a lost or delayed bag before you leave the airport.",
              fa: "پیش از ترک فرودگاه، از شرکت هواپیمایی گزارش کتبی گم شدن یا تأخیر چمدان بخواهید.",
            },
            {
              en: "Tell the insurer within the time on your policy. The claim is yours, but we will help with the paperwork.",
              fa: "در مهلتی که در بیمه‌نامه آمده به بیمه خبر بدهید؛ پیگیری خسارت با خود شماست، ولی در کاغذبازی کمکتان می‌کنیم.",
            },
          ],
        },
        {
          type: "paragraph",
          text: {
            en: "If it still isn't right, write to the desk with your booking reference and what happened. The desk replies within 1 working day. Any deadline for a formal complaint, and where a dispute goes after that, is for the operator's lawyer to fill in. Nothing here takes away a right that the law of the place you live gives you.",
            fa: "اگر باز هم درست نشد، شمارهٔ رزرو و ماجرا را برای دفتر ما بنویسید. دفتر ظرف یک روز کاری جواب می‌دهد. مهلت شکایت رسمی و اینکه اختلاف بعد از آن کجا بررسی می‌شود را باید وکیل گرداننده بنویسد. هیچ‌چیز در این متن حقی را که قانون محل زندگی‌تان به شما داده از شما نمی‌گیرد.",
          },
        },
      ],
    },
  ],
}
