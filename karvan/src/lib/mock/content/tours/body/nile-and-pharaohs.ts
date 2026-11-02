import type { TourBody } from "@/lib/schemas/catalog"

export const nileAndPharaohsBody: TourBody = {
  highlights: [
    {
      text: { en: "The Giza plateau as the gates open, before the heat and the coaches", fa: "فلات جیزه هنگام باز شدن درها، پیش از گرما و اتوبوس‌ها" },
      photoId: "dest-cairo-giza-cover",
    },
    {
      text: { en: "Tutankhamun's treasures, shown together at the Grand Egyptian Museum", fa: "گنجینهٔ توت‌عنخ‌آمون، یک‌جا در موزهٔ بزرگ مصر" },
      photoId: "dest-cairo-giza-landmark",
    },
    {
      text: { en: "Four nights on a dahabiya, mooring where the big cruise ships can't", fa: "چهار شب روی ذهبیه، لنگر انداختن جاهایی که کشتی‌های بزرگ نمی‌توانند" },
      photoId: "dest-cairo-giza-nature",
    },
    {
      text: { en: "Abu Simbel in the early light, after a four o'clock start", fa: "ابوسمبل در نور اول صبح، بعد از حرکت ساعت چهار" },
      photoId: "dest-cairo-giza-aerial",
    },
  ],
  designerNote: {
    en: "The big cruise ships run this river on a timetable and arrive at Edfu all at once. That's why I put you on a dahabiya, heading south with the north wind behind you, the way travellers went a century and a half ago. Day 4 and Day 8 are the hard ones, and I won't pretend otherwise. In between, you'll have three days when the fastest thing around you is a kingfisher.",
    fa: "کشتی‌های بزرگ این رود را با برنامهٔ ساعتی می‌روند و همه با هم به ادفو می‌رسند. برای همین شما را سوار ذهبیه می‌کنم، رو به جنوب و با باد شمال پشت بادبان، همان‌طور که مسافرها صد و پنجاه سال پیش می‌رفتند. روز چهارم و هشتم سخت‌اند و انکار نمی‌کنم. ولی میانشان سه روز دارید که تندترین چیز دوروبرتان یک مرغ ماهی‌خوار است.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Cairo", fa: "رسیدن به قاهره" },
      body: {
        en: "We meet you at Cairo Airport and drive you across the city to Giza, an hour or more depending on the traffic. From your hotel you can see the Pyramids before you've unpacked. Dinner together, and an early night: the plateau is tomorrow morning.",
        fa: "در فرودگاه قاهره منتظرتان هستیم و از میان شهر به جیزه می‌رویم، بسته به ترافیک یک ساعت یا بیشتر. از هتل، پیش از باز کردن چمدان، اهرام پیداست. شام را با هم می‌خوریم و زود می‌خوابیم، چون فردا صبح نوبت فلات جیزه است.",
      },
      stops: [
        { name: { en: "Cairo Airport", fa: "فرودگاه قاهره" }, coords: { lat: 30.1219, lng: 31.4056 } },
        { name: { en: "Giza", fa: "جیزه" }, coords: { lat: 29.9845, lng: 31.1412 } },
      ],
      meals: ["dinner"],
      stayId: "sty-cairo-giza-view",
      photoId: "dest-cairo-giza-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "The Pyramids, the Sphinx and Saqqara", fa: "اهرام، ابوالهول و سقاره" },
      body: {
        en: "We're on the plateau when the gates open and the air is still cool. The Great Pyramid, built for Khufu about 4,500 years ago, still stands some 138 metres high. Then down to the Sphinx, and lunch. In the afternoon we drive half an hour south to Saqqara and Djoser's Step Pyramid, older than any of them, and go into tombs whose painted reliefs of daily life have kept their colour.",
        fa: "درست وقت باز شدن درها و در هوای خنک صبح به فلات جیزه می‌رسیم. هرم بزرگ را حدود ۴۵۰۰ سال پیش برای خوفو ساختند و هنوز حدود ۱۳۸ متر بلندی دارد. بعد پایین می‌رویم تا ابوالهول و ناهار. بعدازظهر نیم ساعتی به سمت جنوب می‌رانیم تا سقاره و هرم پلکانی جوسر که از همهٔ این‌ها قدیمی‌تر است، و وارد مقبره‌هایی می‌شویم که نقش‌های رنگی زندگی روزمره هنوز روی دیوارشان مانده.",
      },
      stops: [
        { name: { en: "Great Pyramid of Giza", fa: "هرم بزرگ جیزه" }, coords: { lat: 29.9792, lng: 31.1342 } },
        { name: { en: "Great Sphinx", fa: "ابوالهول" }, coords: { lat: 29.9753, lng: 31.1376 } },
        { name: { en: "Saqqara", fa: "سقاره" }, coords: { lat: 29.8713, lng: 31.2165 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cairo-giza-view",
      photoId: "dest-cairo-giza-cover",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "The Grand Egyptian Museum and old Cairo", fa: "موزهٔ بزرگ مصر و قاهرهٔ قدیم" },
      body: {
        en: "The Grand Egyptian Museum is a short drive from the hotel. The colossal Ramesses II stands in its atrium, and all of Tutankhamun's treasures are finally shown together, so we book the first entry of the day. In the afternoon we cross the city: the ninth-century mosque of Ibn Tulun, Al-Azhar, founded by the Fatimids, and the Khan el-Khalili bazaar at dusk, next to the Al-Hussein Mosque.",
        fa: "موزهٔ بزرگ مصر تا هتل راهی نیست. تندیس عظیم رامسس دوم در سرسرای آن ایستاده و گنجینهٔ توت‌عنخ‌آمون بالاخره یک‌جا به نمایش درآمده، برای همین نوبت اول صبح را می‌گیریم. بعدازظهر به آن سوی شهر می‌رویم: مسجد ابن‌طولون از قرن نهم میلادی، الازهر که یادگار فاطمیان است، و غروب بازار خان‌الخلیلی، در همسایگی مسجد الحسین که زائران ایرانی آن را با رأس‌الحسین می‌شناسند.",
      },
      stops: [
        { name: { en: "Grand Egyptian Museum", fa: "موزهٔ بزرگ مصر" }, coords: { lat: 29.9946, lng: 31.12 } },
        { name: { en: "Ibn Tulun Mosque", fa: "مسجد ابن‌طولون" }, coords: { lat: 30.0287, lng: 31.2495 } },
        { name: { en: "Al-Azhar Mosque", fa: "مسجد الازهر" }, coords: { lat: 30.0456, lng: 31.2627 } },
        { name: { en: "Khan el-Khalili", fa: "خان‌الخلیلی" }, coords: { lat: 30.0475, lng: 31.2623 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-cairo-giza-view",
      photoId: "dest-cairo-giza-landmark",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "Luxor: the Valley of the Kings and Karnak", fa: "اقصر: درهٔ شاهان و کرنک" },
      body: {
        en: "This is the hard day. An early flight to Luxor, about an hour. On the west bank we go down into three royal tombs in the Valley of the Kings while it's cool, then see Hatshepsut's terraced temple and the Colossi of Memnon. After lunch, the east bank: the forest of 134 columns at Karnak, and Luxor Temple as the lights come on. Then an hour's drive south to Esna, where the dahabiya is waiting with dinner. From tomorrow, the pace is the river's.",
        fa: "امروز روز سخت سفر است. صبح زود پرواز یک‌ساعته به اقصر. در ساحل غربی تا هوا خنک است وارد سه مقبرهٔ شاهی در درهٔ شاهان می‌شویم و بعد معبد پلکانی هتشپسوت و تندیس‌های ممنون را می‌بینیم. بعد از ناهار به ساحل شرقی می‌رویم: جنگل ۱۳۴ ستونی کرنک و معبد اقصر، وقتی چراغ‌هایش روشن می‌شود. بعد یک ساعت راه تا اسنا، جایی که ذهبیه با شام منتظر است. از فردا آهنگ سفر را رود تعیین می‌کند.",
      },
      stops: [
        { name: { en: "Valley of the Kings", fa: "درهٔ شاهان" }, coords: { lat: 25.7402, lng: 32.6014 } },
        { name: { en: "Temple of Hatshepsut", fa: "معبد هتشپسوت" }, coords: { lat: 25.7382, lng: 32.6065 } },
        { name: { en: "Colossi of Memnon", fa: "تندیس‌های ممنون" }, coords: { lat: 25.7205, lng: 32.6104 } },
        { name: { en: "Karnak", fa: "کرنک" }, coords: { lat: 25.7188, lng: 32.6573 } },
        { name: { en: "Luxor Temple", fa: "معبد اقصر" }, coords: { lat: 25.6995, lng: 32.6391 } },
        { name: { en: "Esna", fa: "اسنا" }, coords: { lat: 25.2934, lng: 32.554 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-nile-dahabiya",
      photoId: "dest-cairo-giza-landmark",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "Esna, and the first day under sail", fa: "اسنا و نخستین روز زیر بادبان" },
      body: {
        en: "In the morning, the Temple of Khnum, in the middle of Esna and about nine metres below the modern street. Its columned hall has recently been cleaned, and the colours of the ceiling are back. Then the sails go up, and the north wind carries the boat south against the current. We stop at El Kab, whose rock tombs the big ships pass without stopping, and moor for the night at a quiet bank.",
        fa: "صبح معبد خنوم را می‌بینیم، وسط شهر اسنا و حدود نُه متر پایین‌تر از خیابان امروزی. تالار ستون‌دارش را تازه پاک کرده‌اند و رنگ‌های سقف برگشته است. بعد بادبان‌ها بالا می‌رود و باد شمال قایق را خلاف جریان آب به جنوب می‌برد. در الکاب پیاده می‌شویم و مقبره‌های صخره‌ای‌اش را می‌بینیم که کشتی‌های بزرگ بی‌توقف از کنارش می‌گذرند، و شب کنار ساحلی خلوت لنگر می‌اندازیم.",
      },
      stops: [
        { name: { en: "Temple of Khnum, Esna", fa: "معبد خنوم، اسنا" }, coords: { lat: 25.2921, lng: 32.553 } },
        { name: { en: "El Kab", fa: "الکاب" }, coords: { lat: 25.1186, lng: 32.7983 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-nile-dahabiya",
      photoId: "dest-cairo-giza-nature",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Edfu and the quarries of Gebel el-Silsila", fa: "ادفو و معدن‌های سنگ جبل‌السلسله" },
      body: {
        en: "We're at Edfu's Temple of Horus early, ahead of the groups from the big ships. Built between 237 and 57 BC, it's the best preserved temple in Egypt, roof and sanctuary still in place. The afternoon is for the deck and the riverbanks. By evening we moor under the sandstone cliffs of Gebel el-Silsila, where quarrymen cut the stone for Karnak and left their marks on the walls. Dinner is on deck, with the stars out.",
        fa: "صبح زود، پیش از گروه‌های کشتی‌های بزرگ، به معبد هوروس در ادفو می‌رسیم. بین ۲۳۷ تا ۵۷ پیش از میلاد ساخته شده و سالم‌ترین معبد مصر است؛ سقف و اتاق مقدسش هنوز سر جایشان‌اند. بعدازظهر مال عرشه است و تماشای ساحل. غروب زیر صخره‌های ماسه‌سنگی جبل‌السلسله لنگر می‌اندازیم، جایی که سنگ‌تراش‌ها سنگ کرنک را از آن بریدند و نشانشان هنوز روی دیوارها مانده. شام روی عرشه است، زیر ستاره‌ها.",
      },
      stops: [
        { name: { en: "Temple of Horus, Edfu", fa: "معبد هوروس، ادفو" }, coords: { lat: 24.978, lng: 32.8733 } },
        { name: { en: "Gebel el-Silsila", fa: "جبل‌السلسله" }, coords: { lat: 24.64, lng: 32.93 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-nile-dahabiya",
      photoId: "dest-cairo-giza-aerial",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Kom Ombo, Philae and the felucca at Aswan", fa: "کوم‌امبو، فیله و فلوکا در اسوان" },
      body: {
        en: "A morning's sail brings us to Kom Ombo, the double temple of Sobek the crocodile god and Horus the Elder, with mummified crocodiles in the small museum beside it. After lunch on board we go ahead by road to Aswan, about an hour, while the boat follows. A motorboat takes us to Philae, the temple of Isis, moved stone by stone in the 1970s to save it from the rising water. Late in the day you can take a felucca around Elephantine Island, and the last dinner is on board, moored at Aswan.",
        fa: "یک صبح کامل بادبان می‌کشیم تا کوم‌امبو، معبد دوگانهٔ سوبک، خدای تمساح، و هوروس بزرگ، با تمساح‌های مومیایی در موزهٔ کوچک کنارش. بعد از ناهار روی قایق، با خودرو جلوتر به اسوان می‌رویم، حدود یک ساعت، و قایق پشت سرمان می‌آید. با قایق موتوری به فیله می‌رسیم، معبد ایزیس که دههٔ ۱۹۷۰ میلادی سنگ‌به‌سنگ جابه‌جا شد تا زیر آب نرود. آخر روز می‌توانید با فلوکا دور جزیرهٔ الفانتین بچرخید و آخرین شام را روی قایق می‌خوریم که حالا در اسوان پهلو گرفته.",
      },
      stops: [
        { name: { en: "Kom Ombo", fa: "کوم‌امبو" }, coords: { lat: 24.452, lng: 32.9283 } },
        { name: { en: "Philae", fa: "فیله" }, coords: { lat: 24.0255, lng: 32.8844 } },
        { name: { en: "Elephantine Island, Aswan", fa: "جزیرهٔ الفانتین، اسوان" }, coords: { lat: 24.085, lng: 32.887 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-nile-dahabiya",
      photoId: "dest-cairo-giza-nature",
      optionalExtraIds: ["ext-felucca-aswan"],
    },
    {
      day: 8,
      title: { en: "Abu Simbel at dawn, and the flight back to Cairo", fa: "ابوسمبل در سپیده‌دم و پرواز به قاهره" },
      body: {
        en: "The minibus leaves at about four in the morning, with breakfast in a box: some 280 kilometres and three hours across the desert. Ramesses II had these temples cut into the cliff about 3,200 years ago, and in the 1960s they were sawn into blocks and rebuilt above the waters of Lake Nasser. We're back in Aswan by early afternoon for lunch and the flight to Cairo, about an hour and a half. Book your flight home for after ten at night, or stay on in Cairo.",
        fa: "مینی‌بوس حدود ساعت چهار صبح با صبحانهٔ جعبه‌ای راه می‌افتد: حدود ۲۸۰ کیلومتر و سه ساعت در بیابان. این معبدها را حدود ۳۲۰۰ سال پیش به فرمان رامسس دوم در دل صخره تراشیدند و در دههٔ ۱۹۶۰ میلادی قطعه‌قطعه بریدند و بالاتر از آب دریاچهٔ ناصر از نو ساختند. اول بعدازظهر در اسوانیم، برای ناهار و پرواز حدود یک ساعت و نیمه به قاهره. پرواز برگشت به خانه را بعد از ساعت ده شب بگیرید یا یک شب بیشتر در قاهره بمانید.",
      },
      stops: [
        { name: { en: "Abu Simbel", fa: "ابوسمبل" }, coords: { lat: 22.3372, lng: 31.6258 } },
        { name: { en: "Aswan Airport", fa: "فرودگاه اسوان" }, coords: { lat: 23.9644, lng: 32.82 } },
        { name: { en: "Cairo Airport", fa: "فرودگاه قاهره" }, coords: { lat: 30.1219, lng: 31.4056 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: null,
      photoId: "dest-cairo-giza-aerial",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Seven nights: three in a hotel in Giza with a view of the Pyramids and four in a cabin on a dahabiya", fa: "هفت شب: سه شب در هتلی در جیزه رو به اهرام و چهار شب در کابین ذهبیه" },
    { en: "The flights from Cairo to Luxor and from Aswan to Cairo", fa: "پروازهای داخلی قاهره به اقصر و اسوان به قاهره" },
    { en: "A licensed Egyptologist guide for the whole trip", fa: "راهنمای رسمی مصرشناس در تمام سفر" },
    { en: "Seven breakfasts, seven lunches and five dinners", fa: "هفت صبحانه، هفت ناهار و پنج شام" },
    { en: "Entry to every site on the itinerary, with three tombs in the Valley of the Kings", fa: "ورودی همهٔ جاهایی که در برنامه آمده، با سه مقبره در درهٔ شاهان" },
    { en: "All road transfers, including Luxor to Esna and Aswan to Abu Simbel", fa: "همهٔ جابه‌جایی‌های زمینی، از جمله اقصر به اسنا و اسوان به ابوسمبل" },
  ],
  exclusions: [
    { en: "International flights to and from Cairo", fa: "بلیت پرواز بین‌المللی تا قاهره و برگشت" },
    { en: "Egyptian visa fees", fa: "هزینهٔ ویزای مصر" },
    { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    { en: "Separately ticketed tombs such as Tutankhamun's and Seti I's, and the felucca", fa: "مقبره‌هایی که بلیت جدا دارند، مثل توت‌عنخ‌آمون و سِتی اول، و فلوکا" },
    { en: "Drinks with meals, tips and personal shopping", fa: "نوشیدنی همراه غذا، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "What is a dahabiya, and does it really sail?", fa: "ذهبیه چیست و واقعاً با بادبان می‌رود؟" },
      a: {
        en: "It's a wooden sailing boat with a handful of cabins, the way travellers have gone up the Nile since the 19th century. We head south because the north wind blows that way. When the wind drops, a small tug keeps us on time. Because it's small, it can moor at places a cruise ship can't.",
        fa: "قایقی چوبی و بادبانی با چند کابین، همان که از قرن نوزدهم میلادی مسافرها با آن نیل را بالا می‌رفتند. رو به جنوب می‌رویم چون باد شمال از همین طرف می‌وزد. اگر باد افتاد، یدک‌کش کوچکی کمک می‌کند تا از برنامه عقب نمانیم. چون کوچک است، جاهایی پهلو می‌گیرد که کشتی‌های بزرگ نمی‌توانند.",
      },
    },
    {
      q: { en: "Do I need a visa for Egypt?", fa: "با گذرنامهٔ ایرانی می‌شود به مصر رفت؟" },
      a: {
        en: "Almost everyone does. Many nationalities can get one online or on arrival; others must apply in advance. Tell us your passport and we'll confirm the route before you pay.",
        fa: "بله، ولی این مسیر زمان می‌برد. گذرنامهٔ ایرانی پیش از سفر ویزا می‌خواهد و این ویزا با تأیید امنیتی از قاهره صادر می‌شود. پرونده را ما راه می‌اندازیم و نتیجه‌اش دست ما نیست، پس چند ماه زودتر شروع کنید و تا جواب نیامده بلیت غیرقابل‌استرداد نخرید. پیش از پرداخت وضعیت روز را به شما می‌گوییم. پرواز را معمولاً از استانبول یا دبی به قاهره می‌گیرند.",
      },
    },
    {
      q: { en: "How early is the start for Abu Simbel, and can I skip it?", fa: "حرکت به ابوسمبل چقدر زود است؟ می‌شود نرفت؟" },
      a: {
        en: "We leave at about four, and we're back by early afternoon. If you'd rather skip it, you can sleep late on board and we'll take you to the flight. If you're lucky with dates, the sun reaches the statues deep inside on or about 22 February and 22 October, and the crowds come for it.",
        fa: "حدود ساعت چهار صبح راه می‌افتیم و اول بعدازظهر برمی‌گردیم. اگر نخواهید بیایید، صبح را روی قایق می‌خوابید و سر وقت به پرواز می‌رسانیمتان. اگر تاریخ‌تان با حدود ۳ اسفند یا ۳۰ مهر یکی بیفتد، آفتاب تا تندیس‌های ته معبد می‌رسد و البته جمعیت هم برای همین می‌آید.",
      },
    },
    {
      q: { en: "Is the food halal?", fa: "غذا حلال است؟" },
      a: {
        en: "Yes, in Egypt it's the default, on the boat and on land. The cook on the dahabiya will happily make vegetarian dishes if you tell us beforehand.",
        fa: "بله. در مصر غذا حلال است، چه روی قایق و چه در خشکی. اگر غذای گیاهی می‌خواهید، پیش از سفر بگویید تا آشپز ذهبیه بداند.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required for most travellers. Drink bottled water, peel your fruit and don't swim in the Nile. We only run this trip from October to April, because Aswan often passes 40°C in summer. Winter nights on the water are chilly.",
      fa: "برای بیشتر مسافرها واکسن خاصی لازم نیست. آب بطری بخورید، میوه را پوست بگیرید و در نیل شنا نکنید. این سفر را فقط از مهر تا اوایل اردیبهشت برگزار می‌کنیم، چون تابستان اسوان خیلی وقت‌ها از ۴۰ درجه می‌گذرد. شب‌های زمستان روی آب سرد است.",
    },
    packing: [
      { en: "A hat, sunglasses and sunscreen, in any month", fa: "کلاه، عینک آفتابی و کرم ضدآفتاب، در هر ماهی" },
      { en: "Light long sleeves, for the sun and for the mosques, and a scarf for women", fa: "لباس نازک آستین‌بلند برای آفتاب و مسجدها و روسری برای خانم‌ها" },
      { en: "A warm layer for the deck at night and the early start for Abu Simbel", fa: "لباس گرم برای عرشه در شب و صبح زود ابوسمبل" },
      { en: "Small notes in Egyptian pounds or US dollars for tips", fa: "اسکناس خرد پوند مصر یا دلار برای انعام؛ کارت‌های ایرانی کار نمی‌کنند، پس یورو یا دلار نقد بیاورید" },
    ],
    customs: [
      { en: "Small tips, called baksheesh, are part of daily life: keep some small notes handy.", fa: "انعام کوچک یا بخشش اینجا بخشی از زندگی روزمره است؛ چند اسکناس خرد دم دست داشته باشید." },
      { en: "Photography inside some tombs needs its own ticket. Your guide will tell you which.", fa: "عکس گرفتن در بعضی مقبره‌ها بلیت جدا می‌خواهد. راهنما می‌گوید کجا." },
      { en: "In mosques, take off your shoes and cover your shoulders and knees. Women also cover their hair.", fa: "در مسجد کفش‌ها را درمی‌آوریم و شانه و زانو را می‌پوشانیم. خانم‌ها موهایشان را هم می‌پوشانند." },
    ],
    connectivity: {
      en: "Buy a local SIM at Cairo Airport: your guide will help. On the river the signal comes and goes, and the boat's wi-fi is not to be relied on. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "در فرودگاه قاهره سیم‌کارت می‌گیریم و راهنما کمکتان می‌کند. روی رود آنتن می‌رود و می‌آید و به وای‌فای قایق نمی‌شود تکیه کرد. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Egypt Tour: Pyramids, Dahabiya and Abu Simbel in 8 Days",
      fa: "تور مصر: اهرام، ذهبیه و ابوسمبل در هشت روز",
    },
    description: {
      en: "A small-group tour of Egypt with an Egyptologist guide: Giza, the Grand Egyptian Museum, the Valley of the Kings, four nights on a dahabiya and Abu Simbel, from October to April.",
      fa: "سفری با گروه کوچک و راهنمای مصرشناس: جیزه، موزهٔ بزرگ مصر، درهٔ شاهان، چهار شب روی ذهبیه و ابوسمبل، از مهر تا اوایل اردیبهشت، با پیگیری ویزای مصر.",
    },
  },
}
