import type { DestinationBody } from "@/lib/schemas/catalog"

export const africaBodies: Record<string, DestinationBody> = {
  "dst-maasai-mara": {
    description: {
      en: "The Mara is about 1,500 square kilometres of rolling grass in south-west Kenya, the northern edge of the Serengeti system. From about July to October, more than a million wildebeest and zebra come up from Tanzania and cross the Mara River, past waiting crocodiles. No one can promise you a crossing: you may sit by the river for a morning and see only hippos. But lions, cheetahs and elephants live here all year, and in January and February the grass is short and the cats are easier to find. April and May bring the long rains, and some tracks close.",
      fa: "مارا حدود ۱۵۰۰ کیلومتر مربع علفزار موج‌دار در جنوب غربی کنیاست، شمالی‌ترین بخش زیست‌بوم سرنگتی. از حدود تیر تا مهر، بیش از یک میلیون گنو و گورخر از تانزانیا بالا می‌آیند و از رود مارا می‌گذرند، از کنار تمساح‌هایی که منتظرشان نشسته‌اند. کسی نمی‌تواند عبور گله‌ها را قول بدهد؛ شاید یک صبح کامل کنار رود بنشینید و فقط اسب آبی ببینید. ولی شیر و یوزپلنگ و فیل همهٔ سال اینجا هستند و دی و بهمن که هوا خشک و علف کوتاه است، دیدن گربه‌سانان آسان‌تر می‌شود. فروردین و اردیبهشت فصل باران است و بعضی راه‌ها بسته می‌شود.",
    },
    highlights: [
      { en: "Waiting at the Mara River for the herds to make up their minds", fa: "انتظار کنار رود مارا تا گله‌ها تصمیمشان را بگیرند" },
      { en: "Lions at dawn around Musiara Marsh", fa: "شیرها در سپیده‌دم، دور باتلاق موسیارا" },
      { en: "A balloon over the plains at first light, with breakfast on the grass", fa: "پرواز با بالن بر فراز دشت در روشنایی اول صبح و صبحانه روی علف‌ها" },
      { en: "An evening by the fire with a Maasai guide", fa: "شبی کنار آتش با راهنمای ماسایی" },
    ],
    visaNote: {
      en: "Most visitors need an electronic travel authorisation, applied for online several days before they fly. Travel from or through some countries also calls for a yellow-fever certificate. Check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید چند روز پیش از پرواز، مجوز سفر الکترونیکی کنیا را آنلاین بگیرید و گاهی هم مدارک بیشتری می‌خواهند، پس زودتر شروع کنید. مسیر معمول از دبی یا استانبول به نایروبی است. اگر بعدش به زنگبار می‌روید، کارت واکسن تب زرد لازم است؛ واکسن را دست‌کم ده روز پیش از سفر بزنید.",
    },
    moneyNote: {
      en: "Camps usually include meals and game drives, so you need cash mostly for tips and the odd extra: carry clean US dollars and some shillings. About US$10 to 20 per guest per day is normal for a driver-guide, with a shared box for camp staff. Nairobi has cash machines, but the reserve doesn't.",
      fa: "در کمپ‌های ماسای مارا غذا و گشت‌ها معمولاً در قیمت است و پول نقد بیشتر برای انعام و خرج‌های کوچک لازم می‌شود. دلار تمیز و نو بیاورید و کمی شیلینگ در نایروبی بگیرید، چون در منطقه خودپرداز پیدا نمی‌شود. برای راننده که راهنمایتان هم هست، روزی حدود ۱۰ تا ۲۰ دلار برای هر نفر معمول است و برای کارکنان کمپ هم جعبه‌ای مشترک می‌گذارند.",
    },
    climate: {
      high: [26, 26, 26, 24, 23, 22, 22, 23, 25, 25, 25, 25],
      low: [10, 11, 11, 13, 13, 12, 10, 10, 10, 11, 11, 11],
      rainMm: [75, 70, 90, 150, 95, 35, 25, 30, 30, 30, 65, 75],
    },
    stops: [
      {
        id: "mara-river",
        name: { en: "Mara River", fa: "رود مارا" },
        coords: { lat: -1.4, lng: 35.03 },
        blurb: {
          en: "The river the herds must cross on their way north and back, usually between July and October. Guides read the build-up on the bank and park well back, and the wait can last hours. Even without a crossing, there are hippos in the pools and crocodiles on the sandbanks.",
          fa: "رودی که گله‌ها در راه رفت و برگشت باید از آن بگذرند، معمولاً از تیر تا مهر. راهنماها از جمع شدن گله در کنار رود می‌فهمند چه خبر است و خودرو را کمی عقب‌تر نگه می‌دارند؛ انتظار گاهی چند ساعت طول می‌کشد. عبوری هم در کار نباشد، در آبگیرها اسب آبی و روی تل‌های شنی تمساح هست.",
        },
      },
      {
        id: "musiara-marsh",
        name: { en: "Musiara Marsh", fa: "باتلاق موسیارا" },
        coords: { lat: -1.295, lng: 35.08 },
        blurb: {
          en: "Reed beds and open plain in the north of the reserve, long the territory of the much-filmed Marsh lion pride. Leave camp at first light, when the cats are still active and the elephants are moving down to the water.",
          fa: "نیزار و دشت باز در شمال منطقه، قلمرو گروه شیرهای معروف باتلاق که بارها فیلمشان را دیده‌اید. روشنایی اول صبح از کمپ راه بیفتید که گربه‌سانان هنوز سر حال‌اند و فیل‌ها به سمت آب پایین می‌آیند.",
        },
      },
      {
        id: "mara-triangle",
        name: { en: "Mara Triangle", fa: "مثلث مارا" },
        coords: { lat: -1.4, lng: 34.97 },
        blurb: {
          en: "The quieter western part of the reserve, between the river and the Oloololo Escarpment, run by a local conservancy with strict vehicle rules. Long grass, plenty of elephants, and the long wall of the escarpment going gold at sunset.",
          fa: "بخش خلوت‌تر غرب منطقه، میان رود و پرتگاه اولولولو، که یک بنیاد حفاظت محلی با قانون‌های سخت برای خودروها اداره‌اش می‌کند. علف بلند، فیل فراوان و دیوارهٔ بلند پرتگاه که غروب‌ها طلایی می‌شود.",
        },
      },
      {
        id: "talek-plains",
        name: { en: "Talek Plains", fa: "دشت‌های تالک" },
        coords: { lat: -1.44, lng: 35.2 },
        blurb: {
          en: "Open short-grass country along the Talek River in the middle of the reserve. This is good ground for cheetahs, which hunt in the open in the morning, often using a termite mound or a parked vehicle as a lookout.",
          fa: "دشت باز و کم‌علف کنار رود تالک در میانهٔ منطقه. اینجا زمین خوبی برای یوزپلنگ است که صبح‌ها در فضای باز شکار می‌کند و گاهی از تپهٔ موریانه یا حتی سقف خودرو به‌جای دیده‌بانی استفاده می‌کند.",
        },
      },
      {
        id: "sekenani-maasai-village",
        name: { en: "Sekenani and a Maasai village", fa: "سکنانی و روستای ماسایی" },
        coords: { lat: -1.5494, lng: 35.3608 },
        blurb: {
          en: "The eastern gate of the reserve, with Maasai villages on the land beyond it. A visit arranged with a family pays directly into the village: you'll see the cattle enclosure and the houses of mud and dung, and hear how herding and tourism now share the grass. Ask before you take a photo.",
          fa: "دروازهٔ شرقی منطقه و روستاهای ماسایی آن‌سوی مرز. بازدیدی که با یک خانواده هماهنگ شود، پولش مستقیم به روستا می‌رود: آغل گاوها و خانه‌های گلی را می‌بینید و می‌شنوید که حالا چوپانی و گردشگری چطور این علفزار را با هم قسمت می‌کنند. پیش از عکس گرفتن اجازه بگیرید.",
        },
      },
    ],
  },
  "dst-cape-town": {
    description: {
      en: "Cape Town sits where the mountain comes down to the sea, and you can see the flat top of Table Mountain from almost everywhere. Its history is hard and it doesn't hide it: Robben Island is out in the bay, and the painted houses of Bo-Kaap were home to the descendants of people the Dutch brought here in chains from Asia. The best months run from October to April, warm and mostly dry, though the south-easter can blow for days. Winter, from June to August, is cool and rainy.",
      fa: "کیپ‌تاون جایی است که کوه به دریا می‌رسد و قلهٔ صاف کوه تیبل از بیشتر جاهای شهر پیداست. تاریخ سختی دارد و پنهانش نمی‌کند: جزیرهٔ روبن که زندان ماندلا بود، همان‌جا توی خلیج است و خانه‌های رنگی بوکاپ خانهٔ نوادگان بردگانی بود که هلندی‌ها از آسیا آوردند. اهالی بوکاپ هنوز مسلمان‌اند و غذای حلال در شهر هیچ کمبودی ندارد. بهترین وقت سفر از مهر تا فروردین است، هرچند باد جنوب شرقی گاهی چند روز یکسره می‌وزد. از خرداد تا مرداد که ایران گرم است، اینجا زمستانی خنک و بارانی است.",
    },
    highlights: [
      { en: "The cable car up Table Mountain on a still, clear morning", fa: "تله‌کابین کوه تیبل در صبحی صاف و بی‌باد" },
      { en: "A walk through the painted streets of Bo-Kaap, ending in a Cape Malay curry", fa: "قدم زدن در کوچه‌های رنگی بوکاپ و یک بشقاب کاری مالایی کیپ" },
      { en: "A tour of Robben Island, often led by a former political prisoner", fa: "بازدید از زندان جزیرهٔ روبن، اغلب با راهنمایی که خودش زندانی سیاسی بوده" },
      { en: "Penguins on the sand at Boulders Beach", fa: "پنگوئن‌ها روی ماسه‌های ساحل بولدرز" },
    ],
    visaNote: {
      en: "Many nationalities can visit South Africa without a visa for a short stay; others apply in advance at a South African mission. Your passport needs blank pages for the stamps. Check with us before you book.",
      fa: "با گذرنامهٔ ایرانی برای آفریقای جنوبی باید از پیش از سفارت این کشور ویزا بگیرید و پرونده زمان می‌برد، پس چند ماه زودتر شروع کنید. گذرنامه باید دو صفحهٔ خالی داشته باشد. مسیر معمول از دبی یا استانبول است.",
    },
    moneyNote: {
      en: "Cards work almost everywhere, including small cafes, but keep some rand coins for car guards and market stalls. Tip about 10 to 15 per cent in restaurants, and a little to petrol attendants, who fill your tank and clean the windscreen.",
      fa: "کارت بانکی تقریباً همه‌جا کار می‌کند، ولی برای مسافر ایرانی راهش پول نقد است: دلار یا یورو بیاورید و در صرافی‌های معتبر شهر به راند تبدیل کنید. در رستوران حدود ۱۰ تا ۱۵ درصد انعام می‌دهند و سکه‌ای هم برای نگهبان پارکینگ و کارگر پمپ بنزین کنار بگذارید که شیشه را هم پاک می‌کند.",
    },
    climate: {
      high: [27, 27, 26, 24, 21, 18, 18, 18, 20, 22, 24, 26],
      low: [17, 17, 15, 12, 10, 8, 7, 8, 9, 12, 13, 16],
      rainMm: [9, 10, 13, 40, 61, 92, 85, 72, 44, 28, 25, 13],
    },
    stops: [
      {
        id: "table-mountain",
        name: { en: "Table Mountain", fa: "کوه تیبل" },
        coords: { lat: -33.9628, lng: 18.4098 },
        blurb: {
          en: "The flat summit stands 1,085 metres above the sea, and a rotating cable car takes about five minutes to reach it. Go early on a clear day, since high wind closes it without warning. The paths along the top run through fynbos, a shrubland with many plants that grow nowhere else.",
          fa: "قلهٔ صاف کوه ۱۰۸۵ متر بالاتر از دریاست و تله‌کابین چرخان حدود پنج دقیقه‌ای به آن می‌رسد. در روزی صاف و از صبح زود بروید، چون باد تند بی‌خبر تعطیلش می‌کند. راه‌های پیاده بالای کوه از میان فینبوس می‌گذرد، بوته‌زاری که بسیاری از گیاهانش جای دیگری از دنیا نمی‌روید.",
        },
      },
      {
        id: "bo-kaap",
        name: { en: "Bo-Kaap", fa: "بوکاپ" },
        coords: { lat: -33.9198, lng: 18.4146 },
        blurb: {
          en: "Steep cobbled streets of brightly painted houses on the slopes of Signal Hill, home for generations to the Cape Malay community. The Auwal Mosque, from 1794, is the oldest in South Africa. Eat here: the koesisters and curries are the taste of the old Cape.",
          fa: "کوچه‌های سنگ‌فرش و سربالا با خانه‌های رنگارنگ بر دامنهٔ تپهٔ سیگنال، که نسل‌هاست خانهٔ مسلمانان مالایی کیپ است. مسجد اول با بنایی از ۱۷۹۴ قدیمی‌ترین مسجد آفریقای جنوبی است. همین‌جا غذا بخورید: کاری‌ها و شیرینی کوسیستر مزهٔ کیپ قدیم را دارند.",
        },
      },
      {
        id: "robben-island",
        name: { en: "Robben Island", fa: "جزیرهٔ روبن" },
        coords: { lat: -33.8076, lng: 18.3712 },
        blurb: {
          en: "Nelson Mandela spent 18 of his 27 prison years on this low island in the bay. The ferry takes 30 to 45 minutes from the waterfront, and the tour of the cells is often led by a former political prisoner. Book well ahead, because rough seas and full boats can both stop you.",
          fa: "نلسون ماندلا ۱۸ سال از ۲۷ سال زندانش را در همین جزیرهٔ کم‌ارتفاع گذراند. کشتی از اسکلهٔ شهر حدود نیم ساعت تا سه ربع طول می‌کشد و راهنمای بندها اغلب خودش زندانی سیاسی بوده است. خیلی زود بلیت بگیرید، چون هم دریای ناآرام و هم پر بودن کشتی جلوی سفر را می‌گیرد.",
        },
      },
      {
        id: "cape-of-good-hope",
        name: { en: "Cape of Good Hope", fa: "دماغهٔ امید نیک" },
        coords: { lat: -34.3572, lng: 18.4739 },
        blurb: {
          en: "About 70 kilometres south of the city, through a wild reserve of baboons and ostriches, to the rocky headland that Portuguese sailors first rounded in 1488. It isn't Africa's southern tip, which is Cape Agulhas to the east, but the walk along the cliffs to Cape Point makes up for it.",
          fa: "حدود ۷۰ کیلومتر جنوب شهر، از میان منطقه‌ای حفاظت‌شده با بابون و شترمرغ، می‌رسید به دماغهٔ سنگی‌ای که دریانوردان پرتغالی نخستین بار در ۱۴۸۸ از آن گذشتند. جنوبی‌ترین نقطهٔ آفریقا نیست، آن دماغهٔ آگولاس در شرق است، ولی پیاده‌روی بر لب صخره‌ها تا کیپ‌پوینت جبرانش می‌کند.",
        },
      },
      {
        id: "boulders-beach",
        name: { en: "Boulders Beach", fa: "ساحل بولدرز" },
        coords: { lat: -34.1975, lng: 18.451 },
        blurb: {
          en: "A colony of African penguins that began with a couple of breeding pairs in 1982 now lives among the granite boulders at Simon's Town. Boardwalks take you close without disturbing them, and there's a sheltered cove next door for a cold swim.",
          fa: "پنگوئن‌های آفریقایی که سال ۱۹۸۲ با یکی دو جفت اینجا لانه کردند، حالا دسته‌ای بزرگ میان تخته‌سنگ‌های گرانیتی سایمونز تاون دارند. پل‌های چوبی شما را نزدیکشان می‌برد، بی‌آنکه مزاحمشان شوید، و کنارش خلیج کوچکی هست برای آب‌تنی در آب سرد.",
        },
      },
    ],
  },
  "dst-zanzibar": {
    description: {
      en: "Zanzibar is a Muslim island off the coast of Tanzania, shaped by the monsoon winds that brought traders from Arabia, Persia and India for a thousand years. In 1840 the Omani sultan moved his court here and planted cloves, and Stone Town still has the carved doors and coral-stone lanes of that time. Then go north or east for white sand and a warm, shallow sea. The long rains fall in April and May, and the short rains around November; the rest of the year is good, and hottest from December to March.",
      fa: "زنگبار جزیره‌ای مسلمان در ساحل تانزانیاست و نامش از فارسی می‌آید، «زنگ‌بار»، ساحل زنگیان. بادهای موسمی هزار سال بازرگانان عرب و ایرانی و هندی را به اینجا می‌آوردند و هنوز بعضی خانواده‌ها خود را «شیرازی» می‌دانند؛ می‌گویند جشن سال نو در ماکوندوچی، هر تیر یا مرداد، هم ریشه در نوروز دارد. سال ۱۸۴۰ سلطان عمان دربارش را به اینجا آورد و باغ‌های میخک کاشت و کوچه‌های سنگی شهر قدیم هنوز یادگار همان زمان است. فروردین و اردیبهشت و حوالی آبان فصل باران است و بقیهٔ سال هوا خوب است. غذای حلال همه‌جا پیدا می‌شود، ولی در رمضان روزها رستوران‌ها کمتر باز است.",
    },
    highlights: [
      { en: "Carved doors and the call to prayer in Stone Town", fa: "درهای کنده‌کاری‌شده و صدای اذان در شهر سنگی" },
      { en: "A walk through clove and vanilla at Kidichi", fa: "قدم زدن میان میخک و وانیل در کیدیچی" },
      { en: "Red colobus monkeys in Jozani Forest", fa: "میمون‌های کولوبوس سرخ در جنگل جوزانی" },
      { en: "Snorkelling the Mnemba reef from a wooden dhow", fa: "شنا با ماسک روی صخره‌های منمبا از روی لنج چوبی" },
    ],
    visaNote: {
      en: "Many nationalities can get a Tanzanian visa online in advance or on arrival, while some must apply earlier. Zanzibar also requires its own visitor insurance, and arrivals from Kenya are asked for a yellow-fever certificate. Check with us before you book.",
      fa: "برای گذرنامهٔ ایرانی بهتر است ویزای تانزانیا را پیش از پرواز و به‌صورت الکترونیکی بگیرید و به ویزای فرودگاهی تکیه نکنید. زنگبار بیمهٔ گردشگری خودش را هم می‌خواهد که آنلاین خریده می‌شود. اگر از کنیا می‌آیید، کارت واکسن تب زرد لازم است. مسیر معمول از دبی یا استانبول است؛ پیش از خرید بلیت با ما در میان بگذارید.",
    },
    moneyNote: {
      en: "US dollars are widely quoted and accepted, but notes older than 2009 or marked in any way are often refused. Pay small things in shillings, and carry cash to the north and the east coast, where cash machines are scarce. Cards work in bigger hotels, usually with a fee. A modest tip for guides, drivers and boat crews is welcome.",
      fa: "بیشتر قیمت‌ها به دلار گفته می‌شود و دلار هم می‌گیرند، ولی اسکناس‌های پیش از ۲۰۰۹ یا خط‌خورده را اغلب رد می‌کنند. خرده‌خرج‌ها را با شیلینگ بدهید و برای شمال و ساحل شرقی جزیره پول نقد همراه داشته باشید، چون خودپرداز کم است. کارت فقط در هتل‌های بزرگ کار می‌کند و به کار مسافر ایرانی هم نمی‌آید. راهنما و راننده و قایقران از انعام کوچکی خوشحال می‌شوند.",
    },
    climate: {
      high: [33, 33, 33, 31, 30, 29, 29, 29, 30, 31, 31, 32],
      low: [25, 24, 25, 25, 24, 23, 22, 21, 21, 22, 23, 24],
      rainMm: [74, 51, 177, 409, 298, 52, 31, 38, 37, 116, 201, 168],
    },
    stops: [
      {
        id: "stone-town",
        name: { en: "Stone Town", fa: "شهر سنگی" },
        coords: { lat: -6.162, lng: 39.1895 },
        blurb: {
          en: "The old quarter of Zanzibar City, with brass-studded doors, Omani houses and a cathedral on the site of the slave market closed in 1873. Wander the lanes without a map in the morning, and finish at the Forodhani food stalls by the sea at dusk.",
          fa: "محلهٔ قدیمی شهر زنگبار، با درهای میخ‌کوب برنجی، خانه‌های عمانی و کلیسایی که جای بازار بردگان را گرفت، بازاری که در ۱۸۷۳ بسته شد. صبح بی‌نقشه در کوچه‌ها بچرخید و غروب کنار دریا به دکه‌های غذای فورودانی برسید.",
        },
      },
      {
        id: "kidichi",
        name: { en: "Kidichi", fa: "کیدیچی" },
        coords: { lat: -6.09, lng: 39.24 },
        blurb: {
          en: "The spice farms north of town grow cloves, nutmeg, cardamom and vanilla, and a guide will have you smelling leaves and guessing. Close by is a small domed bath house built around 1850 for the Persian wife of Sultan Said, with plasterwork still on its walls.",
          fa: "باغ‌های ادویهٔ شمال شهر میخک و جوز هندی و هل و وانیل دارند و راهنما برگ‌ها را جلوی بینی‌تان می‌گیرد تا حدس بزنید. همان نزدیکی حمام گنبدداری است که حدود سال ۱۸۵۰ برای همسر ایرانی سلطان سعید ساختند و هنوز گچ‌بری‌هایش روی دیوار مانده؛ نام این بانو را شهرزاد نوشته‌اند.",
        },
      },
      {
        id: "jozani-forest",
        name: { en: "Jozani Forest", fa: "جنگل جوزانی" },
        coords: { lat: -6.2667, lng: 39.4167 },
        blurb: {
          en: "The last large patch of native forest on the island, and the home of the red colobus, a monkey found only on Zanzibar. A ranger walks you through the trees, then along a boardwalk through the mangroves. The monkeys are used to people, but keep your distance.",
          fa: "آخرین لکهٔ بزرگ جنگل بومی جزیره و خانهٔ کولوبوس سرخ، میمونی که فقط در زنگبار زندگی می‌کند. جنگلبان شما را میان درخت‌ها می‌برد و بعد از پل چوبی میان حرا می‌گذرید. میمون‌ها به آدم عادت دارند، ولی فاصله را نگه دارید.",
        },
      },
      {
        id: "kizimkazi-mosque",
        name: { en: "Kizimkazi Mosque", fa: "مسجد کیزیمکازی" },
        coords: { lat: -6.4361, lng: 39.4625 },
        blurb: {
          en: "At Dimbani, in the south of the island, a modest mosque still in use holds a Kufic inscription dated 1107, among the oldest on the East African coast. Tradition credits settlers from Shiraz, though most of the building is from the 18th century. Ask before you go in, and dress with care.",
          fa: "در دیمبانی، جنوب جزیره، مسجدی کوچک هنوز دایر است که کتیبهٔ کوفی‌اش به سال ۵۰۰ قمری (۱۱۰۷ میلادی) می‌رسد، از قدیمی‌ترین کتیبه‌های ساحل شرق آفریقا. روایت‌ها سازندگانش را مهاجران شیرازی می‌دانند، هرچند بیشتر بنای امروزی از قرن هجدهم میلادی است. پیش از ورود اجازه بگیرید و لباس مناسب بپوشید.",
        },
      },
      {
        id: "nungwi",
        name: { en: "Nungwi", fa: "نونگوی" },
        coords: { lat: -5.7264, lng: 39.298 },
        blurb: {
          en: "The northern tip of the island, where the tide goes out less than on the east coast and you can swim at almost any hour. Dhow builders work on the sand. Stay for the sunset, when half the village comes down to the water.",
          fa: "نوک شمالی جزیره که آب کمتر از ساحل شرقی عقب می‌رود و تقریباً هر ساعتی می‌شود شنا کرد. لنج‌سازها روی همین ماسه‌ها کار می‌کنند. برای غروب بمانید، وقتی نیمی از روستا کنار آب می‌آیند.",
        },
      },
      {
        id: "mnemba-atoll",
        name: { en: "Mnemba Atoll", fa: "آتول منمبا" },
        coords: { lat: -5.82, lng: 39.38 },
        blurb: {
          en: "A reef off the north-east coast, protected as a marine conservation area. The little island in the middle is private, but the reef is open: boats come out from the beach in the morning for turtles, reef fish and, if you're lucky, dolphins.",
          fa: "صخره‌های مرجانی شمال شرق جزیره که منطقهٔ حفاظت‌شدهٔ دریایی است. جزیرهٔ کوچک وسطش خصوصی است، ولی صخره‌ها به روی همه باز است: صبح‌ها قایق‌ها از ساحل راه می‌افتند برای دیدن لاک‌پشت و ماهی‌های مرجانی و اگر بخت یار باشد، دلفین.",
        },
      },
    ],
  },
}
