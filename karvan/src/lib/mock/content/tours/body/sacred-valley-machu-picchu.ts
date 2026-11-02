import type { TourBody } from "@/lib/schemas/catalog"

export const sacredValleyMachuPicchuBody: TourBody = {
  highlights: [
    {
      text: { en: "Machu Picchu from the upper terraces, on the first buses of the day", fa: "ماچو پیچو از پلکان‌های بالا، با نخستین اتوبوس‌های صبح" },
      photoId: "dest-machu-picchu-cover",
    },
    {
      text: { en: "Qorikancha, the Inca temple of the sun with a Spanish convent on its walls", fa: "قوریکانچا، معبد خورشید اینکاها با صومعه‌ای اسپانیایی روی دیوارهایش" },
      photoId: "dest-machu-picchu-landmark",
    },
    {
      text: { en: "The salt pans of Maras, thousands of pools fed by one spring", fa: "نمکزارهای ماراس، هزاران حوضچه که از یک چشمه آب می‌گیرند" },
      photoId: "dest-machu-picchu-aerial",
    },
    {
      text: { en: "Pisac's Sunday market, and the Inca terraces on the ridge above it", fa: "بازار یکشنبهٔ پیساک و پلکان‌های اینکایی روی تپهٔ بالای آن" },
      photoId: "dest-machu-picchu-street",
    },
  ],
  designerNote: {
    en: "Most plans fly you to Cusco and rush you to Machu Picchu by day two, and the altitude wins. I've given you two slow days first and then sent you downhill: each night from Cusco to Aguas Calientes is lower than the last. You sleep at the foot of the mountain, so you're on the first buses, not stepping off a train from Cusco at ten.",
    fa: "بیشتر برنامه‌ها شما را با هواپیما به کوسکو می‌آورند و روز دوم به ماچو پیچو می‌رسانند و ارتفاع کار خودش را می‌کند. من اول دو روز آرام گذاشته‌ام و بعد سرازیرتان می‌کنم: از کوسکو تا آگواس کالینتس، هر شب پایین‌تر از شب قبل می‌خوابید. شب پای کوه می‌مانید و صبح با نخستین اتوبوس‌ها بالا می‌روید، نه ساعت ده با قطاری که از کوسکو رسیده.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Cusco", fa: "رسیدن به کوسکو" },
      body: {
        en: "You land at 3,400 metres, and the first rule is to do nothing. We meet you at the airport, take you to a small house in San Blas and bring coca tea. Rest through the afternoon. In the evening, a slow ten-minute walk to the little plaza and a light dinner. Headache, dizziness and running out of breath on the stairs are normal today, but do tell your guide.",
        fa: "روی ارتفاع ۳۴۰۰ متر فرود می‌آیید و قاعدهٔ اول این است: هیچ کاری نکنید. در فرودگاه منتظرتانیم، به خانه‌ای کوچک در محلهٔ سان بلاس می‌رویم و دمنوش کوکا می‌آوریم. بعدازظهر را استراحت کنید. عصر ده دقیقه آرام تا میدان کوچک محله قدم می‌زنیم و شامی سبک می‌خوریم. سردرد و سرگیجه و نفس‌نفس زدن سر پله‌ها امروز طبیعی است، ولی حتماً به راهنما بگویید.",
      },
      stops: [
        { name: { en: "Cusco Airport", fa: "فرودگاه کوسکو" }, coords: { lat: -13.5357, lng: -71.9388 } },
        { name: { en: "Plaza San Blas", fa: "میدان سان بلاس" }, coords: { lat: -13.5144, lng: -71.9751 } },
      ],
      meals: ["dinner"],
      stayId: "sty-cusco-san-blas",
      photoId: "dest-machu-picchu-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "Cusco at walking pace", fa: "کوسکو، آهسته و پیاده" },
      body: {
        en: "Mostly downhill, with stops to sit. The Twelve-Angled Stone on Hatun Rumiyoc, fitted without mortar. Qorikancha, the Inca temple of the sun, with a Spanish convent built on its curved walls. The Plaza de Armas and the cathedral, whose painting of the Last Supper has a guinea pig on the table. Lunch and fruit juice in San Pedro market. The afternoon is free, and it's another early night.",
        fa: "راه بیشتر سرازیری است و هر جا خواستید می‌نشینیم. سنگ دوازده‌گوش در خیابان هاتون رومیوک که بدون ملات جا افتاده. قوریکانچا، معبد خورشید اینکاها، که اسپانیایی‌ها صومعه‌شان را روی دیوارهای خمیده‌اش ساختند. میدان اصلی شهر و کلیسای جامع که در تابلوی شام آخرش خوکچهٔ هندی روی میز است. ناهار و آب‌میوه در بازار سان پدرو. بعدازظهر آزادید و امشب هم زود بخوابید.",
      },
      stops: [
        { name: { en: "Twelve-Angled Stone", fa: "سنگ دوازده‌گوش" }, coords: { lat: -13.5158, lng: -71.9768 } },
        { name: { en: "Plaza de Armas", fa: "میدان اصلی کوسکو" }, coords: { lat: -13.5167, lng: -71.9786 } },
        { name: { en: "Qorikancha", fa: "قوریکانچا" }, coords: { lat: -13.5201, lng: -71.9753 } },
        { name: { en: "San Pedro Market", fa: "بازار سان پدرو" }, coords: { lat: -13.5213, lng: -71.9841 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cusco-san-blas",
      photoId: "dest-machu-picchu-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Saqsaywaman and Pisac", fa: "ساکسای‌وامان و پیساک" },
      body: {
        en: "We leave Cusco by way of Saqsaywaman, the zigzag fortress above the city, where some stones weigh more than 100 tonnes. Then down into the Sacred Valley. This day always falls on a Sunday, when Pisac's market is at its biggest and people come down from the mountain villages. After lunch, the Inca terraces and temple on the ridge above town, at an easy pace, and on to the hacienda, below 3,000 metres, where you'll sleep better.",
        fa: "از کوسکو که بیرون می‌رویم، سری به ساکسای‌وامان می‌زنیم، دژ زیگزاگی بالای شهر که وزن بعضی سنگ‌هایش از ۱۰۰ تن بیشتر است. بعد پایین می‌آییم به درهٔ مقدس. این روز همیشه یکشنبه است و بازار پیساک یکشنبه‌ها از همیشه شلوغ‌تر است؛ مردم از روستاهای کوهستانی پایین می‌آیند. بعد از ناهار، پلکان‌های اینکایی و معبد روی تپه را با قدم‌های آرام می‌بینیم و به هاسیندا می‌رویم، مزرعه‌ای قدیمی در دره، پایین‌تر از ۳۰۰۰ متر، جایی که خوابتان بهتر می‌شود.",
      },
      stops: [
        { name: { en: "Saqsaywaman", fa: "ساکسای‌وامان" }, coords: { lat: -13.5089, lng: -71.982 } },
        { name: { en: "Pisac market", fa: "بازار پیساک" }, coords: { lat: -13.4222, lng: -71.8497 } },
        { name: { en: "Pisac terraces", fa: "پلکان‌های پیساک" }, coords: { lat: -13.4152, lng: -71.8469 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-sacred-valley-hacienda",
      photoId: "dest-machu-picchu-street",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "Chinchero, Moray and Maras", fa: "چینچرو، مورای و ماراس" },
      body: {
        en: "Up on to the plateau, back above 3,000 metres for one morning. First Chinchero, whose weavers dye their wool with plants and insects. At Moray the Incas cut ring upon ring of terraces into a natural bowl, perhaps to try crops at different temperatures, though nobody is sure. Then the salt pans of Maras, thousands of small pools fed by one salty spring and still worked by local families, as they have been since before the Incas. Lunch in the valley, and a quiet afternoon at the hacienda.",
        fa: "برمی‌گردیم بالای فلات، برای یک صبح بالاتر از ۳۰۰۰ متر. اول چینچرو و بافنده‌هایی که پشم را با گیاه و حشره رنگ می‌کنند. در مورای اینکاها پلکان‌هایی حلقه‌وار در گودالی طبیعی ساخته‌اند و شاید می‌خواستند محصول را در دماهای مختلف بیازمایند؛ کسی مطمئن نیست. بعد نمکزارهای ماراس: هزاران حوضچهٔ کوچک که از یک چشمهٔ شور آب می‌گیرند و خانواده‌های محلی هنوز، مثل پیش از اینکاها، از آن‌ها نمک برمی‌دارند. ناهار در دره و عصری آرام در هاسیندا.",
      },
      stops: [
        { name: { en: "Chinchero", fa: "چینچرو" }, coords: { lat: -13.3927, lng: -72.0473 } },
        { name: { en: "Moray", fa: "مورای" }, coords: { lat: -13.3295, lng: -72.1971 } },
        { name: { en: "Maras salt pans", fa: "نمکزارهای ماراس" }, coords: { lat: -13.3001, lng: -72.1562 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-sacred-valley-hacienda",
      photoId: "dest-machu-picchu-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "Ollantaytambo and the train", fa: "اویانتای‌تامبو و قطار" },
      body: {
        en: "A morning in Ollantaytambo, whose street plan is still the Incas', under the terraces where Manco Inca drove back a Spanish force in 1536. Then the train along the Urubamba gorge, about an hour and forty minutes, down to Aguas Calientes at 2,040 metres. No road reaches this town, and the train takes only a small bag of about 5 kg, so your big bag goes by van to Cusco and waits. Dinner and an early night, because tomorrow starts at five.",
        fa: "صبح را در اویانتای‌تامبو می‌گذرانیم، شهری که هنوز نقشهٔ کوچه‌هایش اینکایی است، زیر پلکان‌هایی که مانکو اینکا سال ۱۵۳۶ میلادی اسپانیایی‌ها را همان‌جا عقب راند. بعد قطار کنار تنگهٔ اوروبامبا، حدود یک ساعت و چهل دقیقه، تا آگواس کالینتس در ارتفاع ۲۰۴۰ متر. جاده‌ای به این شهر نمی‌رسد و قطار فقط کیف کوچکی حدود پنج کیلو را قبول می‌کند؛ چمدان بزرگ با خودرو به کوسکو می‌رود و منتظرتان می‌ماند. شام و خواب زود، چون فردا ساعت پنج بیداریم.",
      },
      stops: [
        { name: { en: "Ollantaytambo", fa: "اویانتای‌تامبو" }, coords: { lat: -13.2578, lng: -72.2658 } },
        { name: { en: "Aguas Calientes", fa: "آگواس کالینتس" }, coords: { lat: -13.1547, lng: -72.5254 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-aguas-calientes",
      photoId: "dest-machu-picchu-nature",
      optionalExtraIds: ["ext-transfer-train-first"],
    },
    {
      day: 6,
      title: { en: "Machu Picchu", fa: "ماچو پیچو" },
      body: {
        en: "Buses start up the Hiram Bingham road at about half past five, and some 25 minutes later you're at the gate with your passport in hand, because tickets are named and timed. We hold Circuit 2, the fullest of the one-way routes: the classic view from the upper terraces, then a walk through the city built around 1450, which the Spanish never found. Huayna Picchu has its own ticket and time, for only a few hundred people a day, and its steep stone stairs aren't for anyone afraid of heights. Lunch in Aguas Calientes, the afternoon train to Ollantaytambo and about two hours by road to Cusco, where your big bag is waiting.",
        fa: "اتوبوس‌ها حدود پنج و نیم صبح از جادهٔ هایرام بینگهم بالا می‌روند و ۲۵ دقیقه بعد دم در هستید. گذرنامه را دم دست نگه دارید، چون بلیت‌ها به نام شماست و ساعت مشخص دارد. ما مسیر ۲ را می‌گیریم، کامل‌ترین مسیر یک‌طرفه: همان منظرهٔ معروف از پلکان‌های بالا و بعد پیاده‌روی از میان شهری که حدود سال ۱۴۵۰ میلادی ساخته شد و اسپانیایی‌ها هرگز پیدایش نکردند. واینا پیچو بلیت و ساعت جدا دارد، فقط برای چند صد نفر در روز، و پلکان تند سنگی‌اش برای کسی که از ارتفاع می‌ترسد نیست. ناهار در آگواس کالینتس، قطار عصر تا اویانتای‌تامبو و حدود دو ساعت جاده تا کوسکو. چمدان بزرگ آنجا منتظرتان است.",
      },
      stops: [
        { name: { en: "Machu Picchu", fa: "ماچو پیچو" }, coords: { lat: -13.1631, lng: -72.545 } },
        { name: { en: "Aguas Calientes", fa: "آگواس کالینتس" }, coords: { lat: -13.1547, lng: -72.5254 } },
        { name: { en: "Ollantaytambo", fa: "اویانتای‌تامبو" }, coords: { lat: -13.2578, lng: -72.2658 } },
        { name: { en: "Cusco", fa: "کوسکو" }, coords: { lat: -13.5167, lng: -71.9786 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cusco-san-blas",
      photoId: "dest-machu-picchu-cover",
      optionalExtraIds: ["ext-huayna-picchu"],
    },
    {
      day: 7,
      title: { en: "Goodbye to Cusco", fa: "خداحافظی با کوسکو" },
      body: {
        en: "Breakfast, a last coffee in San Blas and some time for alpaca wool, if there's room in your bag. Then we take you to Cusco Airport for your flight to Lima.",
        fa: "صبحانه، آخرین قهوه در سان بلاس و کمی فرصت برای خرید پشم آلپاکا، اگر هنوز در چمدان جا دارید. بعد شما را به فرودگاه کوسکو می‌رسانیم برای پرواز لیما.",
      },
      stops: [
        { name: { en: "Plaza San Blas", fa: "میدان سان بلاس" }, coords: { lat: -13.5144, lng: -71.9751 } },
        { name: { en: "Cusco Airport", fa: "فرودگاه کوسکو" }, coords: { lat: -13.5357, lng: -71.9388 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-machu-picchu-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Six nights: three in San Blas in Cusco, two at a hacienda in the Sacred Valley and one in Aguas Calientes", fa: "شش شب: سه شب در محلهٔ سان بلاس کوسکو، دو شب در هاسیندایی در درهٔ مقدس و یک شب در آگواس کالینتس" },
    { en: "Your Machu Picchu ticket on Circuit 2, and the bus up and down", fa: "بلیت ماچو پیچو در مسیر ۲ و اتوبوس رفت و برگشت" },
    { en: "The train from Ollantaytambo to Aguas Calientes and back", fa: "قطار اویانتای‌تامبو تا آگواس کالینتس و برگشت" },
    { en: "A licensed Peruvian guide for the whole trip", fa: "راهنمای رسمی پرویی در تمام سفر" },
    { en: "Six breakfasts, four lunches and three dinners", fa: "شش صبحانه، چهار ناهار و سه شام" },
    { en: "All road transport, and entry to every site on the itinerary", fa: "همهٔ جابه‌جایی‌های جاده‌ای و ورودی همهٔ جاهایی که در برنامه آمده" },
    { en: "Airport meeting and drop-off in Cusco", fa: "استقبال و بدرقه در فرودگاه کوسکو" },
  ],
  exclusions: [
    { en: "International flights and the flight between Lima and Cusco", fa: "پرواز بین‌المللی و پرواز لیما به کوسکو" },
    { en: "Visa fees for travelers who need one, and travel insurance", fa: "هزینهٔ ویزا و بیمهٔ مسافرتی" },
    { en: "The Huayna Picchu ticket and first-class train seats", fa: "بلیت واینا پیچو و صندلی درجه‌یک قطار" },
    { en: "Meals not listed, drinks, tips and personal shopping", fa: "وعده‌هایی که در برنامه نیامده، نوشیدنی، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "How hard will the altitude be?", fa: "ارتفاع چقدر اذیت می‌کند؟" },
      a: {
        en: "Cusco is at 3,400 metres. Most people run short of breath on stairs and some have a headache for a day or two, which is why the first two days are slow. Drink plenty, eat lightly and skip alcohol. Ask your doctor before you leave about acetazolamide, and tell us about any heart or lung condition.",
        fa: "کوسکو ۳۴۰۰ متر ارتفاع دارد، یعنی بالاتر از ایستگاه پنج توچال، و شب هم همان‌جا می‌خوابید. بیشتر آدم‌ها سر پله‌ها نفس کم می‌آورند و بعضی یکی دو روز سردرد دارند؛ برای همین دو روز اول را آرام گذاشته‌ایم. زیاد آب بخورید، سبک غذا بخورید و الکل ننوشید. دربارهٔ استازولامید پیش از سفر از پزشکتان بپرسید و اگر بیماری قلبی یا تنفسی دارید، به ما بگویید.",
      },
    },
    {
      q: { en: "How do Machu Picchu tickets work?", fa: "بلیت ماچو پیچو چطور است؟" },
      a: {
        en: "Each ticket is for one circuit and one entry time, with your name and passport number on it, and daily numbers are capped. The routes run one way, so you can't go back for a second look. We buy Circuit 2. Huayna Picchu is a separate ticket for a few hundred climbers a day, and for June to August it can sell out months ahead, so tell us when you book.",
        fa: "هر بلیت برای یک مسیر و یک ساعت ورود است، با نام و شمارهٔ گذرنامهٔ خودتان، و تعداد روزانه محدود است. مسیرها یک‌طرفه‌اند و نمی‌شود برگشت و دوباره دید. ما مسیر ۲ را می‌گیریم. واینا پیچو بلیت جدا دارد و فقط چند صد نفر در روز بالا می‌روند؛ برای خرداد تا مرداد ممکن است ماه‌ها زودتر تمام شود، پس موقع رزرو بگویید.",
      },
    },
    {
      q: { en: "Do I need a visa for Peru?", fa: "با گذرنامهٔ ایرانی برای پرو ویزا لازم است؟" },
      a: {
        en: "It depends on your passport: most Europeans and North Americans don't. We check yours before you pay.",
        fa: "بله. باید پیش از سفر از کنسولگری پرو ویزا بگیرید و دست‌کم سه ماه زودتر شروع کنید. پرواز معمولاً از استانبول یا دبی و یک شهر دیگر تا لیماست و از آنجا پرواز داخلی تا کوسکو. پیش از خرید بلیت، قانون ترانزیت کشورهای میان راه را از ما بپرسید.",
      },
    },
    {
      q: { en: "What is the food like?", fa: "غذا چطور است؟ حلال پیدا می‌شود؟" },
      a: {
        en: "Soups, trout, quinoa, corn, and potatoes in more kinds than you've seen. Alpaca and guinea pig are on many menus. Tell us about any limits and we'll arrange the group meals around them.",
        fa: "سوپ، قزل‌آلا، کینوا، ذرت و سیب‌زمینی به شکل‌هایی که ندیده‌اید. گوشت آلپاکا و خوکچهٔ هندی هم در منوها هست. گوشت حلال در کوسکو تقریباً پیدا نمی‌شود، ولی قزل‌آلا و غذای گیاهی همیشه هست؛ از پیش بگویید تا غذاهای گروهی را هماهنگ کنیم.",
      },
    },
    {
      q: { en: "Which languages does the guide speak?", fa: "راهنما فارسی حرف می‌زند؟" },
      a: {
        en: "Spanish and English. You'll have the full plan in writing before you leave, and our Istanbul desk can be reached at any hour.",
        fa: "راهنماهای اینجا اسپانیایی و انگلیسی حرف می‌زنند. برنامهٔ کامل را به فارسی پیش از سفر برایتان می‌فرستیم و دفتر استانبول هر ساعتی فارسی جواب می‌دهد.",
      },
    },
  ],
  know: {
    health: {
      en: "Altitude is the main thing: go slowly for the first 48 hours, and see your doctor first if you have a heart or lung condition or are pregnant. Yellow fever vaccination isn't needed for this route, only for the Amazon lowlands. Don't drink the tap water. Tiny biting flies are common in Aguas Calientes and at Machu Picchu, so bring repellent.",
      fa: "مسئلهٔ اصلی ارتفاع است: ۴۸ ساعت اول آرام باشید و اگر بیماری قلبی یا تنفسی دارید یا باردارید، اول با پزشک حرف بزنید. واکسن تب زرد برای این مسیر لازم نیست و فقط برای جنگل‌های آمازون توصیه می‌شود. آب لوله‌کشی نخورید. در آگواس کالینتس و ماچو پیچو پشه‌های ریز زیاد نیش می‌زنند و دافع حشره لازم است.",
    },
    packing: [
      { en: "Warm layers: Cusco nights drop close to freezing from June to August, and noon is hot", fa: "لباس لایه‌لایه: از خرداد تا مرداد که اینجا زمستان است، شب‌های کوسکو نزدیک صفر می‌شود و ظهر گرم است" },
      { en: "A light rain jacket, even in the dry season", fa: "کاپشن بارانی نازک، حتی در فصل خشک" },
      { en: "A small bag of about 5 kg for the train and the night in Aguas Calientes", fa: "کیف کوچکی حدود پنج کیلو برای قطار و شب آگواس کالینتس" },
      { en: "Your passport on day 6: the gate checks it against your ticket", fa: "گذرنامه در روز ششم، چون دم در با بلیتتان تطبیق می‌دهند" },
      { en: "A sunhat, sunscreen, repellent and some clean US dollars", fa: "کلاه، کرم ضدآفتاب، دافع حشره و دلار نقد با اسکناس تمیز؛ کارت ایرانی کار نمی‌کند" },
    ],
    customs: [
      { en: "At Machu Picchu: small bags only, no food inside, no drones, and walking poles only with rubber tips.", fa: "در ماچو پیچو: فقط کیف کوچک، بدون خوراکی، بدون پهپاد و باتوم فقط با سر لاستیکی." },
      { en: "Coca tea is normal and legal here, but coca leaves and sweets are banned in most countries, so finish them before you fly.", fa: "دمنوش کوکا اینجا عادی و قانونی است، ولی برگ و آب‌نبات کوکا را هرگز از پرو بیرون نبرید؛ در بیشتر کشورها، از جمله ایران، جرم است." },
      { en: "Women in traditional dress with llamas in Cusco pose for a small tip. Ask first, then pay.", fa: "زن‌هایی که در کوسکو با لاما و لباس سنتی ایستاده‌اند، برای عکس انعام می‌خواهند؛ اول بپرسید و بعد عکس بگیرید." },
    ],
    connectivity: {
      en: "Cusco and the valley have a fair signal, and every stay has Wi-Fi, though it's slow in Aguas Calientes. Your guide will help you buy a local SIM on the first day. Our Istanbul desk can be reached at any hour.",
      fa: "کوسکو و دره آنتن نسبتاً خوبی دارند و همهٔ اقامتگاه‌ها اینترنت دارند، هرچند در آگواس کالینتس کند است. روز اول راهنما در خرید سیم‌کارت محلی کمکتان می‌کند. دفتر استانبول هر ساعتی در دسترس است.",
    },
  },
  seo: {
    title: {
      en: "Machu Picchu and Sacred Valley Tour: 7 Days from Cusco",
      fa: "تور ماچو پیچو و درهٔ مقدس: هفت روز از کوسکو",
    },
    description: {
      en: "A small-group trip paced for the altitude: Cusco, Pisac, Moray, the Maras salt pans, Ollantaytambo and Machu Picchu on the first buses, from April to October.",
      fa: "سفری با گروه کوچک و متناسب با ارتفاع: کوسکو، پیساک، مورای، نمکزارهای ماراس، اویانتای‌تامبو و ماچو پیچو با نخستین اتوبوس‌های صبح، از فروردین تا مهر.",
    },
  },
}
