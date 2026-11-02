import type { TourBody } from "@/lib/schemas/catalog"

export const kyotoAutumnColoursBody: TourBody = {
  highlights: [
    {
      text: { en: "The vermilion gates of Fushimi Inari at first light, before the crowds", fa: "دروازه‌های نارنجی فوشیمی ایناری در سپیده‌دم، پیش از رسیدن جمعیت" },
      photoId: "dest-kyoto-landmark",
    },
    {
      text: { en: "Some 2,000 maples in the ravine under Tofuku-ji's Tsutenkyo bridge", fa: "حدود دو هزار درخت افرا در درهٔ زیر پل تسوتن‌کیو در توفوکوجی" },
      photoId: "dest-kyoto-nature",
    },
    {
      text: { en: "Kinkaku-ji when the gates open at nine, then the fifteen rocks of Ryoan-ji", fa: "کینکاکوجی ساعت نه صبح، وقتی تازه در را باز کرده‌اند، و بعد پانزده سنگ ریوآنجی" },
      photoId: "dest-kyoto-cover",
    },
    {
      text: { en: "Six nights in a ryokan in Higashiyama: tatami, yukata and kaiseki dinners", fa: "شش شب در ریوکانی در هیگاشیاما: تاتامی، یوکاتا و شام کایسکی" },
      photoId: "dest-kyoto-street",
    },
  ],
  designerNote: {
    en: "I went to Kyoto for the gardens and went back for the mornings. Every stop on this trip is timed around the coach parties: Fushimi Inari before seven, the bamboo before eight, Kinkaku-ji on the stroke of nine. Autumn is the city's busiest season, so those hours are most of what you're paying us for. Walk slowly and look up.",
    fa: "اولین بار برای باغ‌هایش به کیوتو رفتم و بعد برای صبح‌هایش برگشتم. ساعت هر جای این سفر را طوری چیده‌ایم که به اتوبوس‌های گردشگری نخورید: فوشیمی ایناری پیش از هفت، بامبوزار پیش از هشت، کینکاکوجی سر ساعت نه. پاییز شلوغ‌ترین فصل کیوتوست و فرق این سفر با بقیه در همین ساعت‌هاست. آهسته راه بروید و سرتان را بالا بگیرید.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Kyoto", fa: "رسیدن به کیوتو" },
      body: {
        en: "We meet you at Kansai Airport, near Osaka, and the express train reaches Kyoto in about 75 minutes. At the ryokan in Higashiyama you change into a cotton yukata and sit down to a first kaiseki dinner, many small plates in a slow order. After dark, a short walk to Yasaka Shrine, where the paper lanterns are lit, and back along the canal at Gion Shirakawa.",
        fa: "در فرودگاه کانسای، نزدیک اوساکا، منتظرتان هستیم و با قطار سریع در حدود ۷۵ دقیقه به کیوتو می‌رسیم. در ریوکان محلهٔ هیگاشیاما یوکاتای نخی می‌پوشید و اولین شام کایسکی را می‌خورید: بشقاب‌های کوچک، یکی‌یکی و با حوصله. هوا که تاریک شد، قدم‌زنان تا معبد یاساکا می‌رویم که فانوس‌های کاغذی‌اش روشن است و از کنار جوی آب گیون شیراکاوا برمی‌گردیم.",
      },
      stops: [
        { name: { en: "Kansai Airport", fa: "فرودگاه کانسای" }, coords: { lat: 34.432, lng: 135.2304 } },
        { name: { en: "Yasaka Shrine", fa: "معبد یاساکا" }, coords: { lat: 35.0037, lng: 135.7785 } },
        { name: { en: "Gion Shirakawa", fa: "گیون شیراکاوا" }, coords: { lat: 35.0052, lng: 135.7747 } },
      ],
      meals: ["dinner"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "Fushimi Inari at dawn, Tofuku-ji and Kiyomizu-dera", fa: "فوشیمی ایناری در سپیده‌دم، توفوکوجی و کیومیزودرا" },
      body: {
        en: "Fushimi Inari never closes, so we go at first light, when the only people on the path are a few runners and a priest with a broom. Thousands of vermilion gates climb the mountain, and we walk up to the Yotsutsuji crossroads for the view over the city. One stop down the train line is Tofuku-ji, where maples fill the ravine under the Tsutenkyo bridge. In the afternoon, the wooden stage of Kiyomizu-dera, 13 metres above the hillside and built without nails, and home through the old lanes of Sannenzaka.",
        fa: "فوشیمی ایناری هیچ‌وقت بسته نیست، پس با اولین روشنایی صبح می‌رویم، وقتی در مسیر فقط چند دونده‌اند و کاهنی که جارو می‌زند. هزاران دروازهٔ نارنجی از کوه بالا می‌روند و ما تا چهارراه یوتسوتسوجی می‌رویم که شهر از آنجا پیداست. یک ایستگاه آن‌طرف‌تر توفوکوجی است و افراهایی که درهٔ زیر پل تسوتن‌کیو را پر کرده‌اند. بعدازظهر سکوی چوبی کیومیزودرا را می‌بینیم که ۱۳ متر بالاتر از دامنه ایستاده و در ساختنش میخی به کار نرفته، و از کوچه‌های قدیمی سان‌نن‌زاکا برمی‌گردیم.",
      },
      stops: [
        { name: { en: "Fushimi Inari Taisha", fa: "فوشیمی ایناری" }, coords: { lat: 34.9671, lng: 135.7727 } },
        { name: { en: "Tofuku-ji", fa: "توفوکوجی" }, coords: { lat: 34.9767, lng: 135.7741 } },
        { name: { en: "Kiyomizu-dera", fa: "کیومیزودرا" }, coords: { lat: 34.9949, lng: 135.785 } },
        { name: { en: "Sannenzaka", fa: "سان‌نن‌زاکا" }, coords: { lat: 34.9966, lng: 135.7807 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Bamboo and moss in Arashiyama", fa: "بامبو و خزه در آراشیاما" },
      body: {
        en: "We reach the bamboo grove before eight, while you can still hear the stalks knock together. Tenryu-ji opens at half past eight: a Zen temple founded in 1339, with a garden that has kept its 14th-century shape. Lunch is shojin ryori, the meat-free food of Buddhist monks. In the afternoon we walk up to Jojakko-ji, a small temple of moss and maples on the slope of Mount Ogura, and finish at the Togetsukyo Bridge. Back at the ryokan, a second kaiseki dinner.",
        fa: "پیش از ساعت هشت به بامبوزار می‌رسیم، وقتی هنوز صدای به هم خوردن ساقه‌ها شنیده می‌شود. تنریوجی ساعت هشت‌ونیم باز می‌شود، معبدی ذن که سال ۱۳۳۹ میلادی بنا شد و باغش هنوز همان طرح قرن چهاردهم را دارد. ناهار شوجین ریوری است، غذای بی‌گوشت راهبان بودایی. بعدازظهر از دامنهٔ کوه اوگورا تا جوجاکوجی بالا می‌رویم، معبد کوچکی میان خزه و افرا، و روز را کنار پل توگتسوکیو تمام می‌کنیم. شب در ریوکان، دومین شام کایسکی.",
      },
      stops: [
        { name: { en: "Arashiyama Bamboo Grove", fa: "بامبوزار آراشیاما" }, coords: { lat: 35.017, lng: 135.6713 } },
        { name: { en: "Tenryu-ji", fa: "تنریوجی" }, coords: { lat: 35.0158, lng: 135.6741 } },
        { name: { en: "Jojakko-ji", fa: "جوجاکوجی" }, coords: { lat: 35.0222, lng: 135.6672 } },
        { name: { en: "Togetsukyo Bridge", fa: "پل توگتسوکیو" }, coords: { lat: 35.0129, lng: 135.6778 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-nature",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "The Golden Pavilion, the rock garden and Nishiki", fa: "کوشک طلایی، باغ سنگ و بازار نیشیکی" },
      body: {
        en: "Kinkaku-ji opens at nine, and we're at the gate when it does, to catch the gold leaf on still water. The pavilion you see was rebuilt in 1955, after a young monk burned the original. Twenty minutes on foot brings us to Ryoan-ji, where fifteen rocks sit in raked gravel and you can never see all of them at once. Lunch is at the counters of Nishiki Market, five covered blocks of pickles, tofu and knives. The afternoon is free, and a good one for a tea ceremony.",
        fa: "کینکاکوجی ساعت نه باز می‌شود و ما همان موقع دم در هستیم تا ورق طلا را روی آب آرام ببینیم. این بنا را در ۱۹۵۵ میلادی از نو ساخته‌اند، چون راهبی جوان بنای اصلی را آتش زد. بیست دقیقه پیاده‌روی تا ریوآنجی است: پانزده سنگ روی شن شانه‌کشیده که هیچ‌وقت نمی‌شود هر پانزده‌تا را با هم دید. ناهار را سر پیشخوان‌های بازار نیشیکی می‌خوریم، پنج راستهٔ سرپوشیده پر از ترشی و توفو و چاقو. بعدازظهر آزادید و وقت خوبی است برای مراسم چای.",
      },
      stops: [
        { name: { en: "Kinkaku-ji", fa: "کینکاکوجی (کوشک طلایی)" }, coords: { lat: 35.0394, lng: 135.7292 } },
        { name: { en: "Ryoan-ji", fa: "ریوآنجی" }, coords: { lat: 35.0345, lng: 135.7183 } },
        { name: { en: "Nishiki Market", fa: "بازار نیشیکی" }, coords: { lat: 35.005, lng: 135.7649 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-cover",
      optionalExtraIds: ["ext-tea-ceremony-kyoto"],
    },
    {
      day: 5,
      title: { en: "A day in Nara", fa: "یک روز در نارا" },
      body: {
        en: "An express train takes us to Nara in about 40 minutes. Todai-ji holds a bronze Buddha some 15 metres tall, in one of the largest wooden halls in the world. Deer wander Nara Park and bow for crackers. Then up the hill to Kasuga Taisha, with its thousands of stone and bronze lanterns under the cedars. We're back in Kyoto by late afternoon.",
        fa: "قطار سریع در حدود ۴۰ دقیقه به نارا می‌رسد. در تودایجی بودایی مفرغی به بلندی حدود ۱۵ متر نشسته است، در یکی از بزرگ‌ترین تالارهای چوبی دنیا. در پارک نارا گوزن‌ها آزادانه می‌گردند و برای بیسکویت سر خم می‌کنند. بعد از تپه بالا می‌رویم تا کاسوگا تایشا و هزاران فانوس سنگی و مفرغی‌اش زیر درخت‌های سرو. عصر دوباره در کیوتو هستیم.",
      },
      stops: [
        { name: { en: "Todai-ji", fa: "تودایجی" }, coords: { lat: 34.689, lng: 135.8398 } },
        { name: { en: "Nara Park", fa: "پارک نارا" }, coords: { lat: 34.6851, lng: 135.843 } },
        { name: { en: "Kasuga Taisha", fa: "کاسوگا تایشا" }, coords: { lat: 34.6813, lng: 135.8484 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-aerial",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "The Philosopher's Path and a last night in Pontocho", fa: "راه فیلسوف و شب آخر در پونتوچو" },
      body: {
        en: "We start at Ginkaku-ji, the Silver Pavilion, with its cone of raked sand, then walk south for two kilometres beside the canal on the Philosopher's Path. At the end of it is Eikan-do, with about 3,000 maples and, in a good year, some of the best colour in the city. Next door is Nanzen-ji, with its great gate and the brick aqueduct built through its grounds in 1890. The farewell dinner is in Pontocho, a narrow lane above the Kamo River.",
        fa: "از گینکاکوجی شروع می‌کنیم، معبد نقره‌ای با آن مخروط شنی‌اش، و دو کیلومتر کنار جوی آب، در راه فیلسوف، به سمت جنوب پیاده می‌رویم. آخر راه ایکان‌دو است با حدود سه هزار درخت افرا و در سال‌های خوب، از بهترین رنگ‌های شهر. کنارش نانزنجی است، با دروازهٔ بزرگ و آبراهی آجری که سال ۱۸۹۰ میلادی از میان محوطه‌اش گذراندند. شام خداحافظی را در کوچهٔ باریک پونتوچو می‌خوریم، بالای رود کامو.",
      },
      stops: [
        { name: { en: "Ginkaku-ji", fa: "گینکاکوجی" }, coords: { lat: 35.027, lng: 135.7982 } },
        { name: { en: "Philosopher's Path", fa: "راه فیلسوف" }, coords: { lat: 35.0228, lng: 135.7944 } },
        { name: { en: "Eikan-do", fa: "ایکان‌دو" }, coords: { lat: 35.0146, lng: 135.7945 } },
        { name: { en: "Nanzen-ji", fa: "نانزنجی" }, coords: { lat: 35.0113, lng: 135.7942 } },
        { name: { en: "Pontocho", fa: "پونتوچو" }, coords: { lat: 35.0057, lng: 135.7704 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-kyoto-higashiyama-ryokan",
      photoId: "dest-kyoto-nature",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Goodbye to Kyoto", fa: "خداحافظی با کیوتو" },
      body: {
        en: "A last Japanese breakfast and, if there's time, a last hot bath. We go with you to Kyoto Station and see you onto the train for Kansai Airport, about 75 minutes away.",
        fa: "آخرین صبحانهٔ ژاپنی و اگر وقت بود، یک حمام داغ دیگر. تا ایستگاه کیوتو همراهتان می‌آییم و سوار قطار فرودگاه کانسای می‌شوید که حدود ۷۵ دقیقه راه است.",
      },
      stops: [
        { name: { en: "Kyoto Station", fa: "ایستگاه کیوتو" }, coords: { lat: 34.9858, lng: 135.7588 } },
        { name: { en: "Kansai Airport", fa: "فرودگاه کانسای" }, coords: { lat: 34.432, lng: 135.2304 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-kyoto-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Six nights in a traditional ryokan in Higashiyama", fa: "شش شب اقامت در ریوکانی سنتی در محلهٔ هیگاشیاما" },
    { en: "A licensed guide for the whole trip, in English or Persian", fa: "راهنمای رسمی در تمام سفر، با توضیح به فارسی و انگلیسی" },
    { en: "All trains, buses and taxis in the programme, including Kansai Airport and Nara", fa: "همهٔ قطارها، اتوبوس‌ها و تاکسی‌های برنامه، از جمله مسیر فرودگاه کانسای و نارا" },
    { en: "Six breakfasts, five lunches and three dinners", fa: "شش صبحانه، پنج ناهار و سه شام" },
    { en: "Entry to every temple, shrine and garden on the itinerary", fa: "ورودی همهٔ معبدها و باغ‌هایی که در برنامه آمده" },
  ],
  exclusions: [
    { en: "International flights to and from Osaka", fa: "بلیت پرواز بین‌المللی تا اوساکا و برگشت" },
    { en: "Japanese visa fees, for travellers who need one", fa: "هزینهٔ ویزای ژاپن" },
    { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    { en: "Drinks with meals and personal shopping. Tipping isn't done in Japan.", fa: "نوشیدنی همراه غذا و خریدهای شخصی. در ژاپن انعام رسم نیست." },
  ],
  questions: [
    {
      q: { en: "When is the colour at its best?", fa: "رنگ پاییز کیوتو کی به اوج می‌رسد؟" },
      a: {
        en: "In most years Kyoto's maples peak from the middle of November into the first days of December, so a late November departure has the best odds, and the most people. In October the leaves are still mostly green, with the first touches of red, but the air is cool, the moss is at its best and the lanes are quieter. Nobody can promise the date: it moves by a week or more with the weather.",
        fa: "بیشتر سال‌ها افراهای کیوتو از نیمهٔ دوم آبان تا روزهای اول آذر به اوج می‌رسند، پس تورهای آخر آبان بهترین شانس را دارند و بیشترین جمعیت را هم. مهرماه برگ‌ها هنوز بیشتر سبزند و فقط کمی سرخی دیده می‌شود، در عوض هوا خنک است، خزه‌ها در بهترین حالشان هستند و کوچه‌ها خلوت‌ترند. تاریخ دقیق را کسی نمی‌تواند قول بدهد؛ بسته به هوا یکی دو هفته جابه‌جا می‌شود.",
      },
    },
    {
      q: { en: "Do I need a visa for Japan?", fa: "با گذرنامهٔ ایرانی ویزا لازم است؟" },
      a: {
        en: "Many nationalities, including most of Europe, enter Japan without a visa for a short stay. Others apply at a Japanese embassy, and we supply the itinerary and bookings they ask for. Tell us your passport when you enquire.",
        fa: "بله. مدارک برنامهٔ سفر و رزروها را ما آماده می‌کنیم و پرونده را به سفارت ژاپن در تهران می‌دهید. دست‌کم دو ماه زودتر شروع کنید. پرواز مستقیمی از ایران به ژاپن نیست؛ بیشتر همسفرها از دبی، دوحه یا استانبول به اوساکا می‌آیند.",
      },
    },
    {
      q: { en: "Can you cater for halal or no pork?", fa: "غذای حلال یا بدون گوشت خوک پیدا می‌شود؟" },
      a: {
        en: "Yes, with notice. Much Japanese cooking uses fish stock and a little rice wine, and ramen and gyoza usually mean pork. Tell us when you book and we'll brief the ryokan and each restaurant. Kyoto also has a handful of halal restaurants, and the lunch on Day 3 is vegetarian by nature.",
        fa: "بله، اگر از پیش بگویید. در آشپزی ژاپنی عصارهٔ ماهی و کمی شراب برنج زیاد به کار می‌رود و رامن و گیوزا هم معمولاً گوشت خوک دارند. موقع رزرو خبر بدهید تا با ریوکان و رستوران‌ها حرف بزنیم. کیوتو چند رستوران حلال هم دارد و ناهار روز سوم اصلاً گیاهی است.",
      },
    },
    {
      q: { en: "How much walking is there?", fa: "چقدر پیاده‌روی دارد؟" },
      a: {
        en: "Eight to twelve kilometres on most days, at an easy pace, with stairs at the temples. The climb at Fushimi Inari is the steepest part, and you can turn back at any point.",
        fa: "بیشتر روزها هشت تا دوازده کیلومتر، با قدم‌های آرام و کمی پله در معبدها. سربالایی فوشیمی ایناری از همه سخت‌تر است و هر جا خواستید می‌توانید برگردید.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required and tap water is safe everywhere. Early mornings in November can fall to about 5°C, while the afternoons stay mild.",
      fa: "واکسن خاصی لازم نیست و آب لوله‌کشی همه‌جا سالم است. صبح‌های زود در آبان و آذر هوا تا حدود ۵ درجه پایین می‌آید، ولی بعدازظهرها ملایم است.",
    },
    packing: [
      { en: "Shoes that slip off easily: they come off at every temple and at the ryokan", fa: "کفشی که راحت درآید، چون دم هر معبد و در ریوکان باید درش بیاورید" },
      { en: "Socks without holes, because people will see them", fa: "جوراب سالم، چون دیده می‌شود" },
      { en: "Layers for cold early starts and mild afternoons", fa: "لباس لایه‌لایه برای صبح‌های سرد و ظهرهای ملایم" },
      { en: "Some yen in cash for small temples, markets and buses", fa: "یورو یا دلار نقد برای تبدیل به ین؛ کارت‌های ایرانی آنجا کار نمی‌کنند و بازارها و معبدهای کوچک هم بیشتر نقد می‌گیرند" },
    ],
    customs: [
      { en: "Don't tip: staff may run after you to hand it back.", fa: "انعام ندهید؛ شاید دنبالتان بدوند تا پسش بدهند." },
      { en: "In Gion, don't photograph geiko and maiko without asking. Some private lanes there are now closed to visitors.", fa: "در گیون بی‌اجازه از گیشاها عکس نگیرید. بعضی کوچه‌های خصوصی این محله حالا به روی گردشگران بسته است." },
      { en: "Wash at the taps before you get into a shared bath. Baths are separate for men and women, and worn without clothes. If that's not for you, ask us about a private bath.", fa: "حمام مشترک ریوکان زنانه و مردانه جداست و بی‌لباس است. پیش از رفتن توی وان خودتان را زیر شیر بشویید. اگر راحت نیستید، بگویید تا حمام خصوصی برایتان بگیریم." },
    ],
    connectivity: {
      en: "The ryokan has wi-fi, and an e-SIM or a pocket modem keeps you connected outside it. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "ریوکان وای‌فای دارد و بیرون از آن با سیم‌کارت مجازی یا مودم جیبی وصل می‌مانید. فیلتری هم در کار نیست. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Kyoto Autumn Tour: Maples and Temples in 7 Days",
      fa: "تور پاییز کیوتو: افراها و معبدها در هفت روز",
    },
    description: {
      en: "A small-group autumn tour of Kyoto and Nara with a licensed guide: Fushimi Inari at dawn, Tofuku-ji's maples, Kinkaku-ji and six nights in a ryokan in Higashiyama.",
      fa: "سفری با گروه کوچک و راهنمای رسمی به کیوتو و نارا در پاییز: فوشیمی ایناری در سپیده‌دم، افراهای توفوکوجی، کینکاکوجی و شش شب در ریوکان، با پیگیری ویزای ژاپن.",
    },
  },
}
