import type { EmailTemplate, Faq, HelpArticle, HelpCategory } from "@/lib/schemas/content"

/**
 * The help centre, the FAQs and the e-mail templates. Written for Karvan as a small tour operator with its desk in Istanbul:
 * a 25% deposit, the balance 60 days before departure, cancellation at 90% / 50% / none, and "Free cancellation" tours that
 * can be cancelled at no cost until seven days before departure. The e-mail address and phone number are fictional.
 *
 * In Persian text the phone number is wrapped in U+2066 / U+2069 so its leading plus sign keeps its place.
 */

export const helpCategories: HelpCategory[] = [
  {
    id: "booking",
    name: { en: "Booking", fa: "رزرو" },
    description: {
      en: "Choosing a departure and rooms, adding travelers, and what happens after you book.",
      fa: "انتخاب تاریخ حرکت و اتاق، ثبت مسافرها و آنچه بعد از رزرو پیش می‌آید.",
    },
  },
  {
    id: "payments",
    name: { en: "Payments", fa: "پرداخت" },
    description: {
      en: "Deposit and balance, payment methods, gift cards and invoices.",
      fa: "بیعانه و مانده‌حساب، روش‌های پرداخت، کارت هدیه و فاکتور.",
    },
  },
  {
    id: "changes",
    name: { en: "Changes and cancellations", fa: "تغییر و لغو" },
    description: {
      en: "Moving dates, cancelling, refunds, and what happens if we cancel.",
      fa: "جابه‌جایی تاریخ، لغو رزرو، بازپرداخت و حالتی که خودمان حرکت را لغو کنیم.",
    },
  },
  {
    id: "documents",
    name: { en: "Documents and visas", fa: "مدارک و ویزا" },
    description: {
      en: "Passports, visas, insurance, health, and the papers we send before you leave.",
      fa: "گذرنامه، ویزا، بیمه، سلامت و مدارکی که پیش از سفر برایتان می‌فرستیم.",
    },
  },
  {
    id: "on-the-road",
    name: { en: "On the road", fa: "در سفر" },
    description: {
      en: "Reaching us while you travel, money, food, flights, and what to do when plans slip.",
      fa: "رسیدن به ما در سفر، پول، غذا، پرواز و کار درست وقتی برنامه به‌هم می‌خورد.",
    },
  },
  {
    id: "account",
    name: { en: "Your account", fa: "حساب کاربری" },
    description: {
      en: "Signing in, two-step codes, saved travelers, language and notifications.",
      fa: "ورود، کد دومرحله‌ای، مسافران ذخیره‌شده، زبان و اعلان‌ها.",
    },
  },
]

export const helpArticles: HelpArticle[] = [
  // ---- Booking -------------------------------------------------------------------------------------------------------
  {
    id: "hlp-how-to-book-a-tour",
    slug: "how-to-book-a-tour",
    category: "booking",
    title: { en: "How to book a tour", fa: "چطور یک تور را رزرو کنیم" },
    summary: {
      en: "From choosing a departure to your confirmation email, in five steps.",
      fa: "از انتخاب تاریخ حرکت تا ایمیل تأیید، در پنج قدم.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Booking takes about ten minutes, and nothing is charged until the last step.",
          fa: "رزرو حدود ده دقیقه طول می‌کشد و تا آخرین مرحله هیچ مبلغی از شما کم نمی‌شود.",
        },
      },
      { type: "heading", text: { en: "The five steps", fa: "پنج قدم رزرو" } },
      {
        type: "list",
        items: [
          { en: "Open the tour and choose a departure under Dates & prices.", fa: "تور را باز کنید و از بخش «تاریخ‌ها و قیمت‌ها» یک تاریخ حرکت انتخاب کنید." },
          { en: "Say how many adults, children and infants are coming, and pick your rooms.", fa: "بگویید چند بزرگسال، کودک و نوزاد همراه‌اند و اتاق‌هایتان را انتخاب کنید." },
          { en: "Add extras if you want them, such as transfers or insurance.", fa: "اگر لازم دارید، ترانسفر یا بیمه را هم به رزرو اضافه کنید." },
          { en: "Type each traveler's name exactly as it appears in the passport.", fa: "نام هر مسافر را دقیقاً مثل گذرنامه وارد کنید." },
          { en: "Pay the 25% deposit, or the full price, and your confirmation arrives by email.", fa: "بیعانهٔ ۲۵ درصدی یا کل مبلغ را بپردازید؛ ایمیل تأیید چند دقیقه بعد در صندوق‌تان است." },
        ],
      },
      { type: "heading", text: { en: "If the clock runs out", fa: "اگر وقت تمام شد" } },
      {
        type: "tip",
        text: {
          en: "Your seats are held for 15 minutes while you check out. If the clock runs out, pick the same departure again; nothing has been taken.",
          fa: "جایتان در مرحلهٔ پرداخت ۱۵ دقیقه نگه داشته می‌شود. اگر وقت تمام شد، همان تاریخ را دوباره انتخاب کنید؛ چیزی از حسابتان کم نشده است.",
        },
      },
    ],
  },
  {
    id: "hlp-rooms-and-single-supplement",
    slug: "rooms-and-single-supplement",
    category: "booking",
    title: { en: "Choosing rooms, and the single supplement", fa: "انتخاب اتاق و هزینهٔ اتاق یک‌نفره" },
    summary: {
      en: "Twin, double or single: how rooms are priced.",
      fa: "تخت جدا، دوبل یا یک‌نفره؛ قیمت اتاق چطور حساب می‌شود.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Every tour price is per adult, with two people sharing a room. Travelling alone and want a room to yourself? Add the single supplement, which you will see on the tour page and in your total before you pay.",
          fa: "قیمت هر تور برای هر بزرگسال و بر پایهٔ دو نفر در یک اتاق است. اگر تنها سفر می‌کنید و اتاق جدا می‌خواهید، هزینهٔ اتاق یک‌نفره را اضافه کنید؛ مبلغش را پیش از پرداخت در صفحهٔ تور و در جمع کل می‌بینید.",
        },
      },
      { type: "heading", text: { en: "Beds, rooms for three and children", fa: "نوع تخت، اتاق سه‌نفره و کودک" } },
      {
        type: "list",
        items: [
          { en: "Twin or double bed: ask when you book. Hotels confirm bed types closer to the date, so treat it as a request.", fa: "تخت جدا یا دوبل: هنگام رزرو بگویید. هتل‌ها نوع تخت را نزدیک به سفر تأیید می‌کنند، پس آن را یک درخواست بدانید." },
          { en: "Rooms for three: offered on tours where the hotels have them.", fa: "اتاق سه‌نفره: فقط در تورهایی پیشنهاد می‌شود که هتل‌هایشان چنین اتاقی دارند." },
          { en: "Children sharing with parents usually pay a reduced price; see the article on children.", fa: "کودک همراه پدر و مادر معمولاً قیمت کمتری دارد؛ مقالهٔ سفر با کودک را ببینید." },
        ],
      },
      { type: "heading", text: { en: "When single rooms run out", fa: "اگر اتاق یک‌نفره نمانده بود" } },
      {
        type: "tip",
        text: {
          en: "If a date shows no single rooms left, write to us before you give up on it. Sometimes another room type can be arranged.",
          fa: "اگر برای تاریخی اتاق یک‌نفره نمانده، پیش از انصراف برایمان بنویسید. گاهی نوع دیگری از اتاق جور می‌شود.",
        },
      },
    ],
  },
  {
    id: "hlp-travelling-with-children",
    slug: "travelling-with-children",
    category: "booking",
    title: { en: "Travelling with children and infants", fa: "سفر با کودک و نوزاد" },
    summary: {
      en: "Age limits, prices, and what to tell us.",
      fa: "محدودیت سنی، قیمت و چیزهایی که باید به ما بگویید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Every tour page shows a minimum age. A trek or a long hiking week sets it higher than a city tour does, so check it before you choose.",
          fa: "در صفحهٔ هر تور حداقل سن مجاز نوشته شده است. در تورهای کوهنوردی یا پیاده‌روی طولانی این حد از تورهای شهری بالاتر است، پس پیش از انتخاب نگاهی به آن بیندازید.",
        },
      },
      { type: "heading", text: { en: "What children and infants pay", fa: "کودک و نوزاد چقدر می‌پردازند" } },
      {
        type: "paragraph",
        text: {
          en: "Infants (under two) and children (two to eleven) are priced separately from adults, and the booking page shows each price before you pay. Tours marked Family keep the days shorter and the pace gentler.",
          fa: "نوزاد (زیر دو سال) و کودک (دو تا یازده سال) قیمتی جدا از بزرگسال دارند و پیش از پرداخت، مبلغ هرکدام را در صفحهٔ رزرو می‌بینید. تورهایی که برچسب «خانوادگی» دارند روزهای کوتاه‌تر و ریتم آرام‌تری دارند.",
        },
      },
      { type: "heading", text: { en: "What to tell us", fa: "چه باید به ما بگویید" } },
      {
        type: "tip",
        text: {
          en: "Tell us each child's age when you book. Hotels, flights and entry tickets treat ages differently, and we would rather ask than guess.",
          fa: "هنگام رزرو سن هر کودک را بنویسید. هتل و پرواز و بلیت‌ها هرکدام سن را جور دیگری حساب می‌کنند و ما ترجیح می‌دهیم بپرسیم، نه حدس بزنیم.",
        },
      },
    ],
  },
  {
    id: "hlp-what-happens-after-you-book",
    slug: "what-happens-after-you-book",
    category: "booking",
    title: { en: "What happens after you book", fa: "بعد از رزرو چه می‌شود" },
    summary: {
      en: "Your reference, the confirmation, and the dates to remember.",
      fa: "شمارهٔ رزرو، ایمیل تأیید و تاریخ‌هایی که باید به یاد داشته باشید.",
    },
    blocks: [
      { type: "heading", text: { en: "Your booking reference", fa: "شمارهٔ رزروتان را نگه دارید" } },
      {
        type: "paragraph",
        text: {
          en: "Within minutes you will get an email with your booking reference, which looks like TRV-K7M2QX. Keep it: it opens your trip under My Trips, and it is the first thing we ask for when you write to us.",
          fa: "چند دقیقه بعد ایمیلی با شمارهٔ رزرو برایتان می‌آید، چیزی شبیه TRV-K7M2QX. آن را نگه دارید: با آن سفرتان را در «سفرهای من» پیدا می‌کنید و هر وقت برایمان بنویسید، اولین چیزی که می‌پرسیم همین است.",
        },
      },
      { type: "heading", text: { en: "In the days that follow", fa: "در روزهای بعد" } },
      {
        type: "list",
        items: [
          { en: "Your deposit receipt and payment schedule sit under Payments.", fa: "رسید بیعانه و برنامهٔ پرداخت‌ها در بخش «پرداخت‌ها» است." },
          { en: "The date your balance is due is shown on the booking and in a reminder email.", fa: "سررسید مانده‌حساب روی رزرو و در ایمیل یادآوری نوشته شده است." },
          { en: "We will ask for passport details if you have not entered them yet, so we can issue your vouchers.", fa: "اگر مشخصات گذرنامه را هنوز وارد نکرده‌اید، از شما می‌خواهیم تا بتوانیم واچرهایتان را صادر کنیم." },
          { en: "Your trip designer may send a few questions about food, pace and special occasions.", fa: "طراح سفرتان ممکن است چند سؤال دربارهٔ غذا، سرعت سفر و مناسبت‌های ویژه بپرسد." },
        ],
      },
    ],
  },
  {
    id: "hlp-plan-a-custom-trip",
    slug: "plan-a-custom-trip",
    category: "booking",
    title: { en: "Planning a trip that is not on the site", fa: "طراحی سفری که در فهرست نیست" },
    summary: {
      en: "Tell a trip designer what you want and get a proposal.",
      fa: "به یک طراح سفر بگویید چه می‌خواهید تا برایتان پیشنهاد بنویسد.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "If none of our departures fits, ask for a trip of your own. In the custom trip form, say where you want to go, roughly when, how many of you there are and what you would rather avoid.",
          fa: "اگر هیچ‌کدام از تاریخ‌های ما به کارتان نمی‌آید، سفر دلخواهتان را بخواهید. در فرم سفر دلخواه بنویسید کجا می‌خواهید بروید، تقریباً چه زمانی، چند نفرید و از چه چیزی خوشتان نمی‌آید.",
        },
      },
      { type: "heading", text: { en: "After you send the form", fa: "بعد از فرستادن فرم" } },
      {
        type: "paragraph",
        text: {
          en: "A trip designer in Istanbul writes back within one working day, usually with questions. A first proposal follows, with a route, stays and a price. You can change it as often as you like; nothing is booked until you accept it and pay the deposit.",
          fa: "یکی از طراح‌های سفر در استانبول ظرف یک روز کاری جواب می‌دهد و معمولاً چند سؤال دارد. بعد اولین پیشنهاد می‌رسد: مسیر، اقامت و قیمت. هر چند بار بخواهید می‌شود تغییرش داد و تا وقتی نپذیرید و بیعانه ندهید، چیزی رزرو نمی‌شود.",
        },
      },
      { type: "heading", text: { en: "If you have a budget", fa: "اگر بودجهٔ مشخصی دارید" } },
      {
        type: "tip",
        text: {
          en: "If you have a budget in mind, say so. We will suggest stays that fit it, not just the most expensive ones.",
          fa: "اگر بودجه‌ای در ذهن دارید، بنویسید. به‌جای گران‌ترین گزینه‌ها، اقامتی پیشنهاد می‌کنیم که به بودجه‌تان بخورد.",
        },
      },
    ],
  },

  // ---- Payments ------------------------------------------------------------------------------------------------------
  {
    id: "hlp-deposit-and-balance-schedule",
    slug: "deposit-and-balance-schedule",
    category: "payments",
    title: { en: "Deposit and balance: when you pay what", fa: "بیعانه و مانده‌حساب: چه زمانی چه مبلغی" },
    summary: {
      en: "25% when you book, the rest 60 days before departure.",
      fa: "۲۵ درصد هنگام رزرو، بقیه تا ۶۰ روز پیش از حرکت.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "To confirm a booking you pay a deposit of 25% of the total. The balance is due 60 days before departure. We email a reminder before the date, and it is shown under Payments in your account.",
          fa: "برای قطعی شدن رزرو، بیعانهٔ ۲۵ درصد از مبلغ کل را می‌پردازید. مانده‌حساب تا ۶۰ روز پیش از حرکت باید تسویه شود. پیش از سررسید برایتان ایمیل یادآوری می‌فرستیم و تاریخش در بخش «پرداخت‌ها» هم هست.",
        },
      },
      { type: "heading", text: { en: "Depending on when you book", fa: "بسته به زمان رزرو" } },
      {
        type: "list",
        items: [
          { en: "Booking more than 60 days ahead: 25% now, 75% later.", fa: "رزرو بیش از ۶۰ روز مانده به حرکت: ۲۵ درصد حالا، ۷۵ درصد بعداً." },
          { en: "Booking within 60 days of departure: the full price is due at once.", fa: "رزرو کمتر از ۶۰ روز مانده به حرکت: کل مبلغ همان لحظه پرداخت می‌شود." },
          { en: "You can pay in full whenever you like, and nothing is left to fall due.", fa: "هر وقت بخواهید می‌توانید یک‌جا تسویه کنید؛ دیگر چیزی سررسید نمی‌شود." },
        ],
      },
      { type: "heading", text: { en: "If you pay the balance early", fa: "اگر مانده‌حساب را زودتر بدهید" } },
      {
        type: "tip",
        text: {
          en: "Paying the balance early does not change your cancellation terms, which always count back from the departure date.",
          fa: "زودتر پرداختن مانده‌حساب شرایط لغو را عوض نمی‌کند؛ آن‌ها همیشه از تاریخ حرکت حساب می‌شوند.",
        },
      },
    ],
  },
  {
    id: "hlp-payment-methods-and-currency",
    slug: "payment-methods-and-currency",
    category: "payments",
    title: { en: "Payment methods and currencies", fa: "روش‌های پرداخت و ارز" },
    summary: {
      en: "Card, PayPal, bank transfer or USDT, and what to use from Iran.",
      fa: "کارت، PayPal، انتقال بانکی یا USDT، و راه پرداخت از ایران.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "You can pay by card, PayPal, bank transfer or USDT on the TRON network. A gift card can cover all or part of any booking.",
          fa: "با کارت بانکی، PayPal، انتقال بانکی یا USDT روی شبکهٔ TRON می‌توانید پرداخت کنید. کارت هدیه هم می‌تواند همهٔ مبلغ هر رزرو یا بخشی از آن را بپوشاند.",
        },
      },
      { type: "heading", text: { en: "Prices and exchange rates", fa: "ارز و نرخ تبدیل" } },
      {
        type: "paragraph",
        text: {
          en: "Prices are set in US dollars. You can browse in euros, pounds, dirhams, lira or toman, and the payment page shows the exact amount and exchange rate before you confirm.",
          fa: "قیمت‌ها به دلار آمریکا تعیین شده‌اند. می‌توانید آن‌ها را به یورو، پوند، درهم، لیر یا تومان ببینید؛ مبلغ دقیق و نرخ تبدیل پیش از تأیید پرداخت در صفحه نوشته شده است.",
        },
      },
      { type: "heading", text: { en: "Paying from Iran", fa: "پرداخت از ایران" } },
      {
        type: "tip",
        text: {
          en: "Cards issued by Iranian banks cannot be used on our payment page, because it is hosted abroad. If you are paying from Iran, use a bank transfer or USDT instead.",
          fa: "کارت‌های بانکی ایرانی روی صفحهٔ پرداخت ما کار نمی‌کنند، چون این درگاه خارجی است. اگر از ایران پرداخت می‌کنید، راهتان انتقال بانکی یا USDT است.",
        },
      },
    ],
  },
  {
    id: "hlp-pay-by-bank-transfer-or-usdt",
    slug: "pay-by-bank-transfer-or-usdt",
    category: "payments",
    title: { en: "Paying by bank transfer or USDT", fa: "پرداخت با انتقال بانکی یا USDT" },
    summary: {
      en: "Step by step, with the one mistake to avoid.",
      fa: "قدم‌به‌قدم، با اشتباهی که نباید بکنید.",
    },
    blocks: [
      { type: "heading", text: { en: "Bank transfer", fa: "انتقال بانکی" } },
      {
        type: "paragraph",
        text: {
          en: "Choose Bank transfer at checkout and the page shows our account details and a payment reference. Put that reference in the transfer so we can match it. We hold your seats for three working days while the money arrives, and the booking is confirmed when we see it.",
          fa: "در مرحلهٔ پرداخت «انتقال بانکی» را بزنید تا مشخصات حساب ما و یک شناسهٔ پرداخت نشان داده شود. همان شناسه را در توضیحات حواله بنویسید تا واریزی را پیدا کنیم. تا رسیدن پول سه روز کاری جایتان را نگه می‌داریم و به‌محض دیدن واریزی، رزرو تأیید می‌شود.",
        },
      },
      { type: "heading", text: { en: "USDT", fa: "USDT" } },
      {
        type: "paragraph",
        text: {
          en: "Choose USDT and the page shows a wallet address and the exact amount. Send it on the TRON network (TRC-20) only; tokens sent on any other network cannot be recovered. Then paste the transaction ID (TXID) into the page. Once the network confirms it, usually within minutes, the booking is confirmed.",
          fa: "گزینهٔ USDT را بزنید تا نشانی کیف پول و مبلغ دقیق را ببینید. فقط روی شبکهٔ TRON (TRC-20) بفرستید؛ ارسال روی شبکهٔ دیگر قابل برگشت نیست. بعد شناسهٔ تراکنش (TXID) را در همان صفحه بچسبانید. وقتی شبکه تأییدش کند، که معمولاً چند دقیقه طول می‌کشد، رزرو تأیید می‌شود.",
        },
      },
    ],
  },
  {
    id: "hlp-gift-cards-and-coupons",
    slug: "gift-cards-and-coupons",
    category: "payments",
    title: { en: "Gift cards and coupon codes", fa: "کارت هدیه و کد تخفیف" },
    summary: {
      en: "Buying, giving and using them.",
      fa: "خرید، هدیه دادن و استفاده از آن‌ها.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "A gift card goes towards any booking, and you can use it for the deposit, the balance or the whole trip. Buy one from the Gift cards page: choose an amount, add a message and a delivery date, and the recipient gets the code by email.",
          fa: "کارت هدیه روی هر رزروی خرج می‌شود؛ می‌توانید آن را برای بیعانه، مانده‌حساب یا کل سفر به کار ببرید. از صفحهٔ کارت هدیه مبلغ را انتخاب کنید، پیام و تاریخ ارسال بنویسید تا کد به ایمیل گیرنده برسد.",
        },
      },
      { type: "heading", text: { en: "Using a code at checkout", fa: "وارد کردن کد موقع پرداخت" } },
      {
        type: "paragraph",
        text: {
          en: "At checkout, enter the code under Gift card or coupon. If the card is worth less than the total, you pay the rest another way; if it is worth more, what is left stays on the card.",
          fa: "موقع پرداخت، کد را در بخش «کارت هدیه یا کد تخفیف» وارد کنید. اگر ارزش کارت از جمع کل کمتر باشد، بقیه را با روش دیگری می‌پردازید؛ اگر بیشتر باشد، باقی‌مانده روی کارت می‌ماند.",
        },
      },
      { type: "heading", text: { en: "How a coupon differs", fa: "فرق کد تخفیف با کارت هدیه" } },
      {
        type: "tip",
        text: {
          en: "A coupon is different: it takes money off the price, may need a minimum spend and may be for first bookings only. The conditions are written on each one.",
          fa: "کد تخفیف چیز دیگری است: از قیمت کم می‌کند، ممکن است حداقل خرید داشته باشد یا فقط برای اولین رزرو باشد. شرایطش روی خود کد نوشته شده است.",
        },
      },
    ],
  },
  {
    id: "hlp-invoices-and-receipts",
    slug: "invoices-and-receipts",
    category: "payments",
    title: { en: "Invoices and receipts", fa: "فاکتور و رسید پرداخت" },
    summary: {
      en: "Where to download them, and how to put a company name on one.",
      fa: "از کجا دانلودشان کنید و چطور نام شرکت را روی فاکتور بیاورید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Every payment produces a receipt, and each booking has an invoice with a number like INV-104417. Both are under Payments in your account: open the booking and press Download.",
          fa: "برای هر پرداخت یک رسید صادر می‌شود و هر رزرو یک فاکتور دارد با شماره‌ای مثل INV-104417. هر دو در بخش «پرداخت‌ها» هستند: رزرو را باز کنید و دانلود را بزنید.",
        },
      },
      { type: "heading", text: { en: "A company name on the invoice", fa: "نام شرکت روی فاکتور" } },
      {
        type: "paragraph",
        text: {
          en: "Need a company name, a tax number or a different address on the invoice? Write to us with the booking reference and we will reissue it. The old one is marked void, so only one is ever valid.",
          fa: "نام شرکت، شمارهٔ مالیاتی یا نشانی دیگری روی فاکتور می‌خواهید؟ همراه شمارهٔ رزرو برایمان بنویسید تا دوباره صادرش کنیم. فاکتور قبلی باطل می‌شود و فقط یکی معتبر می‌ماند.",
        },
      },
      { type: "heading", text: { en: "Which currency they show", fa: "ارز فاکتور و رسید" } },
      {
        type: "tip",
        text: {
          en: "An invoice shows the total in dollars. The receipt for each payment also shows the amount and rate in the currency you paid in.",
          fa: "جمع فاکتور به دلار است. رسید هر پرداخت، مبلغ و نرخ تبدیل را به ارزی که با آن پرداخت کرده‌اید هم نشان می‌دهد.",
        },
      },
    ],
  },

  // ---- Changes and cancellations -------------------------------------------------------------------------------------
  {
    id: "hlp-cancellation-and-refunds",
    slug: "cancellation-and-refunds",
    category: "changes",
    title: { en: "Cancelling a booking, and what you get back", fa: "لغو رزرو و مبلغ بازپرداختی" },
    summary: {
      en: "The three tiers, counted back from the departure date.",
      fa: "سه پله، که از تاریخ حرکت به عقب شمرده می‌شوند.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "What comes back depends on how far ahead of departure you cancel. We count from the day the tour starts, and the percentage applies to what you have paid so far.",
          fa: "میزان بازپرداخت به این بستگی دارد که چه مدت پیش از حرکت لغو کنید. شمارش از روز شروع تور است و درصد روی مبلغی که تا حالا پرداخته‌اید حساب می‌شود.",
        },
      },
      { type: "heading", text: { en: "How much comes back", fa: "چقدر برمی‌گردد" } },
      {
        type: "list",
        items: [
          { en: "60 days or more before departure: 90% is refunded.", fa: "۶۰ روز یا بیشتر مانده به حرکت: ۹۰ درصد برمی‌گردد." },
          { en: "30 to 59 days before: 50% is refunded.", fa: "۳۰ تا ۵۹ روز مانده: ۵۰ درصد برمی‌گردد." },
          { en: "Fewer than 30 days before: no refund.", fa: "کمتر از ۳۰ روز مانده: مبلغی بازپرداخت نمی‌شود." },
        ],
      },
      { type: "heading", text: { en: "Tours marked Free cancellation", fa: "تورهای لغو رایگان" } },
      {
        type: "paragraph",
        text: {
          en: "The exception is any tour marked Free cancellation, which you can cancel at no cost until seven days before departure.",
          fa: "تورهایی که برچسب «لغو رایگان» دارند استثنا هستند؛ آن‌ها را تا هفت روز پیش از حرکت بدون هزینه می‌توانید لغو کنید.",
        },
      },
      { type: "heading", text: { en: "How to cancel", fa: "چطور لغو کنیم" } },
      {
        type: "tip",
        text: {
          en: "Cancel from My Trips or write to us. The date of your request is the one that counts.",
          fa: "لغو را از «سفرهای من» انجام دهید یا برایمان بنویسید. ملاک، تاریخ درخواست شماست.",
        },
      },
    ],
  },
  {
    id: "hlp-free-cancellation-tours",
    slug: "free-cancellation-tours",
    category: "changes",
    title: { en: "How Free cancellation works", fa: "لغو رایگان یعنی چه" },
    summary: {
      en: "Which tours have it, and the one date to watch.",
      fa: "کدام تورها دارندش و کدام تاریخ را باید به یاد داشت.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Tours with a Free cancellation badge can be cancelled at no cost up to seven days before departure. The badge shows on the tour card and again in the policies section of its page, so you can check before you book.",
          fa: "تورهایی که نشان «لغو رایگان» دارند را تا هفت روز پیش از حرکت می‌توانید بدون هزینه لغو کنید. این نشان روی کارت تور و در بخش شرایط صفحهٔ آن هست، پس پیش از رزرو می‌توانید ببینید.",
        },
      },
      { type: "heading", text: { en: "If you cancel too late", fa: "هفت روز آخر" } },
      {
        type: "paragraph",
        text: {
          en: "Inside those last seven days there is no refund. That line does not move, even if you have already paid the balance. For a tour that starts on 20 June, the last day to cancel at no cost is 13 June.",
          fa: "در هفت روز آخر بازپرداختی در کار نیست. این مرز جابه‌جا نمی‌شود، حتی اگر مانده‌حساب را از قبل پرداخته باشید. برای توری که ۲۰ خرداد شروع می‌شود، آخرین روز لغو بدون هزینه ۱۳ خرداد است.",
        },
      },
      { type: "heading", text: { en: "Where insurance fits in", fa: "حساب بیمه جداست" } },
      {
        type: "tip",
        text: {
          en: "Insurance is a separate product with its own terms. Read them before you rely on it.",
          fa: "بیمه محصولی جداست و شرایط خودش را دارد. پیش از اتکا به آن، شرایطش را بخوانید.",
        },
      },
    ],
  },
  {
    id: "hlp-change-dates-or-travelers",
    slug: "change-dates-or-travelers",
    category: "changes",
    title: { en: "Changing your dates or travelers", fa: "تغییر تاریخ یا مسافران" },
    summary: {
      en: "What is simple, what costs money, and how to ask.",
      fa: "چه چیزی ساده است، چه چیزی هزینه دارد و چطور درخواست بدهید.",
    },
    blocks: [
      { type: "heading", text: { en: "Correcting a name or number", fa: "اصلاح نام یا شماره" } },
      {
        type: "paragraph",
        text: {
          en: "Correcting a name, a passport number or a dietary note is free at any time. If your tour includes flights, tell us at once, because airlines are strict about names.",
          fa: "اصلاح غلط املایی نام، شمارهٔ گذرنامه یا توضیح دربارهٔ غذا هر زمان رایگان است. اگر تور پرواز دارد، همان لحظه خبرمان کنید، چون شرکت‌های هواپیمایی دربارهٔ نام سخت‌گیرند.",
        },
      },
      { type: "heading", text: { en: "Moving to another date", fa: "عوض کردن تاریخ" } },
      {
        type: "paragraph",
        text: {
          en: "Moving to another departure of the same tour is possible when there are free seats. Before the balance is due it costs only any difference in price. After that, we treat it as a cancellation and a new booking, under our cancellation terms.",
          fa: "جابه‌جایی به تاریخ دیگری از همان تور، اگر جا باشد، تا پیش از سررسید مانده‌حساب فقط اختلاف قیمت دارد. بعد از آن، تغییر را لغو و رزرو تازه حساب می‌کنیم و شرایط لغو اعمال می‌شود.",
        },
      },
      { type: "heading", text: { en: "Adding a traveler", fa: "اضافه کردن مسافر" } },
      {
        type: "tip",
        text: {
          en: "Adding a traveler is easiest early. Rooms and flights get harder to extend as the date comes closer.",
          fa: "برای اضافه کردن مسافر هم زودتر بهتر است؛ هرچه به حرکت نزدیک‌تر شوید، جا در اتاق‌ها و پروازها سخت‌تر پیدا می‌شود.",
        },
      },
    ],
  },
  {
    id: "hlp-how-refunds-are-paid",
    slug: "how-refunds-are-paid",
    category: "changes",
    title: { en: "How and when refunds are paid", fa: "بازپرداخت چطور و کی انجام می‌شود" },
    summary: {
      en: "Where the money goes, and how long to allow.",
      fa: "پول به کجا برمی‌گردد و چقدر باید صبر کنید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "A refund goes back the way the money came. Card and PayPal payments return to the same card or account, bank transfers to the sending account, and USDT to the wallet it came from, on the TRON network. Gift card money returns to the card.",
          fa: "بازپرداخت از همان راهی انجام می‌شود که پول آمده است: پرداخت با کارت یا PayPal به همان کارت یا حساب برمی‌گردد، انتقال بانکی به حساب فرستنده، و USDT روی شبکهٔ TRON به همان کیف پولی که از آن آمده. مبلغ کارت هدیه به خود کارت برمی‌گردد.",
        },
      },
      { type: "heading", text: { en: "How long it takes", fa: "چقدر طول می‌کشد" } },
      {
        type: "paragraph",
        text: {
          en: "After you cancel, our desk reviews the request within two working days and tells you the amount. Banks then need five to ten working days to show it, and the time varies from bank to bank.",
          fa: "بعد از لغو، دفتر ما ظرف دو روز کاری درخواست را بررسی می‌کند و مبلغ را به شما می‌گوید. بانک‌ها معمولاً پنج تا ده روز کاری طول می‌کشند تا آن را نشان بدهند و این زمان از بانکی به بانک دیگر فرق می‌کند.",
        },
      },
      { type: "heading", text: { en: "If you paid in another currency", fa: "اگر با ارز دیگری پرداخته‌اید" } },
      {
        type: "tip",
        text: {
          en: "A refund is worked out in dollars, so if you paid in another currency, a small difference from the exchange rate is normal.",
          fa: "بازپرداخت به دلار محاسبه می‌شود؛ اگر با ارز دیگری پرداخته باشید، کمی تفاوت به‌خاطر نرخ تبدیل طبیعی است.",
        },
      },
    ],
  },
  {
    id: "hlp-if-we-cancel-a-departure",
    slug: "if-we-cancel-a-departure",
    category: "changes",
    title: { en: "If we cancel a departure", fa: "اگر خودمان یک حرکت را لغو کنیم" },
    summary: {
      en: "Minimum group sizes, and what you can choose.",
      fa: "حداقل تعداد مسافر و گزینه‌هایی که پیش رو دارید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Every tour has a minimum group size, and a departure is guaranteed once enough seats are sold. If we ever have to cancel one, because too few people booked or because the situation on the ground is unsafe, we write to you as soon as we know and explain your options.",
          fa: "هر تور حداقل تعداد مسافر دارد و حرکت از وقتی که به آن تعداد برسیم قطعی است. اگر مجبور شویم حرکتی را لغو کنیم، چون رزروها کم بوده یا اوضاع محل امن نیست، به‌محض اینکه بدانیم برایتان می‌نویسیم و گزینه‌هایتان را توضیح می‌دهیم.",
        },
      },
      { type: "heading", text: { en: "What you can choose", fa: "چه گزینه‌هایی دارید" } },
      {
        type: "list",
        items: [
          { en: "Move to another departure of the same tour, or to a different tour, and settle any price difference.", fa: "به تاریخ دیگری از همان تور یا تور دیگری بروید و اختلاف قیمت را تسویه کنید." },
          { en: "Take a full refund of everything you have paid us, extras included.", fa: "تمام مبلغی را که پرداخته‌اید، از جمله خدمات اضافه، پس بگیرید." },
        ],
      },
      { type: "heading", text: { en: "Do the cancellation tiers apply?", fa: "چیزی هم کسر می‌شود؟" } },
      {
        type: "tip",
        text: {
          en: "The cancellation tiers apply only when you cancel. When we do, none of them applies.",
          fa: "درصدهای لغو فقط وقتی اعمال می‌شود که خود شما لغو کنید. اگر ما لغو کنیم، هیچ‌کدام اعمال نمی‌شود.",
        },
      },
    ],
  },

  // ---- Documents and visas -------------------------------------------------------------------------------------------
  {
    id: "hlp-passport-validity-and-names",
    slug: "passport-validity-and-names",
    category: "documents",
    title: { en: "Passports: validity and names", fa: "گذرنامه: اعتبار و نام" },
    summary: {
      en: "Six months, blank pages, and names that match exactly.",
      fa: "شش ماه اعتبار، صفحهٔ سفید و نامی که دقیقاً با گذرنامه یکی باشد.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Your passport should be valid for at least six months after the day you return. Many countries refuse entry on less, and airlines can refuse boarding. Check the expiry date before you book, not after.",
          fa: "گذرنامه‌تان باید دست‌کم شش ماه پس از روز بازگشت اعتبار داشته باشد. بسیاری از کشورها با کمتر از آن اجازهٔ ورود نمی‌دهند و شرکت هواپیمایی ممکن است سوار نکند. تاریخ انقضا را پیش از رزرو نگاه کنید، نه بعد از آن.",
        },
      },
      { type: "heading", text: { en: "Blank pages and names", fa: "صفحهٔ سفید و نام" } },
      {
        type: "list",
        items: [
          { en: "Keep two or three blank pages free for stamps and visas.", fa: "دو سه صفحهٔ سفید برای مهر و ویزا خالی بگذارید." },
          { en: "Enter your name exactly as printed in the passport, middle names included.", fa: "نام را دقیقاً مثل گذرنامه بنویسید، با نام‌های میانی." },
          { en: "Use the Latin spelling printed in the passport, not the one on your bank card or email.", fa: "املای لاتین نام همان است که در گذرنامه چاپ شده، نه آنچه روی کارت بانکی یا ایمیل‌تان دارید." },
        ],
      },
      { type: "heading", text: { en: "If yours is close to expiry", fa: "اگر اعتبارش دارد تمام می‌شود" } },
      {
        type: "tip",
        text: {
          en: "If your passport is close to the limit, renew it first and book afterwards.",
          fa: "اگر گذرنامه‌تان به مرز اعتبار نزدیک است، اول تمدیدش کنید و بعد رزرو کنید.",
        },
      },
    ],
  },
  {
    id: "hlp-visas-and-entry-rules",
    slug: "visas-and-entry-rules",
    category: "documents",
    title: { en: "Visas and entry rules", fa: "ویزا و قوانین ورود" },
    summary: {
      en: "Why your passport matters, and what we do for you.",
      fa: "چرا گذرنامه‌تان مهم است و ما چه کاری برایتان انجام می‌دهیم.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Visa rules depend on the passport you hold and the country you enter, and they change. A traveler with an Iranian passport usually needs a visa for more of our destinations than one with a European or North American passport.",
          fa: "شرایط ویزا به گذرنامه‌ای که دارید و کشوری که وارد آن می‌شوید بستگی دارد و گاهی عوض می‌شود. دارندهٔ گذرنامهٔ ایرانی معمولاً برای شمار بیشتری از مقصدهای ما از دارندهٔ گذرنامهٔ اروپایی یا آمریکای شمالی ویزا لازم دارد.",
        },
      },
      { type: "heading", text: { en: "What we do for you", fa: "ما چه کار می‌کنیم" } },
      {
        type: "paragraph",
        text: {
          en: "Before you pay, tell us your nationality and we will say what applies and how long it takes. For some countries we arrange the visa or an authorisation code ourselves; for others you apply at an embassy or online, and we send the letters and bookings you need.",
          fa: "پیش از پرداخت، ملیت‌تان را بگویید تا بگوییم چه چیزی لازم است و چقدر طول می‌کشد. برای بعضی کشورها خودمان ویزا یا کد ورود را می‌گیریم؛ برای بقیه باید در سفارت یا اینترنتی درخواست بدهید و ما نامه و رزروهای لازم را می‌فرستیم.",
        },
      },
      { type: "heading", text: { en: "How early to start", fa: "زمان و هزینهٔ ویزا" } },
      {
        type: "tip",
        text: {
          en: "Start early. Embassy appointments can take weeks, and the visa fee is paid to the government, not to us.",
          fa: "زود شروع کنید. نوبت سفارت گاهی هفته‌ها طول می‌کشد و هزینهٔ ویزا به دولت پرداخت می‌شود، نه به ما.",
        },
      },
    ],
  },
  {
    id: "hlp-travel-insurance",
    slug: "travel-insurance",
    category: "documents",
    title: { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    summary: {
      en: "Three levels, and why you should not skip it.",
      fa: "سه سطح، و دلیل اینکه نباید از آن بگذرید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "You can add insurance at three levels when you book. The booking page lists what each level covers and where its limits are, so read it as you would a contract.",
          fa: "هنگام رزرو می‌توانید بیمه را در سه سطح اضافه کنید. صفحهٔ رزرو نشان می‌دهد هر سطح چه چیزهایی را پوشش می‌دهد و سقف‌هایش کجاست؛ آن را مثل یک قرارداد بخوانید.",
        },
      },
      { type: "heading", text: { en: "Is it compulsory?", fa: "اجباری است یا اختیاری" } },
      {
        type: "paragraph",
        text: {
          en: "Insurance is compulsory for entry to Iran, and we strongly recommend it everywhere else: a hospital bill abroad or a cancelled flight costs far more than the premium.",
          fa: "بیمهٔ مسافرتی برای ورود به ایران الزامی است و برای هر مقصد دیگر هم قویاً توصیه می‌کنیم: هزینهٔ بیمارستان در خارج از کشور یا یک پرواز لغوشده بسیار بیشتر از حق بیمه است.",
        },
      },
      { type: "heading", text: { en: "If you have your own policy", fa: "اگر خودتان بیمه‌نامه دارید" } },
      {
        type: "tip",
        text: {
          en: "Bought your own policy elsewhere? That is fine. Upload the certificate under Travelers & Documents so we have it on file.",
          fa: "بیمه‌نامهٔ خودتان را از جای دیگری گرفته‌اید؟ مشکلی نیست. گواهی را در «مسافران و مدارک» بارگذاری کنید تا در پرونده باشد.",
        },
      },
    ],
  },
  {
    id: "hlp-health-and-vaccinations",
    slug: "health-and-vaccinations",
    category: "documents",
    title: { en: "Health, vaccinations and medicines", fa: "سلامت، واکسن و دارو" },
    summary: {
      en: "What to check with your doctor and what to carry.",
      fa: "چه چیزهایی را با پزشک در میان بگذارید و چه چیزهایی همراه ببرید.",
    },
    blocks: [
      { type: "heading", text: { en: "Vaccines and seeing a doctor", fa: "واکسن و مشورت با پزشک" } },
      {
        type: "paragraph",
        text: {
          en: "Each tour page has a Know before you go section with health notes for that country. Most trips need no special vaccines, but a few destinations ask for proof of yellow fever vaccination, depending on where you have travelled from. See a doctor or a travel clinic a month or two before you leave.",
          fa: "در صفحهٔ هر تور بخش «پیش از سفر بدانید» نکته‌های سلامت آن کشور را آورده است. بیشتر سفرها واکسن خاصی نمی‌خواهند، ولی چند مقصد بسته به اینکه از کجا آمده‌اید گواهی واکسن تب زرد می‌خواهند. یکی دو ماه پیش از حرکت با پزشک یا مرکز بهداشت مسافرتی صحبت کنید.",
        },
      },
      { type: "heading", text: { en: "Medicines, allergies and mobility", fa: "دارو، حساسیت و محدودیت جسمی" } },
      {
        type: "list",
        items: [
          { en: "Carry regular medicines in the original packaging, enough for the whole trip plus a few extra days.", fa: "داروهای همیشگی را در بستهٔ اصلی و به اندازهٔ کل سفر، به‌علاوهٔ چند روز اضافه، همراه ببرید." },
          { en: "Write down the generic name of each medicine; brand names change from country to country.", fa: "نام علمی هر دارو را بنویسید و همراه داشته باشید؛ نام تجاری دارو از کشوری به کشور دیگر فرق می‌کند." },
          { en: "Tell us about allergies and mobility needs so we can pass them to guides and hotels.", fa: "حساسیت‌ها و محدودیت‌های جسمی‌تان را به ما بگویید تا به راهنما و هتل برسانیم." },
        ],
      },
    ],
  },
  {
    id: "hlp-your-trip-pack-and-vouchers",
    slug: "your-trip-pack-and-vouchers",
    category: "documents",
    title: { en: "Your trip pack: vouchers, tickets and final details", fa: "بستهٔ سفر: واچر، بلیت و جزئیات نهایی" },
    summary: {
      en: "What we send, when, and what to save or print.",
      fa: "چه چیزی می‌فرستیم، کی، و چه چیزی را ذخیره یا چاپ کنید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "About two weeks before departure, if your balance is paid, your trip pack appears under My Trips and arrives by email. It holds your vouchers for hotels and transfers, any e-tickets, the day-by-day plan, and the names and numbers of your guide and our desk.",
          fa: "حدود دو هفته پیش از حرکت، اگر مانده‌حساب پرداخت شده باشد، بستهٔ سفر در «سفرهای من» قرار می‌گیرد و به ایمیلتان هم می‌آید. در آن واچر هتل‌ها و ترانسفرها، بلیت‌های الکترونیک، برنامهٔ روزبه‌روز و نام و شمارهٔ راهنما و دفتر ما هست.",
        },
      },
      { type: "heading", text: { en: "What to save or print", fa: "روی گوشی یا روی کاغذ" } },
      {
        type: "paragraph",
        text: {
          en: "Save it on your phone, and print the vouchers if you prefer paper. In some places mobile data is patchy, and a saved copy is what gets you through the hotel door.",
          fa: "آن را روی گوشی ذخیره کنید و اگر کاغذ را بیشتر دوست دارید، واچرها را چاپ بگیرید. در بعضی جاها اینترنت ضعیف است و نسخهٔ ذخیره‌شده است که در ورودی هتل کارتان را راه می‌اندازد.",
        },
      },
      { type: "heading", text: { en: "If something in it is wrong", fa: "اگر اشتباهی در آن دیدید" } },
      {
        type: "tip",
        text: {
          en: "Spotted a mistake in a name or a date? Write to us the same day. Fixing it early is quick and free.",
          fa: "اشتباهی در نام یا تاریخ دیدید؟ همان روز بنویسید؛ اصلاح زودهنگام سریع و رایگان است.",
        },
      },
    ],
  },

  // ---- On the road ---------------------------------------------------------------------------------------------------
  {
    id: "hlp-reaching-us-while-you-travel",
    slug: "reaching-us-while-you-travel",
    category: "on-the-road",
    title: { en: "Reaching us while you travel", fa: "در سفر چطور به ما برسید" },
    summary: {
      en: "Your guide first, then our Istanbul desk, at any hour.",
      fa: "اول راهنمایتان، بعد دفتر استانبول، در هر ساعت.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "On the road, your guide is the first person to ask. They know the hotel, the driver and the day's plan, and can often solve things on the spot. For anything they cannot solve, our desk in Istanbul answers at any hour.",
          fa: "در سفر اولین نفری که باید بپرسید راهنمایتان است؛ هتل و راننده و برنامهٔ آن روز را او می‌شناسد و اغلب همان‌جا مشکل را حل می‌کند. اگر کاری از او برنیامد، دفتر ما در استانبول هر ساعتی جواب می‌دهد.",
        },
      },
      { type: "heading", text: { en: "How to reach the desk", fa: "راه‌های تماس با دفتر" } },
      {
        type: "list",
        items: [
          { en: "Phone: +1 555 0142", fa: "تلفن: ⁦+1 555 0142⁩" },
          { en: "Email: hello@karvan.example", fa: "ایمیل: hello@karvan.example" },
          { en: "Messages in your account, which reach the same desk", fa: "پیام از حساب کاربری، که به همان دفتر می‌رسد" },
        ],
      },
      { type: "heading", text: { en: "If you lose signal", fa: "وقتی آنتن نیست" } },
      {
        type: "tip",
        text: {
          en: "Save both contacts on your phone before you leave, while you still have a connection. If you lose signal, any hotel reception can help you reach us through its own phone or Wi-Fi.",
          fa: "پیش از حرکت هر دو راه تماس را در گوشی ذخیره کنید، تا وقتی که هنوز به اینترنت دسترسی دارید. اگر آنتن نداشتید، پذیرش هر هتلی با تلفن یا وای‌فای خودش می‌تواند شما را به ما برساند.",
        },
      },
    ],
  },
  {
    id: "hlp-money-cash-and-tips",
    slug: "money-cash-and-tips",
    category: "on-the-road",
    title: { en: "Money on the road: cards, cash and tips", fa: "پول در سفر: کارت، نقد و انعام" },
    summary: {
      en: "What to carry, where cards work, and how tipping goes.",
      fa: "چه همراه داشته باشید، کارت کجا کار می‌کند و انعام چطور است.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "In most of our destinations, cards work in hotels, restaurants and larger shops, but small guesthouses, markets, taxis and tips run on cash. Carry some local currency from the first day, and change money at an official exchange office or the hotel, not in the street.",
          fa: "در بیشتر مقصدهای ما کارت بانکی در هتل و رستوران و فروشگاه‌های بزرگ‌تر کار می‌کند، ولی اقامتگاه‌های کوچک، بازار، تاکسی و انعام با پول نقد پیش می‌روند. از همان روز اول کمی پول محلی همراه داشته باشید و پول را در صرافی مجاز یا هتل عوض کنید، نه در خیابان.",
        },
      },
      { type: "heading", text: { en: "How tipping works", fa: "رسم انعام" } },
      {
        type: "paragraph",
        text: {
          en: "Tips are never compulsory, but a guide and driver who have looked after you well will appreciate one. Ask your guide what is customary where you are.",
          fa: "انعام اجباری نیست، ولی راهنما و راننده‌ای که خوب مراقبتان بوده‌اند از آن خوشحال می‌شوند. از راهنمایتان بپرسید در آن کشور چه رسم است.",
        },
      },
      { type: "heading", text: { en: "Cards in and out of Iran", fa: "کارت‌های ایرانی و خارجی" } },
      {
        type: "tip",
        text: {
          en: "Foreign bank cards do not work in Iran, and Iranian bank cards do not work outside it. On either journey, carry cash in euros or dollars.",
          fa: "کارت‌های بانکی خارجی در ایران کار نمی‌کنند و کارت‌های بانکی ایرانی هم بیرون از ایران. برای هر دو مسیر، پول نقد (یورو یا دلار) همراه داشته باشید.",
        },
      },
    ],
  },
  {
    id: "hlp-dietary-needs-and-halal-food",
    slug: "dietary-needs-and-halal-food",
    category: "on-the-road",
    title: { en: "Dietary needs, halal food and allergies", fa: "رژیم غذایی، غذای حلال و حساسیت" },
    summary: {
      en: "Tell us once, and we pass it on to every kitchen.",
      fa: "یک بار بگویید، ما به همهٔ آشپزخانه‌ها می‌رسانیم.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Add dietary needs when you book, in each traveler's details, or write to us afterwards. We send them to every hotel, restaurant and guide on your trip. Vegetarian, vegan, gluten-free, nut-free and halal are all things we plan around.",
          fa: "نیازهای غذایی را موقع رزرو، در مشخصات هر مسافر، بنویسید یا بعداً برایمان بفرستید. آن‌ها را به همهٔ هتل‌ها، رستوران‌ها و راهنمای سفر می‌رسانیم. گیاه‌خواری، وگان، بدون گلوتن، بدون آجیل و حلال چیزهایی است که برایشان برنامه می‌ریزیم.",
        },
      },
      { type: "heading", text: { en: "Halal food, place by place", fa: "غذای حلال در هر مقصد" } },
      {
        type: "paragraph",
        text: {
          en: "Halal food is the default in Iran, Turkey, Morocco, Egypt, Jordan and Dubai, and takes planning in places such as Japan, Iceland or Peru. Ask before you book and we will tell you honestly which meals will need a compromise.",
          fa: "غذای حلال در ایران، ترکیه، مراکش، مصر، اردن و دبی پیش‌فرض است، ولی در جاهایی مثل ژاپن، ایسلند یا پرو برنامه‌ریزی می‌خواهد. پیش از رزرو بپرسید تا صادقانه بگوییم کدام وعده‌ها ناچار با کمی کوتاه آمدن می‌گذرد.",
        },
      },
      { type: "heading", text: { en: "Serious allergies", fa: "حساسیت‌های شدید" } },
      {
        type: "tip",
        text: {
          en: "For a serious allergy, carry a card in the local language and remind your guide on the first morning. Kitchens differ, and a reminder costs nothing.",
          fa: "اگر حساسیت شدید دارید، کارتی به زبان محلی همراه داشته باشید و صبح روز اول به راهنما یادآوری کنید. آشپزخانه‌ها با هم فرق دارند و یادآوری که ضرری ندارد.",
        },
      },
    ],
  },
  {
    id: "hlp-flights-and-airport-transfers",
    slug: "flights-and-airport-transfers",
    category: "on-the-road",
    title: { en: "Flights, hubs and airport transfers", fa: "پرواز، فرودگاه میانی و ترانسفر فرودگاه" },
    summary: {
      en: "What we arrange, what you book, and how we find you.",
      fa: "ما چه چیزی را ترتیب می‌دهیم، شما چه چیزی را می‌گیرید و چطور همدیگر را پیدا می‌کنیم.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Most tours do not include international flights, so you book your own and send us the arrival details. Choose a flight that lands before the meeting time on day one. From Iran, the usual routes go through Istanbul or Dubai.",
          fa: "بیشتر تورها پرواز بین‌المللی ندارند؛ بلیت را خودتان می‌گیرید و جزئیات ورودتان را برایمان می‌فرستید. پروازی انتخاب کنید که پیش از ساعت قرار روز اول فرود بیاید. از ایران معمولاً مسیر از استانبول یا دبی می‌گذرد.",
        },
      },
      { type: "heading", text: { en: "Airport transfers", fa: "ترانسفر فرودگاه" } },
      {
        type: "paragraph",
        text: {
          en: "Add an airport transfer to your booking and a driver waits in arrivals with your name on a sign. A shared transfer waits for other flights too; a private one leaves when you do.",
          fa: "ترانسفر فرودگاه را به رزرو اضافه کنید تا راننده با تابلوی نام شما در سالن ورودی منتظر باشد. ترانسفر مشترک منتظر پروازهای دیگر هم می‌ماند و ترانسفر اختصاصی هم‌زمان با شما راه می‌افتد.",
        },
      },
      { type: "heading", text: { en: "Connecting on separate tickets", fa: "پرواز با دو بلیت جدا" } },
      {
        type: "tip",
        text: {
          en: "With two separate tickets, leave at least three hours at the hub, because you will collect your bags and check them in again.",
          fa: "اگر دو بلیت جدا دارید، در فرودگاه میانی دست‌کم سه ساعت فاصله بگذارید، چون باید چمدان را بگیرید و دوباره تحویل بدهید.",
        },
      },
    ],
  },
  {
    id: "hlp-when-something-goes-wrong",
    slug: "when-something-goes-wrong",
    category: "on-the-road",
    title: { en: "When something goes wrong on a trip", fa: "وقتی در سفر چیزی به‌هم می‌ریزد" },
    summary: {
      en: "Delays, lost bags and illness: whom to call and what to keep.",
      fa: "تأخیر، چمدان گم‌شده و بیماری: به چه کسی زنگ بزنید و چه چیزی را نگه دارید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Delayed flight, lost bag, a sudden fever: call your guide or the desk first, before you rebook or pay for anything. We can often fix it in one call, and we know which costs an insurer will accept.",
          fa: "پرواز تأخیر کرده، چمدان نرسیده یا ناگهان تب کرده‌اید؟ پیش از آنکه بلیت تازه بخرید یا چیزی بپردازید، اول به راهنما یا دفتر ما زنگ بزنید. اغلب با یک تماس حل می‌شود و می‌دانیم بیمه کدام هزینه‌ها را می‌پذیرد.",
        },
      },
      { type: "heading", text: { en: "Receipts, reports and the insurer", fa: "رسید، گزارش و بیمه" } },
      {
        type: "list",
        items: [
          { en: "Keep every receipt, and photograph damaged or missing luggage.", fa: "همهٔ رسیدها را نگه دارید و از چمدان آسیب‌دیده یا گمشده عکس بگیرید." },
          { en: "Ask the airline for a written report on a lost or delayed bag before you leave the airport.", fa: "پیش از ترک فرودگاه، از شرکت هواپیمایی گزارش کتبی گم شدن یا تأخیر چمدان بخواهید." },
          { en: "Tell the insurer within the time on your policy. The claim is yours, but we will help with the paperwork.", fa: "در مهلتی که در بیمه‌نامه آمده به بیمه خبر بدهید؛ پیگیری خسارت با خود شماست، ولی در کاغذبازی کمکتان می‌کنیم." },
        ],
      },
      { type: "heading", text: { en: "If it is an emergency", fa: "اگر موضوع اورژانسی است" } },
      {
        type: "tip",
        text: {
          en: "In an emergency, call the local emergency number first, then us.",
          fa: "در شرایط اضطراری اول با شمارهٔ اورژانس همان کشور تماس بگیرید، بعد با ما.",
        },
      },
    ],
  },

  // ---- Your account --------------------------------------------------------------------------------------------------
  {
    id: "hlp-create-an-account-and-sign-in",
    slug: "create-an-account-and-sign-in",
    category: "account",
    title: { en: "Creating an account and signing in", fa: "ساخت حساب کاربری و ورود" },
    summary: {
      en: "Password, a sign-in link, or Google, Apple or Facebook.",
      fa: "رمز عبور، پیوند ورود، یا Google و Apple و Facebook.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "An account keeps your trips, payments, saved travelers and messages in one place. Create one with an email address and a password, or continue with Google, Apple or Facebook. We send a message to confirm your address; if it does not arrive, press Resend after a minute and check your spam folder.",
          fa: "در حساب کاربری سفرها، پرداخت‌ها، مسافران ذخیره‌شده و پیام‌هایتان یک‌جا می‌ماند. با ایمیل و رمز عبور حساب بسازید یا با Google، Apple یا Facebook ادامه بدهید. برای تأیید نشانی‌تان پیامی می‌فرستیم؛ اگر نرسید، یک دقیقه بعد «ارسال دوباره» را بزنید و پوشهٔ اسپم را هم نگاه کنید.",
        },
      },
      { type: "heading", text: { en: "Signing in without a password", fa: "ورود بدون رمز عبور" } },
      {
        type: "paragraph",
        text: {
          en: "Prefer not to use a password? Choose Email me a sign-in link, and we send a one-time link that works for a few minutes.",
          fa: "رمز عبور نمی‌خواهید؟ «پیوند ورود را برایم ایمیل کن» را بزنید تا پیوندی یک‌بارمصرف بفرستیم که چند دقیقه اعتبار دارد.",
        },
      },
      { type: "heading", text: { en: "Finding your earlier bookings", fa: "پیدا کردن رزروهای قبلی" } },
      {
        type: "tip",
        text: {
          en: "Sign in with the same email you booked with, so earlier bookings appear under My Trips.",
          fa: "با همان ایمیلی وارد شوید که رزرو کرده‌اید تا رزروهای قبلی در «سفرهای من» بیایند.",
        },
      },
    ],
  },
  {
    id: "hlp-password-reset-and-two-step-code",
    slug: "password-reset-and-two-step-code",
    category: "account",
    title: { en: "Forgotten password and two-step codes", fa: "فراموشی رمز عبور و کد دومرحله‌ای" },
    summary: {
      en: "Get back in, and what to do if you lose your phone.",
      fa: "چطور دوباره وارد شوید و اگر گوشی‌تان گم شد چه کنید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Forgotten your password? Press Forgot password on the sign-in page, enter your email, and open the link we send. It works once and expires after an hour. Then choose a new password.",
          fa: "رمز عبورتان را فراموش کرده‌اید؟ در صفحهٔ ورود «فراموشی رمز عبور» را بزنید، ایمیلتان را بنویسید و پیوندی را که می‌فرستیم باز کنید. این پیوند فقط یک بار کار می‌کند و یک ساعت اعتبار دارد. بعد رمز تازه‌ای انتخاب کنید.",
        },
      },
      { type: "heading", text: { en: "Two-step codes", fa: "کد دومرحله‌ای" } },
      {
        type: "paragraph",
        text: {
          en: "If you turned on two-step sign-in, you enter a six-digit code from your authenticator app after the password. Tick Trust this device to be asked less often. Lost your phone? Use one of the recovery codes you saved when you set it up.",
          fa: "اگر ورود دومرحله‌ای را روشن کرده باشید، بعد از رمز عبور کدی شش‌رقمی از برنامهٔ احراز هویت وارد می‌کنید. با زدن «به این دستگاه اعتماد کن» کمتر کد می‌خواهیم. گوشی‌تان گم شد؟ از یکی از کدهای بازیابی که هنگام فعال‌سازی ذخیره کرده‌اید استفاده کنید.",
        },
      },
      { type: "heading", text: { en: "If you lost the recovery codes", fa: "اگر کدهای بازیابی هم گم شد" } },
      {
        type: "tip",
        text: {
          en: "Lost the recovery codes too? Write to us from the email on the account, and we will check it is you before switching two-step off.",
          fa: "کدهای بازیابی را هم گم کرده‌اید؟ از ایمیلی که روی حساب است برایمان بنویسید تا پس از احراز هویت، ورود دومرحله‌ای را خاموش کنیم.",
        },
      },
    ],
  },
  {
    id: "hlp-saved-travelers-and-documents",
    slug: "saved-travelers-and-documents",
    category: "account",
    title: { en: "Saved travelers and documents", fa: "مسافران ذخیره‌شده و مدارک" },
    summary: {
      en: "Enter passport details once and reuse them.",
      fa: "مشخصات گذرنامه را یک بار وارد کنید و دوباره از آن‌ها استفاده کنید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Under Travelers & Documents you can save the people you travel with: family, friends, colleagues. Each profile holds the name as in the passport, date of birth, nationality, passport number and expiry, and food and mobility notes. At checkout, pick them from the list instead of typing again.",
          fa: "در «مسافران و مدارک» می‌توانید کسانی را که همراهشان سفر می‌کنید ذخیره کنید: خانواده، دوستان، همکاران. هر پروفایل نام مطابق گذرنامه، تاریخ تولد، ملیت، شمارهٔ گذرنامه و تاریخ انقضا و نیازهای غذایی و جسمی را نگه می‌دارد. موقع رزرو آن‌ها را از فهرست انتخاب می‌کنید و دوباره تایپ نمی‌کنید.",
        },
      },
      { type: "heading", text: { en: "Uploading passports and visas", fa: "بارگذاری گذرنامه و ویزا" } },
      {
        type: "paragraph",
        text: {
          en: "You can also upload scans of passports, visas and vaccination certificates. Passport numbers are masked on screen, and we send a reminder when a passport is close to its expiry.",
          fa: "اسکن گذرنامه، ویزا و گواهی واکسن را هم می‌توانید بارگذاری کنید. شمارهٔ گذرنامه روی صفحه پوشیده است و وقتی گذرنامه‌ای به پایان اعتبار نزدیک شود یادآوری می‌فرستیم.",
        },
      },
      { type: "heading", text: { en: "Keeping only what you need", fa: "فقط آنچه لازم است" } },
      {
        type: "tip",
        text: {
          en: "Upload only what a trip needs. You can delete any file whenever you like.",
          fa: "فقط مدارکی را بارگذاری کنید که سفر لازم دارد. هر فایل را هر وقت خواستید می‌توانید پاک کنید.",
        },
      },
    ],
  },
  {
    id: "hlp-language-currency-and-calendar",
    slug: "language-currency-and-calendar",
    category: "account",
    title: { en: "Language, currency and calendar", fa: "زبان، ارز و تقویم" },
    summary: {
      en: "Switch between English and Persian, Jalali dates and your currency.",
      fa: "جابه‌جایی بین فارسی و انگلیسی، تقویم شمسی و ارز دلخواه.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Use the globe in the top bar to switch the site between English and Persian. The currency menu next to it changes how prices are shown: US dollars, euros, pounds, dirhams, lira or toman.",
          fa: "با نماد کرهٔ زمین در نوار بالا زبان سایت را بین انگلیسی و فارسی عوض کنید. منوی ارز کنار آن شیوهٔ نمایش قیمت‌ها را عوض می‌کند: دلار، یورو، پوند، درهم، لیر یا تومان.",
        },
      },
      { type: "heading", text: { en: "Jalali or Gregorian dates", fa: "تقویم شمسی یا میلادی" } },
      {
        type: "paragraph",
        text: {
          en: "Under Settings you can also choose Jalali or Gregorian dates and the first day of the week. Switching to Persian turns on Jalali dates and Persian digits to begin with, and you can turn them off there.",
          fa: "در «تنظیمات» می‌توانید تقویم شمسی یا میلادی و اولین روز هفته را هم انتخاب کنید. وقتی زبان فارسی را می‌زنید، تقویم شمسی و رقم‌های فارسی خودکار روشن می‌شوند؛ اگر دوست نداشتید، در همان‌جا خاموششان کنید.",
        },
      },
      { type: "heading", text: { en: "Does the currency change the price?", fa: "ارز نمایش و مبلغ پرداخت" } },
      {
        type: "tip",
        text: {
          en: "Changing the display currency never changes what you owe. A booking is priced in dollars, and the payment page shows the rate it uses.",
          fa: "عوض کردن ارز نمایش، مبلغی را که باید بپردازید تغییر نمی‌دهد. قیمت رزرو به دلار است و صفحهٔ پرداخت نرخ تبدیل را نشان می‌دهد.",
        },
      },
    ],
  },
  {
    id: "hlp-notifications-and-your-data",
    slug: "notifications-and-your-data",
    category: "account",
    title: { en: "Notifications, emails and your data", fa: "اعلان‌ها، ایمیل‌ها و اطلاعات شما" },
    summary: {
      en: "Choose what we send, and how to close your account.",
      fa: "انتخاب کنید چه چیزی برایتان بفرستیم و چطور حسابتان را ببندید.",
    },
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "We always send the emails a booking needs: confirmation, payment reminders and your trip pack. Everything else is your choice. In Settings, switch offers, journal news and review requests on or off one by one. Notifications on the site appear under the bell.",
          fa: "ایمیل‌هایی را که رزرو لازم دارد همیشه می‌فرستیم: تأیید رزرو، یادآوری پرداخت و بستهٔ سفر. بقیه با خود شماست. در «تنظیمات» پیشنهادها، خبرهای مجلهٔ سفر و درخواست نظر را یکی‌یکی روشن یا خاموش کنید. اعلان‌های درون سایت زیر نماد زنگ می‌آیند.",
        },
      },
      { type: "heading", text: { en: "Closing your account", fa: "بستن حساب" } },
      {
        type: "paragraph",
        text: {
          en: "To close your account, choose Delete account in Settings or write to us. We remove your profile, saved travelers and documents. Invoices and payment records for past bookings are kept for as long as accounting rules require.",
          fa: "برای بستن حساب در «تنظیمات» گزینهٔ «حذف حساب» را بزنید یا برایمان بنویسید. پروفایل، مسافران ذخیره‌شده و مدارکتان را پاک می‌کنیم. فاکتورها و سوابق پرداخت رزروهای گذشته تا مدتی که قانون و حسابداری لازم می‌داند نگه داشته می‌شود.",
        },
      },
      { type: "heading", text: { en: "Unsubscribing from marketing emails", fa: "لغو اشتراک ایمیل‌های تبلیغاتی" } },
      {
        type: "tip",
        text: {
          en: "The unsubscribe link in a marketing email works at once. Booking emails have none, because you need them.",
          fa: "پیوند لغو اشتراک در ایمیل‌های تبلیغاتی همان لحظه اثر می‌کند. ایمیل‌های رزرو چنین پیوندی ندارند، چون به آن‌ها نیاز دارید.",
        },
      },
    ],
  },
]

export const faqs: Faq[] = [
  // ---- Visas ---------------------------------------------------------------------------------------------------------
  {
    id: "faq-visa-do-i-need",
    topic: "visas",
    order: 1,
    question: { en: "Do I need a visa for this trip?", fa: "برای این سفر ویزا لازم دارم؟" },
    answer: {
      en: "It depends on the passport you hold and the country you enter, and the rules change. Each destination page has a short note, but tell us your nationality before you pay and we will say exactly what applies and how long it takes.",
      fa: "به گذرنامه‌تان و کشور مقصد بستگی دارد و قوانینش هم عوض می‌شود. در صفحهٔ هر مقصد توضیح کوتاهی هست، ولی پیش از پرداخت ملیت‌تان را بگویید تا دقیق بگوییم چه چیزی لازم است و چقدر طول می‌کشد.",
    },
  },
  {
    id: "faq-visa-who-applies",
    topic: "visas",
    order: 2,
    question: { en: "Will you get the visa for me?", fa: "ویزا را شما می‌گیرید؟" },
    answer: {
      en: "For some countries we arrange the visa or an authorisation code ourselves. For others you apply at an embassy or online, and we send the letters and bookings you need for the application.",
      fa: "برای بعضی کشورها خودمان ویزا یا کد ورود را می‌گیریم. برای بقیه باید در سفارت یا اینترنتی درخواست بدهید و ما نامه و رزروهایی را که برای پرونده لازم دارید می‌فرستیم.",
    },
  },
  {
    id: "faq-visa-how-early",
    topic: "visas",
    order: 3,
    question: { en: "How early should I start on the visa?", fa: "از چه زمانی برای ویزا اقدام کنم؟" },
    answer: {
      en: "As soon as your dates are firm. Embassy appointments can take weeks, and that is before the application is even looked at. The visa fee goes to the government, not to us.",
      fa: "همین که تاریخ سفرتان قطعی شد. گرفتن نوبت سفارت گاهی هفته‌ها طول می‌کشد و بررسی پرونده تازه بعد از آن شروع می‌شود. هزینهٔ ویزا هم به دولت پرداخت می‌شود، نه به ما.",
    },
  },
  {
    id: "faq-visa-refused",
    topic: "visas",
    order: 4,
    question: { en: "What if my visa is refused?", fa: "اگر ویزایم رد شود چه می‌شود؟" },
    answer: {
      en: "Tell us straight away. A refusal is treated as a cancellation on the day you tell us, under the usual terms, so an early application protects your money. Some travel insurance covers it: read your policy before you rely on that.",
      fa: "همان موقع به ما خبر بدهید. رد شدن ویزا مثل لغو رزرو در همان روز حساب می‌شود و همان شرایط همیشگی را دارد؛ برای همین درخواست زودهنگام از پولتان محافظت می‌کند. بعضی بیمه‌های مسافرتی این مورد را پوشش می‌دهند، ولی پیش از تکیه به آن شرایط بیمه‌نامه را بخوانید.",
    },
  },
  // ---- Changes and cancellations -------------------------------------------------------------------------------------
  {
    id: "faq-cancel-refund",
    topic: "changes",
    order: 1,
    question: { en: "What do I get back if I cancel?", fa: "اگر لغو کنم چقدر برمی‌گردد؟" },
    answer: {
      en: "It counts back from the day the tour starts. 60 days or more before, 90% of what you have paid comes back. From 30 to 59 days, 50%. Fewer than 30 days, nothing. The date of your request is the one that counts.",
      fa: "از روز شروع تور به عقب حساب می‌شود. ۶۰ روز یا بیشتر مانده، ۹۰ درصد مبلغی که پرداخته‌اید برمی‌گردد. ۳۰ تا ۶۰ روز مانده، ۵۰ درصد. کمتر از ۳۰ روز مانده، مبلغی برنمی‌گردد. ملاک هم تاریخ درخواست شماست.",
    },
  },
  {
    id: "faq-free-cancellation",
    topic: "changes",
    order: 2,
    question: { en: "What does Free cancellation mean?", fa: "لغو رایگان یعنی چه؟" },
    answer: {
      en: "A tour with that badge can be cancelled at no cost up to seven days before departure. Inside those seven days there is no refund, even if you have already paid the balance. The badge is on the tour card and again in the policies on its page.",
      fa: "توری که این نشان را دارد تا هفت روز پیش از حرکت بدون هزینه لغو می‌شود. در آن هفت روز آخر مبلغی برنمی‌گردد، حتی اگر باقی‌مانده را پرداخته باشید. این نشان روی کارت تور و در بخش قوانین صفحهٔ آن هست.",
    },
  },
  {
    id: "faq-change-dates",
    topic: "changes",
    order: 3,
    question: { en: "Can I move my trip to other dates?", fa: "می‌توانم تاریخ سفرم را عوض کنم؟" },
    answer: {
      en: "Yes, while there is room on the new departure. Write to us from My Trips and we will tell you what changes in the price, since each departure has its own. Your cancellation terms then count from the new date.",
      fa: "بله، تا وقتی در تاریخ جدید جا باشد. از بخش سفرهای من به ما پیام بدهید تا بگوییم قیمت چه تغییری می‌کند، چون قیمت هر حرکت جداست. از آن پس شرایط لغو هم از روی تاریخ جدید حساب می‌شود.",
    },
  },
  {
    id: "faq-we-cancel",
    topic: "changes",
    order: 4,
    question: { en: "What if you cancel the trip?", fa: "اگر شما سفر را لغو کنید چه؟" },
    answer: {
      en: "You choose: every cent back, or a place on another departure. We only call off a departure when we have to, and we tell you as soon as we know, so you have time to change your plans.",
      fa: "انتخاب با شماست: کل مبلغ برمی‌گردد، یا جایتان را به تاریخ دیگری منتقل می‌کنیم. فقط وقتی مجبور باشیم حرکتی را لغو می‌کنیم و همین که بدانیم خبر می‌دهیم تا برای تغییر برنامه‌تان وقت داشته باشید.",
    },
  },
  // ---- General -------------------------------------------------------------------------------------------------------
  {
    id: "faq-who-is-karvan",
    topic: "general",
    order: 1,
    question: { en: "Who is Karvan?", fa: "کاروان چه شرکتی است؟" },
    answer: {
      en: "Karvan is a small tour operator with its desk in Istanbul. Our trip designers plan every route, our guides run the tours, and we work with local partners in each country. We answer to you directly, in English and in Persian.",
      fa: "کاروان یک شرکت کوچک برگزاری تور است با دفتری در استانبول. طراح‌های سفر ما مسیرها را می‌چینند، راهنماهایمان تورها را اجرا می‌کنند و در هر کشور با شرکای محلی کار می‌کنیم. به فارسی و انگلیسی مستقیم پاسخگوی شمایم.",
    },
  },
  {
    id: "faq-languages",
    topic: "general",
    order: 2,
    question: { en: "Which languages do you work in?", fa: "به چه زبان‌هایی پشتیبانی می‌کنید؟" },
    answer: {
      en: "The site, our emails and our desk work in English and Persian. Each tour page lists the languages its guide speaks, so you can check before you book. If you need another language, write to us.",
      fa: "سایت، ایمیل‌ها و دفتر ما به فارسی و انگلیسی کار می‌کنند. زبان‌های راهنمای هر تور در صفحهٔ همان تور آمده، پس پیش از رزرو می‌توانید ببینید. اگر زبان دیگری لازم دارید، برایمان بنویسید.",
    },
  },
  {
    id: "faq-group-size",
    topic: "general",
    order: 3,
    question: { en: "How big are the groups?", fa: "گروه‌ها چقدر بزرگ‌اند؟" },
    answer: {
      en: "Small. A group departure takes between 8 and 24 travelers at most, depending on the tour, and the exact number is on each tour page. Private tours go out with just your own party.",
      fa: "کوچک. بسته به تور، یک حرکت گروهی حداکثر بین ۸ تا ۲۴ مسافر دارد و عدد دقیقش در صفحهٔ هر تور هست. تورهای خصوصی فقط با گروه خودتان حرکت می‌کنند.",
    },
  },
  {
    id: "faq-private-trips",
    topic: "general",
    order: 4,
    question: { en: "Can I travel privately, on my own dates?", fa: "می‌توانم خصوصی و در تاریخ دلخواه سفر کنم؟" },
    answer: {
      en: "Yes. Ask a trip designer for a private departure of any tour, or for a route built from scratch with the custom trip form. We send a proposal with a price, and nothing is booked until you accept it.",
      fa: "بله. از یکی از طراح‌های سفر یک حرکت خصوصی از هر تور بخواهید یا با فرم سفر دلخواه مسیری از صفر بسازید. پیشنهاد و قیمت را برایتان می‌فرستیم و تا نپذیرید، چیزی رزرو نمی‌شود.",
    },
  },
  {
    id: "faq-best-time-to-go",
    topic: "general",
    order: 5,
    question: { en: "When is the best time to go?", fa: "بهترین زمان سفر کی است؟" },
    answer: {
      en: "It depends on the place. Each destination page has a month-by-month chart of temperature and rain, and each tour lists the months it runs. Tell us your dates and we will say honestly if a month is a poor choice.",
      fa: "به مقصد بستگی دارد. در صفحهٔ هر مقصد نمودار ماه‌به‌ماه دما و بارش هست و هر تور ماه‌هایی را که برگزار می‌شود نشان می‌دهد. تاریخ دلخواهتان را بگویید تا اگر ماه بدی است، صادقانه بگوییم.",
    },
  },
  {
    id: "faq-real-reviews",
    topic: "general",
    order: 6,
    question: { en: "Are the reviews real?", fa: "نظرهای مسافران واقعی‌اند؟" },
    answer: {
      en: "Yes. They come from travelers who have been on the tour, and we publish the critical ones too. A review is shown in the language it was written in, and we reply to it in public. We hide only spam and abuse.",
      fa: "بله. نظرها را مسافرانی نوشته‌اند که در همان تور بوده‌اند و نظرهای انتقادی را هم منتشر می‌کنیم. هر نظر به زبانی که نوشته شده نمایش داده می‌شود و ما علناً پاسخش را می‌دهیم. فقط هرزنامه و توهین را پنهان می‌کنیم.",
    },
  },
  {
    id: "faq-rewards",
    topic: "general",
    order: 7,
    question: { en: "Do you have a loyalty programme?", fa: "برنامهٔ امتیاز یا وفاداری دارید؟" },
    answer: {
      en: "Yes. Each booking earns points, and points move you up through three tiers. You can spend them on vouchers and upgrades. Your referral link also earns a reward when a friend you invited travels with us.",
      fa: "بله. هر رزرو امتیاز دارد و امتیازها شما را در سه سطح بالا می‌برند. می‌توانید آن‌ها را خرج واچر و ارتقا کنید. وقتی دوستی که با پیوند شما آمده با ما سفر کند، پاداشی هم به شما می‌رسد.",
    },
  },
  {
    id: "faq-contact-the-desk",
    topic: "general",
    order: 8,
    question: { en: "How do I reach you?", fa: "چطور با شما تماس بگیرم؟" },
    answer: {
      en: "Write to hello@karvan.example, call +1 555 0142, or send a message from your account. We reply within one working day, and while you are travelling the desk in Istanbul answers at any hour.",
      fa: "به hello@karvan.example بنویسید، با ⁦+1 555 0142⁩ تماس بگیرید یا از حساب‌تان پیام بدهید. ظرف یک روز کاری جواب می‌دهیم و در طول سفر، دفتر استانبول هر ساعتی پاسخگوست.",
    },
  },

  // ---- Booking -------------------------------------------------------------------------------------------------------
  {
    id: "faq-how-far-ahead",
    topic: "booking",
    order: 1,
    question: { en: "How far ahead should I book?", fa: "چقدر زودتر رزرو کنم؟" },
    answer: {
      en: "As early as you can. Departures in spring and autumn fill months ahead, and trips that need a visa or sell-out tickets, such as Machu Picchu, need even more time. Six months out is comfortable, though some seats come up later.",
      fa: "هرچه زودتر بهتر. حرکت‌های بهار و پاییز ماه‌ها زودتر پر می‌شوند و سفرهایی که ویزا یا بلیت‌های زود تمام‌شونده می‌خواهند، مثل ماچو پیچو، زمان بیشتری لازم دارند. شش ماه قبل راحت است، هرچند گاهی جای خالی دیرتر هم پیدا می‌شود.",
    },
  },
  {
    id: "faq-hold-a-place",
    topic: "booking",
    order: 2,
    question: { en: "Can you hold a place without a deposit?", fa: "می‌شود بدون پرداخت جا نگه داشت؟" },
    answer: {
      en: "Only while you check out: your seats are held for 15 minutes. We cannot hold them longer without a deposit, because other travelers are booking the same departure. If you need more time to decide, write to us.",
      fa: "فقط در مرحلهٔ پرداخت: جایتان ۱۵ دقیقه نگه داشته می‌شود. بدون بیعانه نمی‌توانیم بیشتر نگه داریم، چون مسافران دیگر هم برای همان حرکت رزرو می‌کنند. اگر برای تصمیم‌گیری وقت بیشتری لازم دارید، برایمان بنویسید.",
    },
  },
  {
    id: "faq-confirmation-time",
    topic: "booking",
    order: 3,
    question: { en: "When is my booking confirmed?", fa: "رزرو من کی قطعی می‌شود؟" },
    answer: {
      en: "Tours marked Instant confirmation are confirmed as soon as the deposit is paid. For the others, our desk checks hotels and guides and confirms within one working day. Either way you get an email with your reference.",
      fa: "تورهایی که نشان «تأیید فوری» دارند به‌محض پرداخت بیعانه قطعی می‌شوند. برای بقیه، دفتر ما هتل‌ها و راهنماها را بررسی می‌کند و ظرف یک روز کاری تأیید می‌کند. در هر دو حالت ایمیلی با شمارهٔ رزرو می‌گیرید.",
    },
  },
  {
    id: "faq-too-few-travelers",
    topic: "booking",
    order: 4,
    question: { en: "What if too few people book my departure?", fa: "اگر برای حرکتم مسافر کافی نشود چه می‌شود؟" },
    answer: {
      en: "Each tour has a minimum group size, written on its page. If a departure is still short of it, we write to you in good time, and you can move to another date, choose another tour or take a full refund.",
      fa: "هر تور حداقل تعداد مسافر دارد که در صفحه‌اش نوشته شده. اگر حرکتی هنوز به آن نرسیده باشد، به‌موقع برایتان می‌نویسیم و می‌توانید تاریخ دیگری یا تور دیگری انتخاب کنید یا کل مبلغ را پس بگیرید.",
    },
  },
  {
    id: "faq-travel-alone",
    topic: "booking",
    order: 5,
    question: { en: "Can I travel alone?", fa: "می‌توانم تنها سفر کنم؟" },
    answer: {
      en: "Yes, many of our travelers do. Small groups make it easy to get to know people, and a room of your own costs the single supplement shown on the tour page. Solo travelers are welcome on every departure.",
      fa: "بله، بسیاری از مسافران ما تنها سفر می‌کنند. گروه‌های کوچک آشنا شدن را آسان می‌کنند و اتاق مجزا با هزینهٔ اتاق یک‌نفره‌ای که در صفحهٔ تور آمده ممکن است. مسافر تنها در هر حرکتی خوش‌آمد است.",
    },
  },
  {
    id: "faq-add-extras-later",
    topic: "booking",
    order: 6,
    question: { en: "Can I add extras after booking?", fa: "بعد از رزرو هم می‌شود خدمات اضافه کرد؟" },
    answer: {
      en: "Yes, if there is availability. Transfers, insurance, room upgrades and activities such as a balloon flight can be added from My Trips or by writing to us. Popular ones sell out in season, so ask early.",
      fa: "بله، اگر جا باشد. ترانسفر، بیمه، ارتقای اتاق و فعالیت‌هایی مثل پرواز با بالن را از «سفرهای من» یا با نوشتن برای ما می‌توانید اضافه کنید. گزینه‌های پرطرفدار در فصل شلوغ زود تمام می‌شوند، پس زودتر بپرسید.",
    },
  },
  {
    id: "faq-book-for-someone-else",
    topic: "booking",
    order: 7,
    question: { en: "Can I book for someone else?", fa: "می‌توانم برای کس دیگری رزرو کنم؟" },
    answer: {
      en: "Yes. Book from your own account and enter each traveler's name exactly as in their passport. You remain the contact for the booking and receive its emails. Travelers can be added or corrected later from My Trips.",
      fa: "بله. از حساب خودتان رزرو کنید و نام هر مسافر را دقیقاً مثل گذرنامه‌اش بنویسید. شما مخاطب رزرو می‌مانید و ایمیل‌ها به شما می‌رسد. مسافرها را بعداً هم می‌شود از «سفرهای من» اضافه یا اصلاح کرد.",
    },
  },
  {
    id: "faq-lost-reference",
    topic: "booking",
    order: 8,
    question: { en: "I lost my booking reference. What now?", fa: "شمارهٔ رزروم را گم کرده‌ام. چه کنم؟" },
    answer: {
      en: "Sign in and open My Trips, where every reference is listed. If you booked without an account, search your inbox for hello@karvan.example, or write to us from the address you used and we will send it again.",
      fa: "وارد حساب شوید و «سفرهای من» را باز کنید؛ همهٔ شماره‌ها آنجا هست. اگر بدون حساب رزرو کرده‌اید، در صندوق ایمیل‌تان hello@karvan.example را جست‌وجو کنید یا از همان ایمیلی که با آن رزرو کرده‌اید برایمان بنویسید تا دوباره بفرستیم.",
    },
  },

  // ---- Payments ------------------------------------------------------------------------------------------------------
  {
    id: "faq-deposit-amount",
    topic: "payments",
    order: 1,
    question: { en: "How much is the deposit?", fa: "بیعانه چقدر است؟" },
    answer: {
      en: "25% of the total price, paid when you book. The balance is due 60 days before departure. If you book within 60 days of the start, you pay the full price at once.",
      fa: "۲۵ درصد از کل مبلغ، هنگام رزرو. مانده‌حساب ۶۰ روز پیش از حرکت سررسید می‌شود. اگر کمتر از ۶۰ روز به شروع سفر مانده باشد، کل مبلغ را همان لحظه می‌پردازید.",
    },
  },
  {
    id: "faq-balance-reminder",
    topic: "payments",
    order: 2,
    question: { en: "Will you remind me when the balance is due?", fa: "سررسید مانده‌حساب را یادآوری می‌کنید؟" },
    answer: {
      en: "Yes. We email you before the due date, and the date also shows under Payments in your account. If it passes unpaid, we write to you before doing anything to your booking.",
      fa: "بله. پیش از سررسید ایمیل می‌فرستیم و تاریخش در بخش «پرداخت‌ها»ی حساب‌تان هم دیده می‌شود. اگر مبلغ پرداخت نشد، پیش از هر اقدامی دربارهٔ رزرو برایتان می‌نویسیم.",
    },
  },
  {
    id: "faq-payment-methods",
    topic: "payments",
    order: 3,
    question: { en: "Which payment methods do you accept?", fa: "از چه راه‌هایی می‌توانم پرداخت کنم؟" },
    answer: {
      en: "Card, PayPal, bank transfer and USDT on the TRON network (TRC-20), and gift cards on top of any of them. You can use one method for the deposit and a different one for the balance.",
      fa: "کارت بانکی، PayPal، انتقال بانکی و USDT روی شبکهٔ TRON (TRC-20)، و کارت هدیه در کنار هرکدام. برای بیعانه و مانده‌حساب می‌توانید دو روش متفاوت به کار ببرید.",
    },
  },
  {
    id: "faq-iranian-cards",
    topic: "payments",
    order: 4,
    question: { en: "Can I pay with an Iranian bank card?", fa: "با کارت بانکی ایرانی می‌شود پرداخت کرد؟" },
    answer: {
      en: "No. Cards issued by Iranian banks do not work on our payment page, which is hosted abroad. The practical routes are a bank transfer or USDT on the TRON network, and both are explained step by step in the help centre.",
      fa: "خیر. کارت‌های بانکی ایرانی روی صفحهٔ پرداخت ما کار نمی‌کنند، چون این درگاه خارج از ایران است. راه عملی انتقال بانکی یا USDT روی شبکهٔ TRON است و هر دو در مرکز راهنما قدم‌به‌قدم توضیح داده شده.",
    },
  },
  {
    id: "faq-which-currency",
    topic: "payments",
    order: 5,
    question: { en: "Which currency will I be charged in?", fa: "پرداخت به چه ارزی انجام می‌شود؟" },
    answer: {
      en: "Prices are set in US dollars. If you browse in another currency, the payment page shows the exact amount and exchange rate before you confirm. Your own bank may add a fee for a payment in a foreign currency.",
      fa: "قیمت‌ها به دلار آمریکا تعیین شده‌اند. اگر در ارز دیگری نگاه می‌کنید، صفحهٔ پرداخت پیش از تأیید مبلغ دقیق و نرخ تبدیل را نشان می‌دهد. بانک خودتان هم ممکن است برای پرداخت به ارز خارجی کارمزد بگیرد.",
    },
  },
  {
    id: "faq-pay-balance-early",
    topic: "payments",
    order: 6,
    question: { en: "Can I pay the balance early?", fa: "می‌شود مانده‌حساب را زودتر پرداخت؟" },
    answer: {
      en: "Yes, any time after booking, from Payments in your account, with no need to ask us first. Paying early does not change the cancellation terms, which always count back from the departure date.",
      fa: "بله، هر زمان بعد از رزرو، در بخش «پرداخت‌ها» حساب‌تان؛ نیازی نیست از ما اجازه بگیرید. زودتر پرداختن شرایط لغو را عوض نمی‌کند؛ آن‌ها همیشه از تاریخ حرکت حساب می‌شوند.",
    },
  },
  {
    id: "faq-gift-card-any-tour",
    topic: "payments",
    order: 7,
    question: { en: "Can I use a gift card on any tour?", fa: "کارت هدیه را روی هر توری می‌شود خرج کرد؟" },
    answer: {
      en: "Yes. A gift card goes towards any booking, for the deposit, the balance or both. Money that is not used stays on the card until it expires, and the expiry date is printed on it.",
      fa: "بله. کارت هدیه روی هر رزروی خرج می‌شود، چه برای بیعانه و چه برای مانده‌حساب. پولی که خرج نشود تا زمان انقضا روی کارت می‌ماند و تاریخ انقضا روی خود کارت نوشته شده است.",
    },
  },
  {
    id: "faq-company-invoice",
    topic: "payments",
    order: 8,
    question: { en: "Can I get an invoice in my company's name?", fa: "می‌شود فاکتور را به نام شرکت صادر کرد؟" },
    answer: {
      en: "Yes. Write to us with the booking reference and the company name, address and tax number to use, and we will reissue the invoice. The first one is voided, so only the new one is valid.",
      fa: "بله. شمارهٔ رزرو و نام، نشانی و شمارهٔ مالیاتی شرکت را برایمان بنویسید تا فاکتور را دوباره صادر کنیم. فاکتور اول باطل می‌شود و فقط فاکتور تازه معتبر است.",
    },
  },

  // ---- Travel --------------------------------------------------------------------------------------------------------
  {
    id: "faq-flights-included",
    topic: "travel",
    order: 1,
    question: { en: "Are international flights included?", fa: "بلیت پرواز بین‌المللی در قیمت هست؟" },
    answer: {
      en: "Usually not, and each tour page says so clearly. If flights are not included, book your own and send us your arrival details; we plan the meeting point and transfer around them.",
      fa: "معمولاً نه، و صفحهٔ هر تور این را روشن نوشته است. اگر پرواز در قیمت نیست، بلیت را خودتان بگیرید و جزئیات ورودتان را بفرستید؛ محل قرار و ترانسفر را با آن هماهنگ می‌کنیم.",
    },
  },
  {
    id: "faq-airport-meeting",
    topic: "travel",
    order: 2,
    question: { en: "Will someone meet me at the airport?", fa: "کسی در فرودگاه به استقبالم می‌آید؟" },
    answer: {
      en: "Tours that start at an airport include a meeting there on day one. If you arrive at another airport or at another time, add an airport transfer to your booking and a driver will wait with your name on a sign.",
      fa: "در تورهایی که از فرودگاه شروع می‌شوند، روز اول کسی منتظرتان است. اگر در فرودگاه یا ساعت دیگری فرود می‌آیید، ترانسفر فرودگاه را به رزرو اضافه کنید تا راننده با تابلوی نام شما منتظر بماند.",
    },
  },
  {
    id: "faq-hotels",
    topic: "travel",
    order: 3,
    question: { en: "What kind of hotels do you use?", fa: "در چه اقامتگاه‌هایی می‌مانیم؟" },
    answer: {
      en: "Small, well-run places chosen for their location and character, from restored houses to mountain lodges. Each tour sits at one of three levels: comfort, superior or luxury. Every stay has its own page with photos and a description.",
      fa: "اقامتگاه‌های کوچک و خوب‌اداره‌شده که برای موقعیت و حال‌وهوایشان انتخاب شده‌اند، از خانه‌های بازسازی‌شده تا کلبه‌های کوهستانی. هر تور در یکی از سه سطح اقامت قرار می‌گیرد و هر اقامتگاه صفحهٔ خودش را با عکس و توضیح دارد.",
    },
  },
  {
    id: "faq-meals-included",
    topic: "travel",
    order: 4,
    question: { en: "Are meals included?", fa: "وعده‌های غذایی در قیمت هست؟" },
    answer: {
      en: "Each tour page counts the meals included, and the itinerary marks them day by day. Breakfast usually is; lunches and dinners vary. We leave some meals free on purpose, so you can eat where local people do.",
      fa: "صفحهٔ هر تور شمار وعده‌های شامل‌شده را می‌گوید و برنامهٔ روزبه‌روز هرکدام را مشخص می‌کند. صبحانه معمولاً هست و ناهار و شام فرق می‌کند. بعضی وعده‌ها را عمداً آزاد می‌گذاریم تا همان‌جایی غذا بخورید که مردم محل می‌خورند.",
    },
  },
  {
    id: "faq-how-fit",
    topic: "travel",
    order: 5,
    question: { en: "How fit do I need to be?", fa: "چقدر باید آمادگی جسمی داشته باشم؟" },
    answer: {
      en: "Every tour has an activity level from 1 to 5 on its page. At 1 the walking is easy; at 5 expect long days on foot, altitude or rough ground. If you are unsure, write to us and we will tell you honestly.",
      fa: "هر تور در صفحه‌اش سطح فعالیتی از ۱ تا ۵ دارد. در سطح ۱ پیاده‌روی آسان است و در سطح ۵ باید منتظر روزهای طولانی پیاده‌روی، ارتفاع یا زمین ناهموار باشید. اگر مطمئن نیستید، بنویسید تا صادقانه بگوییم.",
    },
  },
  {
    id: "faq-luggage",
    topic: "travel",
    order: 6,
    question: { en: "How much luggage can I bring?", fa: "چقدر بار می‌توانم ببرم؟" },
    answer: {
      en: "One suitcase or soft bag per person plus a day bag is comfortable on every tour. Some internal flights and trekking trips set a lower weight limit, and your trip pack states it. Pack light where the hotels change often.",
      fa: "یک چمدان یا کیف نرم برای هر نفر به‌علاوهٔ یک کوله برای روز، در همهٔ تورها راحت است. در بعضی پروازهای داخلی و سفرهای کوهنوردی وزن مجاز کمتر است و بستهٔ سفر آن را می‌گوید. جایی که هتل زیاد عوض می‌شود، سبک ببندید.",
    },
  },
  {
    id: "faq-drones",
    topic: "travel",
    order: 7,
    question: { en: "Can I bring a drone?", fa: "می‌توانم پهپاد ببرم؟" },
    answer: {
      en: "Check before you pack. In many countries drones are banned or need a permit, and customs can hold them at the border. Ask us about your destination and we will tell you what applies.",
      fa: "پیش از بستن چمدان بپرسید. در بسیاری از کشورها پهپاد ممنوع است یا مجوز می‌خواهد و گمرک می‌تواند آن را در مرز نگه دارد. مقصدتان را بگویید تا بگوییم چه مقرراتی دارد.",
    },
  },
  {
    id: "faq-phone-and-internet",
    topic: "travel",
    order: 8,
    question: { en: "Will I have a phone signal and internet?", fa: "در سفر اینترنت و آنتن دارم؟" },
    answer: {
      en: "In most places, yes. Hotels have Wi-Fi, and a local SIM or eSIM is easy to buy; your guide helps on day one. The mountains and the desert have gaps. In Iran some foreign apps are blocked, so install what you need first.",
      fa: "در بیشتر جاها بله. هتل‌ها وای‌فای دارند و خرید سیم‌کارت یا eSIM محلی ساده است؛ راهنما روز اول کمک می‌کند. در کوهستان و کویر آنتن قطع و وصل می‌شود. در ایران برخی برنامه‌های خارجی فیلترند، پس هرچه لازم دارید پیش از سفر نصب کنید.",
    },
  },

  // ---- Safety --------------------------------------------------------------------------------------------------------
  {
    id: "faq-how-safe-is-a-trip",
    topic: "safety",
    order: 1,
    question: { en: "How do you decide a trip is safe?", fa: "چطور امن بودن یک سفر را می‌سنجید؟" },
    answer: {
      en: "We run tours only where we judge conditions safe and our local partners agree. We follow official travel advice, speak to our guides before each departure, and change or cancel a trip if the situation turns. If we cancel, you choose a new date or a full refund.",
      fa: "فقط جایی تور برگزار می‌کنیم که امن بدانیمش و شرکای محلی‌مان موافق باشند. توصیه‌های رسمی سفر را دنبال می‌کنیم و پیش از هر حرکت با راهنماها حرف می‌زنیم. اگر اوضاع بد شود، برنامه را تغییر می‌دهیم یا لغو می‌کنیم؛ اگر لغو کنیم، تاریخ تازه یا بازپرداخت کامل با شماست.",
    },
  },
  {
    id: "faq-women-travelling-alone",
    topic: "safety",
    order: 2,
    question: { en: "Is it safe for women travelling alone?", fa: "سفر تنهایی برای زن‌ها امن است؟" },
    answer: {
      en: "On our tours, yes. Guides, drivers and hotels are people we have worked with for years, groups are small, and we tell you honestly about local norms such as dress before you book, so nothing comes as a surprise.",
      fa: "در تورهای ما بله. راهنما، راننده و هتل‌ها کسانی‌اند که سال‌هاست با آن‌ها کار می‌کنیم، گروه‌ها کوچک‌اند و پیش از رزرو دربارهٔ رسم‌های محل، مثل پوشش، صادقانه توضیح می‌دهیم تا غافلگیر نشوید.",
    },
  },
  {
    id: "faq-fall-ill",
    topic: "safety",
    order: 3,
    question: { en: "What if I fall ill on a trip?", fa: "اگر در سفر مریض شوم چه می‌شود؟" },
    answer: {
      en: "Tell your guide first. They will take you to a doctor or clinic and inform the desk. Insurance usually pays the bill, so keep every receipt and the doctor's note. In an emergency call the local emergency number, then us.",
      fa: "اول به راهنما بگویید. او شما را پیش پزشک یا درمانگاه می‌برد و به دفتر خبر می‌دهد. معمولاً بیمه هزینه را می‌پردازد، پس همهٔ رسیدها و برگهٔ پزشک را نگه دارید. در شرایط اضطراری اول به شمارهٔ اورژانس همان کشور زنگ بزنید، بعد به ما.",
    },
  },
  {
    id: "faq-insurance-needed",
    topic: "safety",
    order: 4,
    question: { en: "Do I need travel insurance?", fa: "بیمهٔ مسافرتی لازم است؟" },
    answer: {
      en: "It is compulsory for Iran, and we strongly recommend it for every trip. Add one of three levels when you book, or use your own policy and upload the certificate under Travelers & Documents.",
      fa: "برای ایران الزامی است و برای هر سفر دیگری هم قویاً توصیه می‌کنیم. هنگام رزرو یکی از سه سطح را اضافه کنید یا بیمه‌نامهٔ خودتان را در «مسافران و مدارک» بارگذاری کنید.",
    },
  },
  {
    id: "faq-vaccinations-needed",
    topic: "safety",
    order: 5,
    question: { en: "Do I need vaccinations?", fa: "واکسن لازم است؟" },
    answer: {
      en: "Most trips need none. A few ask for proof of yellow fever vaccination, depending on where you have travelled from. Each tour page has health notes for the country; see a doctor or travel clinic a month or two before you leave.",
      fa: "بیشتر سفرها واکسن نمی‌خواهند. چند مقصد بسته به اینکه از کجا آمده‌اید گواهی واکسن تب زرد می‌خواهند. صفحهٔ هر تور نکته‌های سلامت آن کشور را دارد؛ یکی دو ماه پیش از حرکت با پزشک یا مرکز بهداشت مسافرتی صحبت کنید.",
    },
  },
  {
    id: "faq-bad-weather",
    topic: "safety",
    order: 6,
    question: { en: "What if bad weather ruins a day?", fa: "اگر هوا یک روز را خراب کند چه؟" },
    answer: {
      en: "Guides reroute first: they swap days, change the order or find something indoors. If an activity has to be cancelled for safety, such as a balloon flight, we rebook it when time allows or refund that part.",
      fa: "راهنما اول مسیر را عوض می‌کند: جای روزها را عوض می‌کند، ترتیب را تغییر می‌دهد یا برنامه‌ای سرپوشیده پیدا می‌کند. اگر فعالیتی به‌خاطر ایمنی لغو شود، مثل پرواز با بالن، اگر وقت باشد دوباره رزروش می‌کنیم وگرنه همان بخش را پس می‌دهیم.",
    },
  },
  {
    id: "faq-tap-water-and-street-food",
    topic: "safety",
    order: 7,
    question: { en: "Are tap water and street food safe?", fa: "آب لوله‌کشی و غذای خیابانی سالم است؟" },
    answer: {
      en: "It depends on the country, and your guide will tell you on the first day. As a rule, drink bottled or filtered water where we say so, choose food that is cooked in front of you, and wash your hands before eating.",
      fa: "به کشور بستگی دارد و راهنما روز اول می‌گوید. قاعدهٔ کلی: هر جا گفتیم آب بطری یا فیلترشده بخورید، غذایی را بخورید که جلوی چشمتان پخته می‌شود و پیش از غذا دست‌هایتان را بشویید.",
    },
  },
  {
    id: "faq-keep-valuables-safe",
    topic: "safety",
    order: 8,
    question: { en: "How do I keep my passport and money safe?", fa: "گذرنامه و پولم را چطور سالم نگه دارم؟" },
    answer: {
      en: "Leave passports and spare cash in the hotel safe, and keep a photo of the passport on your phone. Zip your bag in crowds, and ask your guide about local scams, such as overcharging at street stalls.",
      fa: "گذرنامه و پول اضافه را در گاوصندوق هتل بگذارید و عکس گذرنامه را در گوشی داشته باشید. در شلوغی کیف را بسته نگه دارید و از راهنما دربارهٔ کلاه‌برداری‌های محلی بپرسید، مثل گران‌فروشی در دکه‌های خیابانی.",
    },
  },
]

export const emailTemplates: EmailTemplate[] = [
  {
    id: "booking-confirmation",
    name: { en: "Booking confirmation", fa: "تأیید رزرو" },
    subject: { en: "Your booking {{reference}} is confirmed", fa: "رزرو {{reference}} تأیید شد" },
    body: {
      en: `Hello {{name}},

Thank you for booking with Karvan. Your trip is confirmed, and these are the details to keep.

Booking: {{reference}}
Tour: {{tour}}
Departure: {{startDate}}
Travelers: {{travelers}}
Total: {{total}}
Paid so far: {{paid}}
Balance due on: {{balanceDueDate}}

Your payments, travelers and documents are under My Trips: {{tripLink}}

If anything looks wrong, reply to this email or write to hello@karvan.example and we will put it right.

The Karvan team`,
      fa: `سلام {{name}}،

از اینکه با کاروان رزرو کردید سپاسگزاریم. سفرتان قطعی شد و مشخصاتش این است.

شمارهٔ رزرو: {{reference}}
تور: {{tour}}
تاریخ حرکت: {{startDate}}
تعداد مسافر: {{travelers}}
مبلغ کل: {{total}}
پرداخت‌شده تا امروز: {{paid}}
سررسید مانده‌حساب: {{balanceDueDate}}

پرداخت‌ها، مسافران و مدارکتان در «سفرهای من» است: {{tripLink}}

اگر چیزی درست نیست، به همین ایمیل پاسخ بدهید یا به hello@karvan.example بنویسید تا اصلاحش کنیم.

تیم کاروان`,
    },
    variables: ["{{name}}", "{{reference}}", "{{tour}}", "{{startDate}}", "{{travelers}}", "{{total}}", "{{paid}}", "{{balanceDueDate}}", "{{tripLink}}"],
  },
  {
    id: "payment-received",
    name: { en: "Payment received", fa: "دریافت پرداخت" },
    subject: { en: "We received your payment for {{reference}}", fa: "پرداخت شما برای {{reference}} رسید" },
    body: {
      en: `Hello {{name}},

Your payment has arrived. Thank you.

Booking: {{reference}}
Amount received: {{amount}}
Method: {{method}}
Remaining balance: {{remaining}}

The receipt is attached to this email, and you will also find it under Payments in your account: {{paymentsLink}}

The Karvan team`,
      fa: `سلام {{name}}،

پرداختتان به دستمان رسید. سپاسگزاریم.

شمارهٔ رزرو: {{reference}}
مبلغ دریافتی: {{amount}}
روش پرداخت: {{method}}
مانده‌حساب: {{remaining}}

رسید پیوست همین ایمیل است و در بخش «پرداخت‌ها» هم می‌توانید ببینیدش: {{paymentsLink}}

تیم کاروان`,
    },
    variables: ["{{name}}", "{{reference}}", "{{amount}}", "{{method}}", "{{remaining}}", "{{paymentsLink}}"],
  },
  {
    id: "payment-reminder",
    name: { en: "Payment reminder", fa: "یادآوری پرداخت" },
    subject: { en: "Reminder: balance due for {{reference}}", fa: "یادآوری مانده‌حساب رزرو {{reference}}" },
    body: {
      en: `Hello {{name}},

A friendly reminder that the balance for your trip is due soon.

Booking: {{reference}}
Tour: {{tour}}
Amount due: {{amount}}
Due date: {{dueDate}}

You can pay by card, PayPal, bank transfer or USDT from Payments: {{paymentsLink}}

If you have already paid, thank you, and please ignore this message. If you have a question, reply to this email.

The Karvan team`,
      fa: `سلام {{name}}،

یادآوری می‌کنیم که مهلت پرداخت مانده‌حساب سفرتان نزدیک است.

شمارهٔ رزرو: {{reference}}
تور: {{tour}}
مبلغ: {{amount}}
سررسید: {{dueDate}}

از بخش «پرداخت‌ها» می‌توانید با کارت، PayPal، انتقال بانکی یا USDT پرداخت کنید: {{paymentsLink}}

اگر از ایران پرداخت می‌کنید، کارت بانکی ایرانی روی صفحه کار نمی‌کند؛ انتقال بانکی یا USDT را انتخاب کنید.

اگر پرداخت کرده‌اید، سپاسگزاریم و این پیام را نادیده بگیرید. اگر سؤالی دارید، به همین ایمیل پاسخ بدهید.

تیم کاروان`,
    },
    variables: ["{{name}}", "{{reference}}", "{{tour}}", "{{amount}}", "{{dueDate}}", "{{paymentsLink}}"],
  },
  {
    id: "trip-reminder",
    name: { en: "Trip reminder", fa: "یادآوری سفر" },
    subject: { en: "Your trip with Karvan is coming up", fa: "سفرتان با کاروان نزدیک است" },
    body: {
      en: `Hello {{name}},

Your trip is getting close. Here is what to have ready.

Tour: {{tour}}
Departure: {{startDate}}
Meeting point: {{meetingPoint}}
Your guide: {{guideName}}

Your trip pack, with vouchers and the day-by-day plan, is under My Trips: {{tripLink}}

Please check that your passport is valid for six months after you return, pack comfortable shoes, and save our desk number in your phone: +1 555 0142. It answers at any hour while you travel.

See you soon,
The Karvan team`,
      fa: `سلام {{name}}،

سفرتان نزدیک است. چند چیز را از حالا آماده کنید.

تور: {{tour}}
تاریخ حرکت: {{startDate}}
محل قرار: {{meetingPoint}}
راهنما: {{guideName}}

بستهٔ سفر، با واچرها و برنامهٔ روزبه‌روز، در «سفرهای من» است: {{tripLink}}

بررسی کنید گذرنامه‌تان تا شش ماه پس از بازگشت اعتبار داشته باشد، کفش راحت بردارید و شمارهٔ دفتر ما را در گوشی ذخیره کنید: ⁦+1 555 0142⁩. دفتر ما در طول سفر هر ساعتی جواب می‌دهد.

به‌زودی می‌بینیمتان،
تیم کاروان`,
    },
    variables: ["{{name}}", "{{tour}}", "{{startDate}}", "{{meetingPoint}}", "{{guideName}}", "{{tripLink}}"],
  },
  {
    id: "review-request",
    name: { en: "Review request", fa: "درخواست نظر" },
    subject: { en: "How was your trip with Karvan?", fa: "سفرتان چطور بود؟" },
    body: {
      en: `Hello {{name}},

Welcome home. We would love to hear how your trip went, honestly and in a few lines. Your review helps other travelers choose, and your guide will read it.

Tour: {{tour}}
Write your review: {{reviewLink}}

It takes about two minutes. If something did not go as it should have, tell us that too. If you would rather say it privately, write to hello@karvan.example.

Thank you,
The Karvan team`,
      fa: `سلام {{name}}،

به سلامت برگشتید. دوست داریم صادقانه و در چند خط بشنویم سفر چطور بود. نظر شما به مسافران دیگر در انتخاب کمک می‌کند و راهنمایتان هم آن را می‌خواند.

تور: {{tour}}
نوشتن نظر: {{reviewLink}}

حدود دو دقیقه وقت می‌گیرد. اگر چیزی آن‌طور که باید پیش نرفت، همان را هم بنویسید. اگر ترجیح می‌دهید خصوصی بگویید، به hello@karvan.example پیام بدهید.

سپاسگزاریم،
تیم کاروان`,
    },
    variables: ["{{name}}", "{{tour}}", "{{reviewLink}}"],
  },
  {
    id: "cancellation",
    name: { en: "Cancellation", fa: "لغو رزرو" },
    subject: { en: "Your booking {{reference}} has been cancelled", fa: "رزرو {{reference}} لغو شد" },
    body: {
      en: `Hello {{name}},

We have cancelled your booking as you asked. We are sorry you will not be travelling with us this time.

Booking: {{reference}}
Tour: {{tour}}
Refund: {{refundAmount}}
Refund method: {{refundMethod}}

The refund follows our cancellation terms and goes back the way you paid. Allow five to ten working days for it to show in your account. If you think the amount is wrong, reply to this email and we will look again.

We hope to see you on another trip.

The Karvan team`,
      fa: `سلام {{name}}،

رزرو شما طبق درخواستتان لغو شد. متأسفیم که این بار همسفر نمی‌شویم.

شمارهٔ رزرو: {{reference}}
تور: {{tour}}
مبلغ بازپرداخت: {{refundAmount}}
روش بازپرداخت: {{refundMethod}}

بازپرداخت طبق شرایط لغو حساب شده و از همان راهی که پرداخت کرده‌اید برمی‌گردد. تا نمایش آن در حسابتان پنج تا ده روز کاری فرصت بدهید. اگر فکر می‌کنید مبلغ درست نیست، به همین ایمیل پاسخ بدهید تا دوباره بررسی کنیم.

امیدواریم در سفری دیگر ببینیمتان.

تیم کاروان`,
    },
    variables: ["{{name}}", "{{reference}}", "{{tour}}", "{{refundAmount}}", "{{refundMethod}}"],
  },
  {
    id: "welcome",
    name: { en: "Welcome", fa: "خوش‌آمدگویی" },
    subject: { en: "Welcome to Karvan, {{name}}", fa: "به کاروان خوش آمدید، {{name}}" },
    body: {
      en: `Hello {{name}},

Your account is ready. From now on your trips, payments, saved travelers and messages are in one place.

Here is where to start:
- Browse tours and keep the ones you like on your wishlist.
- Add the people you travel with under Travelers & Documents.
- Not sure where to go? Ask a trip designer: {{plannerLink}}

Our desk in Istanbul is at hello@karvan.example if you have a question.

The Karvan team`,
      fa: `سلام {{name}}،

حساب شما آماده است. از این به بعد سفرها، پرداخت‌ها، مسافران ذخیره‌شده و پیام‌هایتان یک‌جاست.

برای شروع:
- تورها را ببینید و آن‌هایی را که دوست دارید در علاقه‌مندی‌ها نگه دارید.
- همسفرهایتان را در «مسافران و مدارک» اضافه کنید.
- هنوز نمی‌دانید کجا بروید؟ از یک طراح سفر بپرسید: {{plannerLink}}

اگر سؤالی داشتید، دفتر ما در استانبول با hello@karvan.example در دسترس است.

تیم کاروان`,
    },
    variables: ["{{name}}", "{{plannerLink}}"],
  },
  {
    id: "password-reset",
    name: { en: "Password reset", fa: "بازیابی رمز عبور" },
    subject: { en: "Reset your Karvan password", fa: "بازیابی رمز عبور کاروان" },
    body: {
      en: `Hello {{name}},

We received a request to reset the password on your Karvan account. Use the link below to choose a new one. It works once and expires in one hour.

{{resetLink}}

If you did not ask for this, ignore this email: your password stays as it is. If it keeps happening, write to hello@karvan.example.

The Karvan team`,
      fa: `سلام {{name}}،

درخواستی برای بازیابی رمز عبور حساب کاروان شما رسیده است. با پیوند زیر رمز تازه‌ای انتخاب کنید. این پیوند فقط یک بار کار می‌کند و یک ساعت اعتبار دارد.

{{resetLink}}

اگر این درخواست از شما نبود، ایمیل را نادیده بگیرید؛ رمز عبورتان همان می‌ماند. اگر باز هم تکرار شد، به hello@karvan.example بنویسید.

تیم کاروان`,
    },
    variables: ["{{name}}", "{{resetLink}}"],
  },
]
