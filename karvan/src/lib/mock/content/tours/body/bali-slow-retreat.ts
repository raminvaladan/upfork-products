import type { TourBody } from "@/lib/schemas/catalog"

export const baliSlowRetreatBody: TourBody = {
  highlights: [
    {
      text: { en: "Morning yoga over the rice fields north of Ubud", fa: "یوگای صبح رو به شالیزارهای شمال اوبود" },
      photoId: "dest-bali-cover",
    },
    {
      text: { en: "The spring-fed pools of Tirta Empul, where Balinese come to bathe", fa: "حوض‌های چشمه‌ای تیرتا امپول که بالیایی‌ها برای شست‌وشوی آیینی به آن می‌آیند" },
      photoId: "dest-bali-landmark",
    },
    {
      text: { en: "A walk through the Sidemen terraces with a local farmer", fa: "پیاده‌روی میان شالیزارهای پلکانی سیدمن همراه با یک کشاورز محلی" },
      photoId: "dest-bali-nature",
    },
    {
      text: { en: "A swim in the old water palace of Tirta Gangga", fa: "شنا در کاخ آبی قدیمی تیرتا گانگا" },
      photoId: "dest-bali-aerial",
    },
  ],
  designerNote: {
    en: "I built this for people who come home from holidays more tired than they left. There are two beds in seven days and no early flights. You don't have to be a yogi, and I've left out the beach clubs and the queue for the photo at the temple gate on purpose. If you do just one thing, get up for the walk in Sidemen: at seven, with the mist still on the rice, Mount Agung sometimes shows itself.",
    fa: "این سفر را برای کسانی چیده‌ام که از تعطیلات خسته‌تر از روز رفتن برمی‌گردند. در هفت روز فقط یک بار جا عوض می‌کنید و پرواز صبح زودی هم نیست. لازم نیست اهل یوگا باشید. کافه‌های ساحلی و صف عکس جلوی دروازهٔ معبد را هم عمداً حذف کرده‌ام. اگر قرار است فقط یک کار بکنید، برای پیاده‌روی سیدمن بیدار شوید: ساعت هفت که مه هنوز روی شالیزار است، کوه آگونگ گاهی خودش را نشان می‌دهد.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive and slow down", fa: "رسیدن و آرام گرفتن" },
      body: {
        en: "We meet you at Denpasar airport and drive about an hour and a half north, into the hills beyond Ubud. Your villa looks over the rice fields. There's nothing to do today but swim, eat a light dinner and get to bed early.",
        fa: "در فرودگاه دن‌پاسار منتظرتان هستیم و حدود یک ساعت و نیم به سمت شمال، به تپه‌های بالای اوبود می‌رویم. ویلایتان رو به شالیزار است. امروز کاری جز شنا، یک شام سبک و زود خوابیدن ندارید.",
      },
      stops: [
        { name: { en: "Denpasar Airport", fa: "فرودگاه دن‌پاسار" }, coords: { lat: -8.7482, lng: 115.1675 } },
        { name: { en: "Ubud", fa: "اوبود" }, coords: { lat: -8.5069, lng: 115.2625 } },
      ],
      meals: ["dinner"],
      stayId: "sty-bali-ubud-retreat",
      photoId: "dest-bali-cover",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "The Campuhan Ridge and the palace at night", fa: "یال چامپوهان و کاخ اوبود در شب" },
      body: {
        en: "Yoga at seven, open to every level, and breakfast after. Then the Campuhan Ridge, a paved path of about two kilometres between two river valleys, while it's still cool. Lunch in Ubud, and a look round the palace and the market. The afternoon is for the pool. In the evening, Balinese dance and a gamelan orchestra in the courtyard of Ubud Palace.",
        fa: "ساعت هفت یوگا، برای هر سطحی، و بعد صبحانه. تا هوا خنک است یال چامپوهان را می‌رویم، راهی سنگ‌فرش به طول حدود دو کیلومتر میان دو درهٔ رودخانه. ناهار در اوبود می‌خوریم و سری به کاخ و بازار می‌زنیم. بعدازظهر مال استخر است. شب، رقص بالیایی و ارکستر گاملان در حیاط کاخ اوبود.",
      },
      stops: [
        { name: { en: "Campuhan Ridge Walk", fa: "یال چامپوهان" }, coords: { lat: -8.503, lng: 115.254 } },
        { name: { en: "Ubud Palace", fa: "کاخ اوبود" }, coords: { lat: -8.5069, lng: 115.2625 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-bali-ubud-retreat",
      photoId: "dest-bali-street",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Tirta Empul and Gunung Kawi", fa: "تیرتا امپول و گونونگ کاوی" },
      body: {
        en: "We reach Tirta Empul at opening, before the coaches. The spring has fed these stone pools since the temple was founded around 962, and Balinese come to bathe under each spout in turn. You may join them, in a sarong, with our guide to show you how. Then Gunung Kawi, where 11th-century shrines are carved into the cliff at the bottom of some 300 steps; anyone who'd rather skip the climb can wait at the top with a coffee. Lunch overlooks the terraces at Tegallalang.",
        fa: "وقت باز شدن به تیرتا امپول می‌رسیم، پیش از اتوبوس‌ها. چشمه‌ای که این حوض‌های سنگی را پر می‌کند، از زمان ساخت معبد در حدود سال ۹۶۲ میلادی می‌جوشد و بالیایی‌ها برای شست‌وشوی آیینی زیر تک‌تک فواره‌ها می‌روند. اگر بخواهید، شما هم می‌توانید با سارونگ و همراه راهنما وارد آب شوید. بعد به گونونگ کاوی می‌رویم، زیارتگاه‌هایی از قرن یازدهم میلادی که در دل صخره تراشیده شده و حدود ۳۰۰ پله پایین‌تر از جاده است؛ هر که نخواهد پایین برود، بالا با یک قهوه منتظر می‌ماند. ناهار را رو به شالیزارهای پلکانی تگالالانگ می‌خوریم.",
      },
      stops: [
        { name: { en: "Tirta Empul", fa: "تیرتا امپول" }, coords: { lat: -8.4156, lng: 115.3153 } },
        { name: { en: "Gunung Kawi", fa: "گونونگ کاوی" }, coords: { lat: -8.4239, lng: 115.3125 } },
        { name: { en: "Tegallalang Rice Terraces", fa: "شالیزارهای تگالالانگ" }, coords: { lat: -8.4312, lng: 115.2793 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-bali-ubud-retreat",
      photoId: "dest-bali-landmark",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "East to the Sidemen valley", fa: "به سمت شرق و درهٔ سیدمن" },
      body: {
        en: "One more yoga session, then we head east. We stop in Klungkung for the painted ceiling of Kerta Gosa, the old court of justice, where the punishments of the next world are set out in rows above the benches. After lunch we reach Sidemen, a green valley of terraced rice with Mount Agung at its head. Tea on the terrace, and dinner with the family who run the house.",
        fa: "یک بار دیگر یوگا و بعد راه شرق را می‌گیریم. در کلونگ‌کونگ می‌ایستیم تا سقف نقاشی‌شدهٔ کرتا گوسا را ببینیم، دادگاه قدیمی که عذاب‌های آن دنیا ردیف‌به‌ردیف بالای سر متهم کشیده شده است. بعد از ناهار به سیدمن می‌رسیم، درهٔ سبز شالیزارهای پلکانی با کوه آگونگ در بالای آن. چای روی ایوان و شام کنار خانواده‌ای که این خانه را می‌گردانند.",
      },
      stops: [
        { name: { en: "Kerta Gosa, Klungkung", fa: "کرتا گوسا، کلونگ‌کونگ" }, coords: { lat: -8.5351, lng: 115.404 } },
        { name: { en: "Sidemen", fa: "سیدمن" }, coords: { lat: -8.484, lng: 115.44 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-bali-sidemen",
      photoId: "dest-bali-nature",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "Walking the terraces", fa: "پیاده‌روی در شالیزارها" },
      body: {
        en: "Yoga first, then we walk out at about eight along the irrigation channels with a farmer from the valley, who explains subak, the old Balinese way of sharing water between fields. In the afternoon, a family workshop where women weave songket, cloth with gold thread, on wooden looms. The rest of the day is yours, and many people book their massage now.",
        fa: "اول یوگا و بعد حدود ساعت هشت با کشاورزی از همین دره از کنار جوی‌ها راه می‌افتیم. از سوباک می‌گوید، روش قدیمی بالی برای تقسیم آب میان زمین‌ها. بعدازظهر به کارگاهی خانوادگی سر می‌زنیم که زن‌ها با دستگاه چوبی پارچهٔ سونگکت می‌بافند، با نخ طلایی. بقیهٔ روز مال خودتان است و خیلی‌ها ماساژشان را همین موقع می‌گیرند.",
      },
      stops: [{ name: { en: "Sidemen rice terraces", fa: "شالیزارهای سیدمن" }, coords: { lat: -8.479, lng: 115.436 } }],
      meals: ["breakfast", "lunch"],
      stayId: "sty-bali-sidemen",
      photoId: "dest-bali-aerial",
      optionalExtraIds: ["ext-spa-bali"],
    },
    {
      day: 6,
      title: { en: "The water palace at Tirta Gangga", fa: "کاخ آبی تیرتا گانگا" },
      body: {
        en: "After yoga, a drive of about an hour to Tirta Gangga, the water palace a king of Karangasem built in 1946, with its fountains, carp and stepping stones. Bring a swimsuit for the spring-fed pool. We're back in the valley by mid-afternoon, with time for a last slow walk before the farewell dinner.",
        fa: "بعد از یوگا حدود یک ساعت راه تا تیرتا گانگا است، کاخ آبی که یکی از پادشاهان کارانگ‌آسم در ۱۹۴۶ میلادی ساخت، با فواره‌ها و ماهی‌های کپور و سنگ‌چین‌هایی که می‌شود از آن‌ها روی آب گذشت. لباس شنا بیاورید، برای حوض چشمه‌ای‌اش. نیمهٔ بعدازظهر به دره برگشته‌ایم و فرصت هست برای یک قدم‌زنی آرام دیگر پیش از شام خداحافظی.",
      },
      stops: [{ name: { en: "Tirta Gangga", fa: "تیرتا گانگا" }, coords: { lat: -8.4118, lng: 115.587 } }],
      meals: ["breakfast", "dinner"],
      stayId: "sty-bali-sidemen",
      photoId: "dest-bali-food",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Back to the airport", fa: "برگشت به فرودگاه" },
      body: {
        en: "A last breakfast, with Mount Agung if the cloud allows it. Then about two hours by road to Denpasar airport.",
        fa: "آخرین صبحانه، با کوه آگونگ اگر ابر اجازه بدهد. بعد حدود دو ساعت راه تا فرودگاه دن‌پاسار.",
      },
      stops: [{ name: { en: "Denpasar Airport", fa: "فرودگاه دن‌پاسار" }, coords: { lat: -8.7482, lng: 115.1675 } }],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-bali-street",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Six nights: three at a retreat near Ubud and three at a family homestay in the Sidemen valley", fa: "شش شب: سه شب در ریتریتی نزدیک اوبود و سه شب در مهمان‌خانه‌ای خانوادگی در درهٔ سیدمن" },
    { en: "Yoga with a local teacher on Days 2, 4, 5 and 6", fa: "یوگا با مربی محلی در روزهای دوم، چهارم، پنجم و ششم" },
    { en: "A licensed guide for the whole trip, in English or Persian, and private transport", fa: "راهنمای رسمی در تمام سفر، با توضیح به فارسی و انگلیسی، و خودروی اختصاصی" },
    { en: "Six breakfasts, four lunches and three dinners", fa: "شش صبحانه، چهار ناهار و سه شام" },
    { en: "Entry to every temple on the itinerary, with sarongs on loan", fa: "ورودی همهٔ معبدهایی که در برنامه آمده، با سارونگ امانی" },
    { en: "Airport meeting and drop-off in Denpasar", fa: "استقبال و بدرقه در فرودگاه دن‌پاسار" },
  ],
  exclusions: [
    { en: "International flights", fa: "بلیت پرواز بین‌المللی" },
    { en: "Visa fees, and Bali's tourist levy of about $10 a person", fa: "هزینهٔ ویزا و عوارض گردشگری بالی، حدود ۱۰ دلار برای هر نفر" },
    { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    { en: "Massages and spa treatments, drinks and tips", fa: "ماساژ و خدمات اسپا، نوشیدنی و انعام" },
  ],
  questions: [
    {
      q: { en: "Do I have to do the yoga?", fa: "حتماً باید یوگا کنم؟" },
      a: {
        en: "No. The classes suit complete beginners, and plenty of people come for the pace and sit them out. The rest of the trip works just as well without them.",
        fa: "نه. کلاس‌ها برای تازه‌کارها هم مناسب است و خیلی‌ها فقط برای آرامش سفر می‌آیند و نمی‌روند سر کلاس. بقیهٔ برنامه بدون یوگا هم همان‌قدر خوب است.",
      },
    },
    {
      q: { en: "Do I need a visa for Indonesia?", fa: "با گذرنامهٔ ایرانی ویزا لازم است؟" },
      a: {
        en: "Many nationalities can get a visa on arrival or online. Others need a visit visa before they travel, with a local sponsor, and we can act as yours. Tell us your passport and we'll check before you pay.",
        fa: "بله. برای گذرنامهٔ ایرانی ویزای فرودگاهی نیست و باید پیش از سفر ویزای دیداری بگیرید که ضامن محلی می‌خواهد. ضمانت و پرونده با ماست و چند هفته طول می‌کشد، پس از یک ماه و نیم پیش شروع کنید. پرواز مستقیم از ایران نیست؛ از دبی، دوحه یا استانبول به دن‌پاسار می‌روید.",
      },
    },
    {
      q: { en: "Is it easy to eat halal in Bali?", fa: "در بالی غذای حلال پیدا می‌شود؟" },
      a: {
        en: "It takes some planning. Bali is mainly Hindu, and roast pork is the island's best-known dish. Tell us when you book and both stays will cook without pork, using halal chicken or fish, and there's plenty of vegetable cooking. Ubud also has a few Muslim-run warungs, which we can point out.",
        fa: "کمی برنامه‌ریزی می‌خواهد. بالی بیشتر هندو است و بابی‌گولینگ، گوشت خوک کبابی، معروف‌ترین غذای جزیره است. موقع رزرو بگویید تا هر دو اقامتگاه بدون خوک و با مرغ حلال یا ماهی برایتان بپزند؛ غذای سبزیجاتی هم زیاد است. در اوبود چند غذاخوری مسلمان (وارونگ مسلمان) هم هست که نشانتان می‌دهیم.",
      },
    },
    {
      q: { en: "Is April to October really dry?", fa: "فروردین تا مهر هوا واقعاً خشک است؟" },
      a: {
        en: "Mostly. This is the dry season, with warm days and cooler evenings in the hills, and any rain is usually a short afternoon shower. Sidemen is greener and a little cooler than the coast.",
        fa: "بیشتر وقت‌ها بله. این ماه‌ها فصل خشک بالی است، روزها گرم و غروب‌ها در تپه‌ها خنک‌تر، و باران اگر بیاید معمولاً رگباری کوتاه در بعدازظهر است. سیدمن از ساحل سرسبزتر و کمی خنک‌تر است.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required, but ask your doctor about hepatitis A and typhoid. Drink bottled or filtered water. Use repellent at dusk because of dengue. Don't touch the monkeys around Ubud: rabies is present in Bali, and any bite needs a clinic straight away.",
      fa: "واکسن اجباری نیست، ولی دربارهٔ هپاتیت آ و حصبه از پزشکتان بپرسید. آب بطری یا تصفیه‌شده بخورید. به خاطر تب دنگی غروب‌ها پماد ضدپشه بزنید. به میمون‌های اوبود دست نزنید: در بالی هاری هست و هر گازی باید فوری به درمانگاه برسد.",
    },
    packing: [
      { en: "Light, loose clothes and a thin long-sleeved layer for evenings in the hills", fa: "لباس نازک و گشاد و یک لباس آستین‌بلند برای غروب‌های تپه‌ها" },
      { en: "Sandals for temples and closed shoes for the rice walk", fa: "صندل برای معبدها و کفش بسته برای پیاده‌روی در شالیزار" },
      { en: "Two swimsuits: one will always be damp", fa: "دو لباس شنا، چون یکی همیشه خیس است" },
      { en: "Euros or dollars in cash to change into rupiah, in new notes", fa: "یورو یا دلار نقد و نو برای تبدیل به روپیه؛ کارت‌های ایرانی کار نمی‌کنند" },
    ],
    customs: [
      { en: "In temples, wear a sarong and sash, which we lend you. Women on their period are asked not to enter.", fa: "در معبد سارونگ و شال کمر می‌بندیم که ما می‌دهیم. از خانم‌ها می‌خواهند در روزهای پریود وارد معبد نشوند." },
      { en: "Step around the small offerings on the pavement, and don't point your feet at a shrine.", fa: "نذری‌های کوچک روی پیاده‌رو را دور بزنید و پایتان را رو به زیارتگاه دراز نکنید." },
      { en: "Give and receive with your right hand.", fa: "با دست راست بدهید و بگیرید." },
    ],
    connectivity: {
      en: "Both stays have wi-fi, though it's slower in Sidemen, where the mobile signal also comes and goes. Buy a local SIM at Denpasar Airport. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "هر دو اقامتگاه وای‌فای دارند، ولی در سیدمن کندتر است و آنتن هم می‌رود و می‌آید. در فرودگاه دن‌پاسار سیم‌کارت بگیرید و اینجا فیلتری در کار نیست. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Bali Wellness Retreat: Ubud and Sidemen in 7 Days",
      fa: "تور آرامش بالی: اوبود و سیدمن در هفت روز",
    },
    description: {
      en: "An easy small-group retreat in the hills of Bali, with yoga, Tirta Empul, rice-field walks in Sidemen and the water palace of Tirta Gangga, from April to October.",
      fa: "سفری آرام با گروه کوچک در تپه‌های بالی: یوگا، تیرتا امپول، پیاده‌روی در شالیزارهای سیدمن و کاخ آبی تیرتا گانگا، در فصل خشک، با پیگیری ویزای اندونزی.",
    },
  },
}
