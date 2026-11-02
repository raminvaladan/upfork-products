import type { TourBody } from "@/lib/schemas/catalog"

export const persianHeartlandBody: TourBody = {
  highlights: [
    {
      text: { en: "Morning light through the windows of Nasir al-Mulk", fa: "نور صبح از پشت ارسی‌های نصیرالملک" },
      photoId: "dest-shiraz-landmark",
    },
    {
      text: { en: "The Apadana stairway at Persepolis with an archaeologist-trained guide", fa: "پلکان آپادانا در تخت جمشید، با راهنمایی که باستان‌شناسی خوانده است" },
      photoId: "dest-shiraz-aerial",
    },
    {
      text: { en: "A night in a restored mud-brick house among the windcatchers of Yazd", fa: "شبی در خانه‌ای خشتی و بازسازی‌شده، میان بادگیرهای یزد" },
      photoId: "dest-yazd-street",
    },
    {
      text: { en: "Three unhurried days around Naqsh-e Jahan in Isfahan", fa: "سه روز بی‌عجله دور میدان نقش جهان" },
      photoId: "dest-isfahan-cover",
    },
  ],
  designerNote: {
    en: "I grew up an hour from Isfahan, and I still go back to it each spring. We built this trip around the times of day, not the list of sights: Nasir al-Mulk before the sun gets high, Hafez at dusk, the bridges after dark. Bring comfortable shoes and an empty stomach.",
    fa: "کودکی‌ام یک ساعت آن‌طرف‌تر از اصفهان گذشت و هنوز هر بهار برمی‌گردم. این سفر را بر اساس ساعت‌های روز چیده‌ایم، نه فهرست جاهای دیدنی: نصیرالملک پیش از بالا آمدن آفتاب، حافظیه هنگام غروب، پل‌ها وقتی هوا تاریک شده. کفش راحت بیاورید و شکم خالی.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Shiraz", fa: "رسیدن به شیراز" },
      body: {
        en: "We meet you at the airport and take you to a restored house in the old quarter. Once you've rested, a first short walk to the Vakil Bazaar and saffron ice cream, then dinner together.",
        fa: "در فرودگاه به استقبالتان می‌آییم و به خانه‌ای بازسازی‌شده در بافت قدیم می‌رویم. بعد از کمی استراحت، قدم‌زنی کوتاهی تا بازار وکیل و یک بستنی زعفرانی، و شام اول کنار هم.",
      },
      stops: [
        { name: { en: "Shiraz Airport", fa: "فرودگاه شیراز" }, coords: { lat: 29.5392, lng: 52.5898 } },
        { name: { en: "Vakil Bazaar", fa: "بازار وکیل" }, coords: { lat: 29.6099, lng: 52.54 } },
      ],
      meals: ["dinner"],
      stayId: "sty-shiraz-zand-house",
      photoId: "dest-shiraz-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "Coloured light and the poets of Shiraz", fa: "نور رنگی و شاعران شیراز" },
      body: {
        en: "An early start for Nasir al-Mulk, when the sun comes through the stained glass. After lunch, the cypress walks of Eram Garden, and at dusk the tomb of Hafez, where you can ask him a question the way Iranians do.",
        fa: "صبح زود به نصیرالملک می‌رویم، وقتی آفتاب از ارسی‌ها رد می‌شود. بعد از ناهار سروهای باغ ارم را می‌بینیم و غروب به حافظیه می‌رویم تا مثل همهٔ ایرانی‌ها فالی بگیریم.",
      },
      stops: [
        { name: { en: "Nasir al-Mulk Mosque", fa: "مسجد نصیرالملک" }, coords: { lat: 29.6083, lng: 52.5483 } },
        { name: { en: "Eram Garden", fa: "باغ ارم" }, coords: { lat: 29.6361, lng: 52.5256 } },
        { name: { en: "Tomb of Hafez", fa: "حافظیه" }, coords: { lat: 29.6255, lng: 52.5583 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-shiraz-zand-house",
      photoId: "dest-shiraz-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Persepolis, Naqsh-e Rostam and Pasargadae", fa: "تخت جمشید، نقش رستم و پاسارگاد" },
      body: {
        en: "We reach Persepolis at opening time and climb the Apadana stairway before the tour buses come. Then the royal tombs cut into the cliff at Naqsh-e Rostam, a picnic, and the plain stone tomb of Cyrus on the plateau at Pasargadae.",
        fa: "درست وقت باز شدن به تخت جمشید می‌رسیم و پیش از رسیدن اتوبوس‌ها از پلکان آپادانا بالا می‌رویم. بعد آرامگاه‌های صخره‌ای نقش رستم، ناهاری در هوای آزاد، و آرامگاه سنگی کوروش در دشت پاسارگاد.",
      },
      stops: [
        { name: { en: "Persepolis", fa: "تخت جمشید" }, coords: { lat: 29.9344, lng: 52.8914 } },
        { name: { en: "Naqsh-e Rostam", fa: "نقش رستم" }, coords: { lat: 29.9889, lng: 52.8747 } },
        { name: { en: "Pasargadae", fa: "پاسارگاد" }, coords: { lat: 30.2003, lng: 53.1794 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-shiraz-zand-house",
      photoId: "dest-shiraz-aerial",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "The road to Yazd, by way of an ancient cypress", fa: "راه یزد، از کنار سرو کهن ابرکوه" },
      body: {
        en: "A long, beautiful drive across the high plain. In Abarkuh we stop at a cypress thought to be more than four thousand years old, and at a domed ice house. We reach Yazd in time to see the windcatchers at sunset.",
        fa: "راهی طولانی و زیبا روی فلات. در ابرکوه کنار سروی می‌ایستیم که می‌گویند بیش از چهار هزار سال عمر دارد و یخدان گنبدی شهر را می‌بینیم. برای غروب و بادگیرها به یزد می‌رسیم.",
      },
      stops: [
        { name: { en: "Abarkuh Cypress", fa: "سرو ابرکوه" }, coords: { lat: 31.1256, lng: 53.2758 } },
        { name: { en: "Old Town of Yazd", fa: "بافت قدیم یزد" }, coords: { lat: 31.9017, lng: 54.3691 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-yazd-windcatcher-house",
      photoId: "dest-yazd-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "Yazd on foot", fa: "یزد، پیاده" },
      body: {
        en: "The tiled portal of the Jameh Mosque, the lanes of the old town, and the 33-metre windcatcher of Dolat-Abad. Late in the day we climb to the Towers of Silence, visit the fire temple, and end at a zurkhaneh in an old water reservoir.",
        fa: "سردر کاشی‌کاری مسجد جامع، کوچه‌های بافت قدیم و بادگیر ۳۳ متری باغ دولت‌آباد. آخر روز از دخمه‌ها بالا می‌رویم، آتشکده را می‌بینیم و شب را در زورخانه‌ای که روزگاری آب‌انبار بوده تمام می‌کنیم.",
      },
      stops: [
        { name: { en: "Jameh Mosque of Yazd", fa: "مسجد جامع یزد" }, coords: { lat: 31.9017, lng: 54.3691 } },
        { name: { en: "Dolat-Abad Garden", fa: "باغ دولت‌آباد" }, coords: { lat: 31.8979, lng: 54.3534 } },
        { name: { en: "Towers of Silence", fa: "دخمه‌های زرتشتیان" }, coords: { lat: 31.8417, lng: 54.3753 } },
        { name: { en: "Yazd Fire Temple", fa: "آتشکدهٔ یزد" }, coords: { lat: 31.8853, lng: 54.371 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-yazd-windcatcher-house",
      photoId: "dest-yazd-landmark",
      optionalExtraIds: ["ext-desert-night-yazd"],
    },
    {
      day: 6,
      title: { en: "Desert villages: Kharanaq, Chak Chak and Meybod", fa: "روستاهای کویر: خرانق، چک‌چک و میبد" },
      body: {
        en: "North into the desert: the empty mud-brick village of Kharanaq and its shaking minaret, then Chak Chak, a Zoroastrian shrine under a cliff where water drips from the rock. On the way back, the Narin Castle and the zilu weavers of Meybod.",
        fa: "به سمت شمال و دل کویر: روستای خشتی و خالی خرانق با منارهٔ لرزانش، بعد چک‌چک، زیارتگاه زرتشتیان زیر صخره‌ای که از آن آب می‌چکد. در راه برگشت، قلعهٔ نارین و زیلوبافان میبد.",
      },
      stops: [
        { name: { en: "Kharanaq", fa: "خرانق" }, coords: { lat: 32.3383, lng: 54.6594 } },
        { name: { en: "Chak Chak", fa: "چک‌چک" }, coords: { lat: 32.0203, lng: 54.1428 } },
        { name: { en: "Meybod", fa: "میبد" }, coords: { lat: 32.2325, lng: 54.0155 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-yazd-windcatcher-house",
      photoId: "dest-yazd-nature",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Across the plateau to Isfahan", fa: "از فلات به اصفهان" },
      body: {
        en: "We stop in Nain for one of the oldest mosques in Iran, known for its carved plaster, and a family workshop that still weaves fine camel-wool cloaks. In Isfahan, dinner close to the square and a first look at it under the lights.",
        fa: "در نایین مسجد جامعی را می‌بینیم که از قدیمی‌ترین مسجدهای ایران است و گچ‌بری‌اش شهرت دارد، و سری به کارگاهی خانوادگی می‌زنیم که هنوز عبای نازک پشم شتر می‌بافد. در اصفهان شام نزدیک میدان می‌خوریم و نخستین بار زیر نور چراغ‌ها می‌بینیمش.",
      },
      stops: [
        { name: { en: "Jameh Mosque of Nain", fa: "مسجد جامع نایین" }, coords: { lat: 32.8604, lng: 53.0866 } },
        { name: { en: "Naqsh-e Jahan Square", fa: "میدان نقش جهان" }, coords: { lat: 32.6575, lng: 51.6777 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-isfahan-chaharbagh",
      photoId: "dest-isfahan-cover",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Around Naqsh-e Jahan", fa: "دور میدان نقش جهان" },
      body: {
        en: "A whole day on one square. The Shah Mosque and its echo, the peacock of light in Sheikh Lotfollah, the music room of Ali Qapu. In the afternoon, tea in the bazaar, then the metalworkers and miniature painters in their workshops.",
        fa: "یک روز کامل در یک میدان. مسجد امام و پژواکش، طاووس نور در شیخ لطف‌الله، تالار موسیقی عالی‌قاپو. عصر چایی در بازار می‌خوریم و به کارگاه قلم‌زن‌ها و نگارگرها سر می‌زنیم.",
      },
      stops: [
        { name: { en: "Shah Mosque", fa: "مسجد امام" }, coords: { lat: 32.6548, lng: 51.6776 } },
        { name: { en: "Sheikh Lotfollah Mosque", fa: "مسجد شیخ لطف‌الله" }, coords: { lat: 32.6574, lng: 51.679 } },
        { name: { en: "Ali Qapu Palace", fa: "کاخ عالی‌قاپو" }, coords: { lat: 32.6571, lng: 51.6762 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-isfahan-chaharbagh",
      photoId: "dest-isfahan-landmark",
      optionalExtraIds: ["ext-cooking-isfahan"],
    },
    {
      day: 9,
      title: { en: "Frescoes, Julfa and the bridges at dusk", fa: "نقاشی‌ها، جلفا و پل‌ها در غروب" },
      body: {
        en: "The twenty columns of Chehel Sotoun, then Vank Cathedral and lunch in Armenian Julfa. As the light goes we walk along the riverbank from Si-o-se-pol to Khaju Bridge, and finish with a farewell dinner of khoresh-e mast and beryani.",
        fa: "بیست ستون چهلستون، بعد کلیسای وانک و ناهار در جلفا. وقتی هوا رو به تاریکی می‌رود، کنار زاینده‌رود از سی‌وسه‌پل تا پل خواجو قدم می‌زنیم و شب را با شام خداحافظی، خورش ماست و بریانی، تمام می‌کنیم.",
      },
      stops: [
        { name: { en: "Chehel Sotoun", fa: "کاخ چهلستون" }, coords: { lat: 32.6578, lng: 51.6728 } },
        { name: { en: "Vank Cathedral", fa: "کلیسای وانک" }, coords: { lat: 32.6347, lng: 51.656 } },
        { name: { en: "Si-o-se-pol", fa: "سی‌وسه‌پل" }, coords: { lat: 32.6447, lng: 51.6673 } },
        { name: { en: "Khaju Bridge", fa: "پل خواجو" }, coords: { lat: 32.6368, lng: 51.6838 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-isfahan-chaharbagh",
      photoId: "dest-isfahan-street",
      optionalExtraIds: [],
    },
    {
      day: 10,
      title: { en: "Goodbye to Isfahan", fa: "خداحافظی با اصفهان" },
      body: {
        en: "A last coffee on the square, time for gaz and a final bargain, and then we take you to Isfahan airport for your flight home.",
        fa: "آخرین قهوه کنار میدان، کمی فرصت برای خرید گز و شاید یک چانه‌زنی دیگر، و بعد شما را به فرودگاه اصفهان می‌رسانیم.",
      },
      stops: [{ name: { en: "Isfahan Airport", fa: "فرودگاه اصفهان" }, coords: { lat: 32.7508, lng: 51.8613 } }],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-isfahan-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Nine nights in restored traditional houses and small hotels", fa: "نُه شب اقامت در خانه‌های سنتی بازسازی‌شده و هتل‌های کوچک" },
    { en: "A licensed Iranian guide for the whole trip", fa: "راهنمای رسمی ایرانی در تمام سفر" },
    { en: "All private road transport between cities", fa: "همهٔ جابه‌جایی‌های جاده‌ای با خودروی اختصاصی" },
    { en: "Nine breakfasts, seven lunches and four dinners", fa: "نُه صبحانه، هفت ناهار و چهار شام" },
    { en: "Entry to every site on the itinerary", fa: "ورودی همهٔ جاهایی که در برنامه آمده" },
    { en: "Airport meeting in Shiraz and drop-off in Isfahan", fa: "استقبال در فرودگاه شیراز و بدرقه در فرودگاه اصفهان" },
  ],
  exclusions: [
    { en: "International flights", fa: "بلیت پرواز بین‌المللی" },
    { en: "Visa fees for travelers who need one", fa: "هزینهٔ ویزا برای همسفرانی که نیاز دارند" },
    { en: "Travel insurance, which is compulsory for entry to Iran", fa: "بیمهٔ مسافرتی که برای ورود به ایران الزامی است" },
    { en: "Drinks with meals, tips and personal shopping", fa: "نوشیدنی همراه غذا، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "What should women wear in Iran?", fa: "همسفران خارجی خانم چه بپوشند؟" },
      a: {
        en: "A headscarf and a loose top that covers the hips and arms are required in public. We send a practical packing note and your guide can help you buy a scarf on the first day.",
        fa: "روسری و مانتوی گشاد که باسن و بازو را بپوشاند در اماکن عمومی لازم است. پیش از سفر یادداشتی برایشان می‌فرستیم و روز اول راهنما در خرید روسری کمک می‌کند.",
      },
    },
    {
      q: { en: "How long are the drives between cities?", fa: "راه بین شهرها چقدر طول می‌کشد؟" },
      a: {
        en: "Shiraz to Yazd takes about six hours with the stop in Abarkuh, and Yazd to Isfahan about four and a half with the stop in Nain. Everything else is close by.",
        fa: "شیراز تا یزد با توقف در ابرکوه حدود شش ساعت است و یزد تا اصفهان با توقف در نایین حدود چهار ساعت و نیم. بقیهٔ جاها نزدیک‌اند.",
      },
    },
    {
      q: { en: "Can I join with an Iranian passport?", fa: "با گذرنامهٔ ایرانی هم می‌شود همراه شد؟" },
      a: {
        en: "Yes. Iranians need no visa, and the price is the same. Tell us in advance if you'd like the commentary mainly in Persian.",
        fa: "بله. ویزا لازم نیست و قیمت هم یکی است. اگر دوست دارید توضیح‌ها بیشتر فارسی باشد، از پیش بگویید.",
      },
    },
  ],
  know: {
    health: {
      en: "No special vaccinations are required. Tap water is safe in these cities, though many travelers prefer bottled water on the road. Summers are very hot, so we don't run this trip from June to August.",
      fa: "واکسن خاصی لازم نیست. آب لوله‌کشی این شهرها سالم است، هرچند در راه بیشتر آب بطری می‌خوریم. تابستان خیلی گرم است و به همین دلیل از خرداد تا مرداد این سفر را برگزار نمی‌کنیم.",
    },
    packing: [
      { en: "Comfortable walking shoes you can slip off at mosque doors", fa: "کفش راحتی که دم در مسجد راحت درآید" },
      { en: "A light jacket: evenings on the plateau are cool, even in spring", fa: "کاپشن نازک، چون شب‌های فلات حتی در بهار خنک است" },
      { en: "Sunglasses, a sunhat and sunscreen for Persepolis", fa: "عینک آفتابی، کلاه و کرم ضدآفتاب برای تخت جمشید" },
      { en: "Enough euros or dollars in cash for shopping and tips", fa: "مقداری پول نقد برای خرید و انعام" },
    ],
    customs: [
      { en: "Remove your shoes on carpet, and accept tea when it's offered.", fa: "روی فرش کفش‌ها را درمی‌آوریم و چای پیشنهادی را رد نمی‌کنیم." },
      { en: "Ask before you photograph people, especially in shrines and in the bazaar.", fa: "پیش از عکس گرفتن از آدم‌ها اجازه بگیرید، به‌ویژه در زیارتگاه‌ها و بازار." },
      { en: "Iranian courtesy (taarof) may mean a shopkeeper declines payment at first. Offer again.", fa: "اگر مغازه‌دار از سر تعارف گفت قابلی ندارد، یادتان باشد که تعارف است و دوباره حساب کنید." },
    ],
    connectivity: {
      en: "Buy a local SIM on the first day, your guide will help. Some international apps are restricted, so install what you need before you arrive. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "روز اول یک سیم‌کارت می‌گیریم و راهنما کمکتان می‌کند. برخی برنامه‌های خارجی فیلترند، پس اگر همسفر خارجی دارید، پیش از سفر آماده باشد. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Iran Tour: Shiraz, Yazd and Isfahan in 10 Days",
      fa: "تور ایران‌گردی شیراز، یزد و اصفهان در ده روز",
    },
    description: {
      en: "A small-group tour of central Iran with a licensed guide: Persepolis, Hafez's tomb, the old town of Yazd and Naqsh-e Jahan in Isfahan, in spring and autumn.",
      fa: "سفری با گروه کوچک و راهنمای رسمی در مرکز ایران: تخت جمشید، حافظیه، بافت قدیم یزد و میدان نقش جهان، در بهار و پاییز.",
    },
  },
}
