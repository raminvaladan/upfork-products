import type { TourBody } from "@/lib/schemas/catalog"

export const istanbulCappadociaBody: TourBody = {
  highlights: [
    {
      text: { en: "Hagia Sophia's upper gallery at opening time, close to the mosaics", fa: "طبقهٔ بالای ایاصوفیه در ساعت باز شدن، کنار موزاییک‌ها" },
      photoId: "dest-istanbul-landmark",
    },
    {
      text: { en: "A private boat up the Bosphorus as the light goes", fa: "قایق اختصاصی در بسفر، همراه با غروب" },
      photoId: "dest-istanbul-aerial",
    },
    {
      text: { en: "The road across Anatolia, with Lake Tuz and a Seljuk caravanserai", fa: "راه آناتولی، با دریاچهٔ نمک توز و کاروانسرایی سلجوقی" },
      photoId: "dest-cappadocia-nature",
    },
    {
      text: { en: "Three nights in a cave house in Göreme, with balloons at sunrise if the wind allows", fa: "سه شب در خانه‌ای صخره‌ای در گورمه و اگر باد اجازه بدهد، بالن‌ها در طلوع آفتاب" },
      photoId: "dest-cappadocia-cover",
    },
  ],
  designerNote: {
    en: "I'm from Turkey, and I've still never got tired of the ferry across the Bosphorus. I put you on the train to Ankara on purpose. A flight is faster, but you'd miss how far this country goes on, and the white shore of Lake Tuz, and a caravanserai with no ticket queue. Pack a warm layer whatever the month: Cappadocia sits above a thousand metres and its dawns are cold.",
    fa: "من اهل ترکیه‌ام و هنوز از کشتی بسفر خسته نشده‌ام. شما را عمداً با قطار به آنکارا می‌فرستم. هواپیما زودتر می‌رساند، ولی آن‌وقت نمی‌بینید این کشور چقدر کش می‌آید، ساحل سفید دریاچهٔ توز را از دست می‌دهید و کاروانسرایی را که صف بلیت ندارد. هر ماهی که می‌آیید، یک لباس گرم بردارید: کاپادوکیه بالای هزار متر است و سپیده‌دمش سرد.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Istanbul", fa: "رسیدن به استانبول" },
      body: {
        en: "We meet you at Istanbul Airport, about an hour from the old city, and take you to your hotel in Sultanahmet. In the evening, a first walk across the old Hippodrome, with the Blue Mosque and Hagia Sophia lit up and facing each other, then dinner together.",
        fa: "در فرودگاه استانبول منتظرتان هستیم؛ تا شهر قدیم حدود یک ساعت راه است. بعد از جا گرفتن در هتل محلهٔ سلطان‌احمد، غروب تا میدان اسب‌دوانی قدیم قدم می‌زنیم، جایی که مسجد سلطان‌احمد و ایاصوفیه زیر نور چراغ‌ها روبه‌روی هم ایستاده‌اند. شب اول را با شام کنار هم تمام می‌کنیم.",
      },
      stops: [
        { name: { en: "Istanbul Airport", fa: "فرودگاه استانبول" }, coords: { lat: 41.2753, lng: 28.7519 } },
        { name: { en: "Hippodrome, Sultanahmet", fa: "میدان اسب‌دوانی، سلطان‌احمد" }, coords: { lat: 41.0058, lng: 28.9754 } },
      ],
      meals: ["dinner"],
      stayId: "sty-istanbul-sultanahmet",
      photoId: "dest-istanbul-cover",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "Hagia Sophia, the Blue Mosque and the Cistern", fa: "ایاصوفیه، مسجد آبی و آب‌انبار یره‌باتان" },
      body: {
        en: "We're at Hagia Sophia when it opens. Finished in 537 and a working mosque again since 2020, it now takes visitors up to the gallery, close to the mosaics, and keeps the floor for prayer. Then the Iznik tiles of the Blue Mosque, between prayer times, and the Basilica Cistern, where 336 columns stand in the dark and two of them rest on the heads of Medusa. The Grand Bazaar shuts on Sundays, so the afternoon is yours.",
        fa: "صبح اول وقت به ایاصوفیه می‌رویم. ساختنش در سال ۵۳۷ میلادی تمام شد و از ۲۰۲۰ دوباره مسجد است؛ گردشگران حالا از طبقهٔ بالا و کنار موزاییک‌ها می‌بینندش و کف مسجد برای نماز می‌ماند. بعد، بین دو نماز، کاشی‌های ایزنیک مسجد آبی را می‌بینیم و به آب‌انبار یره‌باتان می‌رویم: ۳۳۶ ستون در تاریکی که دو تایشان روی سر مدوسا نشسته‌اند. بازار بزرگ یکشنبه‌ها تعطیل است، پس بعدازظهر دست خودتان است.",
      },
      stops: [
        { name: { en: "Hagia Sophia", fa: "ایاصوفیه" }, coords: { lat: 41.0086, lng: 28.9802 } },
        { name: { en: "Blue Mosque", fa: "مسجد سلطان‌احمد (مسجد آبی)" }, coords: { lat: 41.0054, lng: 28.9768 } },
        { name: { en: "Basilica Cistern", fa: "آب‌انبار یره‌باتان" }, coords: { lat: 41.0084, lng: 28.9779 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-istanbul-sultanahmet",
      photoId: "dest-istanbul-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Topkapı, the Grand Bazaar and Süleymaniye", fa: "توپکاپی، بازار بزرگ و سلیمانیه" },
      body: {
        en: "Topkapı closes on Tuesdays, so we go today at opening: the courtyards, the Harem and the last terrace, with the Bosphorus below it. After lunch, the Grand Bazaar, more than four thousand shops under one roof, and time to practise your bargaining. We end at Süleymaniye, the great mosque Sinan finished in 1557, as the sun drops over the Golden Horn.",
        fa: "توپکاپی سه‌شنبه‌ها بسته است، پس امروز سر ساعت باز شدن می‌رویم: حیاط‌ها، حرم‌سرا و ایوان آخر که بسفر زیر پایش است. بعد از ناهار نوبت بازار بزرگ است، بیش از چهار هزار مغازه زیر یک سقف، و چانه زدن را که لازم نیست به ایرانی یاد داد. آخر روز به سلیمانیه می‌رسیم، مسجدی که معمار سنان سال ۱۵۵۷ میلادی تمامش کرد، درست وقتی آفتاب روی شاخ طلایی پایین می‌رود.",
      },
      stops: [
        { name: { en: "Topkapı Palace", fa: "کاخ توپکاپی" }, coords: { lat: 41.0115, lng: 28.9834 } },
        { name: { en: "Grand Bazaar", fa: "بازار بزرگ" }, coords: { lat: 41.0107, lng: 28.968 } },
        { name: { en: "Süleymaniye Mosque", fa: "مسجد سلیمانیه" }, coords: { lat: 41.0162, lng: 28.9639 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-istanbul-sultanahmet",
      photoId: "dest-istanbul-street",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "The Chora, Balat and the Bosphorus", fa: "کاریه، بالات و بسفر" },
      body: {
        en: "In the morning, the 14th-century mosaics of the Chora, then down through the steep lanes and painted houses of Balat. Lunch is your own choice around the Spice Bazaar. In the late afternoon a private boat leaves Eminönü and goes up the Bosphorus, past the palaces and the wooden waterside houses, as far as the Rumeli Fortress of 1452, and comes back with the last of the light. Dinner is fish in Karaköy.",
        fa: "صبح موزاییک‌های قرن چهاردهم کاریه را می‌بینیم و از کوچه‌های سرازیر و خانه‌های رنگی بالات پایین می‌آییم. ناهار را در بازار ادویه به سلیقهٔ خودتان می‌خورید. عصر از امینونو با قایق اختصاصی در بسفر بالا می‌رویم، از کنار کاخ‌ها و خانه‌های چوبی لب آب تا قلعهٔ روملی‌حصار که سال ۱۴۵۲ میلادی ساخته شد، و با آخرین نور روز برمی‌گردیم. شام، ماهی در کاراکوی.",
      },
      stops: [
        { name: { en: "Chora (Kariye)", fa: "کاریه" }, coords: { lat: 41.0312, lng: 28.9388 } },
        { name: { en: "Balat", fa: "بالات" }, coords: { lat: 41.0302, lng: 28.9486 } },
        { name: { en: "Spice Bazaar", fa: "بازار ادویه" }, coords: { lat: 41.0165, lng: 28.9705 } },
        { name: { en: "Rumeli Fortress", fa: "قلعهٔ روملی‌حصار" }, coords: { lat: 41.0846, lng: 29.0563 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-istanbul-sultanahmet",
      photoId: "dest-istanbul-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "By fast train and across the plateau", fa: "با قطار سریع و از راه فلات" },
      body: {
        en: "An early fast train from Istanbul to Ankara, about four and a half hours. After lunch in Ankara our driver heads south-east. We stop on the white shore of Lake Tuz, Turkey's great salt lake, and at Ağzıkarahan, a Seljuk caravanserai of the 1230s on the old road through Aksaray. We reach Göreme at dusk, as the rock turns pink. It's a long day, and the window seat earns its keep.",
        fa: "صبح زود با قطار سریع از استانبول به آنکارا می‌رویم، حدود چهار ساعت و نیم. بعد از ناهار در آنکارا، خودرو به سمت جنوب شرقی راه می‌افتد. کنار ساحل سفید دریاچهٔ نمک توز می‌ایستیم و به آغزی‌قره‌خان سر می‌زنیم، کاروانسرایی سلجوقی از دههٔ ۱۲۳۰ میلادی بر راه قدیمی آق‌سرای. غروب به گورمه می‌رسیم، وقتی سنگ‌ها صورتی می‌شوند. روز درازی است، ولی پشت پنجرهٔ این راه کسی حوصله‌اش سر نمی‌رود.",
      },
      stops: [
        { name: { en: "Ankara Station", fa: "ایستگاه آنکارا" }, coords: { lat: 39.9365, lng: 32.844 } },
        { name: { en: "Lake Tuz", fa: "دریاچهٔ توز" }, coords: { lat: 38.8, lng: 33.45 } },
        { name: { en: "Ağzıkarahan Caravanserai", fa: "کاروانسرای آغزی‌قره‌خان" }, coords: { lat: 38.4453, lng: 34.1406 } },
        { name: { en: "Göreme", fa: "گورمه" }, coords: { lat: 38.6431, lng: 34.8286 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cappadocia-cave-house",
      photoId: "dest-cappadocia-nature",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Balloons, rock churches and a sema", fa: "بالن، کلیساهای صخره‌ای و سماع" },
      body: {
        en: "If you've booked a balloon, the van collects you before sunrise. The flight depends on the wind and is decided that morning; if it's called off, we try again tomorrow. After breakfast, the Göreme Open-Air Museum, with its rock-cut churches and 11th-century frescoes, then the Monks Valley at Paşabağ and sunset from the ridge above Rose Valley. In the evening, anyone who wants to can watch a sema, the whirling ceremony of Rumi's followers, in the 13th-century Sarıhan caravanserai.",
        fa: "اگر بالن رزرو کرده باشید، پیش از طلوع دنبالتان می‌آیند. پرواز به باد بستگی دارد و همان صبح معلوم می‌شود؛ اگر لغو شد، فردا صبح دوباره امتحان می‌کنیم. بعد از صبحانه به موزهٔ روباز گورمه می‌رویم، کلیساهای کنده‌شده در سنگ با نقاشی‌های دیواری قرن یازدهم میلادی. بعدازظهر درهٔ راهبان در پاشاباغ را می‌بینیم و غروب را از بالای درهٔ گل سرخ تماشا می‌کنیم. شب هر که بخواهد می‌تواند در کاروانسرای سلجوقی ساری‌خان سماع پیروان مولانا را ببیند.",
      },
      stops: [
        { name: { en: "Göreme Open-Air Museum", fa: "موزهٔ روباز گورمه" }, coords: { lat: 38.6403, lng: 34.845 } },
        { name: { en: "Paşabağ (Monks Valley)", fa: "پاشاباغ (درهٔ راهبان)" }, coords: { lat: 38.6717, lng: 34.8517 } },
        { name: { en: "Rose Valley", fa: "درهٔ گل سرخ" }, coords: { lat: 38.655, lng: 34.856 } },
        { name: { en: "Sarıhan Caravanserai", fa: "کاروانسرای ساری‌خان" }, coords: { lat: 38.7215, lng: 34.9247 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cappadocia-cave-house",
      photoId: "dest-cappadocia-aerial",
      optionalExtraIds: ["ext-balloon-cappadocia"],
    },
    {
      day: 7,
      title: { en: "Derinkuyu and the Ihlara Valley", fa: "درینکویو و درهٔ ایهلارا" },
      body: {
        en: "South to Derinkuyu, a city cut into the rock, with eight levels open to visitors, rolling stone doors and air shafts that still draw. Then a walk of about four kilometres along the river in the Ihlara Valley to Belisırma, after some 400 steps down, with lunch on platforms over the water. On the way back, the cliff-cut monastery of Selime. We finish with a farewell dinner of testi kebab, a stew cooked in a sealed clay pot and cracked open at the table.",
        fa: "راه جنوب را می‌گیریم تا درینکویو، شهری کنده‌شده در سنگ که هشت طبقه‌اش را می‌شود دید، با درهای سنگی غلتان و هواکش‌هایی که هنوز کار می‌کنند. بعد حدود ۴۰۰ پله به درهٔ ایهلارا پایین می‌رویم و چهار کیلومتری کنار رودخانه پیاده می‌رویم تا بلیسیرما، جایی که ناهار را روی تخت‌های بالای آب می‌خوریم. در راه برگشت صومعهٔ صخره‌ای سلیمه را می‌بینیم. شب خداحافظی با تستی‌کباب تمام می‌شود، خوراکی که در کوزهٔ گلی سربسته می‌پزد و سر میز کوزه را می‌شکنند.",
      },
      stops: [
        { name: { en: "Derinkuyu", fa: "درینکویو" }, coords: { lat: 38.3736, lng: 34.7347 } },
        { name: { en: "Ihlara Valley, Belisırma", fa: "درهٔ ایهلارا، بلیسیرما" }, coords: { lat: 38.2631, lng: 34.2867 } },
        { name: { en: "Selime Monastery", fa: "صومعهٔ سلیمه" }, coords: { lat: 38.3017, lng: 34.2558 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-cappadocia-cave-house",
      photoId: "dest-cappadocia-landmark",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Goodbye to Cappadocia", fa: "خداحافظی با کاپادوکیه" },
      body: {
        en: "A last coffee on the roof. If your flight leaves later in the day, there's time for the potters of Avanos on the Red River. Then we drive you to Kayseri Airport, about an hour and a quarter away, for the flight to Istanbul and your connection home.",
        fa: "آخرین قهوه روی بام. اگر پروازتان دیرتر است، فرصت می‌ماند برای سفالگرهای آوانوس کنار قزل‌ایرماق. بعد شما را به فرودگاه قیصریه می‌رسانیم، حدود یک ساعت و ربع راه، برای پرواز به استانبول و برگشت به خانه.",
      },
      stops: [
        { name: { en: "Avanos", fa: "آوانوس" }, coords: { lat: 38.715, lng: 34.8467 } },
        { name: { en: "Kayseri Airport", fa: "فرودگاه قیصریه" }, coords: { lat: 38.7704, lng: 35.4954 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-cappadocia-street",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Seven nights: four in a hotel in Sultanahmet and three in a cave house in Göreme", fa: "هفت شب: چهار شب در هتلی در سلطان‌احمد و سه شب در خانه‌ای صخره‌ای در گورمه" },
    { en: "A licensed guide for the whole trip, in English, Persian or Turkish", fa: "راهنمای رسمی در تمام سفر، با توضیح به فارسی، انگلیسی یا ترکی" },
    { en: "The fast train from Istanbul to Ankara and private road transport from there on", fa: "قطار سریع استانبول به آنکارا و از آنجا به بعد خودروی اختصاصی" },
    { en: "Seven breakfasts, five lunches and three dinners", fa: "هفت صبحانه، پنج ناهار و سه شام" },
    { en: "Entry to every site on the itinerary and the private boat on the Bosphorus", fa: "ورودی همهٔ جاهایی که در برنامه آمده و قایق اختصاصی بسفر" },
    { en: "Airport meeting in Istanbul and drop-off at Kayseri", fa: "استقبال در فرودگاه استانبول و بدرقه در فرودگاه قیصریه" },
  ],
  exclusions: [
    { en: "International flights, and the flight from Kayseri to Istanbul on the way home", fa: "بلیت پرواز بین‌المللی و پرواز برگشت از قیصریه به استانبول" },
    { en: "The balloon flight and the sema ticket", fa: "پرواز با بالن و بلیت مراسم سماع" },
    { en: "Visa fees for travellers who need one", fa: "هزینهٔ ویزا برای همسفران خارجی که نیاز دارند" },
    { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    { en: "Drinks with meals, tips and personal shopping", fa: "نوشیدنی همراه غذا، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "Why the train and not a flight to Cappadocia?", fa: "چرا با قطار و نه هواپیما؟" },
      a: {
        en: "Because the road is part of the trip. If you'd rather save the day, the flight from Istanbul to Kayseri takes about an hour and a quarter. Tell us when you book and we'll swap it in for a small supplement, though you'll miss Lake Tuz and the caravanserai.",
        fa: "چون این راه خودش بخشی از سفر است. اگر ترجیح می‌دهید یک روز جلو بیفتید، پرواز استانبول به قیصریه حدود یک ساعت و ربع است. موقع رزرو بگویید تا با کمی هزینهٔ اضافه عوضش کنیم؛ فقط دریاچهٔ توز و کاروانسرا را از دست می‌دهید.",
      },
    },
    {
      q: { en: "What if the balloons don't fly?", fa: "اگر بالن‌ها پرواز نکنند چه می‌شود؟" },
      a: {
        en: "It happens, more often in winter. The authorities decide each morning according to the wind. We have two mornings to try, Day 6 and Day 7. If neither works, you get your money back.",
        fa: "پیش می‌آید، به‌خصوص در زمستان. هر روز صبح مسئولان با توجه به باد تصمیم می‌گیرند. ما دو صبح فرصت داریم، روز ششم و هفتم. اگر هیچ‌کدام نشد، پولتان برمی‌گردد.",
      },
    },
    {
      q: { en: "Do I need a visa for Turkey?", fa: "با گذرنامهٔ ایرانی ویزا می‌خواهم؟" },
      a: {
        en: "Many nationalities enter without one or apply for an e-Visa online in minutes. It depends on your passport, so tell us and we'll check.",
        fa: "نه. با گذرنامهٔ ایرانی تا ۹۰ روز ویزا لازم نیست؛ فقط گذرنامه باید دست‌کم شش ماه اعتبار داشته باشد. از تهران، تبریز، شیراز، مشهد و چند شهر دیگر پرواز مستقیم به استانبول هست.",
      },
    },
    {
      q: { en: "Is the food halal?", fa: "غذا حلال است؟" },
      a: {
        en: "Almost everywhere, yes: pork is rare in Turkey. Many restaurants do serve alcohol, so tell us if you'd prefer places that don't.",
        fa: "تقریباً همه‌جا بله و گوشت خوک در ترکیه کم پیدا می‌شود. خیلی از رستوران‌ها نوشیدنی الکلی هم دارند؛ اگر ترجیح می‌دهید جایی بروید که ندارد، بگویید.",
      },
    },
    {
      q: { en: "Does it work as a honeymoon?", fa: "برای ماه عسل هم خوب است؟" },
      a: {
        en: "Very well. Tell us when you book and we'll ask the cave house to keep you its best room. The free afternoon on Day 2 and the balloon are yours for the taking.",
        fa: "خیلی. موقع رزرو بگویید تا بهترین اتاق خانهٔ صخره‌ای را برایتان کنار بگذارند. بعدازظهر آزاد روز دوم و پرواز بالن هم مال خودتان.",
      },
    },
  ],
  know: {
    health: {
      en: "No special vaccinations are required. Most people drink bottled water. Cappadocia stands above 1,000 metres, so nights are cold in any season, and winter often brings snow.",
      fa: "واکسن خاصی لازم نیست و بیشتر مردم آب بطری می‌خورند. کاپادوکیه بالای هزار متر است، پس شب‌ها در هر فصلی خنک است و زمستان خیلی وقت‌ها برف می‌آید.",
    },
    packing: [
      { en: "A scarf for women and long sleeves for everyone, for the mosques", fa: "روسری برای خانم‌ها و لباس آستین‌بلند برای همه، برای مسجدها" },
      { en: "A warm layer for the balloon and for Cappadocia's evenings", fa: "لباس گرم برای بالن و غروب‌های کاپادوکیه" },
      { en: "Walking shoes with some grip for Ihlara and the old lanes of Balat", fa: "کفش راحت با کف محکم برای ایهلارا و کوچه‌های بالات" },
      { en: "Some euros or dollars to change into lira", fa: "یورو یا دلار نقد برای تبدیل به لیر؛ کارت‌های ایرانی در ترکیه کار نمی‌کنند" },
    ],
    customs: [
      { en: "Take off your shoes at mosque doors, and avoid prayer times, Friday noon above all.", fa: "دم در مسجد کفش‌ها را درمی‌آوریم و وقت نماز، به‌ویژه ظهر جمعه، نمی‌رویم." },
      { en: "Bargain in the Grand Bazaar, but not in shops with marked prices.", fa: "در بازار بزرگ چانه بزنید، ولی در مغازه‌هایی که قیمت روی جنس است نه." },
      { en: "In restaurants, about ten percent is a usual tip.", fa: "در رستوران حدود ده درصد انعام معمول است." },
    ],
    connectivity: {
      en: "Both hotels have wi-fi, and your guide will help you buy a local SIM on the first day. Our Istanbul desk is a phone call away at any hour.",
      fa: "هر دو اقامتگاه وای‌فای دارند و روز اول راهنما در خرید سیم‌کارت ترکیه کمکتان می‌کند. دفتر ما در استانبول است و هر ساعتی یک تماس با شما فاصله دارد.",
    },
  },
  seo: {
    title: {
      en: "Istanbul and Cappadocia Tour in 8 Days",
      fa: "تور استانبول و کاپادوکیه در هشت روز",
    },
    description: {
      en: "A small-group tour from Hagia Sophia and the Bosphorus to the cave houses and balloons of Cappadocia, by fast train across Anatolia, with departures all year.",
      fa: "سفری با گروه کوچک، از ایاصوفیه و بسفر تا خانه‌های صخره‌ای و بالن‌های کاپادوکیه، با قطار سریع و از راه آناتولی. بدون ویزا برای گذرنامهٔ ایرانی و با حرکت در همهٔ ماه‌ها.",
    },
  },
}
