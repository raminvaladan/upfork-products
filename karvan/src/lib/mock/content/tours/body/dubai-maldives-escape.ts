import type { TourBody } from "@/lib/schemas/catalog"

export const dubaiMaldivesEscapeBody: TourBody = {
  highlights: [
    {
      text: { en: "A villa over a Maldivian lagoon, with the house reef a few metres from your deck", fa: "ویلایی روی آب‌های مالدیو، با صخرهٔ مرجانی چند متر آن‌طرف‌تر از ایوان" },
      photoId: "dest-maldives-cover",
    },
    {
      text: { en: "Sunset from the 148th floor of the Burj Khalifa, 555 metres up", fa: "غروب از طبقهٔ ۱۴۸ برج خلیفه، در ارتفاع ۵۵۵ متری" },
      photoId: "dest-dubai-landmark",
    },
    {
      text: { en: "The wind towers of Al Fahidi and a one-dirham abra across the Creek", fa: "بادگیرهای محلهٔ بستکیه و قایق یک‌درهمی آبرا روی خور" },
      photoId: "dest-dubai-street",
    },
    {
      text: { en: "Falcons at dawn and dinner on the dunes in the desert reserve", fa: "پرواز شاهین در سپیده‌دم و شام روی تپه‌های شنی منطقهٔ حفاظت‌شده" },
      photoId: "dest-dubai-nature",
    },
  ],
  designerNote: {
    en: "Most people see Dubai from a hotel on the Marina and the Maldives from a sunbed. I've moved you out to the dunes, an hour from the city, because the desert is what Dubai was for most of its history. We go into town for one long day, then fly on. In the Maldives, there are just two things in the diary: a sandbank and a dolphin cruise. Everything else is the lagoon.",
    fa: "بیشتر مسافرها دبی را از هتلی در مارینا می‌بینند و مالدیو را از روی تخت کنار آب. من شما را به تپه‌های شنی بردم، یک ساعت دورتر از شهر، چون دبی بیشتر عمرش همین صحرا بوده. یک روز کامل به شهر می‌رویم و بعد پرواز می‌کنیم. در مالدیو فقط دو کار در برنامه است: جزیرهٔ شنی و قایق دلفین‌ها. بقیه‌اش آب است و خودتان.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "From the airport to the dunes", fa: "از فرودگاه تا تپه‌های شنی" },
      body: {
        en: "Your driver meets you at Dubai Airport and leaves the towers behind: about an hour to the resort, inside the Dubai Desert Conservation Reserve. There's time for a swim before the sun goes down behind the dunes, then dinner on your terrace.",
        fa: "راننده در فرودگاه دبی منتظرتان است و برج‌ها را پشت سر می‌گذارید. حدود یک ساعت راه است تا اقامتگاه، داخل منطقهٔ حفاظت‌شدهٔ بیابانی دبی. پیش از آنکه آفتاب پشت تپه‌های شنی برود، فرصت یک شنا هست و شام را روی ایوان خودتان می‌خورید.",
      },
      stops: [
        { name: { en: "Dubai Airport", fa: "فرودگاه دبی" }, coords: { lat: 25.2532, lng: 55.3657 } },
        { name: { en: "Dubai Desert Conservation Reserve", fa: "منطقهٔ حفاظت‌شدهٔ بیابانی دبی" }, coords: { lat: 24.82, lng: 55.67 } },
      ],
      meals: ["dinner"],
      stayId: "sty-dubai-desert-resort",
      photoId: "dest-dubai-nature",
      optionalExtraIds: [],
    },
    {
      day: 2,
      title: { en: "The old Creek and the top of the Burj Khalifa", fa: "خور قدیمی و بالای برج خلیفه" },
      body: {
        en: "Into town in the cool of the morning. In Al Fahidi the wind towers were built by merchants from Bastak, in southern Persia, more than a century ago. A one-dirham abra takes you across the Creek to the spice and gold souks of Deira, which close for a while at noon prayers on a Friday. Lunch in the old town, then a rest. Late in the afternoon, the Burj Khalifa: the 148th floor, 555 metres up, for the sunset, and the fountains below as the lights come on.",
        fa: "صبح که هوا هنوز خنک است به شهر می‌رویم. بادگیرهای محلهٔ بستکیه برایتان آشناست: بازرگانان اهل بستک هرمزگان بیش از صد سال پیش اینجا را ساختند، و پشت بازار پارچه مسجد ایرانی‌ها با کاشی‌های آبی‌اش هنوز سر جایش است. با قایق یک‌درهمی آبرا از خور می‌گذریم و به بازار ادویه و طلای دیره می‌رسیم که جمعه‌ها ظهر برای نماز مدتی بسته است. بعد ناهار و کمی استراحت. آخر عصر نوبت برج خلیفه است: طبقهٔ ۱۴۸ در ارتفاع ۵۵۵ متری، برای غروب، و فواره‌های پایین برج وقتی چراغ‌ها روشن می‌شوند.",
      },
      stops: [
        { name: { en: "Al Fahidi", fa: "محلهٔ بستکیه (الفهیدی)" }, coords: { lat: 25.2637, lng: 55.2972 } },
        { name: { en: "Deira Souks", fa: "بازارهای دیره" }, coords: { lat: 25.2697, lng: 55.2988 } },
        { name: { en: "Burj Khalifa", fa: "برج خلیفه" }, coords: { lat: 25.1972, lng: 55.2744 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-dubai-desert-resort",
      photoId: "dest-dubai-street",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Falcons at dawn and a quiet day", fa: "شاهین در سپیده‌دم و یک روز آرام" },
      body: {
        en: "At sunrise a falconer flies his birds over the sand, and you may see Arabian oryx grazing at a distance. They were extinct in the wild by the early 1970s, and the herds here were bred back. The rest of the day is yours: the pool, the spa, a long lunch. Towards sunset, a slow drive into the dunes, and dinner on the sand under the stars.",
        fa: "هنگام طلوع، شاهین‌بان پرنده‌هایش را روی ماسه‌ها پرواز می‌دهد و شاید از دور چند اوریکس عربی ببینید که می‌چرند. این حیوان‌ها در دههٔ ۱۹۷۰ میلادی در طبیعت منقرض شده بودند و این گله‌ها را دوباره پرورش داده‌اند. بقیهٔ روز با خودتان است: استخر، اسپا و ناهاری طولانی. نزدیک غروب آرام در تپه‌های شنی رانندگی می‌کنیم و شام را زیر ستاره‌ها روی ماسه می‌خورید.",
      },
      stops: [{ name: { en: "Dubai Desert Conservation Reserve", fa: "منطقهٔ حفاظت‌شدهٔ بیابانی دبی" }, coords: { lat: 24.82, lng: 55.67 } }],
      meals: ["breakfast", "dinner"],
      stayId: "sty-dubai-desert-resort",
      photoId: "dest-dubai-aerial",
      optionalExtraIds: ["ext-upgrade-photographer"],
    },
    {
      day: 4,
      title: { en: "To the Maldives", fa: "پرواز به مالدیو" },
      body: {
        en: "A morning flight from Dubai to Malé, a little over four hours. Your host meets you outside the terminal, at the jetty, and a speedboat takes you about forty minutes across the atoll to your villa. You'll want to swim before you unpack. Dinner is on your deck over the water.",
        fa: "پرواز صبح از دبی به ماله، کمی بیشتر از چهار ساعت. میزبان بیرون از ترمینال، کنار اسکله منتظرتان است و قایق تندرو در حدود چهل دقیقه به ویلای شما می‌رسد. احتمالاً پیش از باز کردن چمدان توی آب می‌روید. شام روی ایوان و بالای آب است.",
      },
      stops: [
        { name: { en: "Velana Airport, Malé", fa: "فرودگاه ولانا، ماله" }, coords: { lat: 4.1918, lng: 73.5291 } },
        { name: { en: "North Malé Atoll", fa: "آتول شمالی ماله" }, coords: { lat: 4.42, lng: 73.5 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-maldives-lagoon-villas",
      photoId: "dest-maldives-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "The reef and a sandbank", fa: "صخرهٔ مرجانی و جزیرهٔ شنی" },
      body: {
        en: "Morning on the house reef, a few steps from your deck: parrotfish, small reef sharks that keep their distance and, quite often, a turtle. A boat then takes you to a sandbank for a picnic, just you and a strip of sand in open water. At sunset we go out on a dhoni to look for spinner dolphins, which come through the channels at that hour on most days. Dinner is on the beach.",
        fa: "صبح روی صخرهٔ مرجانی جلوی ویلا، چند قدم آن‌طرف‌تر از ایوان: ماهی طوطی، کوسه‌های کوچک صخره‌ای که فاصله‌شان را نگه می‌دارند و خیلی وقت‌ها یک لاک‌پشت. بعد قایق شما را به جزیرهٔ شنی می‌برد برای ناهاری فقط برای خودتان، یک تکه ماسه وسط آب باز. غروب با قایق سنتی دونی به سراغ دلفین‌های چرخان می‌رویم که بیشتر روزها همین ساعت از کانال‌ها می‌گذرند. شام کنار ساحل.",
      },
      stops: [{ name: { en: "North Malé Atoll", fa: "آتول شمالی ماله" }, coords: { lat: 4.42, lng: 73.5 } }],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-maldives-lagoon-villas",
      photoId: "dest-maldives-nature",
      optionalExtraIds: ["ext-upgrade-photographer"],
    },
    {
      day: 6,
      title: { en: "A day with nothing in it", fa: "یک روز بی‌برنامه" },
      body: {
        en: "We've left this one empty on purpose. Take a kayak across the lagoon, go back to the reef at midday, when the high sun brings out the colours, or book a massage. Your farewell dinner is on the sand, at a table set up as far from the others as the island allows.",
        fa: "این روز را عمداً خالی گذاشته‌ایم. با کایاک از تالاب بگذرید، ظهر که آفتاب بالاست و رنگ‌ها پررنگ‌ترند دوباره سراغ صخرهٔ مرجانی بروید یا ماساژ بگیرید. شام خداحافظی روی ماسه است، سر میزی که تا جایی که جزیره اجازه بدهد از بقیه دور چیده‌اند.",
      },
      stops: [{ name: { en: "North Malé Atoll", fa: "آتول شمالی ماله" }, coords: { lat: 4.42, lng: 73.5 } }],
      meals: ["breakfast", "dinner"],
      stayId: "sty-maldives-lagoon-villas",
      photoId: "dest-maldives-landmark",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Home by way of Malé", fa: "برگشت از ماله" },
      body: {
        en: "A last swim and breakfast on the deck. The speedboat takes you back to Malé in about forty minutes for your flight home, usually by way of Dubai, Doha or Istanbul.",
        fa: "آخرین شنا و صبحانه روی ایوان. قایق تندرو در حدود چهل دقیقه به ماله برمی‌گرداندتان، برای پرواز برگشت که معمولاً از دبی، دوحه یا استانبول است.",
      },
      stops: [{ name: { en: "Velana Airport, Malé", fa: "فرودگاه ولانا، ماله" }, coords: { lat: 4.1918, lng: 73.5291 } }],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-maldives-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Six nights: three at a desert resort outside Dubai and three in a villa over the lagoon", fa: "شش شب: سه شب در اقامتگاهی صحرایی بیرون از دبی و سه شب در ویلایی روی آب" },
    { en: "The flight from Dubai to Malé and speedboat transfers both ways", fa: "پرواز دبی به ماله و قایق تندرو در رفت و برگشت" },
    { en: "A private car and licensed guide in Dubai, in Persian or English, and a host at the villas", fa: "خودروی اختصاصی و راهنمای رسمی فارسی‌زبان یا انگلیسی‌زبان در دبی و میزبان در ویلاها" },
    { en: "Six breakfasts, two lunches and five dinners", fa: "شش صبحانه، دو ناهار و پنج شام" },
    { en: "The Burj Khalifa's 148th floor, the falconry morning, the sandbank picnic and the dolphin cruise", fa: "طبقهٔ ۱۴۸ برج خلیفه، پرواز شاهین، ناهار جزیرهٔ شنی و قایق دلفین‌ها" },
    { en: "Airport meeting in Dubai and drop-off in Malé", fa: "استقبال در فرودگاه دبی و بدرقه در فرودگاه ماله" },
  ],
  exclusions: [
    { en: "International flights to Dubai and home from Malé", fa: "بلیت پرواز تا دبی و برگشت از ماله" },
    { en: "Visa fees for the UAE, where you need one", fa: "هزینهٔ ویزای امارات" },
    { en: "Travel insurance", fa: "بیمهٔ مسافرتی" },
    { en: "Drinks with meals, the minibar, spa treatments and tips", fa: "نوشیدنی همراه غذا، مینی‌بار، خدمات اسپا و انعام" },
  ],
  questions: [
    {
      q: { en: "Do I need a visa?", fa: "با گذرنامهٔ ایرانی ویزا لازم است؟" },
      a: {
        en: "Many nationalities enter the UAE without a visa or get one on arrival; others need one in advance, and the resort can sponsor it. The Maldives gives every visitor a free 30-day visa on arrival, with a return ticket and a booking. Tell us your passport and we'll check.",
        fa: "برای امارات بله و برای مالدیو نه. ویزای امارات را با ضمانت اقامتگاه برایتان می‌گیریم؛ معمولاً چند هفته طول می‌کشد و ممکن است رد شود، پس بلیت غیرقابل‌استرداد نخرید. مالدیو به همه، از جمله ایرانی‌ها، ویزای ۳۰ روزهٔ رایگان در فرودگاه می‌دهد، با بلیت برگشت و رزرو اقامت. قوانین امارات برای ایرانی‌ها گاهی عوض می‌شود و پیش از پرداخت وضعیت روز را می‌گوییم.",
      },
    },
    {
      q: { en: "Is the food halal?", fa: "غذا حلال است؟" },
      a: {
        en: "In Dubai, nearly everything is halal, with pork kept to a separate section where it appears at all. The Maldives is a Muslim country, but its resorts serve international food, pork and alcohol included. Tell us when you book and the kitchen will prepare your meals with halal meat.",
        fa: "در دبی تقریباً همه‌چیز حلال است و گوشت خوک اگر باشد، جدا سرو می‌شود. مالدیو کشوری مسلمان است، ولی ویلاها غذای بین‌المللی دارند و خوک و نوشیدنی الکلی هم هست. موقع رزرو بگویید تا آشپزخانه غذایتان را با گوشت حلال آماده کند.",
      },
    },
    {
      q: { en: "When is the weather best?", fa: "بهترین زمان سفر کی است؟" },
      a: {
        en: "Dubai is at its best from November to March. In the Maldives the dry season runs from about December to April, while October and November can bring showers among the warm days. We don't run this trip from May to September, when Dubai is too hot to enjoy outdoors.",
        fa: "دبی از آبان تا اسفند بهترین هوا را دارد. در مالدیو فصل خشک تقریباً از آذر تا فروردین است و مهر و آبان ممکن است وسط روزهای گرم رگباری هم بیاید. از اردیبهشت تا شهریور این سفر را برگزار نمی‌کنیم، چون گرمای دبی نمی‌گذارد بیرون باشید.",
      },
    },
    {
      q: { en: "Is it only for couples?", fa: "فقط برای زوج‌هاست؟" },
      a: {
        en: "No, though it was designed with honeymoons in mind. It's a private trip, so friends or a family of up to eight can travel together, and a single traveller pays the supplement shown.",
        fa: "نه، هرچند اول برای ماه عسل چیده شده. سفر اختصاصی است و دوستان یا خانواده‌ای تا هشت نفر می‌توانند با هم بیایند. مسافر تنها هم اختلاف قیمت اتاق یک‌نفره را می‌پردازد.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required. The sun off the water is stronger than you expect, so wear reef-safe sunscreen and a rash vest for snorkelling. Winter nights in the desert can feel cold.",
      fa: "واکسن خاصی لازم نیست. آفتاب روی آب از آنچه فکر می‌کنید قوی‌تر است؛ کرم ضدآفتاب مناسب مرجان‌ها و لباس آستین‌بلند اسنورکل بردارید. شب‌های زمستان در صحرا ممکن است سرد باشد.",
    },
    packing: [
      { en: "Clothes that cover your shoulders and knees for old Dubai", fa: "لباسی که شانه و زانو را بپوشاند، برای دبی قدیم" },
      { en: "A warm layer for desert evenings from December to February", fa: "لباس گرم برای غروب‌های صحرا در زمستان" },
      { en: "Swimwear, a hat and sandals; dress is relaxed at the villas", fa: "لباس شنا، کلاه و صندل؛ در ویلاها پوشش راحت است" },
      { en: "Dirhams in cash for the souks, and US dollars for tips in the Maldives", fa: "درهم نقد برای بازارها و دلار برای انعام در مالدیو؛ کارت‌های ایرانی کار نمی‌کنند و بهتر است پول نقد کافی همراه داشته باشید" },
    ],
    customs: [
      { en: "In Dubai, keep public affection modest and don't photograph strangers without asking.", fa: "در دبی رفتار عاشقانه در جمع را در حد معمول نگه دارید و بی‌اجازه از غریبه‌ها عکس نگیرید." },
      { en: "The Maldives allows alcohol and swimwear on resort islands only, not in Malé or on inhabited islands.", fa: "در مالدیو نوشیدنی الکلی و لباس شنا فقط در جزیره‌های تفریحی آزاد است، نه در ماله و جزیره‌های مسکونی." },
      { en: "Don't bring alcohol or pork into the Maldives: both are confiscated at customs.", fa: "الکل و گوشت خوک را به مالدیو نیاورید؛ در گمرک می‌گیرند." },
    ],
    connectivity: {
      en: "Both stays have good wi-fi. Voice and video calls on many apps don't work in the UAE, so test yours before you rely on it. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "هر دو اقامتگاه وای‌فای خوب دارند. تماس صوتی و تصویری بسیاری از برنامه‌ها در امارات کار نمی‌کند، پس یک بار امتحان کنید. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Dubai and Maldives Honeymoon: A Private 7-Day Trip",
      fa: "تور ماه عسل دبی و مالدیو: هفت روز اختصاصی",
    },
    description: {
      en: "A private week with three nights at a desert resort in Dubai and three in a lagoon villa in the Maldives, with a sunset on the Burj Khalifa and a sandbank picnic, from October to April.",
      fa: "یک هفته سفر اختصاصی: سه شب در صحرای دبی و سه شب در ویلایی روی آب‌های مالدیو، با غروب بالای برج خلیفه و ناهار روی جزیرهٔ شنی، از مهر تا فروردین و با پیگیری ویزای امارات.",
    },
  },
}
