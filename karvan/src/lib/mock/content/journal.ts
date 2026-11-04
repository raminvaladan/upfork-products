import type { JournalPost } from "@/lib/schemas/content"

/**
 * The journal: 18 pieces of hand-written travel writing, newest first. Every post is written twice, once in English and once
 * in Persian as its own article. Nothing here names a year ("this year", "2026"), so the posts stay true as the date moves.
 */
export const journalPosts: JournalPost[] = [
  {
    id: "jrn-the-first-hour-after-landing",
    slug: "the-first-hour-after-landing",
    category: "stories",
    title: {
      en: "The first hour after landing in a new country",
      fa: "ساعت اول بعد از فرود در کشوری تازه",
    },
    excerpt: {
      en: "The hour that sets the tone for the first day, in order, from the aisle of the plane to the taxi rank.",
      fa: "ساعتی که حال و هوای روز اول را می‌سازد، به ترتیب: از راهروی هواپیما تا صف تاکسی.",
    },
    ageDays: 6,
    authorId: "stf-aylin-kaya",
    coverPhotoId: "journal-the-first-hour-after-landing",
    destinationIds: [],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "I have stood in arrival halls on four continents, watching people walk out into a new country, and I can tell how a first day will go from how the first hour goes. The ones who look relaxed did a few small things before the wheels touched down. None of them is clever. All of them are dull, and that is the point.",
          fa: "در سالن ورودی فرودگاه‌های چهار قاره ایستاده‌ام و آدم‌ها را دیده‌ام که وارد کشوری تازه می‌شوند. از شیوهٔ گذراندن ساعت اول می‌شود حدس زد روز اولشان چطور می‌گذرد. آن‌هایی که آرام به نظر می‌رسند، چند کار کوچک را پیش از نشستن چرخ‌ها انجام داده‌اند. هیچ‌کدام زیرکانه نیست؛ همه کسل‌کننده‌اند، و نکته همین است.",
        },
      },
      { type: "heading", text: { en: "The hour, in order", fa: "ساعت اول، به ترتیب" } },
      {
        type: "list",
        items: [
          {
            en: "On the plane: fill in the arrival card, and write your first night's address and the host's phone number on a piece of paper. Save a screenshot of the map as well, since your phone may have no signal in the hall.",
            fa: "توی هواپیما: فرم ورود را پر کنید و نشانی شب اول و شمارهٔ تلفن میزبان را روی کاغذ بنویسید. عکس نقشه را هم ذخیره کنید، چون ممکن است گوشی در سالن آنتن نداشته باشد.",
          },
          {
            en: "The first half hour, immigration: keep your passport, return ticket and address together in one hand. Answer in short, plain sentences. The officer wants to know where you are staying and for how long.",
            fa: "نیم ساعت اول، مرز: گذرنامه و بلیت برگشت و نشانی را یک‌جا در دست بگیرید و کوتاه و ساده جواب بدهید. مأمور می‌خواهد بداند کجا می‌مانید و چند روز.",
          },
          {
            en: "The next fifteen minutes: bags, then a SIM or eSIM, then a cash machine for local money. Machines in the arrivals hall usually give a fairer rate than the exchange desks.",
            fa: "ربع بعدی: چمدان، بعد سیم‌کارت یا ای‌سیم، بعد پول محلی. کارت بانکی ایرانی بیرون از ایران کار نمی‌کند؛ پول نقد یا کارت معتبر خارجی همراه داشته باشید و فقط در صرافی رسمی تبدیلش کنید.",
          },
          {
            en: "The last fifteen minutes: leave through the official taxi rank, the train, or a pickup you booked. Agree the fare or check the meter, and say no, once, to anyone who approaches you inside the hall.",
            fa: "ربع آخر: از صف تاکسی رسمی، قطار یا سرویسی که از پیش رزرو کرده‌اید بیرون بروید. کرایه را از قبل مشخص کنید یا به کیلومترشمار نگاه کنید، و به کسی که داخل سالن به شما نزدیک می‌شود یک بار قاطع نه بگویید.",
          },
          {
            en: "At the hotel door: drink some water, message someone at home, and plan nothing for the next two hours.",
            fa: "دم در هتل: آب بخورید، برای خانه پیام بفرستید و تا دو ساعت بعد هیچ برنامه‌ای نگذارید.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["activity-insurance", "journal-applying-for-a-schengen-visa"],
        caption: {
          en: "The dull part, done before landing: forms on the tray table, and the passport they will ask for first.",
          fa: "کار کسل‌کننده، پیش از نشستن هواپیما: فرم‌ها روی میز جلوی صندلی، و گذرنامه‌ای که اول از همه می‌خواهند.",
        },
      },
      { type: "heading", text: { en: "No hurry yet", fa: "فعلاً عجله‌ای نیست" } },
      {
        type: "paragraph",
        text: {
          en: "If you copy one habit, copy this one: let the hour be slow. Most mistakes on arrival, a poor exchange rate, an unlicensed driver, a misread address, come from being tired, hungry and eager to be somewhere. Nothing important has happened yet, so there is no hurry. Sit down, drink some water, and the city will still be there in the morning.",
          fa: "اگر فقط یک عادت را از من بگیرید، این باشد: بگذارید ساعت اول آهسته بگذرد. بیشتر اشتباه‌های لحظهٔ ورود، مثل نرخ بد ارز، راننده‌ای بی‌پروانه یا نشانی که غلط خوانده شده، از خستگی و گرسنگی و عجلهٔ رسیدن می‌آید. هنوز چیز مهمی اتفاق نیفتاده و شتابی در کار نیست. بنشینید، آب بخورید؛ شهر فردا صبح هم همان‌جاست.",
        },
      },
      {
        type: "quote",
        text: {
          en: "The ones who look relaxed did a few small things before the wheels touched down. All of them are dull, and that is the point.",
          fa: "آن‌هایی که آرام به نظر می‌رسند، چند کار کوچک را پیش از نشستن چرخ‌ها انجام داده‌اند. همه کسل‌کننده‌اند، و نکته همین است.",
        },
      },
      { type: "heading", text: { en: "If your phone dies", fa: "یک نسخهٔ کاغذی برای روز مبادا" } },
      {
        type: "tip",
        text: {
          en: "Keep a paper copy of your passport photo page, your insurance number and your hotel address in your bag, apart from the originals. If your phone dies in the hall, the paper is the plan.",
          fa: "یک نسخهٔ کاغذی از صفحهٔ عکس‌دار گذرنامه، شمارهٔ بیمه و نشانی هتل را جدا از اصل مدارک در کیف بگذارید. اگر گوشی در همان سالن خاموش شد، کاغذ برنامهٔ شماست.",
        },
      },
    ],
  },
  {
    id: "jrn-kyoto-autumn-colours-and-when-to-see-them",
    slug: "kyoto-autumn-colours-and-when-to-see-them",
    category: "culture",
    title: {
      en: "Kyoto's autumn colours, and when to see them",
      fa: "رنگ‌های پاییز در کیوتو: کی برویم، کجا برویم",
    },
    excerpt: {
      en: "Momijigari, the old habit of going out to look at red leaves, and a calendar that runs from the hills to the city centre.",
      fa: "مومیجی‌گاری، رسم قدیمی رفتن برای تماشای برگ‌های سرخ، و تقویمی که از تپه‌های اطراف تا مرکز شهر می‌آید.",
    },
    ageDays: 13,
    authorId: "stf-aylin-kaya",
    coverPhotoId: "journal-kyoto-autumn-colours-and-when-to-see-them",
    destinationIds: ["dst-kyoto"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "The Japanese have a word for it, momijigari, 'hunting for red leaves'. Kyoto was the imperial capital for more than a thousand years, and its courtiers held poetry parties under the maples. The habit never stopped. Today it is simply how Kyoto spends November, with thousands of people walking to a temple to look at a tree.",
          fa: "ژاپنی‌ها برای این کار واژه‌ای دارند: مومیجی‌گاری، یعنی «شکار برگ سرخ». کیوتو بیش از هزار سال پایتخت امپراتوری بود و درباریانش زیر درختان افرا مجلس شعر برپا می‌کردند. آن رسم هیچ‌وقت قطع نشد و امروز نوامبر در کیوتو یعنی همین: هزاران نفر پیاده تا معبدی می‌روند تا درختی را تماشا کنند. ما که از چناران پاییزی اصفهان و جنگل‌های شمال لذت می‌بریم، این میل را خوب می‌فهمیم.",
        },
      },
      { type: "heading", text: { en: "When the colour arrives", fa: "رنگ کی می‌رسد" } },
      {
        type: "paragraph",
        text: {
          en: "Colour moves down from the hills. The mountains to the north turn first, in early to mid November. The temples at the edge of the city follow, and the centre and the east come at the end of the month or in early December. A cold snap speeds it up and a warm autumn slows it down, so the dates shift by a week or more from one year to the next.",
          fa: "رنگ از تپه‌ها پایین می‌آید. کوه‌های شمال شهر اول سرخ می‌شوند، اوایل تا اواسط نوامبر. بعد نوبت معبدهای حاشیهٔ شهر است و مرکز و شرق کیوتو آخر نوامبر یا اوایل دسامبر. سرمای زودرس کار را تند می‌کند و پاییز گرم کندش، برای همین از سالی به سال دیگر زمانش یک هفته یا بیشتر جابه‌جا می‌شود.",
        },
      },
      {
        type: "list",
        items: [
          {
            en: "Early to mid November: Takao and Kurama in the northern hills, steep, cool and quiet.",
            fa: "اوایل تا اواسط نوامبر: تاکائو و کوراما در تپه‌های شمال، پرشیب و خنک و خلوت.",
          },
          {
            en: "Mid to late November: Tofuku-ji, with its maples and the covered bridge over the gorge, Eikan-do, which opens in the evening for illuminated viewing, and Kiyomizu-dera.",
            fa: "اواسط تا اواخر نوامبر: توفوکوجی با افراهایش و پل سرپوشیده روی دره، ایکان‌دو که شب‌ها برای تماشای نورپردازی باز می‌شود، و کیومیزودرا.",
          },
          {
            en: "Late November into December: Arashiyama, Nanzen-ji and the Philosopher's Path.",
            fa: "اواخر نوامبر تا دسامبر: آراشیاما، نانزن‌جی و مسیر فیلسوف.",
          },
        ],
      },
      {
        type: "quote",
        text: {
          en: "I worked in a temple office for ten years. The gardener there could tell you which week the colour would reach his tree, and he was usually right. The forecasts were not.",
          fa: "ده سال در دفتر یک معبد کار کردم. باغبان آنجا می‌گفت رنگ کدام هفته به درختش می‌رسد و معمولاً درست می‌گفت؛ پیش‌بینی‌ها نه.",
        },
        by: { en: "Mizuki Hayashi, guide in Kyoto", fa: "میزوکی هایاشی، راهنمای کیوتو" },
      },
      { type: "heading", text: { en: "Getting ahead of the crowds", fa: "با شلوغی چه کنیم" } },
      {
        type: "paragraph",
        text: {
          en: "Be honest with yourself about the crowds. The famous places are busy from mid-morning until the lights come on, and the bridge at Tofuku-ji can have a queue. Go at opening, which is half past eight or nine at most of them and earlier at Kiyomizu-dera, and give the morning to one place, not four. A grey, dry day often has the richest colour, because bright light bleaches the leaves.",
          fa: "از ازدحام رو راست باشیم. جاهای معروف از میان صبح تا روشن شدن چراغ‌ها شلوغ‌اند و جلوی پل توفوکوجی ممکن است صف بایستد. سر ساعت باز شدن بروید، که در بیشتر جاها هشت‌ونیم یا نه صبح است و در کیومیزودرا زودتر، و صبح را به یک جا بدهید، نه چهار جا. روز ابری و بی‌باران اغلب رنگ‌های پررنگ‌تری دارد، چون نور تند رنگ برگ را رنگ‌پریده می‌کند.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-kyoto"],
        caption: {
          en: "Arashiyama on the western edge, Kiyomizu-dera and Gion in the east: one more reason to give a morning to one place, not four.",
          fa: "آراشیاما در لبهٔ غربی شهر است و کیومیزودرا و گیون در شرق؛ این هم دلیل دیگری که هر صبح را به یک جا بدهید، نه چهار جا.",
        },
      },
      { type: "heading", text: { en: "Where to fly and sleep", fa: "ویزا، پرواز و اتاق" } },
      {
        type: "tip",
        text: {
          en: "Fly into Osaka's Kansai airport, about 75 minutes from Kyoto by express train, and book a room in Higashiyama so you can walk to the eastern temples at opening time. Rooms in the second half of November sell out months ahead.",
          fa: "برای ایرانی‌ها ویزای ژاپن لازم است و گرفتنش زمان می‌برد؛ پیش از رزرو بلیت و اتاق وضعیتش را روشن کنید. پرواز معمولاً با یک توقف در استانبول، دوحه یا دبی به فرودگاه کانسای اوساکا می‌رسد و با قطار تندرو حدود ۷۵ دقیقه تا کیوتو راه است. اتاق‌های نیمهٔ دوم نوامبر ماه‌ها زودتر پر می‌شود.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["kyoto-autumn-colours"],
        title: { en: "We go for the maples too", fa: "ما هم برای همین برگ‌ها می‌رویم" },
      },
    ],
  },
  {
    id: "jrn-how-to-read-a-cancellation-policy",
    slug: "how-to-read-a-cancellation-policy",
    category: "planning",
    title: {
      en: "How to read a tour's cancellation policy",
      fa: "شرایط لغو سفر را چطور بخوانیم",
    },
    excerpt: {
      en: "The schedule of percentages is the easy part. The costs that never come back, and who does the cancelling, are what to look for.",
      fa: "جدول درصدها بخش آسان کار است. هزینه‌هایی که برنمی‌گردند و اینکه چه کسی سفر را لغو کند، چیزهایی است که باید دنبالشان بگردید.",
    },
    ageDays: 19,
    authorId: "stf-aylin-kaya",
    coverPhotoId: "journal-how-to-read-a-cancellation-policy",
    destinationIds: [],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Every cancellation policy is a table: the closer to departure you cancel, the more you lose. Read it before you pay, not after, and look closely at three things: when the day of cancellation is counted from, what is deducted before any percentage is applied, and what happens if the company cancels. The table says least about exactly those.",
          fa: "شرایط لغو هر سفر یک جدول است: هرچه به روز حرکت نزدیک‌تر لغو کنید، بیشتر از دست می‌دهید. آن را پیش از پرداخت بخوانید، نه بعد از آن، و سه چیز را دقیق ببینید: روز لغو از چه زمانی حساب می‌شود، پیش از اعمال درصد چه مبلغی کسر می‌شود، و اگر شرکت سفر را لغو کرد چه پیش می‌آید. جدول دربارهٔ همین سه چیز کمتر از بقیه می‌گوید.",
        },
      },
      { type: "heading", text: { en: "A typical schedule", fa: "یک جدول نمونه" } },
      {
        type: "list",
        items: [
          { en: "More than 60 days before departure: you lose the deposit only.", fa: "بیش از ۶۰ روز مانده به حرکت: فقط بیعانه از دست می‌رود." },
          { en: "30 to 59 days: 50 per cent of the trip price.", fa: "۳۰ تا ۵۹ روز: ۵۰ درصد قیمت سفر." },
          { en: "15 to 29 days: 75 per cent.", fa: "۱۵ تا ۲۹ روز: ۷۵ درصد." },
          { en: "14 days or fewer, or if you do not turn up: the full price.", fa: "۱۴ روز یا کمتر، یا نیامدن سر موعد: تمام قیمت." },
        ],
      },
      {
        type: "quote",
        text: {
          en: "Read the policy before you pay, not after.",
          fa: "شرایط را پیش از پرداخت بخوانید، نه بعد از آن.",
        },
      },
      { type: "heading", text: { en: "Costs that never come back", fa: "هزینه‌هایی که برنمی‌گردند" } },
      {
        type: "paragraph",
        text: {
          en: "Some costs do not come back at any date, because they were paid for you on the day you booked: flights, trekking permits, entrance fees, a balloon or festival reservation. A fair policy says which. Ask for the list. If the table promises a free cancellation until 60 days out, but the non-refundable items make up a third of the price, the table is not the whole story.",
          fa: "بعضی هزینه‌ها در هیچ تاریخی برنمی‌گردند، چون همان روز رزرو برای شما پرداخت شده‌اند: بلیت هواپیما، مجوز راه‌پیمایی، ورودی‌ها و رزرو بالن یا جشنواره. شرایط منصفانه می‌گوید کدام‌ها. فهرستشان را بخواهید. اگر جدول می‌گوید تا ۶۰ روز پیش بدون هزینه لغو می‌شود ولی بخش غیرقابل استرداد یک‌سوم قیمت است، جدول همهٔ ماجرا را نمی‌گوید.",
        },
      },
      {
        type: "gallery",
        photoIds: ["activity-balloon-cappadocia", "journal-inca-trail-and-altitude-packing"],
        caption: {
          en: "Paid for you on the day you book: a morning in a balloon over Cappadocia, a permit for the Inca Trail.",
          fa: "این‌ها همان روز رزرو برایتان پرداخت می‌شوند: صبحی سوار بالن بالای کاپادوکیه، و مجوز راه‌پیمایی در مسیر اینکا.",
        },
      },
      { type: "heading", text: { en: "If the company cancels", fa: "اگر شرکت لغو کند" } },
      {
        type: "paragraph",
        text: {
          en: "Check the other direction too. If the operator cancels because too few people booked, you should get a full refund or a choice of another date. Changing a date is not a cancellation, but it may carry a fee, so ask how much and until when. Days are counted from the moment your written notice arrives, so a message sent late on a Friday may count from Monday.",
          fa: "سمت دیگر ماجرا را هم ببینید. اگر شرکت به‌خاطر کم بودن مسافر سفر را لغو کند، باید تمام پولتان را پس بگیرید یا تاریخ دیگری انتخاب کنید. تغییر تاریخ لغو نیست، اما ممکن است کارمزد داشته باشد؛ بپرسید چقدر و تا کی. روزها از لحظه‌ای شمرده می‌شود که اعلام کتبی شما به دست شرکت می‌رسد، پس پیامی که پنجشنبه آخر وقت فرستاده‌اید شاید از شنبه حساب شود.",
        },
      },
      {
        type: "tip",
        text: {
          en: "Compare the policy with your travel insurance. Standard cover pays when you cancel for illness or a death in the family, not when you change your mind, and some policies sell an extra that does.",
          fa: "اگر به تومان پرداخت کرده‌اید، بپرسید پول سفر لغوشده به چه نرخی برمی‌گردد: نرخ روز پرداخت یا نرخ روز بازپرداخت. وقتی ارز هر هفته عوض می‌شود، این پرسش به اندازهٔ درصدهای جدول فرق می‌سازد. بعد شرایط را با بیمهٔ مسافرتی‌تان مقایسه کنید.",
        },
      },
    ],
  },
  {
    id: "jrn-eating-in-istanbul-by-neighbourhood",
    slug: "eating-in-istanbul-by-neighbourhood",
    category: "food",
    title: {
      en: "Eating in Istanbul, one neighbourhood at a time",
      fa: "خوردن در استانبول، محله به محله",
    },
    excerpt: {
      en: "A fish roll by the bridge, a ferry to Kadıköy, and what to order in each place.",
      fa: "ساندویچ ماهی کنار پل، کشتی تا کادیکوی، و اینکه در هر محله چه بخوریم.",
    },
    ageDays: 26,
    authorId: "stf-elif-demir",
    coverPhotoId: "journal-eating-in-istanbul-by-neighbourhood",
    destinationIds: ["dst-istanbul"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Istanbul eats by neighbourhood. It is a city of villages stitched together by ferries, and each has its own habit: fish by the water, grilled meat in the old market streets, meze in Beyoğlu, and breakfast that covers a whole table on weekends. Choose one or two areas a day and eat there, rather than crossing the city for a single restaurant.",
          fa: "در استانبول محله‌به‌محله غذا می‌خورند. شهر دهکده‌هایی است که کشتی‌ها به هم دوخته‌اند و هر کدام عادت خودش را دارد: ماهی کنار آب، کباب و پیده در کوچه‌بازارهای قدیمی، مزه‌های سرد و گرم در بی‌اوغلو، و صبحانه‌ای که آخر هفته‌ها یک میز کامل را می‌پوشاند. روزی یکی دو محله انتخاب کنید و همان‌جا بخورید، نه اینکه برای یک رستوران شهر را زیر پا بگذارید.",
        },
      },
      { type: "heading", text: { en: "Eminönü and the bridge", fa: "امینونو و پل گالاتا" } },
      {
        type: "paragraph",
        text: {
          en: "Start at the Galata Bridge, where grilled fish goes into a roll with onion and lettuce and a squeeze of lemon. Behind it, the Spice Bazaar, finished in the 1660s, sells cheese, olives, dried fruit and Turkish delight by weight. Eat the roll standing on the quay, as everyone does, then take cheese and olives to a bench for lunch.",
          fa: "از پل گالاتا شروع کنید، جایی که ماهی کبابی با پیاز و کاهو توی نان می‌رود و رویش لیمو می‌چکانند. پشتش بازار ادویه است، ساختهٔ دههٔ ۱۶۶۰ میلادی، که پنیر و زیتون و میوهٔ خشک و راحت‌الحلقوم را وزنی می‌فروشد. ساندویچ را مثل بقیه سر پا کنار اسکله بخورید، بعد پنیر و زیتون بردارید و ناهار را روی نیمکتی بنشینید.",
        },
      },
      {
        type: "quote",
        text: {
          en: "Walk through the Spice Bazaar with a Persian speaker and watch them read the stalls: peynir is panir, turşu is torshi, pilav is polow. The words and the food came by the same road.",
          fa: "با یک ایرانی از بازار ادویه بگذرید و ببینید چطور دکه‌ها را می‌خواند: پینیر همان پنیر است، تورشو همان ترشی، پیلاو همان پلو. واژه‌ها و غذاها از یک راه آمده‌اند.",
        },
        by: { en: "Emre Yildirim, guide in Istanbul and Cappadocia", fa: "امره یلدیریم، راهنمای استانبول و کاپادوکیه" },
      },
      { type: "heading", text: { en: "Kadıköy, across the water", fa: "کادیکوی، آن‌سوی آب" } },
      {
        type: "paragraph",
        text: {
          en: "Take the ferry from Eminönü or Karaköy to Kadıköy on the Asian side. It takes about twenty minutes, and tea comes in tulip glasses on deck. The market streets behind the pier are where the city shops: pickle sellers with whole cabbages in jars, stalls of fish and cheese, and small restaurants that serve lunch in two sittings. Eat wherever it is crowded.",
          fa: "از امینونو یا قره‌کوی با کشتی به کادیکوی در سمت آسیایی بروید. حدود بیست دقیقه راه است و روی عرشه چای در استکان کمرباریک می‌آورند. کوچه‌بازارهای پشت اسکله جایی است که اهل شهر خرید می‌کنند: ترشی‌فروش‌هایی که کلم را درسته در شیشه می‌گذارند، دکه‌های ماهی و پنیر، و رستوران‌های کوچک که ناهارشان دو نوبت است. هر جا شلوغ‌تر بود، همان‌جا بخورید.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-istanbul-nature", "dest-istanbul-food"],
        caption: {
          en: "A public ferry crossing the Bosphorus, and a Turkish breakfast on a wooden board: tomatoes, cucumber, olives and oil.",
          fa: "کشتی عمومی روی بسفر، و صبحانهٔ ترکی روی تختهٔ چوبی: گوجه و خیار و زیتون و روغن.",
        },
      },
      { type: "heading", text: { en: "Five things to eat", fa: "پنج لقمهٔ استانبولی" } },
      {
        type: "list",
        items: [
          {
            en: "Simit, the sesame bread ring, from the carts on every corner.",
            fa: "سیمیت، حلقهٔ نان کنجدی، از چرخ‌دستی‌های سر هر نبش.",
          },
          {
            en: "Balık ekmek, grilled fish in bread, at the water's edge.",
            fa: "بالیک اکمک، ماهی کبابی در نان، لب آب.",
          },
          {
            en: "Midye dolma, mussels stuffed with spiced rice. Eat them where they are kept cold and the tray empties fast.",
            fa: "پیده، نان قایقی‌شکل با پنیر یا گوشت چرخ‌کرده، تازه از تنور.",
          },
          {
            en: "Lahmacun, thin flatbread with minced meat and herbs, rolled up with parsley and lemon.",
            fa: "لاهماجون، نان نازک با گوشت چرخ‌کرده و سبزی، که با جعفری و لیمو لوله‌اش می‌کنند.",
          },
          {
            en: "Kuru fasulye, white beans in tomato sauce, with rice, at a lunch place with a counter.",
            fa: "کورو فاسولیه، خورش لوبیا سفید با رب گوجه، همراه برنج، در غذاخوری‌هایی که پیشخوان دارند.",
          },
        ],
      },
      {
        type: "map",
        destinationIds: ["dst-istanbul"],
        caption: {
          en: "Eminönü lies at the foot of the Süleymaniye, across the bridge from the Galata Tower, with Hagia Sophia and Sultanahmet up the hill to the east. The ferries to Kadıköy leave from the quay below.",
          fa: "امینونو پای سلیمانیه است و پل گالاتا آن را به برج گالاتا می‌رساند؛ ایاصوفیه و سلطان‌احمد کمی بالاتر، در شرق‌اند. کشتی کادیکوی از اسکلهٔ همان پایین راه می‌افتد.",
        },
      },
      {
        type: "tip",
        text: {
          en: "Walk ten minutes away from Sultanahmet Square before you choose a lunch place. Prices drop, and the menu loses its photographs.",
          fa: "ده دقیقه از میدان سلطان‌احمد دور شوید و بعد جای ناهار را انتخاب کنید؛ قیمت‌ها پایین می‌آید و عکس غذا از منو ناپدید می‌شود. بیشتر رستوران‌های ساده گوشت حلال می‌دهند، اما مشروب هم در بسیاری از جاها سرو می‌شود؛ اگر برایتان مهم است، بپرسید.",
        },
      },
    ],
  },
  {
    id: "jrn-great-migration-month-by-month",
    slug: "great-migration-month-by-month",
    category: "guides",
    title: {
      en: "The Great Migration, month by month",
      fa: "مهاجرت بزرگ، ماه به ماه",
    },
    excerpt: {
      en: "It is a loop that follows the rain, not an event with a date. Where the herds are in each month, and what the river crossings really are.",
      fa: "حلقه‌ای است که دنبال باران می‌گردد، نه رویدادی با تاریخ مشخص. گله‌ها در هر ماه کجایند و عبور از رود واقعاً چیست.",
    },
    ageDays: 41,
    authorId: "stf-james-okafor",
    coverPhotoId: "journal-great-migration-month-by-month",
    destinationIds: ["dst-maasai-mara"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "The Great Migration is not an event with a date. About a million and a half wildebeest, with hundreds of thousands of zebra and gazelle beside them, walk a loop of several hundred kilometres through the Serengeti in Tanzania and the Maasai Mara in Kenya, following rain and fresh grass. Where they are depends on the month, and the month matters more than any other choice you make.",
          fa: "مهاجرت بزرگ مراسمی با تاریخ مشخص نیست. حدود یک میلیون و نیم گنو، آنتیلوپی درشت و گاومانند، با صدها هزار گورخر و غزال در کنارشان، دنبال باران و علف تازه حلقه‌ای چند صد کیلومتری را می‌پیمایند، از سرنگتی در تانزانیا تا ماسای مارا در کنیا. جای گله به ماه بستگی دارد، و زمان سفر مهم‌تر از هر انتخاب دیگری است.",
        },
      },
      { type: "heading", text: { en: "Month by month", fa: "ماه به ماه" } },
      {
        type: "list",
        items: [
          {
            en: "December to March: the southern Serengeti and the Ndutu plains. Calving peaks in February, with hundreds of thousands of calves born in a few weeks, and the lions and hyenas arrive to match.",
            fa: "دسامبر تا مارس: دشت‌های جنوب سرنگتی و ناحیهٔ ندوتو. زایمان‌ها در فوریه به اوج می‌رسد و در چند هفته صدها هزار گوساله به دنیا می‌آیند؛ شیر و کفتار هم به دنبالشان می‌رسند.",
          },
          {
            en: "April and May: the long rains. The herds stream north-west across the central Serengeti. Camps are quiet and cheaper, and some tracks are slow.",
            fa: "آوریل و مه: باران‌های بلند. گله‌ها از میان سرنگتی مرکزی به شمال غربی می‌روند. اقامتگاه‌ها خلوت‌تر و ارزان‌ترند و بعضی مسیرها گل‌آلود و کند.",
          },
          {
            en: "June: the herds bunch up at the Grumeti River in the west, with smaller crossings and far fewer vehicles than in the Mara.",
            fa: "ژوئن: گله‌ها کنار رود گرومتی در غرب جمع می‌شوند؛ عبور از رود کوچک‌تر است و خودرو بسیار کمتر از مارا.",
          },
          {
            en: "July to October: the northern Serengeti and the Maasai Mara. This is the season of the Mara River crossings, busiest in August and September.",
            fa: "ژوئیه تا اکتبر: شمال سرنگتی و ماسای مارا. فصل عبور از رود مارا همین است و شلوغ‌ترینش اوت و سپتامبر.",
          },
          {
            en: "November: the short rains turn the herds south again, back to the plains where the loop begins.",
            fa: "نوامبر: باران‌های کوتاه گله‌ها را دوباره به جنوب برمی‌گرداند، به همان دشت‌هایی که حلقه از نو آغاز می‌شود.",
          },
        ],
      },
      {
        type: "map",
        destinationIds: ["dst-maasai-mara"],
        caption: {
          en: "The Kenyan end of the loop: the Mara River and the Triangle to the west, the Talek plains to the east. The Serengeti carries on south across the border.",
          fa: "بخش کنیایی این حلقه: رود مارا و مثلث مارا در غرب، دشت‌های تالک در شرق. آن‌سوی مرز، رو به جنوب، سرنگتی شروع می‌شود.",
        },
      },
      { type: "heading", text: { en: "The crossings nobody can promise", fa: "عبوری که کسی نمی‌تواند تضمین کند" } },
      {
        type: "paragraph",
        text: {
          en: "The famous river crossings are the part nobody can promise. A herd can stand on a bank for days, turn back, then cross at dawn while you are at breakfast. On a four-night stay you may see several, one, or none. A good guide reads the signs and puts you on the right bank early, but the animals decide.",
          fa: "عبور از رود، همان صحنهٔ معروف، چیزی است که کسی نمی‌تواند تضمینش کند. گله ممکن است چند روز لب رود بایستد، برگردد و بعد صبح زود، وقتی شما سر صبحانه‌اید، بزند به آب. در چهار شب اقامت شاید چند عبور ببینید، شاید یکی، شاید هیچ. راهنمای خوب نشانه‌ها را می‌خواند و شما را زود به کرانهٔ درست می‌رساند، اما تصمیم با خود حیوان‌هاست.",
        },
      },
      {
        type: "quote",
        text: {
          en: "I can read a track and tell you what passed, and roughly when. A herd standing at the river I can only guess at. The first one jumps when it jumps.",
          fa: "از روی ردپا می‌گویم چه حیوانی گذشته و تقریباً چه ساعتی. ولی گله‌ای را که لب رود ایستاده فقط می‌شود حدس زد؛ اولی هر وقت خودش بخواهد می‌پرد.",
        },
        by: { en: "Joseph Sankale, guide in the Maasai Mara", fa: "جوزف سانکاله، راهنمای ماسای مارا" },
      },
      { type: "heading", text: { en: "Which side of the border", fa: "کدام طرف مرز" } },
      {
        type: "paragraph",
        text: {
          en: "Kenya or Tanzania? Both see the herds, at different times. The Mara is smaller and holds them from about July to October. The Serengeti is far bigger and quieter, and has animals in view for most of the year. If you want the river, aim for August or September and stay at least three nights.",
          fa: "کنیا یا تانزانیا؟ هر دو گله را می‌بینند، در زمان‌های متفاوت. مارا کوچک‌تر است و گله‌ها تقریباً از ژوئیه تا اکتبر آنجا هستند. سرنگتی خیلی بزرگ‌تر و ساکت‌تر است و بیشتر سال حیوان دارد. اگر دنبال رود هستید، اوت یا سپتامبر را هدف بگیرید و دست‌کم سه شب بمانید.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["mara-and-zanzibar", "private-safari-maasai-mara", "family-safari-maasai-mara"],
        title: { en: "Be on the bank with us", fa: "لب رود با ما باشید" },
      },
      { type: "heading", text: { en: "What to book first", fa: "اول چه چیزی را رزرو کنیم" } },
      {
        type: "tip",
        text: {
          en: "Book the camp first and the flights second. Camps near the river sell out for August many months ahead, and a small camp usually means fewer vehicles at each crossing.",
          fa: "از ایران معمولاً از راه دبی یا استانبول به نایروبی می‌رسید و از آنجا با پرواز کوچک به مارا. اتاق‌های کمپ‌های نزدیک رود برای اوت از ماه‌ها پیش پر می‌شود؛ اول کمپ را رزرو کنید، بعد بلیت را.",
        },
      },
    ],
  },
  {
    id: "jrn-three-days-in-isfahan",
    slug: "three-days-in-isfahan",
    category: "guides",
    title: {
      en: "Three days in Isfahan, without the rush",
      fa: "سه روز در اصفهان، بی‌دوندگی",
    },
    excerpt: {
      en: "A plan that gives the great square its morning, the bridges their evening and the older layers of the city a day of their own.",
      fa: "برنامهٔ سه‌روزه‌ای که صبح را به میدان می‌دهد، غروب را به پل‌ها و یک روز کامل را به لایه‌های قدیمی‌تر شهر.",
    },
    ageDays: 58,
    authorId: "stf-parisa-karimi",
    coverPhotoId: "journal-three-days-in-isfahan",
    destinationIds: ["dst-isfahan"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Three days is the right length for Isfahan. One is a rush, five starts to blur, and three lets you put the big sights in the morning and keep the afternoons for tea, shade and the bazaar. Most of what you came for sits within a few kilometres of Naqsh-e Jahan Square, so you can walk, and you should.",
          fa: "سه روز برای اصفهان اندازه است. یک روز دوندگی می‌شود و پنج روز کم‌کم همه‌چیز در هم می‌رود؛ سه روز می‌گذارد صبح‌ها را به جاهای بزرگ بدهید و عصرها را به چای و سایه و بازار. بیشتر چیزهایی که برایشان آمده‌اید در چند کیلومتری میدان نقش جهان است و پیاده هم می‌شود رفت، هم باید رفت.",
        },
      },
      { type: "heading", text: { en: "The three days", fa: "سه روز، یکی‌یکی" } },
      {
        type: "list",
        items: [
          {
            en: "Day one, the square. The Shah Mosque and Sheikh Lotfollah in the morning, when the light is soft and the courtyards are empty. Ali Qapu after lunch for the view down onto the square, then an evening walk through the bazaar arcades.",
            fa: "روز اول، میدان. صبح مسجد امام و شیخ لطف‌الله، وقتی نور نرم است و حیاط‌ها خلوت. بعد از ناهار عالی‌قاپو، برای دیدن میدان از بالا، و شب قدمی میان طاق‌های بازار.",
          },
          {
            en: "Day two, the river. Chehel Sotoun and its frescoes in the morning, Vank Cathedral and a long lunch in Armenian Julfa, then Si-o-se-pol and Khaju Bridge at dusk, when the arches fill with people.",
            fa: "روز دوم، رود. صبح چهلستون و نقاشی‌هایش، بعد کلیسای وانک و ناهاری بی‌عجله در جلفا، و غروب سی‌وسه‌پل و پل خواجو، وقتی طاق‌ها پر از آدم می‌شود.",
          },
          {
            en: "Day three, the older city. The Jameh Mosque, with more than a thousand years of building in one complex, the carpet and metalwork bazaars, and the Menar Jonban across town, whose minarets sway when someone shakes one.",
            fa: "روز سوم، بخش کهن‌تر شهر. مسجد جامع با بیش از هزار سال ساخت‌وساز در یک مجموعه، بازار قالی‌فروشان و مسگران، و منارجنبان آن‌سوی شهر که اگر یکی از مناره‌ها را تکان بدهند، دیگری هم می‌لرزد.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["dest-isfahan-cover", "dest-isfahan-nature", "dest-isfahan-aerial", "dest-isfahan-street"],
        caption: {
          en: "The three days in four pictures: the great iwan of the Shah Mosque, the garden at Chehel Sotoun, Si-o-se-pol from above at golden hour, and hammered copper in the bazaar.",
          fa: "سه روز در چهار عکس: ایوان بزرگ مسجد امام، باغ چهلستون، سی‌وسه‌پل از بالا در نور غروب، و مس چکش‌خورده در بازار.",
        },
      },
      { type: "heading", text: { en: "What to do at noon", fa: "ظهرها چه کنیم" } },
      {
        type: "paragraph",
        text: {
          en: "Leave the middle of the day empty. Some sites close for an hour or two around noon prayer, and in summer the courtyards are hot by eleven. A cold drink in the shade, a rest at the hotel and a late lunch are not wasted time here. They are how the city gets through the day.",
          fa: "ظهرها را خالی بگذارید. بعضی جاها نزدیک اذان ظهر یکی دو ساعت تعطیل می‌شوند و تابستان‌ها حیاط‌ها از ساعت یازده به بعد تاب‌آوردنی نیستند. یک شربت خنک زیر سایه، کمی استراحت در هتل و ناهاری دیرهنگام وقت تلف‌کردن نیست؛ اصفهانی‌ها هم همین‌طور روزشان را می‌گذرانند.",
        },
      },
      {
        type: "quote",
        text: {
          en: "I grew up here, and nobody in my family crossed the square at noon in July. Visitors do it once.",
          fa: "اینجا بزرگ شده‌ام و هیچ‌کس در خانوادهٔ ما ظهر تیرماه از میدان رد نمی‌شد. مسافرها یک بار این کار را می‌کنند.",
        },
        by: { en: "Azadeh Tabatabai, guide in Isfahan", fa: "آزاده طباطبایی، راهنمای اصفهان" },
      },
      { type: "heading", text: { en: "When to come, where to sleep", fa: "کی بیاییم، کجا بمانیم" } },
      {
        type: "paragraph",
        text: {
          en: "Come in April, May, October or early November, when the days are warm and dry and the evenings want a jacket. Winter is quiet and cold, with an occasional dusting of snow on the domes. July and August work only if you start at dawn. Whatever the month, ask for a room within walking distance of the square or the river.",
          fa: "بهترین وقت فروردین و اردیبهشت و مهر و آبان است؛ روزها گرم و خشک‌اند و شب‌ها کاپشن لازم می‌شود. زمستان خلوت و سرد است و گاهی برف روی گنبدها می‌نشیند. تیر و مرداد را فقط با شروع سحرگاهی می‌شود تاب آورد. در هر ماه، اتاقی بگیرید که تا میدان یا رود پیاده باشد.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-isfahan"],
        caption: {
          en: "The square to the north, the river to the south, Armenian Julfa on the far bank. Take a room between the square and the river and the first two days are a walk.",
          fa: "میدان در شمال، رود در جنوب و جلفا آن‌سوی رود. اتاقی میان میدان و رود بگیرید تا دو روز اول را پیاده بروید.",
        },
      },
      {
        type: "tip",
        text: {
          en: "Ask the hotel each evening what time tomorrow's places open. Hours shift in Ramadan and on public holidays, and a morning plan is only as good as the gate times.",
          fa: "هفتهٔ اول نوروز اصفهان پر از مسافر است؛ اتاق را از یکی دو ماه پیش رزرو کنید و صبح‌ها پیش از هشت به میدان برسید. ساعت کار جاها در ماه رمضان و تعطیلی‌ها عوض می‌شود، پس شب پیش از هتل بپرسید فردا چه ساعتی باز می‌شوند.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["persian-heartland", "isfahan-to-yazd"],
        title: { en: "Walk this with us", fa: "این مسیر را با ما بیایید" },
      },
    ],
  },
  {
    id: "jrn-applying-for-a-schengen-visa",
    slug: "applying-for-a-schengen-visa",
    category: "planning",
    title: {
      en: "Applying for a Schengen visa with an Iranian passport",
      fa: "راهنمای ساده برای گرفتن ویزای شنگن",
    },
    excerpt: {
      en: "Where to apply, what goes in the file, how long to leave, and the booking mistake that costs people the most.",
      fa: "کجا درخواست بدهیم، چه مدارکی لازم است، چقدر وقت بگذاریم و کدام اشتباه رزرو بیشتر از همه هزینه دارد.",
    },
    ageDays: 74,
    authorId: "stf-parisa-karimi",
    coverPhotoId: "journal-applying-for-a-schengen-visa",
    destinationIds: [],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "A Schengen visa lets you stay up to 90 days in any 180 inside the area. You apply to the country where you will spend the most nights or, if the stays are equal, the one you enter first. You can apply up to six months before the trip and, as a rule, no later than 15 days before it. Decisions usually take about two weeks and can stretch to 45 days.",
          fa: "ویزای شنگن اجازه می‌دهد در هر ۱۸۰ روز تا ۹۰ روز در کشورهای عضو بمانید. درخواست را به کشوری می‌دهید که بیشترین شب را در آن می‌گذرانید، و اگر شب‌ها برابر است، به کشوری که اول واردش می‌شوید. تا شش ماه پیش از سفر می‌شود درخواست داد و به‌طور معمول دیرتر از ۱۵ روز مانده به سفر نمی‌شود. جواب معمولاً حدود دو هفته طول می‌کشد و گاهی تا ۴۵ روز هم می‌رسد.",
        },
      },
      { type: "heading", text: { en: "What goes in the file", fa: "در پرونده چه چیزهایی باید باشد" } },
      {
        type: "list",
        items: [
          {
            en: "A passport issued in the past ten years and valid for at least three months after you leave the Schengen area, with two blank pages.",
            fa: "گذرنامه‌ای که در ده سال گذشته صادر شده و دست‌کم تا سه ماه پس از خروج از قلمرو شنگن اعتبار دارد، با دو صفحهٔ سفید.",
          },
          {
            en: "The application form and a recent photo in the biometric format. Fingerprints are taken at the visa centre.",
            fa: "فرم درخواست و عکس جدید با استاندارد بیومتریک. اثر انگشت را در مرکز ویزا می‌دهید.",
          },
          {
            en: "Travel medical insurance valid across the whole area, with at least €30,000 of cover.",
            fa: "بیمهٔ درمانی مسافرتی معتبر در همهٔ کشورهای شنگن، با پوشش دست‌کم ۳۰ هزار یورو.",
          },
          {
            en: "A flight reservation and proof of where you will sleep each night, such as hotel confirmations or an invitation.",
            fa: "رزرو پرواز رفت و برگشت و مدرک محل اقامت برای هر شب سفر، مثل تأییدیهٔ هتل یا دعوت‌نامه.",
          },
          {
            en: "Recent bank statements, the number of months varies by country, and proof of the work, study or business that ties you to home.",
            fa: "گردش حساب چند ماه اخیر، که تعداد ماه‌هایش از کشوری به کشور دیگر فرق می‌کند، و مدرکی از کار یا تحصیل یا کسب‌وکارتان در ایران.",
          },
        ],
      },
      {
        type: "quote",
        text: {
          en: "Nobody can guarantee the result, so be wary of anyone who sells one.",
          fa: "هیچ‌کس نمی‌تواند نتیجه را تضمین کند، پس از کسی که ویزای تضمینی می‌فروشد دوری کنید.",
        },
      },
      { type: "heading", text: { en: "What consulates look for", fa: "کنسولگری چه می‌خواهد ببیند" } },
      {
        type: "paragraph",
        text: {
          en: "Consulates want to see that you can pay for the trip and will go home afterwards. A steady bank history, an employer's letter with approved leave, or a business licence and tax record say this better than a large, sudden deposit. The dates must agree on the form, the insurance, the flights and the hotels. Rules differ by country and change, so check the consulate's own page first.",
          fa: "کنسولگری می‌خواهد مطمئن شود هزینهٔ سفر را دارید و برمی‌گردید. گردش حساب منظم، نامهٔ کارفرما با تأیید مرخصی، یا پروانهٔ کسب و سابقهٔ مالیاتی این را بهتر از یک واریز بزرگ و ناگهانی نشان می‌دهد. تاریخ‌ها در فرم و بیمه و بلیت و هتل باید یکی باشد. قوانین کشور به کشور فرق می‌کند و تغییر هم می‌کند، پس پیش از جمع کردن مدارک، صفحهٔ خود کنسولگری را ببینید.",
        },
      },
      { type: "heading", text: { en: "Appointments, fees and refusals", fa: "نوبت، کارمزد و جواب منفی" } },
      {
        type: "paragraph",
        text: {
          en: "Not every country has an embassy in Tehran. Some are represented by another state, and most work through an outside visa centre that charges its own fee on top. Book your appointment early, since slots can be weeks away. Nobody can guarantee the result, so be wary of anyone who sells one. A refusal letter gives the reason and how to appeal, but the fee is not returned.",
          fa: "همهٔ کشورها در تهران سفارتخانه ندارند؛ بعضی را کشور دیگری نمایندگی می‌کند و بیشترشان از طریق مرکز ویزای واسطه کار می‌کنند که علاوه بر هزینهٔ ویزا کارمزد هم می‌گیرد. برای مراجعه به مرکز ویزا زود نوبت بگیرید، چون نوبت‌ها گاهی هفته‌ها فاصله دارند. هیچ‌کس نمی‌تواند نتیجه را تضمین کند، پس از کسی که ویزای تضمینی می‌فروشد دوری کنید. اگر درخواستتان رد شود، دلیلش و راه اعتراض در نامه نوشته می‌شود، ولی هزینه برنمی‌گردد.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["aegean-and-amalfi", "paris-to-the-alps-by-train", "iceland-ring-road"],
        title: { en: "Trips that start with this file", fa: "سفرهایی که با همین پرونده شروع می‌شوند" },
      },
      { type: "heading", text: { en: "The booking mistake to avoid", fa: "اشتباهی که گران تمام می‌شود" } },
      {
        type: "tip",
        text: {
          en: "Book flights and hotels that can be cancelled free until the visa arrives, and pay for nothing non-refundable before then. It costs a little more now and saves the most if the answer is no.",
          fa: "پرواز و هتل را با امکان لغو رایگان رزرو کنید و تا جواب ویزا نیامده برای چیز غیرقابل استردادی پول ندهید. الان کمی بیشتر خرج می‌کند، اما اگر جواب منفی بود بیشترین صرفه را دارد.",
        },
      },
    ],
  },
  {
    id: "jrn-cappadocia-balloons-honestly",
    slug: "cappadocia-balloons-honestly",
    category: "stories",
    title: {
      en: "Hot-air balloons in Cappadocia, honestly",
      fa: "بالن در کاپادوکیه، بی‌تعارف",
    },
    excerpt: {
      en: "What the morning is really like: the cold, the crowd, the cancellations, and why I still send most people up.",
      fa: "صبح بالن واقعاً چه‌جور است: سرما، شلوغی، پروازهای لغوشده، و اینکه چرا باز هم بیشتر مسافرها را بالا می‌فرستم.",
    },
    ageDays: 93,
    authorId: "stf-elif-demir",
    coverPhotoId: "journal-cappadocia-balloons-honestly",
    destinationIds: ["dst-cappadocia"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "The alarm goes off at four. A minibus collects you at half past, and for the first hour you stand in a field in the dark, cold and tired, watching the ground crew unroll nylon the size of a house. Nobody tells you that part. Then the burners roar, the envelope fills and lifts, and the stars are still out when your feet leave the ground.",
          fa: "زنگ ساعت چهار می‌خورد. چهار و نیم مینی‌بوس دنبالتان می‌آید و یک ساعت اول سردتان است و خوابتان می‌آید و در تاریکی وسط مزرعه ایستاده‌اید و تماشا می‌کنید که تیم زمینی پارچه‌ای به بزرگی یک خانه را پهن می‌کند. این بخش را کسی تعریف نمی‌کند. بعد مشعل‌ها می‌غرند، بالن پر می‌شود و بلند می‌شود، و هنوز ستاره‌ها بیرون‌اند که پایتان از زمین کنده می‌شود.",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "The flight lasts about an hour, and the best part is the middle twenty minutes, when the sun clears the ridge and the whole valley turns from grey to rose. You drift between the fairy chimneys, low enough to see vineyards and old dovecotes, and then the pilot lifts you high enough to see the volcano of Erciyes on the horizon. It is quiet except for the burner. It is worth it.",
          fa: "پرواز حدود یک ساعت است و بهترین قسمتش بیست دقیقهٔ وسط، وقتی خورشید از پشت خط‌الرأس بالا می‌آید و دره از خاکستری به صورتی می‌گردد. میان دودکش‌های پری می‌گذرید، آن‌قدر پایین که تاکستان‌ها و کبوترخانه‌های قدیمی دیده شوند، و بعد خلبان بالاتر می‌برد تا آتشفشان ارجیس در افق پیدا شود. جز صدای مشعل همه‌جا ساکت است. می‌ارزد.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-cappadocia-aerial", "dest-cappadocia-nature"],
        caption: {
          en: "Ridges of pale rock in the low sun, seen from the basket, and the cones of Love Valley, among the fairy chimneys you drift past.",
          fa: "خط‌الرأس‌های سنگ روشن در نور مایل آفتاب، از توی سبد، و مخروط‌های درهٔ عشق، از همان دودکش‌های پری که از کنارشان می‌گذرید.",
        },
      },
      { type: "heading", text: { en: "What nobody mentions", fa: "چیزهایی که کسی نمی‌گوید" } },
      {
        type: "list",
        items: [
          {
            en: "Cancellations. Flights are called off for wind, rain or low cloud, more often in winter. Book two mornings if you can; a good operator refunds or rebooks a cancelled flight without argument.",
            fa: "لغو شدن. پرواز به‌خاطر باد و باران و ابر پایین لغو می‌شود، در زمستان بیشتر. اگر می‌توانید دو صبح رزرو کنید؛ شرکت معتبر پرواز لغوشده را بدون چک‌وچانه بازپرداخت یا جابه‌جا می‌کند.",
          },
          {
            en: "The crowd. On a clear morning dozens of balloons share a small valley, and a basket can carry up to 28 people. It is beautiful, but it is not private.",
            fa: "شلوغی. در صبح صاف ده‌ها بالن در دره‌ای کوچک‌اند و سبد هر کدام تا ۲۸ نفر جا دارد. زیباست، ولی خصوصی نیست.",
          },
          {
            en: "The cold. Before sunrise it is close to freezing from late autumn to early spring. Bring a hat and layers, because the burner warms only the top of your head.",
            fa: "سرما. پیش از طلوع، از اواخر پاییز تا اوایل بهار، هوا نزدیک صفر است. کلاه و لباس لایه‌لایه ببرید، چون مشعل فقط بالای سرتان را گرم می‌کند.",
          },
          {
            en: "The price. It is a lot of money for an hour. The cheapest flights put more people in each basket, and the extra you pay buys space and a more experienced pilot, not a better view.",
            fa: "قیمت. برای یک ساعت پول زیادی است. ارزان‌ترین پروازها آدم بیشتری در هر سبد می‌گذارند و تفاوت قیمت فضای بیشتر و خلبان باتجربه‌تر می‌خرد، نه منظرهٔ بهتر.",
          },
        ],
      },
      {
        type: "quote",
        text: {
          en: "I spent my summers near Göreme, and we watched the balloons from my grandmother's roof with a glass of tea. I have been up twice. I still like the roof.",
          fa: "تابستان‌های بچگی‌ام نزدیک گورمه گذشت و از بام خانهٔ مادربزرگم، با استکان چای، بالن‌ها را تماشا می‌کردیم. دو بار هم خودم بالا رفته‌ام. بام را هنوز دوست دارم.",
        },
        by: { en: "Emre Yildirim, guide in Istanbul and Cappadocia", fa: "امره یلدیریم، راهنمای استانبول و کاپادوکیه" },
      },
      { type: "heading", text: { en: "Is it worth the money?", fa: "به پولش می‌ارزد؟" } },
      {
        type: "paragraph",
        text: {
          en: "So is it worth it? For me, yes, on a clear morning, with an operator that has a long record and a pilot who talks to you. If you hate early starts or heights, skip it. The same sunrise is free from a rooftop terrace in Göreme, with a glass of tea and dozens of balloons rising in front of you.",
          fa: "پس می‌ارزد؟ برای من بله، در صبح صاف، با شرکتی که سابقهٔ طولانی دارد و خلبانی که با مسافر حرف می‌زند. اگر از سحر بلند شدن یا ارتفاع بدتان می‌آید، بی‌خیالش شوید: همان طلوع را از بام یک هتل در گورمه می‌شود دید، با استکان چای در دست و ده‌ها بالن که جلوی چشمتان بالا می‌روند.",
        },
      },
      {
        type: "gallery",
        photoIds: ["activity-balloon-cappadocia", "dest-cappadocia-cover"],
        caption: {
          en: "Balloons over the valleys of Cappadocia in the first light. From Göreme you can watch them for the price of a glass of tea.",
          fa: "بالن‌ها بالای دره‌های کاپادوکیه در اولین نور صبح. از گورمه تماشایشان خرج یک استکان چای است.",
        },
      },
      { type: "heading", text: { en: "Three questions before you pay", fa: "سه پرسش پیش از پرداخت" } },
      {
        type: "tip",
        text: {
          en: "Ask the operator three things before you pay: how many years the company has flown, whether the pilot will brief you before landing, and what happens if the flight is cancelled.",
          fa: "پیش از پرداخت از شرکت سه چیز بپرسید: چند سال است پرواز می‌کند، خلبان پیش از فرود توضیح می‌دهد یا نه، و اگر پرواز لغو شد چه می‌شود.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["cappadocia-for-two", "istanbul-cappadocia"],
        title: { en: "Where the balloon stays your choice", fa: "سفرهایی که بالن در آن‌ها انتخاب خودتان است" },
      },
    ],
  },
  {
    id: "jrn-street-food-in-marrakech",
    slug: "street-food-in-marrakech",
    category: "food",
    title: {
      en: "Street food in Marrakech: what to order and how to choose",
      fa: "غذای خیابانی مراکش: چه بخوریم و از کجا",
    },
    excerpt: {
      en: "What to order in Jemaa el-Fnaa at dusk, what to eat for breakfast, and how to pick a stall without a guide.",
      fa: "در جامع‌الفنا غروب چه سفارش بدهیم، صبحانه چه بخوریم و بدون راهنما چطور غرفه انتخاب کنیم.",
    },
    ageDays: 112,
    authorId: "stf-aylin-kaya",
    coverPhotoId: "journal-street-food-in-marrakech",
    destinationIds: ["dst-marrakech"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "By late afternoon the empty square of Jemaa el-Fnaa starts to fill with carts, tables and smoke. Within an hour a few dozen numbered stalls are open, each with benches, a menu board and a boy calling to you from the front. It looks chaotic and runs like clockwork: you sit, you point, a plate arrives, and you pay at the end.",
          fa: "از اواخر عصر، میدان خالی جامع‌الفنا کم‌کم پر از چرخ‌دستی و میز و دود می‌شود. تا یک ساعت بعد چند ده غرفهٔ شماره‌دار باز است، هر کدام با نیمکت و تابلوی قیمت و پسری که از جلوی غرفه صدایتان می‌زند. به‌هم‌ریخته به نظر می‌رسد و ساعتی کار می‌کند: می‌نشینید، اشاره می‌کنید، بشقاب می‌آید و آخر حساب می‌کنید.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-marrakech-aerial", "dest-marrakech-cover"],
        caption: {
          en: "The flat rooftops of the city in the last light, and the square at sunset with the Koutoubia above the stalls.",
          fa: "بام‌های تخت شهر در آخرین نور روز، و میدان هنگام غروب، با منارهٔ کوتوبیا بالای غرفه‌ها.",
        },
      },
      { type: "heading", text: { en: "What to order", fa: "چه سفارش بدهیم" } },
      {
        type: "list",
        items: [
          {
            en: "Harira, the thick tomato, lentil and chickpea soup, with a date on the side. Moroccans break the Ramadan fast with it.",
            fa: "حریره، سوپ غلیظ گوجه و عدس و نخود، با یک خرما کنارش. مراکشی‌ها در ماه رمضان با آن افطار می‌کنند و برای ما شبیه آش است.",
          },
          {
            en: "Mechoui, lamb slow-roasted in an underground oven, sold by weight and eaten with bread and cumin.",
            fa: "مشوی، گوشت بره که ساعت‌ها در تنوری زیرزمینی کباب شده، وزنی فروخته می‌شود و با نان و زیره می‌خورندش.",
          },
          {
            en: "Tanjia, a Marrakech speciality of beef or lamb cooked for hours in a clay jar in the embers of a bathhouse furnace.",
            fa: "طنجیه، پخت ویژهٔ مراکش: گوشت گاو یا بره که ساعت‌ها در خمرهٔ سفالی روی خاکستر کورهٔ حمام می‌ماند. از دور شبیه دیزی است، ولی با زیره و لیموی ترشی‌شده.",
          },
          {
            en: "Grilled kebabs and merguez, the spicy lamb sausage, with salad and flatbread.",
            fa: "کباب و مرگز، سوسیس تند گوشت گوسفند، با سالاد و نان.",
          },
          {
            en: "Fresh orange juice from the carts around the square, squeezed in front of you.",
            fa: "آب پرتقال تازه از چرخ‌های دور میدان؛ پرتقال‌ها جلوی چشمتان فشرده می‌شود.",
          },
        ],
      },
      { type: "heading", text: { en: "Breakfast and lunch", fa: "صبحانه و ناهار" } },
      {
        type: "paragraph",
        text: {
          en: "Breakfast is better and cheaper than dinner. Look for sfenj, ring doughnuts fried in oil and sold hot in paper from the side streets, and msemen, square layered flatbread with honey or cheese. At lunch, follow the smoke to the mechoui alley just off the square, where lamb comes out of the pit ovens by the kilo.",
          fa: "صبحانه از شام بهتر و ارزان‌تر است. دنبال سفنج بگردید، حلقه‌های شیرینی سرخ‌شده که داغ‌داغ توی کاغذ از کوچه‌های فرعی می‌فروشند، و مسمن، نان چهارگوش لایه‌لایه با عسل یا پنیر. سر ناهار دنبال دود را بگیرید تا کوچهٔ مشوی نزدیک میدان، جایی که بره را کیلویی از تنور بیرون می‌آورند.",
        },
      },
      {
        type: "quote",
        text: {
          en: "My cousin keeps a bread oven in the medina. Families still send their dough to him on a board, and he knows every board.",
          fa: "پسرعمویم در مدینه تنور نان دارد. خانواده‌ها هنوز خمیرشان را روی تخته پیشش می‌فرستند و او تختهٔ هر خانه را می‌شناسد.",
        },
        by: { en: "Youssef Benali, guide in Marrakech", fa: "یوسف بنعلی، راهنمای مراکش" },
      },
      { type: "heading", text: { en: "How to choose a stall", fa: "غرفه را چطور انتخاب کنیم" } },
      {
        type: "paragraph",
        text: {
          en: "Choose by the queue, not by the shouting. Pick a stall full of Moroccans, where food leaves the grill fast, and read the printed prices before you sit. Order what you see being cooked, ask for hot plates, and skip raw salad and ice if your stomach is delicate. Bottled water is the safer choice. Prices are fixed on the board, so do not pay for dishes you did not order.",
          fa: "انتخاب را به صف بسپارید، نه به داد و فریاد. غرفه‌ای را بردارید که پر از مراکشی است و غذا زود از روی منقل می‌رود، و پیش از نشستن قیمت‌ها را روی تابلو بخوانید. چیزی سفارش بدهید که جلوی چشمتان پخته می‌شود، بشقاب داغ بخواهید و اگر معده‌تان حساس است از سالاد خام و یخ بگذرید. آب بطری امن‌تر است. قیمت‌ها روی تابلو ثابت است، پس برای غذایی که نخواسته‌اید پول ندهید.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["quiet-marrakech", "marrakech-to-cairo"],
        title: { en: "One breakfast here is not enough", fa: "اینجا یک صبحانه کافی نیست" },
      },
      {
        type: "tip",
        text: {
          en: "Go around sunset, when the light is best and the first dishes come fresh from the fire. Carry small notes, since a stallholder may claim to have no change for a large one.",
          fa: "گوشت‌ها همه حلال‌اند و مشروبی در کار نیست. فقط سوپ حلزون هست که برای بسیاری از ایرانی‌ها جایز نیست؛ اگر مقیدید رد شوید، انتخاب کم نیست. اسکناس خرد هم همراه داشته باشید.",
        },
      },
    ],
  },
  {
    id: "jrn-small-group-or-private",
    slug: "small-group-or-private",
    category: "planning",
    title: {
      en: "Small group or private: who sets the pace?",
      fa: "گروه کوچک یا سفر خصوصی: ریتم سفر را چه کسی تعیین می‌کند؟",
    },
    excerpt: {
      en: "Neither is better. How to tell which one suits the trip you are planning, and what a mix of the two looks like.",
      fa: "یکی بهتر از دیگری نیست. از کجا بفهمیم کدام به سفر ما می‌خورد، و ترکیب این دو چه شکلی است.",
    },
    ageDays: 131,
    authorId: "stf-james-okafor",
    coverPhotoId: "journal-small-group-or-private",
    destinationIds: [],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "People ask which is better, as if one were the upgrade. It is not. A small group is a shared trip: one guide, one vehicle, one timetable, usually between eight and fourteen people. A private trip is yours alone: your guide, your car, your start times. The real question is who sets the pace, and whether you want to be the one who does.",
          fa: "می‌پرسند کدام بهتر است، انگار یکی ارتقای دیگری باشد. این‌طور نیست. گروه کوچک سفری مشترک است: یک راهنما، یک خودرو، یک برنامه و معمولاً هشت تا چهارده نفر. سفر خصوصی فقط مال خودتان است: راهنما و خودرو و ساعت حرکت خودتان. پرسش اصلی این است که ریتم سفر را چه کسی تعیین کند و آیا می‌خواهید خودتان باشید.",
        },
      },
      { type: "heading", text: { en: "When a small group suits you", fa: "کی گروه کوچک مناسب‌تر است" } },
      {
        type: "list",
        items: [
          {
            en: "You are travelling alone. The guide and the vehicle are shared, so the price per person is much lower, and you have company at dinner when you want it.",
            fa: "تنها سفر می‌کنید. راهنما و خودرو بین همه تقسیم می‌شود، پس سهم هر نفر خیلی کمتر است و شب‌ها هر وقت خواستید همسفر دارید.",
          },
          {
            en: "You like a fixed plan. A group trip runs the same route all season, so the awkward logistics have already been smoothed out.",
            fa: "برنامهٔ از پیش تعیین‌شده را دوست دارید. سفر گروهی تمام فصل در یک مسیر اجرا شده و گره‌های کار از پیش باز شده است.",
          },
          {
            en: "You like meeting people. A week of dinners with the same ten faces becomes, for some travellers, the best part of the trip.",
            fa: "دوست دارید با آدم‌های تازه آشنا شوید. شام یک هفته با همان ده نفر برای بعضی مسافرها یادگارترین بخش سفر می‌شود.",
          },
          {
            en: "The place is hard to organise alone, such as a trek with permits and porters.",
            fa: "مقصد را سخت می‌شود تنها ترتیب داد، مثل راه‌پیمایی با مجوز و باربر.",
          },
        ],
      },
      { type: "heading", text: { en: "When private is worth the money", fa: "کی سفر خصوصی ارزشش را دارد" } },
      {
        type: "list",
        items: [
          {
            en: "You are travelling with young children or an older relative. A private guide can stop when a child needs to sleep, or start later when a parent wakes slowly.",
            fa: "با بچه‌های کوچک یا یک بزرگ‌تر خانواده سفر می‌کنید. راهنمای خصوصی می‌تواند برای خواب بچه بایستد یا وقتی مادربزرگ دیر بیدار شد دیرتر شروع کند.",
          },
          {
            en: "You have a particular interest, such as photography or architecture, or you want a whole day at a single site.",
            fa: "علاقهٔ مشخصی دارید، مثل عکاسی یا معماری، یا می‌خواهید یک روز کامل را در یک جا بمانید.",
          },
          {
            en: "There are four or more of you. The guide and vehicle are split between you, and the gap in price per person narrows.",
            fa: "چهار نفر یا بیشترید. هزینهٔ راهنما و خودرو بین شما تقسیم می‌شود و فاصلهٔ قیمت کمتر می‌شود.",
          },
          {
            en: "You need a diet, a pace or a route that a group cannot bend to.",
            fa: "رژیم غذایی، سرعت یا مسیری لازم دارید که گروه نمی‌تواند به آن تن بدهد.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["journal-inca-trail-and-altitude-packing", "journal-a-day-in-petra"],
        caption: {
          en: "Two days that ask for different things: the Inca Trail, with its permits and porters, suits a group; a slow walk through Petra's Siq suits a guide of your own.",
          fa: "دو روز با دو خواستهٔ متفاوت: مسیر اینکا با مجوز و باربرش به گروه می‌خورد، و قدم زدن بی‌عجله در سیق پترا به راهنمای خصوصی.",
        },
      },
      { type: "heading", text: { en: "What to ask either way", fa: "در هر دو حالت چه بپرسیم" } },
      {
        type: "paragraph",
        text: {
          en: "Two honest caveats. A private guide is not necessarily a better guide, since the same people lead both kinds of trip. And 'small' is relative: past fourteen or so, a group moves like a school outing, so ask for the maximum size, not the average. Ask, too, how many hours a day you will spend in the vehicle. The answer says more about the trip than the destination does.",
          fa: "دو نکتهٔ صادقانه. راهنمای خصوصی لزوماً بهتر نیست؛ همان آدم‌ها هر دو نوع سفر را می‌گردانند. و «کوچک» نسبی است: از چهارده نفر که بگذرد، گروه مثل اردوی مدرسه حرکت می‌کند، پس حداکثر ظرفیت را بپرسید، نه میانگین را. این را هم بپرسید که روزی چند ساعت در خودرو می‌گذرد؛ جوابش از اسم مقصد بیشتر دربارهٔ سفر می‌گوید.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["mara-and-zanzibar", "private-safari-maasai-mara"],
        title: { en: "The same plains, both ways", fa: "همان دشت‌ها، به هر دو شکل" },
      },
      { type: "heading", text: { en: "Or mix the two", fa: "یا هر دو با هم" } },
      {
        type: "tip",
        text: {
          en: "You can mix them. Join a small-group departure and add a private guide for one day, in the city where you most want to go off the plan.",
          fa: "ترکیبش هم می‌شود: در سفر گروهی بمانید و برای یک روز، در شهری که بیشتر دوست دارید از برنامه بیرون بزنید، راهنمای خصوصی اضافه کنید.",
        },
      },
    ],
  },
  {
    id: "jrn-yazd-qanats-and-the-desert-city",
    slug: "yazd-qanats-and-the-desert-city",
    category: "culture",
    title: {
      en: "How Yazd lives in a desert: qanats, windcatchers and cisterns",
      fa: "یزد چطور در کویر زندگی می‌کند: قنات، بادگیر و آب‌انبار",
    },
    excerpt: {
      en: "Less than 60 millimetres of rain a year, and a city that has lived for centuries on water from tunnels dug by hand.",
      fa: "کمتر از ۶۰ میلی‌متر باران در سال، و شهری که قرن‌هاست با آب تونل‌هایی زنده است که با دست کنده شده‌اند.",
    },
    ageDays: 152,
    authorId: "stf-parisa-karimi",
    coverPhotoId: "journal-yazd-qanats-and-the-desert-city",
    destinationIds: ["dst-yazd"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Yazd gets less than 60 millimetres of rain a year and stands at about 1,200 metres on the edge of two deserts. Yet it has gardens, a bazaar and an old town people still live in. The reason is not the rain but the mountains behind it. Shirkuh rises above 4,000 metres, and the snowmelt that sinks into its foothills reaches the city underground, in qanats.",
          fa: "در یزد سالی کمتر از ۶۰ میلی‌متر باران می‌بارد و شهر در ارتفاع حدود ۱۲۰۰ متری، لب دو کویر نشسته است. با این حال باغ دارد، بازار دارد و بافت قدیمی‌ای که هنوز مردم در آن زندگی می‌کنند. راز کار باران نیست، کوهی است که پشت شهر ایستاده: شیرکوه بیش از ۴۰۰۰ متر بلند است و آب برف‌هایش که در دامنه فرو می‌رود، زیر زمین به شهر می‌رسد، از راه قنات‌ها.",
        },
      },
      { type: "heading", text: { en: "How a qanat works", fa: "قنات چطور کار می‌کند" } },
      {
        type: "paragraph",
        text: {
          en: "A qanat is a gently sloping tunnel that draws water from an aquifer at the foot of the mountains and carries it by gravity to the town, with no pump. The diggers, the muqannis, first sink a vertical 'mother well' to find water, then dig back towards the settlement, opening a shaft every 20 to 50 metres to let air in and earth out. Some qanats run for tens of kilometres.",
          fa: "قنات تونلی با شیب ملایم است که آب را از سفرهٔ زیرزمینی پای کوه می‌گیرد و فقط با نیروی ثقل تا شهر می‌برد، بی‌پمپ و با تبخیر ناچیز. مقنی‌ها اول مادرچاه را می‌کنند تا به آب برسند، بعد تونل را به سمت آبادی پیش می‌برند و هر بیست تا پنجاه متر چاهی عمودی، که به آن میله می‌گویند، می‌زنند تا هوا بیاید و خاک بالا برود. بعضی قنات‌ها ده‌ها کیلومتر طول دارند.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-yazd"],
        caption: {
          en: "The old town and the Dolat-Abad garden, with Kharanaq and Meybod out on the plain to the north. The water comes from Shirkuh, to the south-west.",
          fa: "بافت قدیم و باغ دولت‌آباد، و خرانق و میبد در دشت شمال شهر. آب از شیرکوه می‌آید، از جنوب غربی.",
        },
      },
      { type: "heading", text: { en: "Where to see the water", fa: "آب را کجا ببینیم" } },
      {
        type: "list",
        items: [
          {
            en: "Cisterns: low domes in the old lanes, many with a small windcatcher that kept the stored water cool.",
            fa: "آب‌انبارها: گنبدهای کوتاه میان کوچه‌های قدیمی که بعضی‌شان بادگیر کوچکی دارند تا آب ذخیره‌شده خنک بماند.",
          },
          {
            en: "Cellars: many old houses have a sunken room, the sardab, cooled by the air and water of a qanat passing below.",
            fa: "سرداب‌ها:بیشتر خانه‌های قدیمی اتاقی زیرزمینی دارند که هوا و آب قنات از زیر آن می‌گذشت و تابستان خنکش نگه می‌داشت.",
          },
          {
            en: "The Water Museum in the old town, which shows the muqannis' tools and how a qanat is dug.",
            fa: "موزهٔ آب یزد در بافت قدیم، که ابزار مقنی‌ها و شیوهٔ کندن قنات را نشان می‌دهد.",
          },
          {
            en: "The Dolat-Abad garden, where water still runs in the channels beneath its 33-metre windcatcher.",
            fa: "باغ دولت‌آباد با بادگیر ۳۳ متری‌اش، جایی که هنوز آب در جوی‌ها می‌رود.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["dest-yazd-street", "dest-yazd-aerial"],
        caption: {
          en: "What the water made possible: a lane of domed roofs and a wind tower in the old town, and green fields around a mud-brick castle in the province.",
          fa: "آنچه آب ممکن کرده: کوچه‌ای با سقف‌های گنبدی و بادگیر در بافت قدیم، و کشتزارهای سبز دور قلعه‌ای خشتی در استان یزد.",
        },
      },
      { type: "heading", text: { en: "How the water was shared", fa: "آب را چطور قسمت می‌کردند" } },
      {
        type: "paragraph",
        text: {
          en: "Water was shared as carefully as it was found. Each family or garden owned a share of the flow, measured in hours, and in many desert towns a floating bowl with a small hole in it, which sinks at a fixed time, counted them. The community kept the qanats up, often through charitable endowments. The Persian qanats and the historic city of Yazd are both on the UNESCO World Heritage list.",
          fa: "آب را همان‌قدر با دقت تقسیم می‌کردند که پیدا می‌کردند. هر خانواده یا باغ سهمی از جریان داشت که بر حسب ساعت اندازه گرفته می‌شد، و در بسیاری از شهرهای کویری ساعت‌ها را کاسه‌ای سوراخ می‌شمرد که روی آب می‌نشست و در زمانی ثابت غرق می‌شد. مردم خودشان قنات‌ها را نگه می‌داشتند و اغلب با وقف خرجش تأمین می‌شد. قنات‌های ایرانی و شهر تاریخی یزد هر دو در فهرست میراث جهانی یونسکو هستند.",
        },
      },
      {
        type: "quote",
        text: {
          en: "My grandfather could tell you which hours of the water were his family's. Nobody had to write it down.",
          fa: "پدربزرگم می‌دانست کدام ساعت‌های آب مال خانوادهٔ ماست. لازم نبود کسی جایی بنویسد.",
        },
        by: { en: "Bahram Ardeshiri, guide in Yazd", fa: "بهرام اردشیری، راهنمای یزد" },
      },
      {
        type: "tip",
        text: {
          en: "In summer, visit before ten or after four, and ask your host whether you can see the sardab. Several of the old houses that have become guesthouses will show it if you ask.",
          fa: "بیشتر خانه‌های بافت قدیم حالا مهمان‌خانه شده‌اند؛ از میزبانتان بخواهید سرداب را نشانتان بدهد. در تابستان هم پیش از ده صبح یا بعد از چهار عصر برای گشت بیرون بروید.",
        },
      },
    ],
  },
  {
    id: "jrn-maldives-on-a-sensible-budget",
    slug: "maldives-on-a-sensible-budget",
    category: "planning",
    title: {
      en: "The Maldives on a sensible budget",
      fa: "مالدیو با بودجهٔ معقول",
    },
    excerpt: {
      en: "Where the money goes, three ways to spend less, and what you give up when you do.",
      fa: "پول کجا خرج می‌شود، سه راه برای کمتر خرج کردن و چیزهایی که در عوض از دست می‌دهید.",
    },
    ageDays: 174,
    authorId: "stf-aylin-kaya",
    coverPhotoId: "journal-maldives-on-a-sensible-budget",
    destinationIds: ["dst-maldives"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "The Maldives has a reputation for cost, and most of it comes from how the islands are sold. Each resort sits on its own island, so the price carries the room, every meal and the seaplane or boat that gets you there. Take any of those out, or change them, and the total falls faster than most people expect.",
          fa: "مالدیو به گران بودن شهرت دارد و بیشتر این شهرت از شیوهٔ فروش جزیره‌ها می‌آید. هر هتل روی جزیرهٔ خودش است، پس در قیمتش اتاق و همهٔ وعده‌های غذا و هواپیمای دریایی یا قایقی که شما را می‌رساند هم حساب شده است. هر کدام را کم یا عوض کنید، جمع سریع‌تر از چیزی که انتظار دارید پایین می‌آید.",
        },
      },
      { type: "heading", text: { en: "Three ways to spend less", fa: "سه راه برای خرج کمتر" } },
      {
        type: "list",
        items: [
          {
            en: "Stay on a local island. Since 2009 guesthouses have been allowed on inhabited islands such as Maafushi, Thoddoo and Dhigurah. Rooms and meals cost a fraction of resort prices, and public ferries link many of them.",
            fa: "روی یک جزیرهٔ محلی بمانید. از سال ۲۰۰۹ ساخت مهمان‌خانه در جزیره‌های مسکونی مثل ماافوشی، تودو و دیگوراه مجاز شد. اتاق و غذا کسری از قیمت هتل‌های جزیره‌ای است و قایق‌های عمومی بسیاری از آن‌ها را به هم وصل می‌کنند.",
          },
          {
            en: "Go in the wet months. From May to October the south-west monsoon brings showers and some wind, but the sea stays around 28 degrees and rooms can cost far less than from December to April.",
            fa: "در ماه‌های بارانی بروید. از مه تا اکتبر باد موسمی جنوب‌غربی کمی باران و باد می‌آورد، ولی دریا همچنان حدود ۲۸ درجه است و اتاق‌ها می‌تواند خیلی ارزان‌تر از دسامبر تا آوریل باشد.",
          },
          {
            en: "Choose the transfer first. A speedboat or public ferry to a nearby atoll costs a fraction of a seaplane, so pick islands close to the airport.",
            fa: "اول جابه‌جایی را انتخاب کنید. قایق تندرو یا کشتی عمومی تا یک آتول نزدیک کسری از هزینهٔ هواپیمای دریایی است؛ جزیره‌ای نزدیک فرودگاه بردارید.",
          },
        ],
      },
      {
        type: "map",
        destinationIds: ["dst-maldives"],
        caption: {
          en: "Malé and its airport, and the atolls around them. The closer the island, the cheaper the boat.",
          fa: "ماله و فرودگاهش، و آتول‌های دور و برش. هرچه جزیره نزدیک‌تر، قایقش ارزان‌تر.",
        },
      },
      { type: "heading", text: { en: "Life on a local island", fa: "چه چیزی را از دست می‌دهید" } },
      {
        type: "paragraph",
        text: {
          en: "What you give up is real. Local islands are Muslim villages. No alcohol is served, women swim at a designated 'bikini beach' and dress modestly in the village, and Fridays are quiet. In return you get real meals, real neighbours and a house reef, with cheap snorkelling trips to sandbanks and turtles.",
          fa: "در عوض، چیزهایی را از دست می‌دهید که جدی است. جزیره‌های محلی روستاهای مسلمان‌نشین‌اند: مشروب سرو نمی‌شود، برای شنا باید به «ساحل بیکینی» اختصاصی بروید و در روستا پوشیده‌تر بگردید، و جمعه‌ها آرام است. برای بسیاری از مسافرهای ایرانی این کمبود نیست، مزیت است: غذای حلال، همسایهٔ واقعی و صخرهٔ مرجانی کنار ساحل، با گشت‌های ارزان اسنورکلینگ تا سواحل شنی و لاک‌پشت‌ها.",
        },
      },
      { type: "heading", text: { en: "The split trip", fa: "سفر دوپاره" } },
      {
        type: "paragraph",
        text: {
          en: "A common compromise is the split trip: three nights on a local island, then two or three at one resort for the postcard version. Whichever you choose, ask what is added on top. Service charge and tax commonly raise the quoted price by around a quarter, and every guest pays a daily green tax. Ask for the total, not the nightly rate.",
          fa: "سازش رایج سفر دوپاره است: سه شب در یک جزیرهٔ محلی و بعد دو سه شب در یک هتل جزیره‌ای، برای همان تصویر کارت‌پستالی. هر کدام را انتخاب کنید بپرسید چه چیزی روی قیمت اضافه می‌شود. کارمزد خدمات و مالیات معمولاً حدود یک‌چهارم به قیمت اعلام‌شده می‌افزاید و هر مهمان مالیات سبز روزانه هم می‌دهد. قیمت نهایی را بخواهید، نه نرخ هر شب را.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-maldives-food", "stay-resort-1"],
        caption: {
          en: "The two halves of a split trip: a Maldivian meal of rice, roshi and fish curry, and the overwater villas of the postcard version.",
          fa: "دو پارهٔ همان سفر دوپاره: غذای مالدیوی با برنج و نان روشی و کاری ماهی، و ویلاهای روی آب برای همان تصویر کارت‌پستالی.",
        },
      },
      { type: "heading", text: { en: "The visa and the arrival form", fa: "ویزا و فرم ورود" } },
      {
        type: "tip",
        text: {
          en: "A free 30-day visa is issued on arrival to visitors of nearly every nationality, but you need a confirmed booking, a return ticket and proof of funds. Fill in the online arrival form before you fly.",
          fa: "ایرانی‌ها هم معمولاً با رزرو تأییدشدهٔ اقامت، بلیت برگشت و نشان دادن توان مالی، ویزای ۳۰ روزهٔ رایگان را هنگام ورود می‌گیرند. فرم ورود اینترنتی را پیش از پرواز پر کنید؛ پرواز از ایران معمولاً از راه دبی، دوحه یا استانبول است.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["maldives-on-local-islands", "dubai-maldives-escape"],
        title: { en: "One on local islands, one in a lagoon villa", fa: "یکی در جزیره‌های محلی، یکی در ویلای روی آب" },
      },
    ],
  },
  {
    id: "jrn-swiss-alps-with-children",
    slug: "swiss-alps-with-children",
    category: "guides",
    title: {
      en: "The Swiss Alps with children: fewer mountains, better days",
      fa: "آلپ سوئیس با بچه‌ها: کوه کمتر، روز بهتر",
    },
    excerpt: {
      en: "Where to go with a six-year-old and a nine-year-old, how much to plan, and why one big outing a day is plenty.",
      fa: "با بچهٔ شش‌ساله و نه‌ساله کجا برویم، چقدر برنامه بریزیم و چرا روزی یک گردش بزرگ کافی است.",
    },
    ageDays: 198,
    authorId: "stf-james-okafor",
    coverPhotoId: "journal-swiss-alps-with-children",
    destinationIds: ["dst-swiss-alps"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Switzerland is easy with children. Trains run to the minute, playgrounds sit at the top of cable cars, and nearly every village has a lake or a stream to splash in. The mistake is to plan like an adult. A good day in the Alps is one big outing, a long lunch, and a swim or a playground in the afternoon.",
          fa: "سوئیس با بچه‌ها آسان است. قطارها سر ساعت می‌رسند، بالای تله‌کابین‌ها زمین بازی هست و تقریباً هر دهکده‌ای دریاچه یا جویی دارد که بچه‌ها در آن آب‌بازی کنند. اشتباه رایج این است که برنامه را برای بزرگ‌ترها می‌چینیم. یک روز خوب در آلپ یعنی یک گردش بزرگ، ناهاری طولانی و بعدازظهر در آب یا زمین بازی.",
        },
      },
      { type: "heading", text: { en: "Four outings that work", fa: "چهار گردش که جواب می‌دهد" } },
      {
        type: "list",
        items: [
          {
            en: "Trümmelbach Falls, near Lauterbrunnen: ten glacier-fed waterfalls inside the mountain, reached by a tunnel lift. Open from spring to autumn, and good in the rain.",
            fa: "آبشارهای تروملباخ نزدیک لاوتربرونن: ده آبشار یخچالی درون کوه که با آسانسوری در تونل به آن‌ها می‌رسید. از بهار تا پاییز باز است و زیر باران هم خوب است.",
          },
          {
            en: "First, above Grindelwald: a gondola, a walkway along the cliff edge and, in summer, scooters for the way down.",
            fa: "فیرست بالای گریندل‌والد: تله‌کابین، پیاده‌روی کنار پرتگاه و در تابستان اسکوتر برای پایین آمدن.",
          },
          {
            en: "Gornergrat, above Zermatt: a cog railway to 3,089 metres, with the Matterhorn across the valley. Go on a clear morning and stay an hour or two, not the day.",
            fa: "گورنرگرات بالای زرمات: قطار دنده‌ای تا ۳۰۸۹ متر، با ماترهورن روبه‌رو. صبح روزی صاف بروید و یکی دو ساعت بمانید، نه یک روز کامل.",
          },
          {
            en: "A paddle steamer on Lake Thun or Lake Brienz: an hour or two on deck, ice cream at each landing, and a swim from a public beach.",
            fa: "کشتی بخار پارویی روی دریاچهٔ تون یا برینتس: یکی دو ساعت روی عرشه، بستنی در هر اسکله و شنا در ساحلی عمومی.",
          },
        ],
      },
      {
        type: "map",
        destinationIds: ["dst-swiss-alps"],
        caption: {
          en: "Interlaken between its two lakes, Lauterbrunnen in the valley behind it, and Zermatt and Gornergrat a long train ride to the south.",
          fa: "اینترلاکن میان دو دریاچه، لاوتربرونن در درهٔ پشتش، و زرمات و گورنرگرات در جنوب که با قطار راهی طولانی است.",
        },
      },
      { type: "heading", text: { en: "Height and family rail cards", fa: "ارتفاع و کارت خانوادگی قطار" } },
      {
        type: "paragraph",
        text: {
          en: "Mind the height. The Jungfraujoch, at 3,454 metres, is spectacular, but small children can get headaches and tire quickly there. Choose it for a clear day, go up in the morning and keep the visit short. Swiss rail also offers family cards under which children travel free with a parent, which makes hopping between lakes and valleys cheaper than it looks.",
          fa: "ارتفاع را جدی بگیرید. یونگفراویوخ با ۳۴۵۴ متر ارتفاع دیدنی است، ولی بچه‌های کوچک آنجا زود خسته می‌شوند و سردرد می‌گیرند. فقط روز صاف بروید، صبح بالا بروید و ماندن را کوتاه کنید. راه‌آهن سوئیس کارت خانوادگی هم دارد که با آن بچه‌ها همراه یکی از والدین مجانی سفر می‌کنند؛ جابه‌جایی بین دریاچه‌ها و دره‌ها از آنچه فکر می‌کنید ارزان‌تر درمی‌آید.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-swiss-alps-landmark", "dest-swiss-alps-nature", "dest-swiss-alps-street"],
        caption: {
          en: "The observatory on the Jungfraujoch, kept for a clear day, the cliffs and falls of the Lauterbrunnen valley, and Grindelwald below the Wetterhorn, where the gondola to First begins.",
          fa: "رصدخانهٔ روی یونگفراویوخ، که باید برای روز صاف نگهش داشت، صخره‌ها و آبشارهای درهٔ لاوتربرونن، و گریندل‌والد پای کوه وترهورن، جایی که تله‌کابین فیرست از آن شروع می‌شود.",
        },
      },
      { type: "heading", text: { en: "Eating for less", fa: "غذا را چه کنیم" } },
      {
        type: "paragraph",
        text: {
          en: "Eating out is dear, so do as the Swiss do. Buy bread, cheese, fruit and something for the children from a supermarket and picnic in the first meadow you like. Tap water is excellent, and most village fountains are fit to drink from unless a sign says otherwise. Save one proper restaurant meal for the evening you arrive somewhere new.",
          fa: "بیرون غذا خوردن گران است، پس مثل خود سوئیسی‌ها رفتار کنید: نان و پنیر و میوه را از سوپرمارکت بخرید و در اولین چمنزاری که پسندیدید سفرهٔ پیک‌نیک پهن کنید. اگر حلال بودن غذا برایتان مهم است، پنیر و ماهی و سبزی و میوه همه‌جا هست، و در اینترلاکن رستوران‌های ترکی و هندی کم نیست. آب شیر عالی است و بیشتر آب‌نماهای دهکده هم آشامیدنی‌اند، مگر تابلو چیز دیگری بگوید.",
        },
      },
      {
        type: "quote",
        text: {
          en: "I always carry a first-aid kit, a thermos of tea and a good map. With children I add bread, and the bread goes first.",
          fa: "کیف کمک‌های اولیه و فلاسک چای و نقشهٔ خوب همیشه همراهم است. با بچه‌ها نان هم برمی‌دارم، و اول از همه نان تمام می‌شود.",
        },
        by: { en: "Lukas Imboden, mountain guide in the Swiss Alps", fa: "لوکاس ایمبودن، راهنمای کوهستان در آلپ سوئیس" },
      },
      { type: "heading", text: { en: "Which day for the big peak", fa: "قله برای کدام روز" } },
      {
        type: "tip",
        text: {
          en: "Check the mountain webcams and the forecast at breakfast, and keep the big peak for the clearest day. If you have several days, swap them around rather than going up into cloud.",
          fa: "سر صبحانه دوربین‌های زندهٔ کوهستان و پیش‌بینی هوا را ببینید و قلهٔ اصلی را برای صاف‌ترین روز نگه دارید. اگر چند روز وقت دارید، ترتیب روزها را عوض کنید، نه اینکه با ابر بالا بروید. ایرانی‌ها برای سوئیس ویزای شنگن لازم دارند؛ زودتر سراغش بروید.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["swiss-alps-family"],
        title: { en: "With children, at this pace", fa: "با بچه‌ها، با همین حوصله" },
      },
    ],
  },
  {
    id: "jrn-inca-trail-and-altitude-packing",
    slug: "inca-trail-and-altitude-packing",
    category: "planning",
    title: {
      en: "Altitude and the Inca Trail: how to arrive and what to pack",
      fa: "ارتفاع و مسیر اینکا: چطور برسیم و چه ببریم",
    },
    excerpt: {
      en: "Cusco sits at 3,400 metres. A plain plan for the first two days, and a packing list for four on the trail.",
      fa: "کوسکو ۳۴۰۰ متر بالای دریاست. برنامه‌ای ساده برای دو روز اول و فهرست وسایل برای چهار روز راه‌پیمایی.",
    },
    ageDays: 221,
    authorId: "stf-james-okafor",
    coverPhotoId: "journal-inca-trail-and-altitude-packing",
    destinationIds: ["dst-machu-picchu"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Most trouble on the Inca Trail starts before the trail. Cusco is at about 3,400 metres, and people who fly in from sea level often feel headaches, poor sleep and breathlessness on the first night. That is altitude, not weakness, and fitness does not prevent it. What helps is time at height before you start walking, and a slow first day.",
          fa: "بیشتر دردسرهای مسیر اینکا پیش از خود مسیر شروع می‌شود. کوسکو حدود ۳۴۰۰ متر بالای دریاست و کسی که از ارتفاع پایین می‌رسد، شب اول معمولاً سردرد و بدخوابی و تنگی نفس دارد. این ارتفاع است، نه ضعف، و آمادگی بدنی جلویش را نمی‌گیرد. کمک می‌کند که پیش از راه افتادن مدتی در ارتفاع بمانید و روز اول را آرام بگذرانید. کوهنوردان دماوند اصلش را می‌دانند: بالا بروید، پایین بخوابید.",
        },
      },
      { type: "heading", text: { en: "The first two days", fa: "دو روز اول" } },
      {
        type: "list",
        items: [
          {
            en: "Land in Cusco and go straight down to the Sacred Valley, at about 2,800 metres, for the first two nights. It is the single best trick there is.",
            fa: "از فرودگاه کوسکو یک‌راست به درهٔ مقدس بروید که حدود ۲۸۰۰ متر ارتفاع دارد و دو شب اول را همان‌جا بخوابید. این ساده‌ترین و مؤثرترین کار است.",
          },
          {
            en: "Drink plenty of water, eat lightly and skip alcohol for the first day or two.",
            fa: "آب زیاد بخورید، غذای سبک بخورید و یکی دو روز اول الکل را کنار بگذارید.",
          },
          {
            en: "Coca tea is offered everywhere, and many people find it settles the stomach. It is not a cure. Drink it there and do not bring it home: it is illegal to carry across many borders.",
            fa: "چای کوکا همه‌جا تعارف می‌شود و خیلی‌ها می‌گویند معده را آرام می‌کند؛ درمان نیست. همان‌جا بنوشید و برای سوغات نبرید، چون بردنش از خیلی از مرزها ممنوع است.",
          },
          {
            en: "If you are worried, ask your doctor about medication before you leave, and tell your guide if a headache is getting worse instead of better.",
            fa: "اگر نگران هستید، پیش از سفر دربارهٔ دارو با پزشک مشورت کنید، و اگر سردرد کم نشد و بیشتر شد، به راهنما بگویید.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["dest-machu-picchu-landmark", "dest-machu-picchu-nature"],
        caption: {
          en: "Where to sleep the first two nights: the Sacred Valley, with the terraces of Ollantaytambo and the white salt pans of Maras.",
          fa: "جای خواب دو شب اول: درهٔ مقدس، با پلکان‌های اویانتای‌تامبو و نمکزارهای سفید ماراس.",
        },
      },
      { type: "heading", text: { en: "The trail and its permits", fa: "مسیر و مجوز ورود" } },
      {
        type: "paragraph",
        text: {
          en: "The classic Inca Trail takes four days and covers about 43 kilometres, crossing Dead Woman's Pass at 4,215 metres on day two. Entry is limited to 500 people a day, porters and guides included, so permits for the dry season, May to September, sell out many months ahead. The trail closes every February for maintenance. Permits are tied to your passport, so carry it.",
          fa: "مسیر کلاسیک اینکا چهار روز و حدود ۴۳ کیلومتر است و روز دوم از گردنهٔ «زن مرده» با ۴۲۱۵ متر ارتفاع می‌گذرد. روزی بیش از ۵۰۰ نفر، با باربرها و راهنماها، اجازهٔ ورود ندارند و مجوز فصل خشک، از مه تا سپتامبر، ماه‌ها زودتر تمام می‌شود. مسیر هر فوریه برای تعمیر بسته است. مجوز به گذرنامه وصل است، پس آن را همراه ببرید.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-machu-picchu"],
        caption: {
          en: "Cusco at about 3,400 metres, the Sacred Valley at about 2,800, and Machu Picchu at the far end of the trail.",
          fa: "کوسکو در ارتفاع حدود ۳۴۰۰ متر، درهٔ مقدس حدود ۲۸۰۰ متر، و ماچو پیچو در انتهای مسیر.",
        },
      },
      { type: "heading", text: { en: "What goes in the bag", fa: "در کوله چه باشد" } },
      {
        type: "list",
        items: [
          {
            en: "Broken-in waterproof boots and two pairs of wool socks.",
            fa: "کفش کوهنوردی ضدآب که قبلاً در آن راه رفته باشید و دو جفت جوراب پشمی.",
          },
          {
            en: "Layers: a warm mid-layer, a light down jacket and a rain shell. Nights at camp fall to around freezing.",
            fa: "لباس لایه‌لایه: لایهٔ میانی گرم، کاپشن پر سبک و بارانی. شب‌های اردوگاه نزدیک صفر درجه می‌شود.",
          },
          {
            en: "Trekking poles with rubber tips. Metal tips are not allowed on the trail.",
            fa: "عصای کوهنوردی با سر لاستیکی؛ سر فلزی در مسیر ممنوع است.",
          },
          {
            en: "A sleeping bag rated to at least minus five, which you can rent.",
            fa: "کیسه‌خواب مناسب دمای منفی پنج درجه، که اجاره‌اش هم می‌شود.",
          },
          {
            en: "Sun cream, a hat and insect repellent. The sun is fierce at height, and the lower sections have biting flies.",
            fa: "کرم ضدآفتاب، کلاه و حشره‌کش؛ آفتاب ارتفاع تند است و بخش‌های پایین‌تر مگس گزنده دارد.",
          },
          {
            en: "A little cash in soles for snacks, toilets and tips for the crew.",
            fa: "کمی پول خرد به سول پرو برای خوراکی، دست‌شویی و انعام خدمه.",
          },
        ],
      },
      {
        type: "quote",
        text: {
          en: "I know this trail step by step, and I have never heard anyone at Dead Woman's Pass wish their bag were heavier.",
          fa: "این مسیر را قدم‌به‌قدم می‌شناسم و هنوز از کسی بالای گردنهٔ زن مرده نشنیده‌ام که کاش کوله‌اش سنگین‌تر بود.",
        },
        by: { en: "Rosa Quispe, guide in Cusco and on the Inca Trail", fa: "روزا کیسپه، راهنمای کوسکو و مسیر اینکا" },
      },
      { type: "heading", text: { en: "Before you buy flights", fa: "پیش از خرید بلیت" } },
      {
        type: "tip",
        text: {
          en: "Book the permit first, then the flights. If your dates are gone, ask about the shorter route or the other treks to Machu Picchu, which need less notice.",
          fa: "اول مجوز، بعد بلیت هواپیما. اگر تاریخ دلخواهتان پر شده بود، دربارهٔ مسیر کوتاه‌تر یا مسیرهای دیگر ماچو پیچو بپرسید؛ برای آن‌ها لازم نیست این‌قدر زود اقدام کنید.",
        },
      },
    ],
  },
  {
    id: "jrn-a-day-in-petra",
    slug: "a-day-in-petra",
    category: "culture",
    title: {
      en: "A day in Petra, and what the Nabataeans built it for",
      fa: "یک روز در پترا، شهری که نبطی‌ها از دل سنگ ساختند",
    },
    excerpt: {
      en: "A city carved by caravan traders in the desert. How to spend one day there, in which order, and where the light is best.",
      fa: "شهری که بازرگانان کاروان‌دار در دل بیابان کندند. یک روز را چطور بگذرانیم، به چه ترتیب، و نور کجا بهتر است.",
    },
    ageDays: 247,
    authorId: "stf-elif-demir",
    coverPhotoId: "journal-a-day-in-petra",
    destinationIds: ["dst-petra"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "The Nabataeans were caravan traders who grew rich on the incense and spices crossing the desert. By the first century BC they had made Petra their capital and carved its façades from rose-coloured sandstone. It was a city of water first: dams, channels and cisterns kept it alive where little rain falls. One day is enough for the main route; two let you climb without hurrying.",
          fa: "نبطی‌ها کاروان‌دارانی بودند که از حمل بخور و ادویه در بیابان ثروتمند شدند. تا سدهٔ نخست پیش از میلاد پترا را پایتخت کردند و نماهایش را از ماسه‌سنگ صورتی کندند. پترا پیش از هر چیز شهر آب بود: سد و جوی و آب‌انبار در جایی که باران کم می‌بارد شهر را زنده نگه می‌داشتند. یک روز برای مسیر اصلی کافی است؛ با دو روز می‌شود بی‌شتاب بالا رفت.",
        },
      },
      { type: "heading", text: { en: "Morning: the Siq and the Treasury", fa: "صبح: سیق و خزانه" } },
      {
        type: "paragraph",
        text: {
          en: "Be at the gate when it opens, around six in summer. The Siq, a gorge about 1.2 kilometres long, brings you in slowly, past water channels cut into its walls, and then the Treasury appears through a slit in the rock, nearly 40 metres tall. Its façade is best lit by mid-morning sun. Walk on to the theatre and the Royal Tombs before the tour groups arrive.",
          fa: "سر باز شدن در، در تابستان حدود ساعت شش، آنجا باشید. سیق، دره‌ای به طول حدود ۱٫۲ کیلومتر، آهسته شما را به درون می‌برد، کنار جوی‌هایی که در دیواره‌ها کنده‌اند، و بعد خزانه از شکاف صخره پیدا می‌شود، با ارتفاعی نزدیک ۴۰ متر. نمای آن در آفتاب میان صبح از هر وقت دیگر روشن‌تر است. از جلویش رد شوید و پیش از رسیدن تورها تئاتر و آرامگاه‌های سلطنتی را ببینید.",
        },
      },
      {
        type: "quote",
        text: {
          en: "I walk the back trails to the Monastery and take tea with anyone who invites me. On your way up, say yes to one glass. The steps are easier after it.",
          fa: "من از راه‌های پشتی به دیر می‌روم و با هر کسی که دعوتم کند چای می‌خورم. در راه بالا، دست‌کم یک استکان را رد نکنید؛ بعدش پله‌ها آسان‌تر می‌شود.",
        },
        by: { en: "Khaled Nasser, guide in Petra", fa: "خالد ناصر، راهنمای پترا" },
      },
      { type: "heading", text: { en: "Afternoon: the Monastery", fa: "بعدازظهر: دیر" } },
      {
        type: "paragraph",
        text: {
          en: "Eat lunch near the old city centre, then climb to the Monastery, Ad-Deir, up about 800 rock-cut steps. Allow an hour on the way up. It is bigger than the Treasury, around 47 metres wide, and plainer, and the afternoon sun lands full on its face. A short walk beyond it brings you to viewpoints at the cliff edge, where the land falls away towards Wadi Araba.",
          fa: "ناهار را نزدیک مرکز شهر قدیم بخورید و بعد از حدود ۸۰۰ پلهٔ سنگی به سوی دیر بالا بروید؛ یک ساعت برای بالا رفتن وقت بگذارید. از خزانه بزرگ‌تر است، حدود ۴۷ متر پهنا، و ساده‌تر، و آفتاب بعدازظهر درست روی نمایش می‌افتد. چند قدم آن‌سوتر تا لبهٔ پرتگاه راه است، جایی که زمین به سوی وادی عربه پایین می‌رود.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-petra-street", "dest-petra-cover", "dest-petra-landmark"],
        caption: {
          en: "The day in order: sunlight in the Siq, the rose-red façade of the Treasury, and the Monastery at the top of the steps.",
          fa: "روز به ترتیب: آفتاب در سیق، نمای سرخ‌گلی خزانه، و دیر در بالای پله‌ها.",
        },
      },
      { type: "heading", text: { en: "What to carry", fa: "چه همراه ببریم" } },
      {
        type: "list",
        items: [
          {
            en: "At least two litres of water, and more in summer. Shops inside are few and dear.",
            fa: "دست‌کم دو لیتر آب، و در تابستان بیشتر. فروشگاه‌های داخل شهر کم و گران‌اند.",
          },
          {
            en: "A hat, sun cream and shoes with grip. The steps are worn and the sand is loose.",
            fa: "کلاه، ضدآفتاب و کفش با زیره‌ای که لیز نخورد؛ پله‌ها ساییده و شن‌ها لغزنده است.",
          },
          {
            en: "A light layer for the early Siq, which stays cool, and for winter evenings.",
            fa: "لباسی سبک برای سیق خنک صبح و شب‌های زمستان.",
          },
          {
            en: "Small notes in Jordanian dinars for tea and snacks.",
            fa: "اسکناس خرد به دینار اردن برای چای و خوراکی.",
          },
        ],
      },
      {
        type: "tip",
        text: {
          en: "In winter, rain can flood the Siq and close it for a few hours, so ask at the gate. Petra by Night, with candles lit along the Siq, runs on only some evenings of the week, so check the days when you book.",
          fa: "زمستان باران می‌تواند سیق را چند ساعت ببندد؛ دم در بپرسید. شرایط ویزای اردن برای گذرنامهٔ ایرانی را پیش از خرید بلیت بررسی کنید، چون ممکن است زمان ببرد.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["petra-and-wadi-rum"],
        title: { en: "Petra, and the desert after it", fa: "پترا، و بیابانی که بعدش می‌آید" },
      },
    ],
  },
  {
    id: "jrn-the-persian-table-in-shiraz",
    slug: "the-persian-table-in-shiraz",
    category: "food",
    title: {
      en: "The Persian table in Shiraz",
      fa: "سفرهٔ شیراز",
    },
    excerpt: {
      en: "Sour, sweet and herb-green: five dishes that taste of Shiraz, and how a meal there is put together.",
      fa: "ترش و شیرین و سبز: پنج چیز که طعم شیراز را دارند و اینکه سفره در شیراز چطور چیده می‌شود.",
    },
    ageDays: 271,
    authorId: "stf-parisa-karimi",
    coverPhotoId: "journal-the-persian-table-in-shiraz",
    destinationIds: ["dst-shiraz"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "A Persian meal arrives all at once. Bread, a plate of fresh herbs with radishes and walnuts, yoghurt and pickles go in the middle, and then the rice and the stew come out. Shiraz makes the table brighter and sharper, with lime, verjuice and a lot of green. Even the plainest lunch there has something sour and something green on it.",
          fa: "سفرهٔ ایرانی را همه می‌شناسیم: نان و سبزی‌خوردن و ماست و ترشی وسط می‌نشیند و بعد برنج و خورش از راه می‌رسد. شیراز این سفره را روشن‌تر و تازه‌تر می‌کند، با آب‌لیمو و آبغوره و سبزی فراوان. حتی ساده‌ترین ناهار آنجا هم چیزی ترش دارد و چیزی سبز.",
        },
      },
      { type: "heading", text: { en: "Five things to order", fa: "پنج چیز که باید سفارش داد" } },
      {
        type: "list",
        items: [
          {
            en: "Kalam polo Shirazi, rice with cabbage, herbs and tiny meatballs, fragrant with fresh green.",
            fa: "کلم‌پلو شیرازی، برنج با کلم و سبزی و قلقلی‌های ریز گوشت، خوش‌بو از سبزی تازه.",
          },
          {
            en: "Mast-o-musir, thick yoghurt with chopped wild shallot, sharp and garlicky. Scoop it up with bread.",
            fa: "ماست و موسیر، ماست کشیده با موسیر خردشده، تند و سیری‌آور؛ با نان بردارید.",
          },
          {
            en: "Salad-e Shirazi, cucumber, tomato and onion in tiny cubes with lime juice and dried mint, the salad that sits beside every kebab in Iran.",
            fa: "سالاد شیرازی، خیار و گوجه و پیاز ریزریز با آب‌لیمو و نعنا خشک، همان سالادی که کنار هر کباب ایرانی می‌نشیند.",
          },
          {
            en: "Faloodeh, thin starch noodles frozen in sugar and rosewater syrup, served with lime juice or sour cherry syrup. Shiraz is where it is best known.",
            fa: "فالوده شیرازی، رشته‌های نازک نشاسته در شربت شکر و گلاب یخ‌زده، با آب‌لیمو یا شربت آلبالو. شیراز به آن شهرت دارد.",
          },
          {
            en: "Saffron ice cream in the Vakil Bazaar, with rosewater and chunks of cream.",
            fa: "بستنی سنتی با زعفران و گلاب در بازار وکیل، با تکه‌های خامه.",
          },
        ],
      },
      {
        type: "gallery",
        photoIds: ["dest-shiraz-food", "dest-shiraz-street"],
        caption: {
          en: "Salad-e Shirazi, chopped fine, and the long arcaded hall of the Vakil Bazaar, where the saffron ice cream is.",
          fa: "سالاد شیرازی، ریزریز، و تالار طاق‌دار و بلند بازار وکیل، همان‌جا که بستنی زعفرانی را باید خورد.",
        },
      },
      { type: "heading", text: { en: "How a meal goes", fa: "ناهار و شام در شیراز" } },
      {
        type: "paragraph",
        text: {
          en: "Eat slowly. Lunch is the main meal, dinner is often late, and a table is never left empty: someone will refill your tea and push another dish towards you. Look for the small places that cook a dish of the day and are full of locals at noon. Vegetarians can eat well, with herb omelettes, aubergine dishes, lentil rice and yoghurt dips. Alcohol is not served anywhere in Iran.",
          fa: "آهسته بخورید. ناهار وعدهٔ اصلی است، شام اغلب دیر می‌شود و سفره خالی نمی‌ماند؛ کسی چایتان را پر می‌کند و ظرف دیگری جلویتان می‌گذارد. جاهای کوچکی که غذای روز می‌پزند و ظهر پر از اهل شهرند، معمولاً حسابی‌ترین‌اند. گیاه‌خوارها هم گرسنه نمی‌مانند: کوکو سبزی، بادمجان، عدس‌پلو و ماست‌وخیار همه‌جا پیدا می‌شود.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["shiraz-with-the-family", "persian-heartland"],
        title: { en: "Sit down at this table with us", fa: "سر همین سفره، با ما" },
      },
      { type: "heading", text: { en: "What to drink", fa: "همراه غذا چه بنوشیم" } },
      {
        type: "paragraph",
        text: {
          en: "To drink, ask for doogh, the salted yoghurt drink with mint that goes with kebab and rice, or a cold sour cherry sharbat. Tea follows the meal, often with a sugar lump held in the teeth. In spring orange blossom scents the courtyards, and you can taste it in a sharbat made from the flowers; ask a local where it is made well.",
          fa: "برای نوشیدن دوغ بخواهید، همان نوشیدنی ماستی شور و نعنادار که کنار کباب و برنج می‌نشیند، یا شربت خنک آلبالو. آخر غذا چای می‌آید، با قند پهلو. بهار که شود بوی بهارنارنج در حیاط‌ها می‌پیچد و همان عطر را در شربت بهارنارنج هم می‌شود چشید؛ از اهل شهر بپرسید کجا خوب درستش می‌کنند.",
        },
      },
      {
        type: "quote",
        text: {
          en: "We see Persepolis at opening time, so by noon everyone in the van is hungry. I take them where the kalam polo is gone by one o'clock.",
          fa: "تخت جمشید را سر ساعت باز شدن می‌بینیم و ظهر همه توی ماشین گرسنه‌اند. می‌برمشان جایی که کلم‌پلویش تا ساعت یک تمام می‌شود.",
        },
        by: { en: "Kamran Zandi, guide in Shiraz", fa: "کامران زندی، راهنمای شیراز" },
      },
      {
        type: "tip",
        text: {
          en: "Order the faloodeh last and, in the hot months, eat it standing in the street. It is meant to be eaten fast, before it melts.",
          fa: "فالوده را آخر سفارش بدهید و در ماه‌های گرم همان لب خیابان، سرپا بخورید؛ باید پیش از آب شدن خورده شود.",
        },
      },
    ],
  },
  {
    id: "jrn-iceland-winter-or-summer",
    slug: "iceland-winter-or-summer",
    category: "guides",
    title: {
      en: "Iceland in winter or in summer: what each one gives you",
      fa: "ایسلند در زمستان یا تابستان: هر فصل چه به شما می‌دهد",
    },
    excerpt: {
      en: "The same island, two different countries. A plain comparison of light, roads and what only happens in one season.",
      fa: "همان جزیره، دو کشور متفاوت. مقایسه‌ای ساده از نور، جاده‌ها و کارهایی که فقط در یک فصل ممکن است.",
    },
    ageDays: 298,
    authorId: "stf-james-okafor",
    coverPhotoId: "journal-iceland-winter-or-summer",
    destinationIds: ["dst-iceland"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "Iceland in June and Iceland in January are barely the same trip. In midsummer the sun dips only briefly below the horizon and the sky never gets fully dark, so you can drive, hike and take photographs at ten at night. In midwinter you get about four hours of daylight in Reykjavik, and you plan every day around them.",
          fa: "ایسلند در ژوئن و ایسلند در ژانویه تقریباً دو سفر جدا هستند. وسط تابستان خورشید فقط مدت کوتاهی زیر افق می‌رود و آسمان هیچ‌وقت کاملاً تاریک نمی‌شود؛ ساعت ده شب هم می‌شود رانندگی کرد و پیاده‌روی رفت و عکس گرفت. وسط زمستان در ریکیاویک فقط حدود چهار ساعت روشنایی دارید و کل روز را باید دور همان چهار ساعت بچینید.",
        },
      },
      { type: "heading", text: { en: "Summer, June to August", fa: "تابستان، ژوئن تا اوت" } },
      {
        type: "paragraph",
        text: {
          en: "Summer gives you the whole island. The highland roads open in late June or July, once the snow has gone, though they need a four-wheel drive. Puffins nest on the sea cliffs from May to mid-August, and whales are easiest to find from the north. Days sit around ten to fifteen degrees. It is also the busiest and dearest time of year.",
          fa: "تابستان تمام جزیره را به شما می‌دهد. جاده‌های ارتفاعات مرکزی بعد از آب شدن برف، اواخر ژوئن یا ژوئیه باز می‌شوند، البته فقط با خودروی چهارچرخ‌محرک. پافین‌ها، همان پرندهٔ دریایی منقار رنگی، از مه تا میانهٔ اوت روی صخره‌های ساحلی لانه می‌کنند و نهنگ را از شمال راحت‌تر می‌شود دید. هوا روزها ده تا پانزده درجه است. اما شلوغ‌ترین و گران‌ترین وقت سال هم همین است.",
        },
      },
      { type: "heading", text: { en: "Winter, November to March", fa: "زمستان، نوامبر تا مارس" } },
      {
        type: "paragraph",
        text: {
          en: "Winter is for the northern lights, ice caves and snow-covered waterfalls. The aurora can be seen from late September to early April, on clear dark nights, never on demand. The natural ice caves under Vatnajökull open only from about November to March. Reykjavik is milder than people expect, close to freezing, but wind and ice can close roads for a day, so keep your plan loose.",
          fa: "زمستان فصل شفق قطبی و غارهای یخی و آبشارهای پوشیده از برف است. شفق از اواخر سپتامبر تا اوایل آوریل دیده می‌شود، در شب‌های صاف و تاریک و هرگز به سفارش. غارهای یخی طبیعی زیر یخچال واتنایوکتل فقط از حدود نوامبر تا مارس باز هستند. ریکیاویک از آنچه فکر می‌کنید ملایم‌تر است و دمایش نزدیک صفر می‌ماند، اما باد و یخ‌زدگی می‌تواند جاده‌ها را یک روز ببندد، پس برنامه را سفت نگیرید.",
        },
      },
      {
        type: "gallery",
        photoIds: ["dest-iceland-aerial", "activity-glacier-hike-iceland"],
        caption: {
          en: "What only one season gives you: the green highlands in summer, and in winter a walk inside the blue ice of a glacier.",
          fa: "آنچه فقط یک فصل به شما می‌دهد: ارتفاعات سبز در تابستان، و در زمستان راه رفتن درون یخ آبی یخچال طبیعی.",
        },
      },
      { type: "heading", text: { en: "Driving the Ring Road", fa: "رانندگی دور جزیره" } },
      {
        type: "paragraph",
        text: {
          en: "In any season, the Ring Road is about 1,300 kilometres, and driving all of it comfortably takes a week or more. In winter, check the road administration's live map and the weather alerts each morning, fill the tank whenever you pass a station, and expect one day to be rerouted. A fixed plan does not last long in Iceland.",
          fa: "در هر فصل، جادهٔ شمارهٔ یک که دور جزیره می‌گردد حدود هزار و سیصد کیلومتر است و رانندگی راحتش دست‌کم یک هفته می‌خواهد. زمستان‌ها هر صبح نقشهٔ زندهٔ سازمان راه‌ها و هشدارهای هوا را ببینید، هر جا پمپ بنزین رسید باک را پر کنید و بدانید یک روز مسیر عوض می‌شود. برنامهٔ سفت در ایسلند عمر کوتاهی دارد.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-iceland"],
        caption: {
          en: "The main stops on the way round, from Reykjavík along the south coast to Jökulsárlón, with Mývatn up in the north. In winter, the further you get from Reykjavík, the looser the plan should be.",
          fa: "ایستگاه‌های اصلی دور جزیره: از ریکیاویک در امتداد ساحل جنوبی تا یوکولسارلون، و میواتن در شمال. زمستان‌ها هرچه از ریکیاویک دورتر می‌شوید، برنامه را کمتر سفت بگیرید.",
        },
      },
      { type: "heading", text: { en: "The months in between", fa: "میان این دو فصل" } },
      {
        type: "tip",
        text: {
          en: "Cannot decide? Choose late September or late March: about twelve hours of light, a fair chance of aurora, open roads and prices well below midsummer.",
          fa: "دو دل هستید؟ اواخر سپتامبر یا اواخر مارس را انتخاب کنید: حدود دوازده ساعت روشنایی، شانس خوب برای شفق، جاده‌های باز و قیمت‌هایی پایین‌تر از اوج تابستان.",
        },
      },
      {
        type: "tours",
        tourSlugs: ["iceland-ring-road", "iceland-in-winter"],
        title: { en: "One for each season", fa: "برای هر فصل، یک سفر" },
      },
    ],
  },
  {
    id: "jrn-what-a-tour-designer-does",
    slug: "what-a-tour-designer-does",
    category: "stories",
    title: {
      en: "What a tour designer actually does",
      fa: "طراح سفر در عمل چه می‌کند",
    },
    excerpt: {
      en: "A Tuesday spent building a nine-day trip for a family of five, and the work that never shows in the itinerary.",
      fa: "یک سه‌شنبه که صرف ساختن سفری نه‌روزه برای خانواده‌ای پنج‌نفره شد، و کارهایی که در برنامهٔ نهایی دیده نمی‌شود.",
    },
    ageDays: 330,
    authorId: "stf-elif-demir",
    coverPhotoId: "journal-what-a-tour-designer-does",
    destinationIds: ["dst-istanbul", "dst-cappadocia"],
    blocks: [
      {
        type: "paragraph",
        text: {
          en: "On Tuesday morning an email arrived: two parents, two children and a grandmother who finds stairs difficult, nine days in Turkey, a budget, and the line 'we want to see everything'. I read it twice. My job is to turn 'everything' into nine days that a grandmother can enjoy, and most of that is deciding what to leave out.",
          fa: "صبح سه‌شنبه ایمیلی رسید: پدر و مادر، دو بچه و مادربزرگی که پله‌های زیاد برایش سخت است، نه روز در ترکیه، یک بودجه، و این جمله که «می‌خواهیم همه‌چیز را ببینیم». دو بار خواندمش. کار من این است که «همه‌چیز» را به نه روزی تبدیل کنم که مادربزرگ هم از آن لذت ببرد، و بیشترش تصمیم گرفتن است دربارهٔ آنچه کنار می‌ماند.",
        },
      },
      {
        type: "paragraph",
        text: {
          en: "Then the small checks begin. Topkapı Palace is closed on Tuesdays, so on a trip that reaches Istanbul on a Monday the palace moves to Wednesday. The cave hotel I like has steps at every door, so I look for a ground-floor room and phone the owner to confirm instead of trusting the website. The flight to Cappadocia lands at nine, which means the first day can start with a slow lunch, not a dash.",
          fa: "بعد وارسی‌های ریز شروع می‌شود. کاخ توپقاپی سه‌شنبه‌ها تعطیل است، پس اگر سفر دوشنبه به استانبول برسد، کاخ را باید به چهارشنبه ببرم. هتل غاری‌ای که دوست دارم جلوی هر در پله دارد، پس دنبال اتاقی در طبقهٔ همکف می‌گردم و به جای اعتماد به سایت، به صاحبش زنگ می‌زنم. پرواز کاپادوکیه ساعت نه می‌نشیند، یعنی روز اول می‌تواند با ناهاری آرام شروع شود، نه با دوندگی.",
        },
      },
      { type: "heading", text: { en: "The work you don't see", fa: "کاری که دیده نمی‌شود" } },
      {
        type: "list",
        items: [
          {
            en: "Phoning the driver to ask whether the pass is open, rather than reading about it somewhere.",
            fa: "زنگ زدن به راننده و پرسیدن اینکه گردنه باز است یا نه، به جای خواندنش جایی.",
          },
          {
            en: "Moving a day so the children get a swim between two days of old stones.",
            fa: "جابه‌جا کردن یک روز تا بچه‌ها بین دو روز بنای قدیمی شنا کنند.",
          },
          {
            en: "Reading a hotel's reviews for what guests complain about, not what they praise.",
            fa: "خواندن نظر مهمان‌ها دربارهٔ هتل برای دیدن چیزهایی که از آن شکایت دارند، نه چیزهایی که تعریف می‌کنند.",
          },
          {
            en: "Writing a one-page note for the guide: which child gets carsick, who has an allergy, which elder should sit at the front.",
            fa: "نوشتن یادداشتی یک‌صفحه‌ای برای راهنما: کدام بچه ماشین‌زده می‌شود، چه کسی آلرژی دارد، کدام بزرگ‌تر باید جلوی ماشین بنشیند.",
          },
          {
            en: "Leaving one afternoon completely empty.",
            fa: "یک بعدازظهر را کاملاً خالی گذاشتن.",
          },
        ],
      },
      {
        type: "quote",
        text: {
          en: "A no only works when the family understands the reason.",
          fa: "نه گفتن وقتی جواب می‌دهد که خانواده دلیلش را بفهمد.",
        },
      },
      { type: "heading", text: { en: "What I said no to", fa: "به چه چیزهایی نه گفتم" } },
      {
        type: "paragraph",
        text: {
          en: "By evening I had nine days on one page and a list of things I had said no to. No to a day trip from Cappadocia to Pamukkale, which means most of a day in the car each way for a family with a grandmother. No to a third city. I wrote two sentences about each refusal, because a no only works when the family understands the reason.",
          fa: "عصر که شد نه روز روی یک صفحه بود و فهرستی از چیزهایی که نه گفته بودم. نه به سفر یک‌روزه از کاپادوکیه به پاموکاله، که برای خانواده‌ای با مادربزرگ یعنی هر طرف تقریباً یک روز در ماشین. نه به افزودن شهر سوم. دربارهٔ هر نه دو جمله نوشتم، چون نه وقتی جواب می‌دهد که خانواده دلیلش را بفهمد.",
        },
      },
      {
        type: "map",
        destinationIds: ["dst-istanbul", "dst-cappadocia"],
        caption: {
          en: "Nine days, two places. No third city, and no day trip to Pamukkale.",
          fa: "نه روز، دو جا. نه شهر سومی، نه سفر یک‌روزه به پاموکاله.",
        },
      },
      { type: "heading", text: { en: "A photograph from the terrace", fa: "عکسی از ایوان" } },
      {
        type: "paragraph",
        text: {
          en: "After they leave, the real feedback arrives, usually as a photograph. This one showed the grandmother on a terrace in Cappadocia with a glass of tea, and the children asleep on cushions behind her. Nobody mentioned the itinerary. That is what the Tuesday was for.",
          fa: "بعد از حرکتشان بازخورد واقعی می‌رسد، معمولاً به شکل یک عکس. این یکی مادربزرگ را نشان می‌داد روی ایوانی در کاپادوکیه، با استکان چای، و بچه‌ها را که روی پشتی‌ها پشت سرش خوابیده بودند. هیچ‌کس حرفی از برنامهٔ سفر نزده بود. سه‌شنبه برای همین بود.",
        },
      },
    ],
  },
]
