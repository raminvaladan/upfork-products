import type { TourBody } from "@/lib/schemas/catalog"

export const maraAndZanzibarBody: TourBody = {
  highlights: [
    {
      text: { en: "Dawn and dusk game drives from a twelve-tent camp in the Mara", fa: "گشت‌های صبح و غروب از کمپی دوازده‌چادری در مارا" },
      photoId: "dest-maasai-mara-cover",
    },
    {
      text: { en: "The banks of the Mara River, and in the migration months, the wait for a crossing", fa: "کنارهٔ رود مارا و در ماه‌های کوچ، انتظار برای گذر گله‌ها از آب" },
      photoId: "dest-maasai-mara-nature",
    },
    {
      text: { en: "Stone Town on foot, from carved doors to the Persian baths of Hamamni", fa: "استون‌تاون پیاده، از درهای کنده‌کاری‌شده تا حمام ایرانی حمامنی" },
      photoId: "dest-zanzibar-street",
    },
    {
      text: { en: "Three nights on Nungwi beach, with a dhow out to the reef at Mnemba", fa: "سه شب در ساحل نونگوی و قایق‌سواری با لنج تا صخره‌های مرجانی منمبا" },
      photoId: "dest-zanzibar-cover",
    },
  ],
  designerNote: {
    en: "I'd rather disappoint you here than in the Mara, so read this: I can't promise you a river crossing. Nobody honest can. What I can promise is four nights in one camp, not two nights in each of two, because it's on the third morning that you start seeing what you've been looking at. Then Zanzibar, because after four mornings of 5am starts, you'll want to do nothing at all.",
    fa: "ترجیح می‌دهم همین‌جا ناامیدتان کنم تا وسط مارا: گذر گله‌ها از رودخانه را نمی‌توانم قول بدهم و هیچ آدم صادقی نمی‌تواند. قولی که می‌توانم بدهم چهار شب در یک کمپ است، نه دو شب این‌جا و دو شب آن‌جا، چون صبح سوم است که تازه می‌فهمید به چه نگاه می‌کنید. بعد هم زنگبار، چون بعد از چند صبح ساعت پنج بیدار شدن، دلتان می‌خواهد هیچ کاری نکنید.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Into the Mara by light aircraft", fa: "با هواپیمای کوچک به مارا" },
      body: {
        en: "Land in Nairobi by mid-morning. We meet you at the airport and take you across town to Wilson Airport for the light aircraft, about 45 minutes to an airstrip on the Mara. Lunch is at camp, and your first game drive leaves at about four, when the animals start to move again. Dinner by the fire.",
        fa: "تا حدود ساعت ده صبح در نایروبی فرود بیایید. در فرودگاه منتظرتان هستیم و از شهر می‌گذریم تا فرودگاه ویلسون و هواپیمای کوچکی که در حدود ۴۵ دقیقه به باند خاکی مارا می‌رسد. ناهار را در کمپ می‌خوریم و حدود ساعت چهار، وقتی حیوان‌ها دوباره راه می‌افتند، اولین گشت را شروع می‌کنیم. شام کنار آتش.",
      },
      stops: [
        { name: { en: "Nairobi Airport", fa: "فرودگاه نایروبی" }, coords: { lat: -1.3192, lng: 36.9278 } },
        { name: { en: "Wilson Airport", fa: "فرودگاه ویلسون" }, coords: { lat: -1.3217, lng: 36.8148 } },
        { name: { en: "Ol Kiombo Airstrip, Maasai Mara", fa: "باند اول‌کیومبو، ماسای مارا" }, coords: { lat: -1.4086, lng: 35.1106 } },
      ],
      meals: ["lunch", "dinner"],
      stayId: "sty-mara-tented-camp",
      photoId: "dest-maasai-mara-aerial",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "A full day on the plains", fa: "یک روز کامل در دشت" },
      body: {
        en: "Out at first light with coffee in a flask, while the lions are still on the move. Breakfast and lunch are packed, so we stay out for as long as there's something to watch. Your driver-guide reads the tracks and talks to the other drivers on the radio, and every seat is at a window. If you've booked the balloon, you leave earlier still and meet the vehicle after a breakfast in the bush.",
        fa: "با اولین روشنایی و یک فلاسک قهوه راه می‌افتیم، وقتی شیرها هنوز در حرکت‌اند. صبحانه و ناهار همراهمان است و تا چیزی برای تماشا هست برنمی‌گردیم. راننده‌راهنما رد حیوان‌ها را می‌خواند و با بی‌سیم از بقیه خبر می‌گیرد و همهٔ صندلی‌ها کنار پنجره است. اگر بالن رزرو کرده باشید، زودتر می‌روید و بعد از صبحانه‌ای در دل دشت به خودرو برمی‌گردید.",
      },
      stops: [{ name: { en: "Maasai Mara National Reserve", fa: "ذخیره‌گاه ملی ماسای مارا" }, coords: { lat: -1.4061, lng: 35.1 } }],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-mara-tented-camp",
      photoId: "dest-maasai-mara-cover",
      optionalExtraIds: ["ext-balloon-mara"],
    },
    {
      day: 3,
      title: { en: "The Mara River", fa: "رود مارا" },
      body: {
        en: "We head west to the Mara River. In the migration months, roughly July to October, wildebeest and zebra mass on the banks and cross when something sets them off; you can wait for hours, and no one can promise you a crossing. In June, January and February the herds are elsewhere, mostly in the Serengeti, but hippos and crocodiles are always in the pools, and the plains keep their lions, cheetahs, elephants and giraffes, with far fewer vehicles around.",
        fa: "به سمت غرب و رود مارا می‌رویم. در ماه‌های کوچ، تقریباً از تیر تا مهر، گله‌های گنو (گاونر) و گورخر کنار آب جمع می‌شوند و یک‌باره به آب می‌زنند؛ گاهی ساعت‌ها باید منتظر ماند و هیچ‌کس نمی‌تواند این صحنه را قول بدهد. در خرداد و دی و بهمن گله‌ها جای دیگری هستند، بیشتر در سرنگتی، ولی اسب‌های آبی و تمساح‌ها همیشه در آبگیرها هستند و شیر و یوزپلنگ و فیل و زرافه هم در دشت می‌مانند و خودروی کمتری دوروبرتان است.",
      },
      stops: [{ name: { en: "Mara River", fa: "رود مارا" }, coords: { lat: -1.44, lng: 35.03 } }],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-mara-tented-camp",
      photoId: "dest-maasai-mara-nature",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "A Maasai morning and a last drive", fa: "صبحی با ماسایی‌ها و آخرین گشت" },
      body: {
        en: "In the morning, a visit to a Maasai family compound near the camp, arranged with the family and paid to them directly: how the cattle are kept, how a house of mud and dung is built, and what has changed for their children. After a slow lunch, the last game drive, ending with a drink on a rise as the sun goes down. Dinner is back at camp, and the night sounds are your last in the bush.",
        fa: "صبح به خانه‌ای از ماسایی‌ها نزدیک کمپ می‌رویم. این دیدار را با خود خانواده هماهنگ کرده‌ایم و پولش هم مستقیم به خودشان می‌رسد: از گله‌داری می‌گویند، از خانه‌ای که با گل و سرگین می‌سازند و از اینکه زندگی بچه‌هایشان چقدر فرق کرده. بعد از ناهار، آخرین گشت را می‌رویم و غروب را با نوشیدنی روی یک تپه تماشا می‌کنیم. شام در کمپ است و آخرین شب با صدای دشت.",
      },
      stops: [{ name: { en: "Talek area", fa: "حوالی تالک" }, coords: { lat: -1.4478, lng: 35.2189 } }],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-mara-tented-camp",
      photoId: "dest-maasai-mara-street",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "From the plains to the Indian Ocean", fa: "از دشت تا اقیانوس هند" },
      body: {
        en: "A morning flight back to Nairobi, then another across the border to Zanzibar, about an hour and a half. By late afternoon you're in the lanes of Stone Town. Dinner is at the Forodhani Gardens, where the grills are set up on the seafront at dusk.",
        fa: "صبح با هواپیما به نایروبی برمی‌گردیم و از آنجا حدود یک ساعت و نیم تا زنگبار پرواز می‌کنیم. عصر در کوچه‌های استون‌تاون هستید. شام در باغ فرودهانی است، کنار دریا، جایی که غروب‌ها منقل‌ها را روشن می‌کنند و ماهی کباب می‌کنند.",
      },
      stops: [
        { name: { en: "Wilson Airport", fa: "فرودگاه ویلسون" }, coords: { lat: -1.3217, lng: 36.8148 } },
        { name: { en: "Zanzibar Airport", fa: "فرودگاه زنگبار" }, coords: { lat: -6.222, lng: 39.2249 } },
        { name: { en: "Forodhani Gardens", fa: "باغ فرودهانی" }, coords: { lat: -6.1603, lng: 39.1888 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-zanzibar-stone-town",
      photoId: "dest-zanzibar-aerial",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Stone Town on foot", fa: "استون‌تاون، پیاده" },
      body: {
        en: "A morning in the lanes with a local guide. The Old Fort, built by the Omanis around 1700. The Anglican Cathedral, raised on the site of the last slave market after it closed in 1873, with the holding cells beside it. The Hamamni Baths, built by Shirazi masons for Sultan Barghash in the 1880s. Lunch is pilau at a small place behind the market, and the afternoon is yours for the carved doors and a slow coffee.",
        fa: "صبح با راهنمایی محلی به کوچه‌ها می‌زنیم. قلعهٔ قدیمی که عمانی‌ها حدود سال ۱۷۰۰ میلادی ساختند. کلیسای انگلیکن که بعد از بسته شدن آخرین بازار برده در ۱۸۷۳ میلادی روی همان زمین بنا شد و سیاه‌چال‌هایش هنوز کنارش است. و حمام حمامنی که برای ایرانی‌ها آشناست: بنایان شیرازی آن را برای سلطان برغش ساختند و هنوز بسیاری از مردم زنگبار ریشهٔ خود را شیرازی می‌دانند. ناهار پلوی زنگباری در رستورانی کوچک پشت بازار، و بعدازظهر فرصت برای درهای کنده‌کاری‌شده و یک قهوهٔ سر فرصت.",
      },
      stops: [
        { name: { en: "Old Fort", fa: "قلعهٔ قدیمی" }, coords: { lat: -6.162, lng: 39.1888 } },
        { name: { en: "Anglican Cathedral and Slave Market", fa: "کلیسای انگلیکن و بازار برده" }, coords: { lat: -6.1661, lng: 39.1919 } },
        { name: { en: "Hamamni Persian Baths", fa: "حمام ایرانی حمامنی" }, coords: { lat: -6.1635, lng: 39.1925 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-zanzibar-stone-town",
      photoId: "dest-zanzibar-street",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Spices, Kidichi and the road north", fa: "ادویه، کیدیچی و راه شمال" },
      body: {
        en: "Out of town to a spice farm, where you crush cloves, nutmeg and cinnamon leaf between your fingers before lunch. Close by are the Kidichi Baths, built in 1850 for the Persian wife of Sultan Said. After lunch we drive about an hour north to Nungwi, at the top of the island, where the tide leaves water to swim in all day.",
        fa: "از شهر بیرون می‌رویم تا مزرعهٔ ادویه. آنجا میخک و جوز و برگ دارچین را لای انگشت‌هایتان له می‌کنید و بو می‌کشید. همان نزدیکی حمام کیدیچی است که سلطان سعید در ۱۸۵۰ میلادی برای همسر ایرانی‌اش ساخت، شهرزاد، که می‌گویند نوهٔ فتحعلی‌شاه بوده. بعد از ناهار حدود یک ساعت به سمت شمال می‌رانیم تا نونگوی، بالای جزیره، جایی که هنگام جزر هم می‌شود شنا کرد.",
      },
      stops: [
        { name: { en: "Kidichi Persian Baths", fa: "حمام ایرانی کیدیچی" }, coords: { lat: -6.0864, lng: 39.2411 } },
        { name: { en: "Nungwi", fa: "نونگوی" }, coords: { lat: -5.726, lng: 39.298 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-zanzibar-nungwi-beach",
      photoId: "dest-zanzibar-nature",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "By dhow to Mnemba", fa: "با لنج تا منمبا" },
      body: {
        en: "A dhow takes us to the reef around Mnemba Atoll, about 45 minutes off the coast, to snorkel over coral with reef fish and, quite often, green turtles. Divers can add two dives on the outer wall. Back on the beach for a late lunch, and nothing else today.",
        fa: "لنج در حدود ۴۵ دقیقه به صخره‌های مرجانی منمبا می‌رسد و با ماسک و اسنورکل میان ماهی‌های رنگی و خیلی وقت‌ها لاک‌پشت سبز شنا می‌کنیم. اهل غواصی می‌توانند دو غوص هم روی دیوارهٔ بیرونی اضافه کنند. ناهار را دیروقت کنار ساحل می‌خوریم و برای امروز همین کافی است.",
      },
      stops: [{ name: { en: "Mnemba Atoll", fa: "آتول منمبا" }, coords: { lat: -5.82, lng: 39.383 } }],
      meals: ["breakfast", "lunch"],
      stayId: "sty-zanzibar-nungwi-beach",
      photoId: "dest-zanzibar-aerial",
      optionalExtraIds: ["ext-diving-zanzibar"],
    },
    {
      day: 9,
      title: { en: "A free day at Nungwi", fa: "یک روز آزاد در نونگوی" },
      body: {
        en: "Nothing is planned. At the north end of the village the boatbuilders still shape dhows by hand on the sand, and the Mnarani pond raises green turtles and sends them back to the sea. We meet at sunset for the farewell dinner on the beach.",
        fa: "برنامه‌ای نداریم. سر شمالی روستا لنج‌سازها هنوز با دست لنج می‌سازند، روی همان ماسه‌ها، و در حوض منارانی لاک‌پشت سبز بزرگ می‌کنند و به دریا برمی‌گردانند. غروب برای شام خداحافظی کنار ساحل دور هم جمع می‌شویم.",
      },
      stops: [{ name: { en: "Mnarani Turtle Pond, Nungwi", fa: "حوض لاک‌پشت‌های منارانی، نونگوی" }, coords: { lat: -5.725, lng: 39.3 } }],
      meals: ["breakfast", "dinner"],
      stayId: "sty-zanzibar-nungwi-beach",
      photoId: "dest-zanzibar-landmark",
      optionalExtraIds: [],
    },
    {
      day: 10,
      title: { en: "Goodbye to Zanzibar", fa: "خداحافظی با زنگبار" },
      body: {
        en: "A last swim before breakfast, then about an hour and a quarter south to Zanzibar Airport, with flights home by way of Dubai, Doha or Istanbul.",
        fa: "آخرین شنا پیش از صبحانه و بعد حدود یک ساعت و ربع راه تا فرودگاه زنگبار. پرواز برگشت معمولاً از دبی، دوحه یا استانبول است.",
      },
      stops: [{ name: { en: "Zanzibar Airport", fa: "فرودگاه زنگبار" }, coords: { lat: -6.222, lng: 39.2249 } }],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-zanzibar-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Nine nights: four in a tented camp, two in Stone Town and three on Nungwi beach", fa: "نُه شب: چهار شب در کمپ چادری، دو شب در استون‌تاون و سه شب در ساحل نونگوی" },
    { en: "Flights from Nairobi to the Mara, the Mara to Nairobi, and Nairobi to Zanzibar", fa: "پروازهای نایروبی به مارا، مارا به نایروبی و نایروبی به زنگبار" },
    { en: "A licensed guide for the whole trip, and a driver-guide in a 4x4 with a window seat for everyone", fa: "راهنمای رسمی در تمام سفر و راننده‌راهنما در خودروی دودیفرانسیل، با صندلی کنار پنجره برای همه" },
    { en: "Nine breakfasts, seven lunches and six dinners", fa: "نُه صبحانه، هفت ناهار و شش شام" },
    { en: "Park and conservancy fees, the Maasai visit, Stone Town entries, the spice farm and the boat to Mnemba", fa: "ورودی پارک و منطقهٔ حفاظت‌شده، دیدار با ماسایی‌ها، ورودی‌های استون‌تاون، مزرعهٔ ادویه و قایق منمبا" },
    { en: "Airport meeting in Nairobi and drop-off in Zanzibar", fa: "استقبال در فرودگاه نایروبی و بدرقه در فرودگاه زنگبار" },
  ],
  exclusions: [
    { en: "International flights to Nairobi and home from Zanzibar", fa: "بلیت پرواز بین‌المللی تا نایروبی و برگشت از زنگبار" },
    { en: "Kenyan and Tanzanian entry fees", fa: "هزینهٔ ورود به کنیا و ویزای تانزانیا" },
    { en: "Travel insurance, and Zanzibar's compulsory visitor insurance of about $44 a person, which we buy for you and add to your invoice", fa: "بیمهٔ مسافرتی و بیمهٔ اجباری ورود به زنگبار، حدود ۴۴ دلار برای هر نفر، که خودمان می‌خریم و به صورت‌حساب اضافه می‌کنیم" },
    { en: "The balloon flight, diving, drinks, and tips for drivers and camp staff", fa: "پرواز با بالن، غواصی، نوشیدنی و انعام راننده و کارکنان کمپ" },
  ],
  questions: [
    {
      q: { en: "Will we see the Great Migration?", fa: "کوچ بزرگ را می‌بینیم؟" },
      a: {
        en: "Only in some months, and even then not on a set day. Roughly July to October the herds are usually in the Mara, and river crossings happen when they happen. In June they're mostly still in the Serengeti. In January and February there is no migration here: the calves are being born far to the south in Tanzania. What you get then is short grass, big cats that are easy to find, and far fewer vehicles, which many guides will tell you is the better safari.",
        fa: "فقط در بعضی ماه‌ها و حتی آن موقع هم نه در روز مشخص. تقریباً از تیر تا مهر گله‌ها معمولاً در مارا هستند و گذر از رودخانه هر وقت خودشان بخواهند پیش می‌آید. در خرداد هنوز بیشترشان در سرنگتی‌اند. در دی و بهمن اینجا کوچی نیست، چون گوساله‌ها خیلی جنوب‌تر، در تانزانیا، به دنیا می‌آیند. در عوض علف کوتاه است، پیدا کردن شیر و یوزپلنگ آسان است و خودرو خیلی کمتر، و بسیاری از راهنماها همین را سافاری بهتر می‌دانند.",
      },
    },
    {
      q: { en: "Do I need a visa?", fa: "با گذرنامهٔ ایرانی چه ویزایی لازم است؟" },
      a: {
        en: "You'll need an electronic travel authorisation for Kenya and, for many passports, a visa for Tanzania, which covers Zanzibar. Some nationalities take longer than others. Tell us your passport and we'll check before you pay.",
        fa: "برای کنیا مجوز الکترونیکی سفر (eTA) و برای تانزانیا، که زنگبار هم جزو آن است، ویزای ارجاعی که ادارهٔ مهاجرت تانزانیا باید تأیید کند. مدارک را ما آماده می‌کنیم، ولی تصمیم با خودشان است، پس دست‌کم دو ماه زودتر شروع کنید و تا جواب نیامده بلیت نخرید. پرواز مستقیم از ایران نیست؛ از دبی، دوحه یا استانبول به نایروبی می‌روید.",
      },
    },
    {
      q: { en: "What do I need to know about the light aircraft?", fa: "هواپیماهای کوچک چه محدودیتی دارند؟" },
      a: {
        en: "The limit is usually 15 kg, including hand luggage, in a soft bag, because hard cases don't fit the hold. Anything extra can wait for you with our team in Nairobi and rejoin you on Day 5.",
        fa: "سقف بار معمولاً ۱۵ کیلو است، با کیف دستی، و فقط ساک نرم؛ چمدان سخت در بارگیر جا نمی‌شود. چیزهای اضافه را می‌توانید در نایروبی به همکارانمان بسپارید تا روز پنجم به شما برگردد.",
      },
    },
    {
      q: { en: "Is the food halal?", fa: "غذا حلال است؟" },
      a: {
        en: "Zanzibar is almost entirely Muslim, and most food there is halal. The camp in the Mara can cook halal meat and leave out pork if you tell us when you book.",
        fa: "زنگبار تقریباً یک‌دست مسلمان است و بیشتر غذاها حلال‌اند. کمپ مارا هم اگر موقع رزرو بگویید، گوشت حلال و غذای بدون خوک برایتان می‌پزد.",
      },
    },
  ],
  know: {
    health: {
      en: "Malaria is present in both the Mara and Zanzibar, so ask your doctor about tablets. Tanzania asks for a yellow fever certificate from travellers arriving from Kenya, so have the vaccine at least ten days before you leave. Drink bottled water, and don't underestimate the sun.",
      fa: "مالاریا هم در مارا هست و هم در زنگبار؛ دربارهٔ قرص با پزشکتان حرف بزنید. تانزانیا از مسافرانی که از کنیا می‌آیند کارت واکسن تب زرد می‌خواهد، پس دست‌کم ده روز پیش از سفر واکسن بزنید. آب بطری بخورید و آفتاب را دست‌کم نگیرید.",
    },
    packing: [
      { en: "A soft bag, 15 kg with hand luggage", fa: "ساک نرم، ۱۵ کیلو با کیف دستی" },
      { en: "Khaki and green clothes. Dark blue and black attract tsetse flies.", fa: "لباس خاکی و سبز؛ آبی تیره و سیاه مگس تسه‌تسه را جذب می‌کند" },
      { en: "A warm fleece for dawn drives: the Mara sits at about 1,500 metres", fa: "پلیور گرم برای گشت‌های صبح زود، چون مارا حدود ۱۵۰۰ متر ارتفاع دارد" },
      { en: "Binoculars, one pair per person if you can", fa: "دوربین دوچشمی، اگر بشود برای هر نفر یکی" },
      { en: "Clothes for Stone Town that cover the shoulders and knees", fa: "لباس پوشیده برای استون‌تاون که شانه و زانو را بپوشاند" },
      { en: "Clean, recent US dollars for tips and small purchases", fa: "دلار نقد تمیز و نو برای انعام و خریدهای کوچک؛ کارت‌های ایرانی کار نمی‌کنند" },
    ],
    customs: [
      { en: "Ask before you photograph Maasai people, and expect that some will ask to be paid.", fa: "پیش از عکس گرفتن از ماسایی‌ها اجازه بگیرید و بدانید بعضی‌ها پول می‌خواهند." },
      { en: "Stone Town is a conservative place. Swimwear is for the beach, and during Ramadan, please eat out of sight by day.", fa: "استون‌تاون جای سنتی و پوشیده‌ای است. لباس شنا مال ساحل است و در ماه رمضان، روزها جلوی مردم چیزی نخورید." },
      { en: "Kenya and Tanzania ban plastic carrier bags, so leave them out of your luggage.", fa: "کیسهٔ پلاستیکی در کنیا و تانزانیا ممنوع است؛ توی چمدان نیاورید." },
    ],
    connectivity: {
      en: "The camp has wi-fi in the main tent at best, and the plains have little signal. Zanzibar is well covered, and your guide will help you buy a local SIM. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "کمپ در بهترین حالت فقط در چادر اصلی وای‌فای دارد و در دشت آنتن کم است. زنگبار پوشش خوبی دارد و راهنما در خرید سیم‌کارت کمکتان می‌کند. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Kenya Safari and Zanzibar Beach Tour in 10 Days",
      fa: "تور سافاری کنیا و ساحل زنگبار در ده روز",
    },
    description: {
      en: "A small-group safari on the Maasai Mara by light aircraft, with Stone Town and the beach at Nungwi to follow. Migration from July to October, big cats and quiet plains in January and February.",
      fa: "سافاری با گروه کوچک در ماسای مارا و بعد استون‌تاون و ساحل نونگوی. کوچ گله‌ها از تیر تا مهر و دشت‌های خلوت در دی و بهمن، با پیگیری ویزا برای گذرنامهٔ ایرانی.",
    },
  },
}
