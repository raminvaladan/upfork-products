import type { DestinationBody } from "@/lib/schemas/catalog"

const japanVisaNote = {
  en: "Many nationalities can visit Japan without a visa for short stays; others apply at a Japanese embassy or consulate before they travel. Rules differ by passport, so check with us before you book.",
  fa: "با گذرنامهٔ ایرانی برای ژاپن باید از پیش ویزا بگیرید. درخواست از راه سفارت یا کنسولگری ژاپن است و برنامهٔ سفر و مدارک مالی می‌خواهند، پس دست‌کم دو ماه زودتر شروع کنید. بیشتر مسافران از راه دبی یا استانبول می‌روند؛ اگر توقف طولانی دارید، از ما بپرسید که برای بیرون آمدن از فرودگاه ویزا لازم است یا نه.",
}

const japanMoneyNote = {
  en: "Japan is still fond of cash. Hotels and city shops take cards, but small restaurants, temples and rural buses often don't, and convenience-store cash machines accept most foreign cards. Nobody tips: leave money on the table and someone may run after you with it.",
  fa: "کارت بانکی ایرانی اینجا کار نمی‌کند، پس دلار یا یورو نقد بیاورید و در فرودگاه یا صرافی‌های شهر به ین تبدیل کنید. خیلی از رستوران‌های کوچک و معبدها هم فقط پول نقد می‌گیرند. انعام رسم نیست و اگر پولی روی میز جا بگذارید، شاید دنبالتان بدوند تا پسش بدهند.",
}

const indiaVisaNote = {
  en: "Many nationalities can apply online for an Indian e-visa at least a few days before they travel. Others need a visa from an Indian embassy or consulate. Check with us before you book.",
  fa: "با گذرنامهٔ ایرانی باید پیش از سفر از سفارت یا کنسولگری‌های هند ویزا بگیرید؛ راه معمول ایرانی‌ها همین است، نه ویزای الکترونیکی. چند هفته برایش وقت بگذارید. مسیر معمول پرواز از دبی است و پیش از خرید بلیت با ما هماهنگ کنید.",
}

const indiaMoneyNote = {
  en: "Hotels and city restaurants take cards, but small shops, rickshaws, temples and markets want rupees in cash. Carry small notes, because big ones are hard to break. Leave about 10 per cent in restaurants if no service is charged, and budget a daily tip for your driver and guide.",
  fa: "کارت بانکی ایرانی در هند کار نمی‌کند، پس دلار یا یورو نقد بیاورید و در صرافی‌های مجاز به روپیه تبدیل کنید. اسکناس خرد همیشه همراه داشته باشید، چون ریکشا و دکه‌ها پول درشت را خرد نمی‌کنند. در رستوران اگر حق سرویس نگرفتند، حدود ۱۰ درصد بگذارید و برای راننده و راهنما هم انعام روزانه کنار بگذارید.",
}

export const asiaBodies: Record<string, DestinationBody> = {
  "dst-kyoto": {
    description: {
      en: "Kyoto was Japan's capital for more than a thousand years, and it still keeps time by the seasons: cherry blossom around the start of April, red maples in late November, and a sticky summer when people eat on platforms over the river. Go to the big temples early or late. Between them, walk the back lanes of Higashiyama, where you'll pass a tofu maker, a lacquer shop and a shrine the size of a cupboard.",
      fa: "کیوتو بیش از هزار سال پایتخت ژاپن بود و هنوز تقویمش را از فصل‌ها می‌گیرد: شکوفهٔ گیلاس حدود آخر تعطیلات نوروز، افراهای سرخ در اواخر آبان و اوایل آذر، و تابستانی شرجی که مردم شب‌ها به کنار رودخانه پناه می‌برند. معبدهای بزرگ را صبح زود یا دم غروب ببینید و میانشان در کوچه‌های هیگاشیاما بچرخید. اگر حلال می‌خورید، غذای گیاهی معبدها و توفوی داغ کیوتو کارتان را راحت می‌کند؛ فقط دربارهٔ عصارهٔ ماهی و شراب برنج در خوراک‌ها از پیش بپرسید.",
    },
    highlights: [
      { en: "The vermilion gates of Fushimi Inari at first light", fa: "دروازه‌های شنگرفی فوشیمی ایناری در نخستین روشنایی صبح" },
      { en: "Red maples below the wooden stage of Kiyomizu-dera in late November", fa: "افراهای سرخ زیر ایوان چوبی کیومیزودرا در اواخر پاییز" },
      { en: "The bamboo of Arashiyama before the tour groups arrive", fa: "بامبوزار آراشیاما، پیش از رسیدن گروه‌های تور" },
      { en: "Hot tofu in a garden near Nanzen-ji", fa: "توفوی داغ در باغی نزدیک نانزن‌جی" },
    ],
    visaNote: japanVisaNote,
    moneyNote: japanMoneyNote,
    climate: {
      high: [9, 10, 14, 20, 25, 28, 32, 34, 29, 23, 17, 12],
      low: [2, 2, 4, 9, 15, 19, 24, 25, 21, 14, 8, 4],
      rainMm: [53, 65, 106, 117, 151, 200, 224, 154, 179, 143, 74, 57],
    },
    stops: [
      {
        id: "fushimi-inari",
        name: { en: "Fushimi Inari Taisha", fa: "فوشیمی ایناری" },
        coords: { lat: 34.9671, lng: 135.7727 },
        blurb: {
          en: "Thousands of vermilion gates climb Mount Inari along a path of about four kilometres. The crowds stay near the bottom, so start at dawn and walk up past the fox statues to the quieter shrines near the top.",
          fa: "هزاران دروازهٔ شنگرفی در مسیری حدود چهار کیلومتری از کوه ایناری بالا می‌روند. شلوغی بیشتر پایین کوه است؛ سپیده‌دم راه بیفتید و از کنار مجسمه‌های روباه تا زیارتگاه‌های خلوت بالای کوه بروید.",
        },
      },
      {
        id: "kiyomizu-dera",
        name: { en: "Kiyomizu-dera", fa: "کیومیزودرا" },
        coords: { lat: 34.9949, lng: 135.785 },
        blurb: {
          en: "A hillside temple founded in 778, whose main hall dates from 1633. Its great wooden stage stands about 13 metres above the slope, held up by timber without nails. Walk back down through the old stone lanes of Sannenzaka, past the pottery and tea shops.",
          fa: "معبدی بر دامنهٔ کوه که سال ۷۷۸ میلادی بنیان گذاشته شد و تالار اصلی‌اش از ۱۶۳۳ مانده است. ایوان چوبی بزرگش حدود ۱۳ متر بالاتر از شیب کوه است و بی‌میخ سر پا ایستاده. در راه برگشت از کوچه‌های سنگ‌فرش سان‌نن‌زاکا پایین بیایید، میان مغازه‌های سفال و چای.",
        },
      },
      {
        id: "arashiyama",
        name: { en: "Arashiyama Bamboo Grove", fa: "بامبوزار آراشیاما" },
        coords: { lat: 35.017, lng: 135.6713 },
        blurb: {
          en: "A path through tall bamboo on the western edge of the city, at its best before eight in the morning. Afterwards, see the garden of Tenryu-ji, a Zen temple from the 14th century, and walk along the river to Togetsukyo Bridge.",
          fa: "راهی میان بامبوهای بلند در غرب شهر که پیش از ساعت هشت صبح بهترین حالش را دارد. بعد باغ معبد ذن تنریوجی را ببینید که از قرن چهاردهم میلادی مانده است و کنار رودخانه تا پل توگتسوکیو قدم بزنید.",
        },
      },
      {
        id: "kinkaku-ji",
        name: { en: "Kinkaku-ji", fa: "کینکاکوجی (کوشک طلایی)" },
        coords: { lat: 35.0394, lng: 135.7292 },
        blurb: {
          en: "The Golden Pavilion, its upper floors covered in gold leaf, stands on a still pond in the north of the city. The building you see dates from 1955, rebuilt after a young monk burned the original in 1950. Be at the gate when it opens at nine.",
          fa: "کوشک طلایی، با طبقه‌های بالایی پوشیده از ورق طلا، کنار برکه‌ای آرام در شمال شهر ایستاده است. بنای امروزی سال ۱۹۵۵ ساخته شد، پس از آنکه راهبی جوان بنای قدیمی را در ۱۹۵۰ به آتش کشید. ساعت نه که در را باز می‌کنند، آنجا باشید.",
        },
      },
      {
        id: "gion",
        name: { en: "Gion", fa: "گیون" },
        coords: { lat: 35.0037, lng: 135.7751 },
        blurb: {
          en: "Kyoto's old geisha quarter, with wooden teahouses along Hanamikoji and willows beside the Shirakawa canal. Walk it at dusk when the lanterns come on. Some private lanes are now closed to visitors, and a geiko on her way to work is not there to be photographed.",
          fa: "محلهٔ قدیمی گیشاهای کیوتو، با چای‌خانه‌های چوبی در خیابان هانامی‌کوجی و بیدهای کنار آبراه شیراکاوا. غروب که فانوس‌ها روشن می‌شوند قدم بزنید. بعضی کوچه‌های خصوصی حالا به روی گردشگران بسته است و گیشایی که سر کار می‌رود هم سوژهٔ عکس نیست.",
        },
      },
    ],
  },
  "dst-tokyo": {
    description: {
      en: "Tokyo is less one city than a hundred small ones, joined by trains that run to the minute. A ten-minute walk can take you from a crossing full of screens to a lane of wooden houses and a neighbourhood shrine. Eat where the queue is, at a counter with six stools. Spring and autumn are the easy seasons; June is wet, August is hot and heavy, and typhoons can pass through in September and October.",
      fa: "توکیو بیشتر از آنکه یک شهر باشد، صد شهر کوچک است که قطارهای سروقت به هم وصلشان کرده‌اند. ده دقیقه پیاده‌روی شما را از چهارراهی پر از نمایشگر به کوچه‌ای با خانه‌های چوبی و زیارتگاهی محلی می‌رساند. بهار و پاییز بهترین وقت سفر است؛ خرداد و تیر بارانی است، مرداد گرم و شرجی، و در شهریور و مهر گاهی توفان می‌آید. برای غذای حلال، مسجد توکیو در یویوگی‌اوئهارا فروشگاه حلال دارد و رستوران ماهی هم در شهر کم نیست.",
    },
    highlights: [
      { en: "A sushi breakfast in the lanes of Tsukiji outer market", fa: "صبحانهٔ سوشی در کوچه‌های بازار بیرونی تسوکیجی" },
      { en: "The long walk under the trees to Meiji Jingu", fa: "راه طولانی زیر درخت‌ها تا زیارتگاه میجی" },
      { en: "Senso-ji after dark, when the stalls have shut and the lanterns stay lit", fa: "معبد سنسوجی بعد از تاریکی هوا، وقتی دکه‌ها بسته‌اند و فانوس‌ها هنوز روشن" },
      { en: "Cherry blossom over the Meguro River at the end of March", fa: "شکوفه‌های گیلاس بر رود مگورو، در روزهای نوروز" },
    ],
    visaNote: japanVisaNote,
    moneyNote: japanMoneyNote,
    climate: {
      high: [10, 11, 14, 19, 24, 26, 30, 31, 28, 22, 17, 12],
      low: [1, 2, 5, 10, 15, 19, 22, 24, 20, 15, 9, 4],
      rainMm: [60, 57, 116, 134, 140, 168, 156, 155, 225, 235, 96, 58],
    },
    stops: [
      {
        id: "senso-ji",
        name: { en: "Senso-ji", fa: "معبد سنسوجی" },
        coords: { lat: 35.7148, lng: 139.7967 },
        blurb: {
          en: "Tokyo's oldest temple, founded in 645 and rebuilt after the bombing of 1945. Walk in under the great red lantern of Kaminarimon and along the snack stalls of Nakamise, then come back after dark when the crowds have gone.",
          fa: "قدیمی‌ترین معبد توکیو که سال ۶۴۵ میلادی بنا شد و پس از بمباران ۱۹۴۵ از نو ساختندش. از زیر فانوس بزرگ و سرخ کامیناریمون رد شوید و از میان دکه‌های خوراکی ناکامیسه بگذرید، و بعد از تاریکی هوا که شلوغی خوابید، دوباره برگردید.",
        },
      },
      {
        id: "meiji-jingu",
        name: { en: "Meiji Jingu", fa: "زیارتگاه میجی" },
        coords: { lat: 35.6764, lng: 139.6993 },
        blurb: {
          en: "A shrine completed in 1920 for the Emperor Meiji, set in a forest of about 100,000 trees planted by volunteers. From the noise of Harajuku it takes five minutes to reach a gravel path where you can hear only crows.",
          fa: "زیارتگاهی که سال ۱۹۲۰ برای امپراتور میجی ساخته شد، در جنگلی با حدود صد هزار درخت که داوطلبان کاشته‌اند. از شلوغی هاراجوکو پنج دقیقه راه است تا جادهٔ شنی‌ای که در آن فقط صدای کلاغ می‌آید.",
        },
      },
      {
        id: "tsukiji-outer-market",
        name: { en: "Tsukiji Outer Market", fa: "بازار بیرونی تسوکیجی" },
        coords: { lat: 35.6655, lng: 139.7707 },
        blurb: {
          en: "The wholesale fish auctions moved to Toyosu in 2018, but the outer market stayed, with its knife shops, omelette stands and tiny sushi counters. Come hungry around eight; by early afternoon most of it has closed.",
          fa: "حراجی عمدهٔ ماهی سال ۲۰۱۸ به تویوسو رفت، ولی بازار بیرونی سر جایش ماند، با چاقوفروشی‌ها، دکه‌های املت و پیشخوان‌های کوچک سوشی. حدود ساعت هشت گرسنه بیایید؛ اول بعدازظهر بیشترش بسته است.",
        },
      },
      {
        id: "shibuya-crossing",
        name: { en: "Shibuya Crossing", fa: "چهارراه شیبویا" },
        coords: { lat: 35.6595, lng: 139.7005 },
        blurb: {
          en: "Several roads meet here, and when the lights change the whole junction fills with people walking in every direction. Watch it once from above, then cross it yourself, and stop by the bronze statue of Hachiko, the dog who waited at this station for years after his owner died.",
          fa: "چند خیابان اینجا به هم می‌رسند و چراغ که سبز می‌شود، همهٔ چهارراه پر از آدم می‌شود که از هر طرف می‌روند. یک بار از بالا تماشا کنید و یک بار خودتان رد شوید، و سری هم به مجسمهٔ برنزی هاچیکو بزنید، سگی که سال‌ها همین‌جا چشم‌به‌راه صاحب مرده‌اش ماند.",
        },
      },
      {
        id: "nakameguro",
        name: { en: "Nakameguro", fa: "ناکامگورو" },
        coords: { lat: 35.644, lng: 139.6985 },
        blurb: {
          en: "A narrow river lined with cherry trees, small coffee roasters and clothes shops in low buildings. It's packed for the two weeks of the blossom, and pleasantly ordinary the rest of the year.",
          fa: "رودی باریک با درخت‌های گیلاس در دو طرف، قهوه‌فروشی‌های کوچک و لباس‌فروشی‌هایی در ساختمان‌های کوتاه. دو هفتهٔ فصل شکوفه جای سوزن انداختن نیست و بقیهٔ سال محله‌ای معمولی و دلپذیر است.",
        },
      },
      {
        id: "kamakura",
        name: { en: "Kamakura", fa: "کاماکورا" },
        coords: { lat: 35.3167, lng: 139.5358 },
        blurb: {
          en: "An hour south by train, an old samurai capital by the sea. The bronze Great Buddha, more than 13 metres tall, has sat in the open air since a tsunami swept away its hall in 1498.",
          fa: "یک ساعت با قطار به سمت جنوب، پایتخت قدیمی سامورایی‌ها کنار دریا. بودای برنزی بزرگ، با بیش از ۱۳ متر ارتفاع، از سال ۱۴۹۸ که سونامی تالارش را با خود برد، زیر آسمان نشسته است.",
        },
      },
    ],
  },
  "dst-bali": {
    description: {
      en: "Bali is a Hindu island in a mostly Muslim country, and you notice it within the hour: woven trays of flowers and rice on the pavement, temple gates in every village, a procession holding up the traffic. Stay inland for part of your trip. The rice terraces around Ubud and Sidemen are still watered through subak, a shared system run from the water temples for about a thousand years. The dry months run from April to October, and the rest of the year brings heavy rain.",
      fa: "بالی جزیره‌ای هندو در کشوری با اکثریت مسلمان است و این را همان ساعت اول می‌فهمید: سینی‌های کوچک گل و برنج جلوی در خانه‌ها، دروازهٔ معبد در هر روستا، و دسته‌ای که راه ماشین‌ها را بند آورده. سفر را به ساحل محدود نکنید؛ شالیزارهای پلکانی اوبود و سیدمن هنوز با سوباک آبیاری می‌شوند، نظامی اشتراکی که حدود هزار سال است معبدهای آب اداره‌اش می‌کنند. فصل خشک از فروردین تا مهر است. نوروز هوا هنوز بارانی است و نیپی، روز سکوت بالی که حتی فرودگاه هم بسته می‌شود، معمولاً همان حدود می‌افتد، پس پیش از خرید بلیت نوروزی تاریخش را بپرسید. گوشت خوک اینجا زیاد است، ولی رستوران‌های مسلمان جاوه‌ای هم کم نیستند.",
    },
    highlights: [
      { en: "A cleansing ritual under the spouts of Tirta Empul", fa: "شست‌وشوی آیینی زیر فواره‌های تیرتا امپول" },
      { en: "Walking the terraces of Jatiluwih in the cool of the morning", fa: "قدم زدن در شالیزارهای جاتیلوویه در خنکای صبح" },
      { en: "Sunrise from the top of Mount Batur", fa: "طلوع آفتاب از بالای کوه آتشفشانی باتور" },
      { en: "The kecak dance at sunset above the sea at Uluwatu", fa: "رقص کچاک در غروب، بالای صخره‌های اولواتو" },
    ],
    visaNote: {
      en: "Many nationalities can get a visa on arrival or an e-visa for about 30 days, and every visitor pays a small tourist levy. Rules vary by passport, so check with us before you book.",
      fa: "با گذرنامهٔ ایرانی معمولاً ویزای فرودگاهی در کار نیست و باید پیش از پرواز ویزا گرفت، آن هم با معرفی یک ضامن در اندونزی. این کار را برایتان هماهنگ می‌کنیم و چند هفته زمان می‌برد. عوارض کوچک گردشگری بالی را هم همهٔ مسافران می‌پردازند. بیشتر مسافران از راه دبی یا استانبول می‌آیند.",
    },
    moneyNote: {
      en: "Bali runs on cash in small notes. Keep rupiah for family restaurants, temple donations and drivers, and use the cash machines in Ubud or the south rather than street changers offering a better rate. Bigger restaurants add tax and service to the bill. Elsewhere, rounding up is enough, and a little extra for a driver or guide is welcome.",
      fa: "در بالی با روپیه و اسکناس خرد کارتان راه می‌افتد، چون رستوران‌های کوچک، معبدها و راننده‌ها کارت نمی‌گیرند. اگر از ایران می‌آیید کارت بانکی‌تان کار نمی‌کند، پس دلار نو و بدون تا بیاورید؛ صراف‌ها اسکناس کهنه و تاخورده را نمی‌گیرند یا کمتر حساب می‌کنند. به صرافی‌های کنار خیابان که نرخ بهتری می‌دهند اعتماد نکنید و پولتان را جلوی خودشان بشمارید. انعام اجباری نیست، ولی راننده و راهنما خوشحال می‌شوند.",
    },
    climate: {
      high: [31, 31, 31, 31, 31, 30, 29, 29, 30, 31, 32, 31],
      low: [25, 25, 25, 25, 25, 25, 24, 24, 24, 25, 25, 25],
      rainMm: [388, 299, 214, 115, 73, 51, 30, 16, 41, 68, 149, 299],
    },
    stops: [
      {
        id: "ubud",
        name: { en: "Ubud", fa: "اوبود" },
        coords: { lat: -8.5069, lng: 115.2625 },
        blurb: {
          en: "The island's old court town, with a royal palace, a morning market and painters' studios in the lanes behind. In the evening, dancers perform in the palace courtyard by lamplight, and a short walk on the Campuhan ridge clears the head before breakfast.",
          fa: "شهر قدیمی دربار بالی، با کاخ سلطنتی، بازار صبح و کارگاه نقاش‌ها در کوچه‌های پشتی. شب‌ها در حیاط کاخ زیر نور چراغ رقص اجرا می‌شود و صبح پیش از صبحانه، قدم زدن روی یال چامپوهان حال آدم را جا می‌آورد.",
        },
      },
      {
        id: "tirta-empul",
        name: { en: "Tirta Empul", fa: "تیرتا امپول" },
        coords: { lat: -8.4154, lng: 115.3153 },
        blurb: {
          en: "A water temple founded in 962 around a holy spring. Balinese families queue in sarongs to wash under each spout in turn, and you may join them if someone shows you how. Sarongs are lent at the gate.",
          fa: "معبدی بر سر چشمه‌ای مقدس که سال ۹۶۲ میلادی بنا شد. خانواده‌های بالیایی با لنگ در صف می‌ایستند و زیر فواره‌ها یکی‌یکی خودشان را می‌شویند؛ اگر کسی راهنمایی‌تان کند، شما هم می‌توانید همراهشان شوید. لنگ را دم در می‌دهند.",
        },
      },
      {
        id: "jatiluwih",
        name: { en: "Jatiluwih Rice Terraces", fa: "شالیزارهای جاتیلوویه" },
        coords: { lat: -8.37, lng: 115.131 },
        blurb: {
          en: "The widest rice terraces on the island, on the slopes of Mount Batukaru and part of the subak landscape listed by UNESCO. Marked paths run through the fields. It's cooler here than in the south, and before ten you may have the path to yourself.",
          fa: "پهناورترین شالیزارهای پلکانی بالی بر دامنهٔ کوه باتوکارو، بخشی از منظرهٔ سوباک که در فهرست یونسکو ثبت شده. راه‌های پیاده از میان کشتزارها می‌گذرد. هوا از جنوب جزیره خنک‌تر است و پیش از ساعت ده شاید جز شما کسی در راه نباشد.",
        },
      },
      {
        id: "sidemen",
        name: { en: "Sidemen Valley", fa: "درهٔ سیدمن" },
        coords: { lat: -8.485, lng: 115.436 },
        blurb: {
          en: "A green valley in the east under Mount Agung, with stepped rice fields, a river and village looms weaving songket cloth. There's little to do here except walk, and that is the point.",
          fa: "درهٔ سبزی در شرق جزیره، پای کوه آگونگ، با شالیزارهای پلکانی، رودخانه و دستگاه‌های بافندگی خانگی که پارچهٔ زربفت سونگکت می‌بافند. اینجا کار زیادی جز پیاده‌روی نیست و زیبایی‌اش هم همین است.",
        },
      },
      {
        id: "mount-batur",
        name: { en: "Mount Batur", fa: "کوه باتور" },
        coords: { lat: -8.2421, lng: 115.3751 },
        blurb: {
          en: "An active volcano of 1,717 metres. The walk up starts around four in the morning, takes about two hours and ends with breakfast above the crater lake as the sun rises behind Mount Agung. Afterwards, soak in the hot springs at the foot.",
          fa: "آتشفشانی فعال با ۱۷۱۷ متر ارتفاع. راهپیمایی حدود ساعت چهار صبح شروع می‌شود، نزدیک دو ساعت طول می‌کشد و با صبحانه‌ای بالای دریاچهٔ دهانه تمام می‌شود، وقتی آفتاب از پشت کوه آگونگ بالا می‌آید. بعدش تن خسته را به چشمه‌های آب‌گرم پای کوه بسپارید.",
        },
      },
      {
        id: "uluwatu",
        name: { en: "Uluwatu Temple", fa: "معبد اولواتو" },
        coords: { lat: -8.8291, lng: 115.0849 },
        blurb: {
          en: "A sea temple on a limestone cliff about 70 metres above the Indian Ocean, at the southern end of the island. Come for the kecak dance at sunset, and keep hold of your glasses: the temple's monkeys steal them and trade them back for fruit.",
          fa: "معبدی دریایی روی صخره‌ای آهکی، حدود ۷۰ متر بالاتر از اقیانوس هند، در جنوب جزیره. غروب برای رقص کچاک بیایید و مراقب عینکتان باشید، چون میمون‌های معبد می‌قاپندش و با میوه پس می‌دهند.",
        },
      },
    ],
  },
  "dst-ha-long-bay": {
    description: {
      en: "Ha Long means 'descending dragon', and the old story says the islands are the jewels it spat into the sea. Nearly two thousand limestone towers rise from shallow green water, and the way to understand them is to spend a night among them on a boat, after the day-trippers have left. In spring and autumn the air is clearer. From June to September storms can keep every boat in port at short notice, and January and February are often cold and misty.",
      fa: "هالونگ یعنی «اژدهایی که فرود آمد» و در افسانه‌ها جزیره‌ها همان گوهرهایی‌اند که از دهانش به دریا افتاد. نزدیک به دو هزار برج آهکی از آب کم‌عمق و سبز بیرون زده‌اند و راه درست دیدنشان این است که شبی روی قایق میانشان بمانید، وقتی گردشگران یک‌روزه رفته‌اند. بهار و پاییز هوا صاف‌تر است؛ از خرداد تا شهریور گاهی توفان همهٔ قایق‌ها را در اسکله نگه می‌دارد و دی و بهمن سرد و مه‌آلود است. غذای قایق بیشتر دریایی است؛ اگر حلال می‌خورید از پیش به ما بگویید تا آشپز بداند.",
    },
    highlights: [
      { en: "A night at anchor among the limestone towers", fa: "یک شب لنگر انداختن میان برج‌های آهکی" },
      { en: "Kayaking under rock arches in Lan Ha Bay", fa: "کایاک‌سواری زیر طاق‌های سنگی خلیج لان‌ها" },
      { en: "The view from the top of Ti Top Island at the end of the day", fa: "منظرهٔ خلیج از بالای جزیرهٔ تی‌توپ، دم غروب" },
      { en: "Fresh squid and spring rolls cooked on board", fa: "ماهی مرکب تازه و اسپرینگ‌رول ویتنامی روی عرشهٔ قایق" },
    ],
    visaNote: {
      en: "Many nationalities can apply online for a Vietnamese e-visa, and a few are exempt for short stays. Rules change, so check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید پیش از پرواز ویزای ویتنام داشته باشید. راهش معمولاً ویزای الکترونیکی است، ولی قانون‌ها زود عوض می‌شوند، پس پیش از خرید بلیت از ما بپرسید. فرودگاه ورودی هانوی است و مسیر معمول از دبی یا استانبول می‌گذرد. از هانوی تا اسکله حدود سه ساعت جاده است.",
    },
    moneyNote: {
      en: "Carry dong for the road and the island stops, because there are no cash machines on the water. Many boats add drinks and extras to a bill you settle at the end, often by card. Crews share a tip envelope on the last morning, and it's a real part of their pay.",
      fa: "روی آب خودپرداز پیدا نمی‌شود و کارت ایرانی هم به کار نمی‌آید، پس در هانوی دلار یا یورو را به دونگ تبدیل کنید. نوشیدنی و خرج‌های اضافه را معمولاً آخر سفر حساب می‌کنند و با پول نقد هم می‌شود پرداخت. دم رفتن پاکتی برای خدمه می‌گذارند که انعامتان را در آن بگذارید و بخش مهمی از درآمدشان است.",
    },
    climate: {
      high: [19, 20, 22, 26, 30, 32, 32, 31, 31, 29, 26, 22],
      low: [14, 15, 18, 22, 25, 26, 26, 25, 24, 22, 19, 15],
      rainMm: [25, 25, 40, 90, 170, 300, 325, 445, 280, 160, 35, 20],
    },
    stops: [
      {
        id: "sung-sot-cave",
        name: { en: "Sung Sot Cave", fa: "غار سونگ‌سوت" },
        coords: { lat: 20.844, lng: 107.093 },
        blurb: {
          en: "The 'cave of surprises' on Bo Hon Island, reached by a steep stair from the water. A path leads through three lit chambers, each larger than the last, with ceilings worn into ripples by old seas.",
          fa: "«غار شگفتی‌ها» در جزیرهٔ بوهون که با پلکانی تند از کنار آب به آن می‌رسید. راهی از میان سه تالار روشن می‌گذرد که هر کدام از قبلی بزرگ‌تر است و سقفش را دریاهای قدیم موج‌موج تراشیده‌اند.",
        },
      },
      {
        id: "ti-top-island",
        name: { en: "Ti Top Island", fa: "جزیرهٔ تی‌توپ" },
        coords: { lat: 20.8588, lng: 107.081 },
        blurb: {
          en: "A small island named after the Soviet cosmonaut Gherman Titov, who came here with Ho Chi Minh in 1962. About 400 steps climb from the little beach to a lookout over the whole bay. Go late in the day, after the tour boats have moved on.",
          fa: "جزیره‌ای کوچک به نام گرمان تیتوف، فضانورد شوروی، که سال ۱۹۶۲ همراه هوشی‌مین به اینجا آمد. حدود ۴۰۰ پله از ساحل کوچکش تا دیدگاهی بالا می‌رود که همهٔ خلیج را نشان می‌دهد. آخر روز بروید، وقتی قایق‌های گردشگری رفته‌اند.",
        },
      },
      {
        id: "lan-ha-bay",
        name: { en: "Lan Ha Bay", fa: "خلیج لان‌ها" },
        coords: { lat: 20.7667, lng: 107.0833 },
        blurb: {
          en: "The quieter bay south of Ha Long, with some 300 islands, small white beaches and fewer boats. It's the best water for a kayak: tide permitting, you can paddle under the rock arches into closed lagoons.",
          fa: "خلیج خلوت‌تر جنوب هالونگ، با حدود ۳۰۰ جزیره، ساحل‌های کوچک سفید و قایق‌های کمتر. اینجا بهترین آب برای کایاک است و اگر جزر و مد اجازه بدهد، می‌شود از زیر طاق‌های سنگی به برکه‌های بسته رفت.",
        },
      },
      {
        id: "cat-ba-national-park",
        name: { en: "Cat Ba National Park", fa: "پارک ملی کات‌با" },
        coords: { lat: 20.8, lng: 107.0 },
        blurb: {
          en: "Forested limestone hills on the largest island of the area, home to the Cat Ba langur, one of the rarest monkeys in the world. You'd be lucky to see one, but a steep morning path climbs to the Ngu Lam lookout for the view. Wear proper shoes, because the rock is sharp and slippery.",
          fa: "تپه‌های آهکی پوشیده از جنگل در بزرگ‌ترین جزیرهٔ منطقه، خانهٔ لنگور کات‌با که از کمیاب‌ترین میمون‌های دنیاست. دیدنش بخت می‌خواهد، ولی صبح راهی تند تا دیدگاه نگولام بالا می‌رود که منظره‌اش ارزش زحمت را دارد. کفش مناسب بپوشید، چون سنگ‌ها تیز و لغزنده‌اند.",
        },
      },
      {
        id: "bai-tu-long-bay",
        name: { en: "Bai Tu Long Bay", fa: "خلیج بای‌تولونگ" },
        coords: { lat: 20.9167, lng: 107.3 },
        blurb: {
          en: "The same limestone country north-east of Ha Long, with far fewer boats on the water. A few fishing families still work here, and one may row you between the rocks in a bamboo boat. Most of the floating villages in these bays have moved ashore in recent years.",
          fa: "همان سرزمین آهکی در شمال شرق هالونگ، با قایق‌های خیلی کمتر. چند خانوادهٔ ماهیگیر هنوز اینجا کار می‌کنند و شاید یکی‌شان با قایق بامبو شما را میان صخره‌ها بگرداند. بیشتر روستاهای شناور این خلیج‌ها در سال‌های اخیر به خشکی کوچ کرده‌اند.",
        },
      },
    ],
  },
  "dst-maldives": {
    description: {
      en: "The Maldives are about 1,200 coral islands strung across the equator, most of them so low you can see the sea from every side. The choice that matters is the kind of island. A resort island gives you a private lagoon and a reef off the beach; a local island costs far less, has a mosque and a school, and keeps its own rules (no alcohol, and swimwear only on the marked beach). December to April is the dry season. From May to November it rains more, and that is also when the manta rays come.",
      fa: "مالدیو حدود ۱۲۰۰ جزیرهٔ مرجانی است که دو سوی خط استوا پراکنده‌اند و بیشترشان آن‌قدر کوتاه‌اند که از هر طرف دریا پیداست. انتخاب اصلی این است که کدام جور جزیره را می‌خواهید. جزیرهٔ هتلی تالاب خصوصی دارد و صخره‌های مرجانی‌اش از جلوی ساحل شروع می‌شود؛ جزیرهٔ محلی خیلی ارزان‌تر است، مسجد و مدرسه دارد و مردمش مسلمان‌اند: الکل نیست، غذا حلال است و لباس شنا فقط در ساحل مشخص‌شده پوشیده می‌شود. فصل خشک از آذر تا فروردین است. از اردیبهشت تا آبان باران بیشتر می‌شود، ولی فصل سپرماهی‌های مانتا هم همین وقت است.",
    },
    highlights: [
      { en: "Snorkelling from the beach on your own stretch of reef", fa: "شنا با ماسک از همان ساحل، روی صخره‌های مرجانی" },
      { en: "Swimming beside whale sharks in South Ari Atoll", fa: "شنا کنار کوسه‌نهنگ در جنوب آتول آری" },
      { en: "Manta rays feeding at Hanifaru Bay, roughly July to October", fa: "سپرماهی‌های مانتا در خلیج هانیفارو، حدود تیر تا مهر" },
      { en: "An evening of bodu beru drums on Fulidhoo", fa: "شبی با طبل‌های بودوبرو در جزیرهٔ فولیدو" },
    ],
    visaNote: {
      en: "Most nationalities receive a free 30-day visa on arrival with a valid passport, a return ticket and a confirmed booking. There's also a short online declaration to complete before you fly. Check with us if you're unsure about your passport.",
      fa: "مالدیو از معدود مقصدهایی است که برای گذرنامهٔ ایرانی ویزای پیشین نمی‌خواهد: در فرودگاه ویزای ۳۰ روزهٔ رایگان می‌دهند، به شرط گذرنامهٔ معتبر، بلیت برگشت و رزرو قطعی اقامت. فرم اظهارنامهٔ آنلاین را هم باید چند روز پیش از پرواز پر کنید که لینکش را برایتان می‌فرستیم. مسیر معمول از دبی است و اگر بلیتتان یکسره باشد و از فرودگاه بیرون نروید، معمولاً ویزای امارات لازم نیست.",
    },
    moneyNote: {
      en: "Resorts price in US dollars and add a service charge of about 10 per cent plus tax, so check whether your rate includes them. On local islands, carry some rufiyaa or clean dollar notes for guesthouses and cafes. Tipping isn't expected beyond the service charge, though a little for your boat crew or room attendant is appreciated.",
      fa: "در هتل‌های جزیره‌ای قیمت‌ها به دلار است و حدود ۱۰ درصد حق سرویس و مالیات رویش می‌آید، پس ببینید قیمتی که گرفته‌اید این‌ها را دارد یا نه. چون کارت ایرانی اینجا کار نمی‌کند، برای خرج‌های اضافه دلار نقد و تمیز کنار بگذارید؛ بعضی هتل‌ها موقع پذیرش کارت یا سپردهٔ نقدی می‌خواهند. در جزیره‌های محلی هم دلار می‌گیرند و هم روفیه. انعام اجباری نیست.",
    },
    climate: {
      high: [31, 31, 32, 32, 32, 31, 31, 31, 31, 31, 30, 30],
      low: [26, 26, 27, 27, 27, 26, 26, 26, 26, 26, 26, 26],
      rainMm: [87, 38, 49, 127, 238, 146, 198, 193, 214, 245, 236, 212],
    },
    stops: [
      {
        id: "male",
        name: { en: "Malé", fa: "ماله" },
        coords: { lat: 4.1787, lng: 73.5096 },
        blurb: {
          en: "The capital, one of the most crowded small islands in the world, is worth a morning between flights. See the Old Friday Mosque, built of carved coral stone in 1658, then the fish market when the boats come in.",
          fa: "پایتخت کوچک و پرجمعیت مالدیو که ارزش یک صبح میان دو پرواز را دارد. مسجد جمعهٔ قدیمی را ببینید که سال ۱۶۵۸ از سنگ مرجانی کنده‌کاری‌شده ساخته شد، و بعد بازار ماهی را وقتی قایق‌ها می‌رسند.",
        },
      },
      {
        id: "maafushi",
        name: { en: "Maafushi", fa: "مافوشی" },
        coords: { lat: 3.9436, lng: 73.4894 },
        blurb: {
          en: "A local island in South Malé Atoll, under an hour by speedboat from the airport, with guesthouses, a marked swimming beach and day trips to sandbanks and reefs. A good base if you'd rather spend less and see how Maldivians live.",
          fa: "جزیره‌ای محلی در آتول جنوبی ماله، کمتر از یک ساعت با قایق تندرو از فرودگاه، با مهمان‌خانه‌ها، ساحل مخصوص شنا و گشت‌های یک‌روزه به تل‌های شنی و صخره‌های مرجانی. اگر می‌خواهید کمتر خرج کنید و زندگی مردم را هم ببینید، جای خوبی است.",
        },
      },
      {
        id: "fulidhoo",
        name: { en: "Fulidhoo", fa: "فولیدو" },
        coords: { lat: 3.68, lng: 73.415 },
        blurb: {
          en: "A small island in Vaavu Atoll where nurse sharks and stingrays gather under the jetty in the evening. The guesthouses are a few minutes' walk from the sand, and on some nights the islanders bring out the bodu beru drums.",
          fa: "جزیره‌ای کوچک در آتول واوو که غروب‌ها کوسه‌های پرستار و سپرماهی‌ها زیر اسکله‌اش جمع می‌شوند. چند قدم آن‌طرف‌تر مهمان‌خانه‌ها و ساحل شنی است و بعضی شب‌ها مردم جزیره طبل‌های بودوبرو را بیرون می‌آورند.",
        },
      },
      {
        id: "dhigurah",
        name: { en: "Dhigurah", fa: "دیگوراه" },
        coords: { lat: 3.5333, lng: 72.9167 },
        blurb: {
          en: "A long, thin island in South Ari Atoll, beside a protected area where whale sharks can be seen all year. Boats go out in the morning to look for them along the reef, and you snorkel near them, keeping your distance.",
          fa: "جزیره‌ای باریک و دراز در جنوب آتول آری، کنار منطقهٔ حفاظت‌شده‌ای که در همهٔ سال می‌شود کوسه‌نهنگ دید. صبح‌ها قایق‌ها برای پیدا کردنشان کنار صخره‌ها می‌روند و شما با رعایت فاصله نزدیکشان شنا می‌کنید.",
        },
      },
      {
        id: "hanifaru-bay",
        name: { en: "Hanifaru Bay", fa: "خلیج هانیفارو" },
        coords: { lat: 5.1711, lng: 73.1406 },
        blurb: {
          en: "A small reef inlet in Baa Atoll, part of a UNESCO biosphere reserve, where the tide traps plankton and manta rays come in to feed, sometimes a hundred at once. It's snorkelling only, with limited numbers, and the season runs roughly from July to October.",
          fa: "خلیج کوچکی میان صخره‌های مرجانی در آتول باء، در منطقه‌ای که یونسکو ذخیره‌گاه زیست‌کره شناخته است. جزر و مد پلانکتون را اینجا به دام می‌اندازد و سپرماهی‌های مانتا برای خوردن می‌آیند، گاهی صدتایی با هم. غواصی ممنوع است و فقط می‌شود با ماسک شنا کرد، آن هم با تعداد محدود، و فصلش تقریباً از تیر تا مهر است.",
        },
      },
    ],
  },
  "dst-rajasthan": {
    description: {
      en: "Rajasthan is the India of forts and desert kings, and Jaipur is the easiest way in. Jai Singh II laid out the city on a grid in 1727, and its old walls have been painted pink since 1876, when it dressed up for the Prince of Wales. Stay in a haveli, one of the old courtyard mansions, and go to the forts early. From October to March the days are warm and the nights cool; by May it passes 40 degrees, and the monsoon arrives in July.",
      fa: "راجستان هند قلعه‌ها و راجه‌های کویر است و جیپور آسان‌ترین راه ورود به آن. جی‌سینگ دوم سال ۱۷۲۷ نقشهٔ شهر را شطرنجی کشید و دیوارهای شهر قدیم از ۱۸۷۶ که برای آمدن ولیعهد بریتانیا آراستندش، صورتی مانده است. هوا از مهر تا اسفند خوب است؛ در خرداد گرما از ۴۰ درجه می‌گذرد و از تیر باران‌های موسمی می‌رسد. در خانه‌ای حیاط‌دار و قدیمی بمانید که اینجا «حویلی» صدایش می‌کنند، و یادتان باشد بیشتر مردم گیاه‌خوارند، پس غذای بی‌گوشت همیشه هست. کلمه‌های فارسی هم اینجا غریبه نیستند: شیش‌محل، دیوان عام، دیوان خاص.",
    },
    highlights: [
      { en: "The mirrored ceilings of Sheesh Mahal in Amber Fort", fa: "شیش‌محل قلعهٔ آمبر و آینه‌کاری سقف‌هایش" },
      { en: "Hawa Mahal in the early light, before the traffic fills the street", fa: "هوا محل در نور اول صبح، پیش از پر شدن خیابان" },
      { en: "Sunset over the Pink City from the walls of Nahargarh", fa: "غروب شهر صورتی از روی باروهای قلعهٔ ناهارگر" },
      { en: "Stamping cloth with a carved block in Bagru", fa: "چاپ پارچه با مهر چوبی در روستای باگرو" },
    ],
    visaNote: indiaVisaNote,
    moneyNote: indiaMoneyNote,
    climate: {
      high: [23, 26, 32, 38, 41, 40, 35, 33, 34, 34, 30, 25],
      low: [8, 12, 17, 23, 27, 28, 26, 25, 24, 20, 14, 10],
      rainMm: [6, 10, 4, 7, 12, 62, 191, 203, 80, 19, 2, 4],
    },
    stops: [
      {
        id: "amber-fort",
        name: { en: "Amber Fort", fa: "قلعهٔ آمبر" },
        coords: { lat: 26.9855, lng: 75.8513 },
        blurb: {
          en: "A hilltop palace-fort begun in 1592, about 11 kilometres north of Jaipur. Walk up the ramp rather than ride an elephant, arrive at opening time, and save the mirror hall of Sheesh Mahal for last.",
          fa: "کاخ‌قلعه‌ای بر تپه که ساختش از ۱۵۹۲ آغاز شد، حدود ۱۱ کیلومتر شمال جیپور. سربالایی را پیاده بروید و سوار فیل نشوید. وقت باز شدن برسید و شیش‌محل را برای آخر بگذارید؛ آینه‌کاری‌اش ایرانی‌ها را یاد حرم‌ها و خانه‌های قدیم خودمان می‌اندازد.",
        },
      },
      {
        id: "hawa-mahal",
        name: { en: "Hawa Mahal", fa: "هوا محل" },
        coords: { lat: 26.9239, lng: 75.8267 },
        blurb: {
          en: "The Palace of Winds, built in 1799: five storeys of pink sandstone and 953 small windows, made so that women of the court could watch the street without being seen. The facade is best in the first hour of sun.",
          fa: "«کاخ باد» که سال ۱۷۹۹ ساخته شد: پنج طبقه ماسه‌سنگ صورتی با ۹۵۳ پنجرهٔ کوچک، تا زنان دربار بتوانند خیابان را ببینند و دیده نشوند. نما در ساعت اول آفتاب از همیشه زیباتر است.",
        },
      },
      {
        id: "jantar-mantar",
        name: { en: "Jantar Mantar", fa: "جانتر مانتر" },
        coords: { lat: 26.9247, lng: 75.8245 },
        blurb: {
          en: "An observatory of giant masonry instruments completed around 1734 by Jai Singh II, an astronomer as well as a king. Its great sundial stands about 27 metres high and still tells the local time to within seconds. Hire a guide here, because the shapes mean little until someone explains them.",
          fa: "رصدخانه‌ای از ابزارهای سنگی غول‌پیکر که جی‌سینگ دوم حدود ۱۷۳۴ ساخت، پادشاهی که منجم هم بود و زیج معروفش به فارسی نوشته شد. ساعت آفتابی بزرگش حدود ۲۷ متر بلندی دارد و هنوز تا چند ثانیه دقیق است. اینجا راهنما بگیرید، چون تا کسی توضیح ندهد این شکل‌ها چیزی نمی‌گویند.",
        },
      },
      {
        id: "nahargarh-fort",
        name: { en: "Nahargarh Fort", fa: "قلعهٔ ناهارگر" },
        coords: { lat: 26.9374, lng: 75.8155 },
        blurb: {
          en: "A fort from 1734 on the ridge above the old city, built to guard it and never attacked. Come for the hour before sunset, when the whole grid of Jaipur lies below you and the lights come on one street at a time.",
          fa: "قلعه‌ای از ۱۷۳۴ بر یال کوه بالای شهر قدیم که برای نگهبانی ساخته شد و هیچ‌وقت به آن حمله نشد. یک ساعت پیش از غروب بیایید، وقتی نقشهٔ شطرنجی جیپور زیر پایتان است و چراغ‌ها خیابان به خیابان روشن می‌شوند.",
        },
      },
      {
        id: "bagru",
        name: { en: "Bagru", fa: "باگرو" },
        coords: { lat: 26.81, lng: 75.54 },
        blurb: {
          en: "A village about 30 kilometres from Jaipur, where families have printed cotton by hand with carved wooden blocks and natural dyes for generations. Spend a morning in a workshop, try the block yourself, and buy directly from the people who made the cloth.",
          fa: "روستایی حدود ۳۰ کیلومتری جیپور که خانواده‌هایش نسل‌هاست با مهرهای چوبی و رنگ‌های گیاهی روی پارچهٔ نخی چاپ می‌زنند، چیزی شبیه قلمکار اصفهان. صبحی را در کارگاهی بگذرانید، خودتان هم مهر بزنید و پارچه را از دست همان کسی بخرید که چاپش کرده.",
        },
      },
    ],
  },
  "dst-kerala": {
    description: {
      en: "Kerala is a long green strip between the Arabian Sea and the Western Ghats, and it has sold pepper to the world for more than two thousand years. That trade left a synagogue, Portuguese and Dutch churches and old mosques within a few streets of each other in Kochi. Inland, the tea hills of Munnar are cool and often in cloud; on the coast, the backwaters carry rice barges turned into houseboats. Come between November and March. The monsoon from June to September is heavy, though many people choose it for Ayurvedic treatment.",
      fa: "کرالا نواری سبز و باریک میان دریای عرب و رشته‌کوه غات غربی است و بیش از دو هزار سال است که به دنیا فلفل می‌فروشد. همین تجارت در چند خیابان کوچی کنیسه و کلیسا و مسجد را کنار هم نشانده، و یادگار ایرانی‌ها را هم می‌شود دید: در کلیسایی قدیمی در کوتایام صلیبی هست با کتیبه‌ای به خط پهلوی. حدود یک‌چهارم مردم کرالا مسلمان‌اند و غذای حلال، به‌ویژه ماهی و بریانی، راحت پیدا می‌شود. بهترین وقت سفر از آبان تا اسفند است؛ باران‌های موسمی خرداد تا شهریور سنگین است، ولی اهل طب سنتی آیورودا همین فصل را بیشتر دوست دارند.",
    },
    highlights: [
      { en: "Chinese fishing nets on the shore at Fort Kochi at sunset", fa: "تورهای ماهیگیری چینی در ساحل فورت کوچی هنگام غروب" },
      { en: "A night on a rice barge in the Alappuzha backwaters", fa: "شبی روی قایق‌خانه در آبراه‌های آلاپوژا" },
      { en: "Morning tea among the hills of Munnar", fa: "چای صبحگاهی میان تپه‌های مونار" },
      { en: "An early boat on Periyar Lake, with elephants at the water's edge", fa: "قایق‌سواری صبح زود روی دریاچهٔ پریار، با فیل‌هایی که کنار آب ایستاده‌اند" },
    ],
    visaNote: indiaVisaNote,
    moneyNote: indiaMoneyNote,
    climate: {
      high: [34, 35, 35, 34, 33, 31, 30, 30, 31, 32, 33, 33],
      low: [21, 22, 24, 25, 25, 24, 23, 23, 23, 23, 23, 22],
      rainMm: [2, 15, 40, 116, 225, 596, 571, 458, 359, 343, 176, 53],
    },
    stops: [
      {
        id: "fort-kochi",
        name: { en: "Fort Kochi", fa: "فورت کوچی" },
        coords: { lat: 9.9671, lng: 76.2427 },
        blurb: {
          en: "An old port of pepper merchants, with Chinese fishing nets on the shore, the church where Vasco da Gama was first buried, and a 16th-century synagogue in nearby Mattancherry. See the nets at dusk, and a Kathakali performance after dark.",
          fa: "بندر قدیمی بازرگانان فلفل، با تورهای ماهیگیری چینی در ساحل، کلیسایی که واسکو دا گاما نخست در آن به خاک سپرده شد و کنیسه‌ای از قرن شانزدهم در ماتانچری همان نزدیکی. غروب تورها را ببینید و شب به تماشای نمایش کاتاکالی بروید.",
        },
      },
      {
        id: "munnar",
        name: { en: "Munnar", fa: "مونار" },
        coords: { lat: 10.0889, lng: 77.0595 },
        blurb: {
          en: "A hill town at about 1,500 metres, with tea gardens planted from the late 19th century. The air is cool enough for a jumper. Walk through the estates, visit a working factory, and go up to Eravikulam for the rare Nilgiri tahr, unless the park has closed for the calving in early spring.",
          fa: "شهری کوهستانی در ارتفاع حدود ۱۵۰۰ متری با باغ‌های چای که از اواخر قرن نوزدهم کاشته شده‌اند. هوا آن‌قدر خنک است که ژاکت لازم می‌شود. در باغ‌ها پیاده‌روی کنید، کارخانهٔ چایی را از نزدیک ببینید و اگر پارک ملی اراویکولام باز بود، به دیدن بز کوهی نیلگیری بروید؛ پارک در فصل زادوولد، حدود اسفند، بسته است.",
        },
      },
      {
        id: "periyar",
        name: { en: "Periyar Tiger Reserve", fa: "منطقهٔ حفاظت‌شدهٔ پریار" },
        coords: { lat: 9.5775, lng: 77.18 },
        blurb: {
          en: "A tiger reserve around a lake made by a dam in 1895. Go out on an early boat to watch elephants and gaur at the water's edge, or walk the forest with a ranger. Tigers are rarely seen, so come for the forest. The spice gardens of Thekkady are next door.",
          fa: "منطقهٔ حفاظت‌شدهٔ ببر، گرد دریاچه‌ای که سدی در سال ۱۸۹۵ ساخته است. صبح زود با قایق بروید و فیل‌ها و گاوهای وحشی را کنار آب ببینید، یا با جنگلبان در جنگل راه بروید. ببر را کم می‌شود دید، پس به امید جنگل بیایید. باغ‌های ادویهٔ تکادی هم بغل دستش است.",
        },
      },
      {
        id: "alappuzha-backwaters",
        name: { en: "Alappuzha Backwaters", fa: "آبراه‌های آلاپوژا" },
        coords: { lat: 9.4981, lng: 76.3388 },
        blurb: {
          en: "The start of a maze of canals and lagoons running back from the coast around Vembanad Lake. Board a kettuvallam, a wooden rice barge now fitted with cabins, and spend a night passing villages where people wash, fish and go to school by boat.",
          fa: "سرآغاز شبکه‌ای از کانال‌ها و تالاب‌ها که از ساحل تا دور دریاچهٔ ومباناد می‌رود. سوار کتووالام شوید، قایق چوبی حمل برنج که حالا کابین دارد، و شبی را روی آب بمانید، از کنار روستاهایی که مردمش کنار آب لباس می‌شویند، ماهی می‌گیرند و با قایق به مدرسه می‌روند.",
        },
      },
      {
        id: "varkala",
        name: { en: "Varkala", fa: "وارکالا" },
        coords: { lat: 8.7379, lng: 76.7163 },
        blurb: {
          en: "A beach town below red laterite cliffs on the Arabian Sea, with a footpath along the cliff top. The sea is strong, so swim between the lifeguards' flags. In the morning, pilgrims come down to the water at Papanasam, the beach below.",
          fa: "شهری ساحلی زیر صخره‌های سرخ‌رنگ کنار دریای عرب، با راهی پیاده بر لبهٔ صخره. موج‌ها قوی‌اند، پس میان پرچم‌های نجات‌غریق شنا کنید. صبح‌ها زائران برای آیین‌هایشان به ساحل پاپاناسام، پایین صخره، می‌آیند.",
        },
      },
    ],
  },
}
