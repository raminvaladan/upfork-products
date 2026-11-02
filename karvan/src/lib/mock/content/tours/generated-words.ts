import type { GenericTourWords } from "@/lib/mock/content/types"

/** Whole sentences that hold for any trip anywhere. The two languages are written apart, not translated from each other. */
export const genericTourWords: GenericTourWords = {
  arrivalBody: {
    en: "We meet you at the airport or station and take you to your first hotel. Rest if you need to, then join us for a short walk and a first meal together, to get your bearings before the days begin.",
    fa: "در فرودگاه یا ایستگاه به استقبالتان می‌آییم و تا هتل همراهتان هستیم. اگر راه خسته‌تان کرده، اول استراحت کنید؛ بعد قدمی کوتاه می‌زنیم و اولین غذا را با هم می‌خوریم تا پیش از شروع برنامه کمی با اطراف آشنا شوید.",
  },
  departureBody: {
    en: "After breakfast there is time for a last walk or a last purchase, and then we take you to the airport or station for your onward journey. If your departure is early, we arrange breakfast to suit.",
    fa: "بعد از صبحانه وقتی هست برای آخرین قدم زدن یا آخرین خرید، و بعد شما را به فرودگاه یا ایستگاه می‌رسانیم. اگر پروازتان زود باشد، ساعت صبحانه را با آن هماهنگ می‌کنیم.",
  },
  freeDayTitle: { en: "A free day", fa: "روز آزاد" },
  freeDayBody: {
    en: "No fixed plan today. Your guide can suggest a market, a museum or a long lunch nearby, book a table for you, or leave you alone to wander. We meet again in the evening if you wish.",
    fa: "امروز برنامهٔ ثابتی نداریم. راهنما می‌تواند بازاری، موزه‌ای یا ناهاری خوب در همین نزدیکی پیشنهاد بدهد، برایتان میز رزرو کند، یا شما را به حال خودتان بگذارد تا هرجا خواستید بگردید. اگر دوست داشتید، غروب دوباره همدیگر را می‌بینیم.",
  },
  travelDayTitle: { en: "Moving on", fa: "راهی مقصد بعدی" },
  travelDayBody: {
    en: "Today is for getting from one place to the next. We start after breakfast, keep the pace easy, and arrive with time to settle in, rest and look around before dinner. Your guide travels with you the whole way.",
    fa: "امروز روز رفتن از جایی به جای بعدی است. بعد از صبحانه راه می‌افتیم، با آرامش پیش می‌رویم و جوری می‌رسیم که پیش از شام وقت داشته باشید جا بیفتید، استراحت کنید و اطراف را ببینید. راهنما تمام راه با شماست.",
  },
  inclusions: {
    base: [
      {
        en: "Accommodation in the hotels on the itinerary, in twin rooms with private bathrooms",
        fa: "اقامت در هتل‌های برنامه، در اتاق دوتخته با حمام و دستشویی اختصاصی",
      },
      { en: "The meals marked in each day's plan", fa: "وعده‌های غذایی که در برنامهٔ هر روز آمده است" },
      {
        en: "Ground transport between places, in a vehicle sized to the group",
        fa: "جابه‌جایی زمینی میان مقصدها با خودرویی متناسب با تعداد گروه",
      },
      { en: "Entry to every site named in the itinerary", fa: "ورودی همهٔ جاهایی که در برنامه نام برده شده" },
    ],
    flights: {
      en: "Economy flights between the destinations on the itinerary",
      fa: "پرواز اکونومی میان مقصدهای برنامه",
    },
    guide: {
      en: "A local guide who speaks the languages listed for this tour and stays with you from start to finish",
      fa: "راهنمای محلی که به زبان‌های اعلام‌شدهٔ این سفر صحبت می‌کند و از اول تا آخر با شماست",
    },
  },
  exclusions: [
    {
      en: "Flights to the start of the tour and home from the end of it",
      fa: "بلیت پرواز تا نقطهٔ شروع سفر و بازگشت از پایان آن",
    },
    {
      en: "Travel insurance, which we recommend and can add for you",
      fa: "بیمهٔ مسافرتی؛ توصیه‌اش می‌کنیم و می‌توانیم برایتان اضافه کنیم",
    },
    {
      en: "Meals not marked in the plan, and drinks with meals",
      fa: "غذا و نوشیدنی‌هایی که در برنامه نیامده، و نوشیدنی همراه غذا",
    },
    { en: "Tips, laundry and personal shopping", fa: "انعام، خشکشویی و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "Can I join on my own?", fa: "تنها هم می‌توانم همراه شوم؟" },
      a: {
        en: "Yes. Many of our guests travel alone. You can share a room with another guest of the same sex when one is available, or pay the single supplement for a room of your own.",
        fa: "بله، بسیاری از مسافرهای ما تنها می‌آیند. اگر همسفر هم‌جنس پیدا شود می‌توانید اتاق را با او شریک شوید، یا با پرداخت هزینهٔ اتاق یک‌نفره اتاقی فقط برای خودتان داشته باشید.",
      },
    },
    {
      q: { en: "What happens if weather or a closure changes the plan?", fa: "اگر هوا یا تعطیلی برنامه را عوض کند چه می‌شود؟" },
      a: {
        en: "Your guide will swap days around or find an alternative of the same quality. If something important cannot run, we tell you at once and agree with you what to do instead.",
        fa: "اگر آب‌وهوا یا تعطیلی برنامه را عوض کند، راهنما جای روزها را عوض می‌کند یا جایگزینی هم‌ارزش پیدا می‌کند. اگر بخش مهمی از سفر برگزار نشود، فوراً به شما خبر می‌دهیم و با هم تصمیم می‌گیریم چه کنیم.",
      },
    },
    {
      q: { en: "How fit do I need to be?", fa: "چقدر باید آمادگی جسمی داشته باشم؟" },
      a: {
        en: "Each tour shows an activity level from 1 to 5. Level 1 is easy walking, level 3 is several hours on your feet in a day, and level 5 is a long, steep trek for people who already hike. If you are unsure, ask us.",
        fa: "هر سفر در صفحهٔ خودش یک سطح فعالیت از ۱ تا ۵ دارد. سطح ۱ یعنی پیاده‌روی آسان، سطح ۳ یعنی چند ساعت راه رفتن در روز، و سطح ۵ یعنی پیاده‌روی‌های بلند و سربالایی برای کسانی که از قبل کوهنوردی می‌کنند. اگر مطمئن نیستید از ما بپرسید.",
      },
    },
    {
      q: { en: "Can you cater for halal, vegetarian or allergy needs?", fa: "غذای حلال یا گیاهی هم سفارش داده می‌شود؟" },
      a: {
        en: "Yes. Tell us when you book, and we pass your needs to every restaurant and hotel on the route. In some places the choice will be narrower than at home, and your guide will tell you where to eat.",
        fa: "بله. هنگام رزرو از حلال، گیاه‌خواری، وگان یا حساسیت غذایی بگویید تا به همهٔ رستوران‌ها و هتل‌های مسیر اطلاع بدهیم. در بعضی جاها گزینه‌ها از خانه محدودتر است و راهنما می‌گوید کجا چه بخورید.",
      },
    },
  ],
  health: {
    asia: {
      en: "Check with your doctor, six weeks before you go, about routine and travel vaccinations. In much of South and Southeast Asia we advise bottled water, sun protection and insect repellent; in Japan the tap water is safe.",
      fa: "شش هفته پیش از سفر با پزشکتان دربارهٔ واکسن‌های معمول و مسافرتی صحبت کنید. در بخش بزرگی از جنوب و جنوب شرق آسیا آب بطری، کرم ضدآفتاب و ضدحشره توصیه می‌کنیم؛ در ژاپن آب لوله‌کشی سالم است.",
    },
    europe: {
      en: "No special vaccinations are usually needed, but check with your doctor that your routine ones are up to date. Tap water is safe almost everywhere. Pack any regular medicines in your hand luggage, with the prescription.",
      fa: "معمولاً واکسن خاصی لازم نیست، اما از پزشکتان بپرسید واکسن‌های معمولی‌تان به‌روز باشد. آب لوله‌کشی تقریباً همه‌جا سالم است. داروهای همیشگی را همراه نسخه در کیف دستی بگذارید.",
    },
    mena: {
      en: "Check with your doctor about vaccinations before you go. Tap water varies from place to place: ask your guide, and use bottled water if in doubt. Drink plenty through the day in the heat, and bring any regular medicines with you.",
      fa: "پیش از سفر با پزشکتان دربارهٔ واکسن مشورت کنید. کیفیت آب لوله‌کشی از جایی به جای دیگر فرق می‌کند؛ از راهنما بپرسید و اگر شک داشتید آب بطری بخورید. در گرما بیشتر آب بنوشید و داروهای همیشگی‌تان را همراه ببرید.",
    },
    africa: {
      en: "Speak to your doctor six to eight weeks before you leave about vaccinations and malaria tablets, which are advised in many safari and coastal areas. Use bottled water, sleep under a net where one is provided, and carry insect repellent.",
      fa: "شش تا هشت هفته پیش از سفر با پزشکتان دربارهٔ واکسن و قرص مالاریا حرف بزنید؛ در بسیاری از مناطق سافاری و ساحلی توصیه می‌شود. آب بطری بخورید، هرجا پشه‌بند هست زیرش بخوابید و ضدحشره همراه داشته باشید.",
    },
    americas: {
      en: "Check with your doctor about vaccinations before you go. At altitude, such as Cusco at 3,400 metres, give yourself a day or two to adjust, drink plenty of water and ask your doctor about altitude medicine. Tap water is safe in North America; elsewhere, use bottled water.",
      fa: "پیش از سفر با پزشکتان دربارهٔ واکسن مشورت کنید. در ارتفاع، مثلاً کوسکو با ۳۴۰۰ متر، یکی دو روز به بدنتان فرصت بدهید، آب زیاد بخورید و دربارهٔ داروی ارتفاع از پزشک بپرسید. آب لوله‌کشی در آمریکای شمالی سالم است؛ در جاهای دیگر آب بطری بخورید.",
    },
    oceania: {
      en: "No special vaccinations are usually needed; check with your doctor that your routine ones are up to date. Tap water is safe. The sun is strong here, so wear a hat and a high-factor sunscreen even on cloudy days.",
      fa: "معمولاً واکسن خاصی لازم نیست؛ از پزشکتان بپرسید واکسن‌های معمولی‌تان به‌روز باشد. آب لوله‌کشی سالم است. آفتاب این منطقه تند است؛ حتی در هوای ابری کلاه و کرم ضدآفتاب با ضریب بالا بزنید.",
    },
  },
  packing: {
    default: [
      { en: "Comfortable walking shoes that are already broken in", fa: "کفش راحتی که قبلاً پایتان جا افتاده باشد" },
      {
        en: "Light layers you can add or take off through the day",
        fa: "لباس‌های سبک که بشود روی هم پوشید و در طول روز کم و زیادشان کرد",
      },
      {
        en: "A small daypack, a refillable water bottle and a power adaptor",
        fa: "کوله‌پشتی کوچک روزانه، بطری آب قابل‌پرکردن و مبدل پریز",
      },
      {
        en: "Cash in small notes for tips and small purchases, and a card that works abroad",
        fa: "پول نقد خرد برای انعام و خریدهای کوچک؛ اگر کارتتان ایرانی است، بدانید در خارج از کشور کار نمی‌کند و ارز کافی با خودتان ببرید",
      },
    ],
    adventure: [
      {
        en: "Boots or trail shoes with a good grip, broken in before you leave",
        fa: "چکمه یا کفش کوهنوردی با زیرهٔ خوب که پیش از سفر راهش انداخته باشید",
      },
      { en: "A waterproof jacket and quick-drying trousers", fa: "بادگیر ضدآب و شلوار زودخشک" },
      {
        en: "Walking poles if you use them, and a headtorch",
        fa: "چوب‌دستی کوهنوردی اگر استفاده می‌کنید، و یک چراغ پیشانی",
      },
      {
        en: "A basic first-aid kit with plasters and blister dressings",
        fa: "جعبهٔ کمک‌های اولیه با چسب زخم و پانسمان تاول",
      },
    ],
    beach: [
      {
        en: "Swimwear, a quick-dry towel and a light cover-up for the walk back",
        fa: "لباس شنا، حولهٔ زودخشک و یک روپوش سبک برای برگشتن از ساحل",
      },
      { en: "High-factor sunscreen, a hat and sunglasses", fa: "کرم ضدآفتاب با ضریب بالا، کلاه و عینک آفتابی" },
      { en: "Sandals or water shoes for rocky shores and hot sand", fa: "صندل یا کفش آبی برای ساحل‌های سنگی و شن داغ" },
      {
        en: "A dry bag for your phone and papers on boat days",
        fa: "کیسهٔ ضدآب برای گوشی و مدارک در روزهای قایق",
      },
    ],
    cold: [
      {
        en: "A warm, windproof jacket that fits over a fleece",
        fa: "کاپشن گرم و بادگیر که زیرش بشود پلار پوشید",
      },
      {
        en: "Thermal base layers, wool socks and a warm hat",
        fa: "زیرپوش گرمایی، جوراب پشمی و کلاه گرم",
      },
      {
        en: "Gloves, a scarf and waterproof shoes with grip for ice",
        fa: "دستکش، شال‌گردن و کفش ضدآب با زیرهٔ ضدلغزش برای یخ",
      },
      {
        en: "Lip balm and moisturiser, because cold air dries the skin",
        fa: "بالم لب و کرم مرطوب‌کننده، چون هوای سرد پوست را خشک می‌کند",
      },
    ],
  },
  customs: [
    {
      en: "Greet people first and learn a few words of the local language. It is always noticed and appreciated.",
      fa: "اول سلام کنید و چند کلمه از زبان محلی یاد بگیرید؛ همیشه به چشم می‌آید و مردم خوششان می‌آید.",
    },
    {
      en: "Dress for the place: cover shoulders and knees at religious sites, and take off your shoes where others do.",
      fa: "برای هر جا لباس مناسب بپوشید: در جاهای مذهبی شانه‌ها و زانوها را بپوشانید و هرجا دیگران کفش درمی‌آورند، شما هم درآورید.",
    },
    {
      en: "Ask before you photograph people, and ask your guide about tipping, because customs differ from one country to the next.",
      fa: "پیش از عکس گرفتن از آدم‌ها اجازه بگیرید، و دربارهٔ انعام از راهنما بپرسید؛ رسم هر کشور فرق می‌کند.",
    },
  ],
  connectivity: {
    en: "Most hotels have wifi, but it can be slow in remote areas. A local SIM or eSIM bought on arrival is usually the cheapest way to get data, and your guide can help you set it up.",
    fa: "بیشتر هتل‌ها وای‌فای دارند، اما در جاهای دورافتاده ممکن است کند باشد. سیم‌کارت محلی یا ای‌سیم که بعد از رسیدن بخرید معمولاً ارزان‌ترین راه برای اینترنت است و راهنما در راه‌اندازی‌اش کمکتان می‌کند. سیم‌کارت ایرانی در خارج از کشور گران تمام می‌شود و همه‌جا کار نمی‌کند.",
  },
}
