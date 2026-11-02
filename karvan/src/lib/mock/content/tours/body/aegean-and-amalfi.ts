import type { TourBody } from "@/lib/schemas/catalog"

export const aegeanAndAmalfiBody: TourBody = {
  highlights: [
    {
      text: { en: "The rim path from Fira to Imerovigli, with the caldera 300 metres below", fa: "راه لبهٔ دهانه از فیرا تا ایمروویگلی، با ۳۰۰ متر پرتگاه تا آب" },
      photoId: "dest-santorini-landmark",
    },
    {
      text: { en: "A small boat to the black island of Nea Kameni and a swim in warm water", fa: "قایقی کوچک تا جزیرهٔ سیاه نئا کامنی و شنا در آب گرم" },
      photoId: "dest-santorini-aerial",
    },
    {
      text: { en: "Wagner's garden at Villa Rufolo and the row of marble busts at Villa Cimbrone", fa: "باغ واگنر در ویلا روفولو و ردیف نیم‌تنه‌های مرمری ویلا چیمبرونه" },
      photoId: "dest-amalfi-coast-landmark",
    },
    {
      text: { en: "Positano first seen from the water, the way it should be", fa: "پوزیتانو، اول از روی آب؛ بهترین نگاه به این شهر همین است" },
      photoId: "dest-amalfi-coast-cover",
    },
  ],
  designerNote: {
    en: "Couples tell me the one thing they'd skip in Oia is the sunset crowd, so these days run the other way: the rim path in the morning, the boat at noon, dinner once the lanes have emptied. The one hard day is the flight, and I'd rather say so now. After that you're in Ravello, where nothing starts before nine unless you ask.",
    fa: "زوج‌هایی که برمی‌گردند می‌گویند تنها چیزی که از اویا دلشان نمی‌خواست تکرار شود، شلوغی غروب بود. برای همین این برنامه برعکس چیده شده: صبح لبهٔ دهانه، ظهر قایق، شام وقتی کوچه‌ها خلوت شده‌اند. تنها روز سخت، روز پرواز است و ترجیح می‌دهم همین حالا بگویم. بعدش در راولو هستید و جز به خواست خودتان هیچ برنامه‌ای پیش از ساعت نُه شروع نمی‌شود.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Santorini", fa: "رسیدن به سانتورینی" },
      body: {
        en: "We meet you at the airport and drive across the island to Oia, about half an hour. Your suite is a few minutes' walk from the old castle where everyone gathers for the sunset. Go if you like company. We'd rather book you a table on a terrace further along the rim, with the same sky and room to talk.",
        fa: "در فرودگاه به استقبالتان می‌آییم و حدود نیم ساعت جزیره را طی می‌کنیم تا اویا. سوئیت شما چند دقیقه با قلعهٔ قدیمی فاصله دارد، همان‌جا که برای غروب همه جمع می‌شوند. اگر شلوغی را دوست دارید، بروید. ما ترجیح می‌دهیم میزی روی تراسی کمی آن‌طرف‌تر برایتان رزرو کنیم، با همان آسمان و جایی برای حرف زدن.",
      },
      stops: [
        { name: { en: "Santorini Airport", fa: "فرودگاه سانتورینی" }, coords: { lat: 36.3992, lng: 25.4793 } },
        { name: { en: "Oia Castle", fa: "قلعهٔ اویا" }, coords: { lat: 36.4612, lng: 25.3727 } },
      ],
      meals: ["dinner"],
      stayId: "sty-santorini-oia-suites",
      photoId: "dest-santorini-street",
      optionalExtraIds: [],
    },
    {
      day: 2,
      title: { en: "The caldera path, Fira to Imerovigli", fa: "راه لبهٔ دهانه، از فیرا تا ایمروویگلی" },
      body: {
        en: "We drive to Fira after breakfast and walk north along the rim: about 3 km, an hour at an easy pace, with the cliffs falling 300 metres to the water on your left. Past Firostefani the path reaches Imerovigli and the rock of Skaros, which once held a medieval castle. Lunch is here. The afternoon is yours, and this is a good evening for the sunset cruise if you've added it.",
        fa: "بعد از صبحانه به فیرا می‌رویم و لبهٔ دهانه را به سمت شمال پیاده طی می‌کنیم: حدود سه کیلومتر، یک ساعتی با قدم‌های آرام، با صخره‌هایی که سمت چپتان ۳۰۰ متر تا دریا پایین می‌روند. از فیروستفانی که بگذریم به ایمروویگلی و صخرهٔ اسکاروس می‌رسیم که در سده‌های میانه قلعه‌ای بر آن بود. ناهار همین‌جاست. عصر مال خودتان است و اگر گشت قایقی غروب را اضافه کرده‌اید، امشب وقت خوبی است.",
      },
      stops: [
        { name: { en: "Fira", fa: "فیرا" }, coords: { lat: 36.4166, lng: 25.4316 } },
        { name: { en: "Firostefani", fa: "فیروستفانی" }, coords: { lat: 36.424, lng: 25.429 } },
        { name: { en: "Skaros Rock, Imerovigli", fa: "صخرهٔ اسکاروس، ایمروویگلی" }, coords: { lat: 36.4319, lng: 25.418 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-santorini-oia-suites",
      photoId: "dest-santorini-landmark",
      optionalExtraIds: ["ext-sunset-cruise-santorini"],
    },
    {
      day: 3,
      title: { en: "Akrotiri and the island's vines", fa: "آکروتیری و تاک‌های جزیره" },
      body: {
        en: "Akrotiri first: a Bronze Age town buried by the eruption of about 1600 BC, its lanes and upper floors still standing under a modern roof. Then the red cliffs at Red Beach, seen from the path, and lunch at a family winery near Megalochori, where the vines are wound into low baskets against the wind. On the way back, Pyrgos, the old village on the hill.",
        fa: "اول آکروتیری: شهری از عصر مفرغ که فوران حدود ۱۶۰۰ پیش از میلاد دفنش کرد و کوچه‌ها و طبقه‌های بالایش هنوز زیر سقفی تازه سر پا مانده‌اند. بعد صخره‌های سرخ ساحل قرمز و ناهار در تاکستانی خانوادگی نزدیک مگالوخوری؛ اینجا تاک را مثل سبد دور خودش می‌پیچند تا باد به خوشه‌ها آسیب نزند. اگر شراب نمی‌نوشید، از قبل به میزبان می‌گوییم و ناهار بی‌شراب هم همان‌قدر خوب است. در راه برگشت سری به پیرگوس می‌زنیم، روستای قدیمی روی تپه.",
      },
      stops: [
        { name: { en: "Akrotiri", fa: "آکروتیری" }, coords: { lat: 36.3517, lng: 25.4033 } },
        { name: { en: "Red Beach", fa: "ساحل قرمز" }, coords: { lat: 36.3489, lng: 25.3946 } },
        { name: { en: "Megalochori", fa: "مگالوخوری" }, coords: { lat: 36.3692, lng: 25.4267 } },
        { name: { en: "Pyrgos", fa: "پیرگوس" }, coords: { lat: 36.3833, lng: 25.45 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-santorini-oia-suites",
      photoId: "dest-santorini-food",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "A day on the caldera by boat", fa: "یک روز با قایق در دهانهٔ آتشفشان" },
      body: {
        en: "A small boat from Ammoudi, the fishing harbour below Oia, takes you to Nea Kameni, the black volcanic island in the middle of the caldera, for a short climb to its steaming craters. Then a swim in the warm, rust-coloured water off Palea Kameni, and across to Thirassia for grilled fish. The sea is cool at the start and end of the season, so bring a jacket for the ride back.",
        fa: "قایقی کوچک از آمودی، بندر ماهیگیری پایین اویا، شما را به نئا کامنی می‌برد؛ جزیره‌ای سیاه در میانهٔ دهانه که پیاده تا دهانه‌های کوچک بخارآلودش بالا می‌رویم. بعد شنا در آب گرم و زنگاری کنار پالئا کامنی و رفتن به تیراسیا برای ماهی کبابی. اول و آخر فصل دریا خنک است، پس برای برگشت کاپشنی همراه بیاورید.",
      },
      stops: [
        { name: { en: "Ammoudi Bay", fa: "خلیج آمودی" }, coords: { lat: 36.4625, lng: 25.3725 } },
        { name: { en: "Nea Kameni", fa: "نئا کامنی" }, coords: { lat: 36.4045, lng: 25.396 } },
        { name: { en: "Palea Kameni", fa: "پالئا کامنی" }, coords: { lat: 36.3975, lng: 25.376 } },
        { name: { en: "Thirassia", fa: "تیراسیا" }, coords: { lat: 36.435, lng: 25.345 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-santorini-oia-suites",
      photoId: "dest-santorini-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "Santorini to Naples, and up to Ravello", fa: "از سانتورینی تا ناپل و بالا تا راولو" },
      body: {
        en: "A morning flight to Naples, direct on some days of the season and through Athens on others, so this is mostly a travel day. A car meets you at Naples, takes the motorway past Vesuvius, climbs over the Chiunzi pass and comes down to Ravello about an hour and a half later. Dinner on the villa's terrace, some 350 metres above the sea.",
        fa: "صبح به ناپل پرواز می‌کنیم؛ بعضی روزهای فصل پرواز مستقیم هست و بقیهٔ روزها از آتن می‌گذرد، پس امروز بیشتر در راهیم. در ناپل خودرویی منتظرتان است که از اتوبان کنار کوه وزوو می‌گذرد، از گردنهٔ کیونتسی بالا می‌رود و حدود یک ساعت و نیم بعد به راولو می‌رسد. شام روی تراس ویلا، حدود ۳۵۰ متر بالاتر از دریا.",
      },
      stops: [
        { name: { en: "Santorini Airport", fa: "فرودگاه سانتورینی" }, coords: { lat: 36.3992, lng: 25.4793 } },
        { name: { en: "Naples Airport", fa: "فرودگاه ناپل" }, coords: { lat: 40.886, lng: 14.2908 } },
        { name: { en: "Ravello", fa: "راولو" }, coords: { lat: 40.6492, lng: 14.6117 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-amalfi-ravello-villa",
      photoId: "dest-amalfi-coast-aerial",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Ravello on foot", fa: "راولو، پیاده" },
      body: {
        en: "Cars stop at the edge of the old town, so today is on foot and the distances are short. First Villa Rufolo, with its thirteenth-century cloister and terraced gardens, where Wagner came in 1880 and said he had found the magic garden for Parsifal. Lunch among the lemon terraces. Late in the afternoon, the belvedere at Villa Cimbrone, a line of marble busts with nothing behind them but air.",
        fa: "خودروها بیرون بافت قدیم می‌مانند، پس امروز پیاده‌ایم و راه‌ها کوتاه است. اول ویلا روفولو با صحن ستون‌دار سدهٔ سیزدهم میلادی و باغ‌های پلکانی‌اش؛ واگنر سال ۱۸۸۰ میلادی به اینجا آمد و گفت باغ جادویی اپرای پارسیفال را پیدا کرده است. ناهار میان باغ‌های لیمو. نزدیک غروب به مهتابی ویلا چیمبرونه می‌رویم، با ردیفی از نیم‌تنه‌های مرمری که پشتشان فقط هواست.",
      },
      stops: [
        { name: { en: "Villa Rufolo", fa: "ویلا روفولو" }, coords: { lat: 40.6489, lng: 14.6124 } },
        { name: { en: "Villa Cimbrone", fa: "ویلا چیمبرونه" }, coords: { lat: 40.6427, lng: 14.613 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-amalfi-ravello-villa",
      photoId: "dest-amalfi-coast-landmark",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Amalfi and Atrani", fa: "آمالفی و آترانی" },
      body: {
        en: "Down the hairpins to Amalfi, once a sea republic that traded with Constantinople. The cathedral stands at the top of 62 steps. Inland, the Valle dei Mulini still has the paper mills that made the town rich, and one of them is now a museum. After lunch, ten minutes on foot through the tunnel to Atrani, a village small enough to take in from one café chair.",
        fa: "از پیچ‌های جاده پایین می‌رویم تا آمالفی، شهری که زمانی جمهوری دریایی بود و با قسطنطنیه داد و ستد داشت. کلیسای جامع بالای ۶۲ پله ایستاده است. کمی دورتر از ساحل، در درهٔ آسیاب‌ها، هنوز کارگاه‌های کاغذسازی‌ای را می‌بینید که شهر را پولدار کردند و یکی از آن‌ها حالا موزه است. بعد از ناهار، ده دقیقه‌ای از تونل پیاده می‌رویم تا آترانی؛ روستایی آن‌قدر کوچک که همه‌اش را از یک صندلی کافه می‌شود دید.",
      },
      stops: [
        { name: { en: "Amalfi Cathedral", fa: "کلیسای جامع آمالفی" }, coords: { lat: 40.6344, lng: 14.6027 } },
        { name: { en: "Paper Museum, Valle dei Mulini", fa: "موزهٔ کاغذ، درهٔ آسیاب‌ها" }, coords: { lat: 40.6388, lng: 14.6032 } },
        { name: { en: "Atrani", fa: "آترانی" }, coords: { lat: 40.6362, lng: 14.6091 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-amalfi-ravello-villa",
      photoId: "dest-amalfi-coast-street",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Positano by boat", fa: "پوزیتانو با قایق" },
      body: {
        en: "From about April to October the way to Positano is the ferry from Amalfi: roughly half an hour along the cliffs, with the road and its buses somewhere above you. The town falls down its hillside to the majolica dome of Santa Maria Assunta. Lunch by the water, a slow hour in the lanes, and the car back by the coast road for a last dinner in Ravello. If you'd rather have a private boat than the ferry, add it when you book. If the sea is rough the boats stop, and we drive both ways.",
        fa: "از حدود فروردین تا آبان، بهترین راه رفتن به پوزیتانو قایقی است که از آمالفی می‌رود: حدود نیم ساعت کنار صخره‌ها، با جاده و اتوبوس‌هایش جایی بالای سرتان. خانه‌های شهر از دامنهٔ کوه سرازیر می‌شوند تا گنبد کاشی‌کاری سانتا ماریا آسونتا. ناهار کنار آب، ساعتی بی‌عجله در کوچه‌ها و برگشت با خودرو از جادهٔ ساحلی برای شام آخر در راولو. اگر قایق اختصاصی را به قایق عمومی ترجیح می‌دهید، موقع رزرو اضافه‌اش کنید. دریا که ناآرام باشد قایق‌ها نمی‌روند و رفت را هم با خودرو می‌رویم.",
      },
      stops: [
        { name: { en: "Amalfi harbour", fa: "بندر آمالفی" }, coords: { lat: 40.633, lng: 14.6019 } },
        { name: { en: "Positano", fa: "پوزیتانو" }, coords: { lat: 40.6279, lng: 14.4855 } },
        { name: { en: "Ravello", fa: "راولو" }, coords: { lat: 40.6492, lng: 14.6117 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-amalfi-ravello-villa",
      photoId: "dest-amalfi-coast-cover",
      optionalExtraIds: ["ext-transfer-boat"],
    },
    {
      day: 9,
      title: { en: "Back to Naples", fa: "برگشت به ناپل" },
      body: {
        en: "A slow breakfast, then the drive to Naples Airport, about an hour and a half. With an evening flight there's time to stop at Pompeii on the way, right beside the motorway. Tell us when you book.",
        fa: "صبحانهٔ بی‌عجله و بعد حدود یک ساعت و نیم راه تا فرودگاه ناپل. اگر پروازتان عصر است، می‌شود در پمپئی توقف کرد که درست کنار اتوبان است. موقع رزرو بگویید.",
      },
      stops: [{ name: { en: "Naples Airport", fa: "فرودگاه ناپل" }, coords: { lat: 40.886, lng: 14.2908 } }],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-amalfi-coast-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Four nights in suites in Oia and four in a villa in Ravello", fa: "چهار شب در سوئیت‌های اویا و چهار شب در ویلایی در راولو" },
    { en: "The flight from Santorini to Naples, with a checked bag", fa: "پرواز سانتورینی به ناپل، همراه با چمدان" },
    { en: "A private guide and a car with driver on every day out", fa: "راهنما و خودرو با رانندهٔ اختصاصی در همهٔ روزهای برنامه" },
    { en: "Eight breakfasts, six lunches and three dinners", fa: "هشت صبحانه، شش ناهار و سه شام" },
    { en: "The boat day on the caldera and the ferry to Positano", fa: "روز قایق‌سواری در دهانهٔ آتشفشان و قایق پوزیتانو" },
    { en: "Entry to every site on the itinerary", fa: "ورودی همهٔ جاهایی که در برنامه آمده" },
    { en: "Airport meeting on Santorini and drop-off at Naples", fa: "استقبال در فرودگاه سانتورینی و بدرقه در فرودگاه ناپل" },
  ],
  exclusions: [
    { en: "International flights to Santorini and home from Naples", fa: "بلیت پرواز بین‌المللی تا سانتورینی و از ناپل تا خانه" },
    { en: "Schengen visa fees and travel insurance", fa: "هزینهٔ ویزای شنگن و بیمهٔ مسافرتی" },
    { en: "Local visitor taxes, charged per night and paid at the hotels", fa: "عوارض گردشگری محلی که شبانه حساب می‌شود و در هتل می‌پردازید" },
    { en: "Wine and other drinks with meals, tips and personal shopping", fa: "نوشیدنی همراه غذا، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "Is the flight from Santorini to Naples direct?", fa: "پرواز سانتورینی به ناپل مستقیم است؟" },
      a: {
        en: "On some days of the season it is, about two hours. On other days it connects through Athens and takes most of the day. We book it for you and tell you the times before you pay.",
        fa: "بعضی روزهای فصل بله، حدود دو ساعت. روزهای دیگر از آتن می‌گذرد و بیشتر روز را می‌گیرد. بلیت را ما می‌گیریم و پیش از پرداخت ساعت‌ها را به شما می‌گوییم.",
      },
    },
    {
      q: { en: "Do we need separate visas for Greece and Italy?", fa: "برای یونان و ایتالیا دو ویزا لازم است؟" },
      a: {
        en: "No. Both are in the Schengen area, so if you need a visa, one covers the trip. With four nights in each country, the application normally goes to the one you enter first, which is Greece.",
        fa: "نه. هر دو کشور عضو شنگن‌اند و یک ویزا کافی است. چون در هر کشور چهار شب می‌مانید، درخواست معمولاً به کشوری می‌رود که اول واردش می‌شوید، یعنی یونان. با گذرنامهٔ ایرانی نوبت سفارت زود پر می‌شود، پس دست‌کم سه ماه زودتر شروع کنید؛ درخواست را تا شش ماه پیش از سفر می‌پذیرند. برنامهٔ سفر و رزروها را برای پرونده آماده می‌کنیم.",
      },
    },
    {
      q: { en: "How do we get to Santorini?", fa: "از ایران چطور به سانتورینی برسیم؟" },
      a: {
        en: "Most people connect through Athens, and some European cities have direct flights in season. You fly home from Naples, so book your ticket with two different airports, not as a simple return.",
        fa: "معمولاً با یک توقف در استانبول یا دبی تا آتن و بعد پرواز کوتاه آتن به سانتورینی. برگشت از ناپل است، پس بلیت رفت و برگشت ساده نخرید و دو فرودگاه جدا انتخاب کنید.",
      },
    },
    {
      q: { en: "Do we have to keep to the timings?", fa: "حتماً باید طبق ساعت‌های برنامه جلو برویم؟" },
      a: {
        en: "No. The trip is private, so your guide and driver work to your clock. Only the flight and the boats keep their own times.",
        fa: "نه. سفر خصوصی است و راهنما و راننده با ساعت شما کار می‌کنند. فقط پرواز و قایق‌ها وقت خودشان را دارند.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required. Tap water on Santorini is not for drinking, so use bottled water there; in Ravello it's fine. The sun on the caldera is stronger than the wind lets you feel, and the rim path has little shade. A Schengen visa requires travel insurance with at least 30,000 euros of medical cover. The insurance we offer meets that.",
      fa: "واکسن خاصی لازم نیست. آب لوله‌کشی سانتورینی برای نوشیدن نیست و آنجا آب بطری می‌خوریم؛ در راولو مشکلی ندارد. باد نمی‌گذارد داغی آفتاب لبهٔ دهانه را حس کنید و سایه هم کم است، پس کرم ضدآفتاب فراموش نشود. برای ویزای شنگن، بیمهٔ مسافرتی با پوشش درمانی دست‌کم ۳۰ هزار یورو الزامی است. بیمه‌هایی که اینجا پیشنهاد می‌کنیم این شرط را دارند.",
    },
    packing: [
      { en: "Flat shoes with grip: the marble paths in Oia are polished and slippery", fa: "کفش تخت با کف مطمئن، چون سنگ‌فرش مرمری اویا لیز است" },
      { en: "A light jacket for the boat and for evenings in Ravello, which sits high", fa: "کاپشن نازک برای قایق و شب‌های راولو که ارتفاعش بالاست" },
      { en: "Swimwear, a sunhat and sunscreen", fa: "مایو، کلاه آفتابی و کرم ضدآفتاب" },
      { en: "Something to cover shoulders and knees in churches", fa: "لباسی که در کلیسا شانه و زانو را بپوشاند" },
      { en: "Some euros in cash for small places and tips", fa: "یورو نقد برای خرید و انعام، چون کارت بانکی ایرانی اینجا کار نمی‌کند؛ ۱۰ هزار یورو یا بیشتر را باید در گمرک اعلام کنید" },
    ],
    customs: [
      { en: "A good morning before you ask anything goes a long way: kalimera in Greece, buongiorno in Italy.", fa: "پیش از هر سؤالی سلام کنید؛ در یونان کالیمرا و در ایتالیا بونجورنو کار را راحت می‌کند." },
      { en: "Italian restaurants add a small cover charge for bread and the table. It's normal, and it isn't the tip.", fa: "رستوران‌های ایتالیا مبلغ کمی بابت نان و میز می‌گیرند که اسمش کوپرتوست؛ این انعام نیست و چانه هم نمی‌خواهد." },
      { en: "The white terraces of Oia are people's homes, so don't climb on them for a photo.", fa: "تراس‌های سفید اویا خانهٔ مردم است؛ برای عکس از دیوارشان بالا نروید." },
    ],
    connectivity: {
      en: "One European SIM or eSIM covers both Greece and Italy, and both stays have good Wi-Fi. The signal drops on some bends of the Amalfi road. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "یک سیم‌کارت یا ای‌سیم اروپایی هر دو کشور را پوشش می‌دهد و اینترنت هر دو اقامتگاه خوب است. رومینگ خط ایرانی گران تمام می‌شود. در بعضی پیچ‌های جادهٔ آمالفی آنتن می‌رود. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Santorini and Amalfi Coast Private Tour: 9 Days",
      fa: "تور خصوصی سانتورینی و ساحل آمالفی در نُه روز",
    },
    description: {
      en: "A private nine-day trip for couples: suites in Oia, a boat on the caldera, a villa in Ravello and Positano by ferry, with the flight from Santorini to Naples included.",
      fa: "سفری خصوصی و نُه‌روزه، مناسب ماه عسل: سوئیت در اویا، قایق در دهانهٔ آتشفشان، ویلا در راولو و پوزیتانو از راه دریا، همراه با پرواز سانتورینی به ناپل.",
    },
  },
}
