import type { DestinationBody } from "@/lib/schemas/catalog"

export const menaBodies: Record<string, DestinationBody> = {
  "dst-dubai": {
    description: {
      en: "Dubai was a trading and pearl-diving port on a saltwater creek until oil came in the 1960s. The old town around that creek still runs on wooden abras, spice sacks and wind towers, twenty minutes from the tallest building on earth. From November to March the weather suits a morning on the beach and an evening in the desert. From June to September it is too hot to stay outside for long.",
      fa: "ایرانی‌ها دبی را بیشتر با خرید و فرودگاهش می‌شناسند، ولی کنار خور قدیمی، شهر دیگری هم هست. پیش از نفت، دبی بندر تجارت و صید مروارید بود و بازرگانانی از بستک، در جنوب ایران، اینجا خانه‌هایی با بادگیر ساختند که هنوز سر پا هستند. آبان تا اسفند هوا برای ساحل و شب‌های کویر خوب است؛ از خرداد تا شهریور آن‌قدر گرم است که بیرون ماندن سخت می‌شود.",
    },
    highlights: [
      { en: "The one-dirham abra across the creek", fa: "گذشتن از خور با قایق چوبی یک‌درهمی" },
      { en: "The wind-tower lanes of Al Fahidi", fa: "کوچه‌های بادگیردار بستکیه، یادگار بازرگانان ایرانی" },
      { en: "Sunset from the upper decks of the Burj Khalifa", fa: "غروب از طبقه‌های بالای برج خلیفه" },
      { en: "A night among the dunes and Arabian oryx", fa: "شبی میان تپه‌های شنی، غزال‌ها و اوریکس‌ها" },
    ],
    visaNote: {
      en: "Many nationalities get a visa on arrival or enter visa-free; others apply in advance through a hotel or agency. Check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزا بگیرید. درخواست از راه آژانس یا هتل ثبت می‌شود و قانون‌ها و زمان صدورش برای ایرانی‌ها زود به زود عوض می‌شود. پیش از خرید بلیت وضعیت روز را از ما بپرسید و اگر فقط از فرودگاه دبی ترانزیت می‌کنید، آن را هم بگویید.",
    },
    moneyNote: {
      en: "The dirham is pegged to the US dollar, at about 3.67 to one. Cards work almost everywhere, but carry coins for the abra and cash for the souks, where bargaining is normal. Restaurants often add a service charge; if they don't, ten per cent is fine.",
      fa: "درهم به دلار وابسته است و هر دلار حدود ۳٫۶۷ درهم می‌ارزد. صرافی همه‌جا هست و دلار و یورو را راحت تبدیل می‌کند. کارت ایرانی کار نمی‌کند، ولی بیشتر جاها نقد هم می‌گیرند. برای قایق سکه داشته باشید و در بازارها چانه بزنید، چون رسم است. رستوران‌ها معمولاً هزینهٔ سرویس را حساب می‌کنند؛ اگر نکردند، ده درصد کافی است.",
    },
    climate: {
      high: [24, 25, 29, 33, 38, 40, 41, 41, 39, 36, 31, 27],
      low: [14, 15, 18, 21, 25, 27, 30, 30, 27, 24, 20, 16],
      rainMm: [19, 25, 22, 7, 0, 0, 1, 1, 0, 1, 3, 16],
    },
    stops: [
      {
        id: "al-fahidi",
        name: { en: "Al Fahidi Historical Neighbourhood", fa: "محلهٔ قدیمی الفهیدی (بستکیه)" },
        coords: { lat: 25.2637, lng: 55.2972 },
        blurb: {
          en: "The old merchants' quarter on the creek, a maze of coral-stone and gypsum houses topped with wind towers, built by traders from Bastak in southern Iran. Walk it in the morning, before the heat, and stop at one of the courtyard cafés.",
          fa: "محلهٔ قدیمی بازرگانان کنار خور، پیچ‌درپیچ با خانه‌هایی از سنگ مرجانی و گچ و بادگیرهایی که بالای بام‌ها ایستاده‌اند. سازندگانش بازرگانانی از بستک هرمزگان بودند و نام بستکیه هم از همان‌جا آمده است. صبح پیش از گرما بروید و در کافه‌ای در یکی از حیاط‌ها چای بخورید.",
        },
      },
      {
        id: "creek-and-souks",
        name: { en: "Dubai Creek and the Old Souks", fa: "خور دبی و بازارهای قدیمی" },
        coords: { lat: 25.2689, lng: 55.2968 },
        blurb: {
          en: "A wooden abra crosses the creek to Deira in a few minutes for a single dirham. Walk up through the spice souk, where many shopkeepers speak Persian, to the long arcade of the gold souk. Dhows still load cargo along the quay for Iran and the Gulf.",
          fa: "قایق چوبی چند دقیقه‌ای و با یک درهم از خور به دیره می‌رود. از بازار ادویه، که خیلی از فروشنده‌هایش فارسی حرف می‌زنند، تا دالان بلند بازار طلا پیاده بروید. کنار اسکله لنج‌های بارکش هنوز برای بندرهای ایران و خلیج فارس بار می‌زنند.",
        },
      },
      {
        id: "burj-khalifa",
        name: { en: "Burj Khalifa", fa: "برج خلیفه" },
        coords: { lat: 25.1972, lng: 55.2744 },
        blurb: {
          en: "At 828 metres, the tallest building in the world since 2010. Book the sunset slot on an upper deck well ahead, as it sells out. Then walk down to the lake below, where the fountains run every half-hour in the evening.",
          fa: "۸۲۸ متر بلندی دارد و از سال ۲۰۱۰ میلادی بلندترین ساختمان جهان است. بلیت ساعت غروب برای یکی از طبقه‌های بالا را زودتر بگیرید، چون تمام می‌شود. بعد پایین بیایید کنار دریاچه‌ای که شب‌ها هر نیم ساعت فواره‌هایش نمایش می‌دهند.",
        },
      },
      {
        id: "umm-suqeim-beach",
        name: { en: "Umm Suqeim Beach", fa: "ساحل ام‌سقیم" },
        coords: { lat: 25.1476, lng: 55.195 },
        blurb: {
          en: "A free public beach with soft sand, warm water and the sail-shaped tower out to sea. Swim early or at sunset: the sand is hot by noon and the sun is strong even in winter. Cover up when you leave the sand.",
          fa: "ساحلی عمومی و رایگان با ماسهٔ نرم، آب گرم و برج بادبانی‌شکل روبه‌رو. صبح زود یا غروب شنا کنید، چون ظهر ماسه داغ است و آفتاب حتی در زمستان تند. لباس شنا مال ساحل است؛ برای بیرون رفتن چیزی رویش بپوشید.",
        },
      },
      {
        id: "desert-reserve",
        name: { en: "Dubai Desert Conservation Reserve", fa: "منطقهٔ حفاظت‌شدهٔ کویر دبی" },
        coords: { lat: 24.82, lng: 55.66 },
        blurb: {
          en: "About an hour inland, a fenced reserve of red dunes where Arabian oryx and gazelles graze in the early morning. Only a few licensed operators can drive here, so evenings are quiet. Stay for the stars, which the city hides.",
          fa: "حدود یک ساعت دورتر از شهر، منطقه‌ای حصارکشی‌شده با تپه‌های شنی سرخ که صبح زود اوریکس عربی و غزال در آن می‌چرند. فقط چند شرکت مجاز اجازهٔ رانندگی در آن را دارند و شب‌ها آرام است. برای ستاره‌ها بمانید که نور شهر پنهانشان کرده بود.",
        },
      },
    ],
  },
  "dst-petra": {
    description: {
      en: "The Nabataeans grew rich here on the incense road and carved their tombs straight into the sandstone, from about the first century BC. A gorge 1.2 kilometres long hides the city until the last step, when the Treasury appears through the gap. Give it two days if you can: it is far bigger than the photographs suggest, and the best of it is a long climb from the gate. Spring and autumn are the pleasant seasons; summer afternoons are hot and winter nights can reach freezing.",
      fa: "نبطی‌ها با تجارت کندر و بخور در این دره ثروتمند شدند و از حدود قرن یکم پیش از میلاد آرامگاه‌هایشان را درست در دل ماسه‌سنگ تراشیدند. تنگه‌ای به طول ۱٫۲ کیلومتر همه‌چیز را تا آخرین قدم پنهان می‌کند، تا خزانه از شکاف صخره پیدا شود. اگر بشود دو روز وقت بگذارید، چون شهر خیلی بزرگ‌تر از چیزی است که در عکس‌ها می‌بینید و بهترین بخش‌هایش دورتر از دروازه و بالای پله‌هاست. بهار و پاییز هوا خوب است؛ عصرهای تابستان داغ است و شب‌های زمستان به یخبندان می‌رسد.",
    },
    highlights: [
      { en: "The first sight of the Treasury from the end of the Siq", fa: "نخستین نگاه به خزانه از انتهای سیق" },
      { en: "Around 800 steps up to the Monastery, with tea at the top", fa: "حدود هشتصد پله تا دیر، و چای آن بالا" },
      { en: "The painted ceiling at Little Petra", fa: "سقف نقاشی‌شدهٔ پترای کوچک" },
      { en: "A night in the sandstone desert of Wadi Rum", fa: "شبی در کویر ماسه‌سنگی وادی رم" },
    ],
    visaNote: {
      en: "Many nationalities can buy a visa on arrival, and a government pass bundles the visa fee with entry to Petra if you stay a few nights. Conditions apply, so check with us.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزا بگیرید و پرونده معمولاً به تأیید جداگانهٔ مقام‌های اردن نیاز دارد، برای همین زمانش را نمی‌شود از پیش گفت. پیش از گرفتن ویزا بلیت را قطعی نکنید. پرواز هم معمولاً از استانبول یا دبی به امان می‌رود.",
    },
    moneyNote: {
      en: "The Jordanian dinar is worth about 1.40 US dollars. A one-day ticket to Petra costs about 50 dinars if you are staying overnight in Jordan. Wadi Musa has ATMs and most hotels take cards, but carry cash for tea and small purchases. Tip about ten per cent at restaurants.",
      fa: "دینار اردن گران است و هر دینار حدود ۱٫۴ دلار می‌ارزد. بلیت یک‌روزهٔ پترا برای کسی که شب در اردن می‌ماند حدود ۵۰ دینار است. کارت ایرانی کار نمی‌کند، پس دلار یا یورو نقد بیاورید و در وادی موسی تبدیل کنید. در رستوران حدود ده درصد انعام می‌گذارند و برای چای و خرده‌خرید، دینار خرد لازم دارید.",
    },
    climate: {
      high: [12, 13, 17, 22, 26, 30, 31, 31, 29, 25, 19, 14],
      low: [3, 4, 6, 10, 14, 17, 18, 18, 16, 13, 8, 4],
      rainMm: [40, 35, 30, 10, 3, 0, 0, 0, 0, 5, 15, 30],
    },
    stops: [
      {
        id: "the-siq",
        name: { en: "The Siq", fa: "تنگهٔ سیق" },
        coords: { lat: 30.3225, lng: 35.458 },
        blurb: {
          en: "The way in: a winding gorge about 1.2 kilometres long, with walls that climb to around 80 metres. Look for the water channels the Nabataeans cut along its sides, and for the worn carving of a camel caravan along the way.",
          fa: "راه ورود به شهر: تنگه‌ای پیچ‌درپیچ به طول حدود ۱٫۲ کیلومتر با دیواره‌هایی تا حدود ۸۰ متر. آبراه‌هایی را که نبطی‌ها کنار دیواره کنده‌اند ببینید و نقش فرسودهٔ کاروان شتری را که در راه روی سنگ مانده است.",
        },
      },
      {
        id: "al-khazneh",
        name: { en: "Al-Khazneh, the Treasury", fa: "خزانه" },
        coords: { lat: 30.3222, lng: 35.4515 },
        blurb: {
          en: "A tomb façade about 40 metres high, carved around the first century at the point where the Siq ends. Despite its name, it never held treasure. Be there at opening, or in the middle of the morning, when the sun reaches the stone and turns it from grey to rose.",
          fa: "نمای آرامگاهی به بلندی حدود ۴۰ متر که حدود قرن یکم میلادی در انتهای سیق تراشیده شد. با وجود نامش، هیچ‌وقت گنجی در آن نبوده است. یا درست وقت باز شدن بیایید یا اواسط صبح که آفتاب به سنگ می‌رسد و خاکستری‌اش را صورتی می‌کند.",
        },
      },
      {
        id: "royal-tombs",
        name: { en: "Royal Tombs and Roman Theatre", fa: "آرامگاه‌های شاهی و تئاتر رومی" },
        coords: { lat: 30.3258, lng: 35.4477 },
        blurb: {
          en: "A row of great tomb façades cut into the cliff of al-Khubtha, opposite the theatre the Romans enlarged after taking over in 106 AD. Climb to the Urn Tomb in the late afternoon, when the low sun brings out the coloured bands in the sandstone.",
          fa: "ردیفی از نماهای بزرگ آرامگاهی در دل صخره‌های خبثه، روبه‌روی تئاتری که رومی‌ها پس از گرفتن شهر در سال ۱۰۶ میلادی بزرگ‌ترش کردند. آخر عصر تا آرامگاه کوزه بالا بروید که آفتاب کم‌رمق رگه‌های رنگی ماسه‌سنگ را نشان می‌دهد.",
        },
      },
      {
        id: "ad-deir",
        name: { en: "Ad-Deir, the Monastery", fa: "دیر" },
        coords: { lat: 30.3386, lng: 35.4328 },
        blurb: {
          en: "Around 800 rock steps climb for about an hour to a façade even larger than the Treasury, nearly 50 metres wide. Go up in the afternoon, when the sun is on it, and rest with tea at the stall opposite.",
          fa: "حدود هشتصد پلهٔ سنگی، نزدیک یک ساعت بالا رفتن، تا نمایی بزرگ‌تر از خزانه با نزدیک ۵۰ متر عرض. بعدازظهر بروید که آفتاب رویش است و بعد روبه‌رویش چای بنوشید و نفس تازه کنید.",
        },
      },
      {
        id: "little-petra",
        name: { en: "Little Petra (Siq al-Barid)", fa: "پترای کوچک (سیق البارد)" },
        coords: { lat: 30.3727, lng: 35.437 },
        blurb: {
          en: "A small Nabataean suburb about 15 minutes' drive north of Wadi Musa, probably a stop for passing caravans. One room still has a first-century painted ceiling of vines, birds and winged children. Come after the main site, for the quiet.",
          fa: "آبادی کوچکی از نبطی‌ها حدود ۱۵ دقیقه با ماشین شمال وادی موسی، که احتمالاً منزل کاروان‌ها بوده است. در یکی از تالارها هنوز سقفی نقاشی‌شده از قرن یکم میلادی با تاک و پرنده و کودکان بالدار مانده است. بعد از شهر اصلی بیایید، برای خلوتی‌اش.",
        },
      },
      {
        id: "wadi-rum",
        name: { en: "Wadi Rum", fa: "وادی رم" },
        coords: { lat: 29.5756, lng: 35.4204 },
        blurb: {
          en: "About two hours south of Petra, a desert of red sand and sandstone cliffs where Bedouin guides still drive you around in old pick-ups. Climb a dune at sunset and spend the night in a desert camp, with only the fire and the stars for light.",
          fa: "حدود دو ساعت جنوب پترا، کویری از ماسهٔ سرخ و صخره‌های بلند که راهنماهای بادیه‌نشین هنوز با وانت‌های قدیمی در آن می‌چرخانندتان. غروب از یک تپه بالا بروید و شب در چادر بمانید که تنها نور آتش است و ستاره‌ها.",
        },
      },
    ],
  },
  "dst-marrakech": {
    description: {
      en: "Marrakech was founded in the 11th century by the Almoravids, and its mud-red walls still run for about nineteen kilometres around the medina. Inside, the lanes are too narrow for cars, so donkey carts and scooters share them with you. Stay in a riad, a house built around a courtyard, and go out at the cool ends of the day. Spring and autumn are the best seasons; in July and August afternoons pass 37 degrees, and winter nights are cold.",
      fa: "شهر مراکش را مرابطون در قرن یازدهم میلادی بنا کردند و دیوار گلی سرخش هنوز حدود ۱۹ کیلومتر دور مدینه می‌چرخد. کوچه‌های داخل آن‌قدر تنگ است که ماشین رد نمی‌شود و الاغ و موتور با هم از آن می‌گذرند. در ریاد بمانید، خانه‌ای که دور یک حیاط ساخته شده و شبیه خانه‌های قدیم خودمان است، و صبح زود و غروب بیرون بروید. بهار و پاییز بهترین وقت است؛ تیر و مرداد بعدازظهرها از ۳۷ درجه می‌گذرد و شب‌های زمستان سرد است.",
    },
    highlights: [
      { en: "Dusk on Jemaa el-Fna from a rooftop, then dinner at the stalls below", fa: "غروب میدان جامع الفنا از بالای یک بام، و شام پایین، پای بساط‌ها" },
      { en: "The carved plaster of Ben Youssef Madrasa", fa: "گچ‌بری‌های مدرسهٔ بن یوسف" },
      { en: "Cobalt-blue walls in the Majorelle Garden", fa: "دیوارهای آبی تند باغ ماژورل" },
      { en: "A day in the Atlas villages around Imlil", fa: "یک روز در روستاهای اطلس، اطراف ایملیل" },
    ],
    visaNote: {
      en: "Many nationalities can enter Morocco without a visa for a short stay; others must apply before travelling. Check with us.",
      fa: "با گذرنامهٔ ایرانی ویزای مراکش را باید از پیش بگیرید و درخواست معمولاً از کنسولگری مراکش در کشوری دیگر ثبت می‌شود، پس روندش طولانی است. پیش از هر برنامه‌ریزی از ما بپرسید و تا ویزا نیامده بلیت را قطعی نکنید. پرواز معمولاً از استانبول یا دبی می‌گذرد.",
    },
    moneyNote: {
      en: "The dirham is a closed currency, so you change money on arrival and can't easily buy it abroad. Keep your exchange receipts to change leftovers back. The medina runs on cash, and riads sometimes take cards with a fee. Bargain in the souks, leave about ten per cent at restaurants, and keep small coins for guides and attendants.",
      fa: "درهم مراکش را بیرون از کشور نمی‌شود خرید، پس دلار یا یورو نقد بیاورید و همان‌جا تبدیل کنید و رسیدها را نگه دارید تا باقی‌مانده را برگردانید. کارت ایرانی کار نمی‌کند و مدینه هم بیشتر با نقد می‌گردد. در بازار چانه زدن رسم است، در رستوران حدود ده درصد انعام می‌گذارند و سکهٔ خرد برای راهنماها و نگهبان‌ها هم لازم می‌شود.",
    },
    climate: {
      high: [18, 20, 23, 25, 29, 33, 37, 37, 33, 28, 23, 19],
      low: [6, 8, 10, 12, 15, 18, 21, 21, 19, 15, 10, 7],
      rainMm: [26, 32, 38, 30, 14, 3, 1, 3, 7, 23, 33, 25],
    },
    stops: [
      {
        id: "jemaa-el-fna",
        name: { en: "Jemaa el-Fna", fa: "میدان جامع الفنا" },
        coords: { lat: 31.6258, lng: -7.9892 },
        blurb: {
          en: "The great square of the medina, with the 77-metre minaret of the Koutoubia just beyond it. By day it belongs to orange-juice sellers and henna painters; at dusk smoke rises from the food stalls and musicians form their circles. Watch the change from a rooftop café, then go down for harira and grilled lamb.",
          fa: "میدان بزرگ مدینه که منارهٔ ۷۷ متری مسجد کتبیه بالای سرش پیداست. روزش با آب‌پرتقال‌فروش و حنابند می‌گذرد و غروب که می‌شود، دود از بساط غذا بلند می‌شود و نوازنده‌ها حلقه می‌زنند. از کافه‌ای روی بام تماشا کنید و بعد برای حریره و برهٔ کبابی پایین بیایید.",
        },
      },
      {
        id: "ben-youssef-madrasa",
        name: { en: "Ben Youssef Madrasa", fa: "مدرسهٔ بن یوسف" },
        coords: { lat: 31.6318, lng: -7.9861 },
        blurb: {
          en: "The largest old Quranic school in Morocco, rebuilt in the 1560s and home to hundreds of students until around 1960. A marble courtyard with carved cedar and plaster leads to tiny student rooms on the floor above. The souks of the northern medina begin right outside.",
          fa: "بزرگ‌ترین مدرسهٔ قدیمی این کشور که در دههٔ ۱۵۶۰ میلادی از نو ساخته شد و تا حدود سال ۱۹۶۰ صدها طلبه داشت. حیاطی مرمرین با گچ‌بری و چوب سدر کنده‌کاری‌شده، و حجره‌های کوچک طلبه‌ها در طبقهٔ بالا. بازارهای شمال مدینه از همین در شروع می‌شوند.",
        },
      },
      {
        id: "bahia-palace",
        name: { en: "Bahia Palace", fa: "کاخ باهیه" },
        coords: { lat: 31.6216, lng: -7.9828 },
        blurb: {
          en: "A late 19th-century palace built for a grand vizier, with courtyards, painted cedar ceilings and orange trees. Rooms were added as the money came, which is why it never seems to end. Go at opening, then walk through the old Jewish quarter next door.",
          fa: "کاخی از اواخر قرن نوزدهم میلادی که برای وزیر اعظم ساخته شد، با حیاط‌ها و سقف‌های نقاشی‌شدهٔ چوب سدر و درخت‌های پرتقال. اتاق‌ها را هر بار که پولی می‌رسید اضافه کرده‌اند و همین است که تمام نمی‌شود. وقت باز شدن بروید و بعد در محلهٔ قدیمی یهودی‌ها در همسایگی‌اش قدم بزنید.",
        },
      },
      {
        id: "majorelle-garden",
        name: { en: "Majorelle Garden", fa: "باغ ماژورل" },
        coords: { lat: 31.6417, lng: -8.0033 },
        blurb: {
          en: "A garden of bamboo, cactus and cobalt-blue walls, made over some forty years by the French painter Jacques Majorelle. It lies in the new town, a short taxi ride from the medina. Book a time slot and go early, since the paths are narrow and fill up fast.",
          fa: "باغی از خیزران و کاکتوس با دیوارهای آبی تند که نقاش فرانسوی، ژاک ماژورل، حدود چهل سال رویش کار کرد. در شهر جدید است و چند دقیقه با تاکسی از مدینه فاصله دارد. از پیش نوبت بگیرید و صبح زود بروید، چون راه‌هایش باریک است و زود پر می‌شود.",
        },
      },
      {
        id: "imlil",
        name: { en: "Imlil and the High Atlas", fa: "ایملیل و اطلس بلند" },
        coords: { lat: 31.1369, lng: -7.9194 },
        blurb: {
          en: "A Berber mountain village about ninety minutes south of the city, at the foot of Toubkal, North Africa's highest peak at 4,167 metres. Walk between walnut groves and terraced fields to a village house for mint tea and tagine. It is about ten degrees cooler than the city, and snow stays on the peaks until late spring.",
          fa: "روستایی کوهستانی از بربرها، حدود یک ساعت و نیم جنوب شهر، پای توبقال که با ۴٬۱۶۷ متر بلندترین قلهٔ شمال آفریقاست. از میان گردوها و زمین‌های پلکانی تا خانه‌ای روستایی پیاده بروید و چای نعنا و تاجین بخورید. هوا حدود ده درجه خنک‌تر از شهر است و تا اواخر بهار روی قله‌ها برف می‌ماند.",
        },
      },
    ],
  },
  "dst-cairo-giza": {
    description: {
      en: "Cairo is a huge, loud city of more than twenty million people, and the pyramids stand at its western edge, where the houses of Giza run out. Tutankhamun's treasures are at the new Grand Egyptian Museum beside the plateau, opened in full in 2025, while the medieval city, with its mosques and the Khan el-Khalili market, lies across the Nile. October to March is the time to come. From May to September the heat is hard by mid-morning.",
      fa: "قاهره شهری عظیم و پرهیاهوست با بیش از بیست میلیون آدم، و اهرام درست همان‌جایی ایستاده‌اند که خانه‌های جیزه تمام می‌شوند. گنجینهٔ توت‌عنخ‌آمون در موزهٔ بزرگ مصر است، کنار همین فلات، که پاییز ۱۴۰۴ کامل باز شد؛ آن طرف نیل هم قاهرهٔ قدیم است با مسجدها و بازار خان خلیلی. مهر تا اسفند بهترین وقت است؛ از اردیبهشت تا شهریور آفتاب از نیمهٔ صبح بی‌رحم می‌شود.",
    },
    highlights: [
      { en: "The pyramids at opening time, before the coaches arrive", fa: "اهرام درست وقت باز شدن، پیش از رسیدن اتوبوس‌ها" },
      { en: "Tutankhamun's gold at the Grand Egyptian Museum", fa: "طلاهای توت‌عنخ‌آمون در موزهٔ بزرگ مصر" },
      { en: "Djoser's Step Pyramid at Saqqara, the oldest of them all", fa: "هرم پلکانی زوسر در سقاره، قدیمی‌ترین هرم مصر" },
      { en: "Mint tea at Khan el-Khalili and a walk along Al-Muizz Street", fa: "چای نعنا در خان خلیلی و قدم زدن در خیابان معز" },
    ],
    visaNote: {
      en: "Many nationalities can buy a visa online or on arrival. Rules vary by passport, so check with us.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزا بگیرید و پرونده معمولاً بررسی امنیتی می‌شود، پس زمانش را نمی‌شود دقیق گفت. دست‌کم دو ماه زودتر با ما در میان بگذارید و بلیت را پیش از گرفتن ویزا قطعی نکنید. پرواز معمولاً از استانبول یا دبی می‌گذرد.",
    },
    moneyNote: {
      en: "Keep small Egyptian notes for tips, known as baksheesh, which are expected for almost every small service. Change money at banks or exchange offices, not in the street. Some major sites sell tickets only by card, so we buy yours in advance where we can. Ten per cent is normal at a restaurant.",
      fa: "کارت ایرانی کار نمی‌کند، پس دلار یا یورو نقد بیاورید و در بانک یا صرافی تبدیل کنید، نه در خیابان. اسکناس خرد را جدا نگه دارید، چون تقریباً هر خدمت کوچکی بقشیش می‌خواهد، همان «بخشش» خودمان. بعضی جاهای بزرگ بلیت را فقط با کارت می‌فروشند و تا جایی که بشود از پیش برایتان می‌گیریم. در رستوران ده درصد معمول است.",
    },
    climate: {
      high: [19, 20, 24, 28, 32, 35, 35, 35, 33, 30, 25, 21],
      low: [9, 10, 12, 15, 18, 21, 23, 23, 22, 19, 14, 11],
      rainMm: [5, 4, 4, 1, 0, 0, 0, 0, 0, 1, 4, 6],
    },
    stops: [
      {
        id: "giza-pyramids",
        name: { en: "Pyramids of Giza and the Sphinx", fa: "اهرام جیزه و ابوالهول" },
        coords: { lat: 29.9773, lng: 31.1325 },
        blurb: {
          en: "The Great Pyramid, raised for Khufu around 2560 BC, stood about 146 metres tall and was the tallest building on earth for nearly 4,000 years. Go at opening, walk between the three pyramids, drive to the desert viewpoint in the south, and finish below the Sphinx.",
          fa: "هرم بزرگ که حدود ۲۵۶۰ پیش از میلاد برای خوفو ساخته شد، حدود ۱۴۶ متر بلندی داشت و نزدیک به چهار هزار سال بلندترین بنای زمین بود. درست وقت باز شدن بروید، میان هر سه هرم قدم بزنید، تا دیدگاه کویری جنوب بروید و پای ابوالهول تمام کنید.",
        },
      },
      {
        id: "grand-egyptian-museum",
        name: { en: "Grand Egyptian Museum", fa: "موزهٔ بزرگ مصر" },
        coords: { lat: 29.9943, lng: 31.1193 },
        blurb: {
          en: "Beside the plateau, opened in full in 2025, with a colossal statue of Ramesses II in the atrium and a wide staircase lined with kings. The Tutankhamun galleries show his whole burial treasure together for the first time since 1922. Book ahead and allow at least half a day.",
          fa: "کنار فلات جیزه که پاییز ۱۴۰۴ کامل باز شد، با تندیس غول‌پیکر رامسس دوم در سرسرا و پلکانی پهن پر از مجسمهٔ شاهان. تالارهای توت‌عنخ‌آمون همهٔ گنجینهٔ آرامگاهش را برای نخستین بار از ۱۹۲۲ میلادی یک‌جا نشان می‌دهند. از پیش بلیت بگیرید و دست‌کم نصف روز وقت بگذارید.",
        },
      },
      {
        id: "saqqara",
        name: { en: "Saqqara", fa: "سقاره" },
        coords: { lat: 29.8713, lng: 31.2165 },
        blurb: {
          en: "The burial ground of ancient Memphis, about 30 kilometres south of the city. Djoser's Step Pyramid, from around 2670 BC, is the oldest in Egypt and among the first great buildings of cut stone. Go down into one of the painted Old Kingdom tombs nearby, which keep their colours and see far fewer visitors than Giza.",
          fa: "گورستان ممفیس باستان، حدود ۳۰ کیلومتر جنوب شهر. هرم پلکانی زوسر از حدود ۲۶۷۰ پیش از میلاد قدیمی‌ترین هرم مصر است و از نخستین بناهای بزرگ سنگ‌تراش دنیا. به یکی از آرامگاه‌های نقاشی‌شدهٔ پادشاهی کهن در همین نزدیکی بروید؛ رنگ‌هایشان مانده و بازدیدکننده‌هایشان خیلی کمتر از جیزه است.",
        },
      },
      {
        id: "khan-el-khalili",
        name: { en: "Al-Muizz Street and Khan el-Khalili", fa: "خیابان معز و خان خلیلی" },
        coords: { lat: 30.0477, lng: 31.2622 },
        blurb: {
          en: "The old spine of Cairo, lined with medieval mosques, madrasas and fountains, runs right past the Khan el-Khalili market and close to Al-Azhar, founded in 970. Walk it in the late afternoon, then have tea at an old café among the mirrors.",
          fa: "راستهٔ قدیمی قاهره، پر از مسجد و مدرسه و سقاخانه‌های قرون وسطا، که از کنار بازار خان خلیلی می‌گذرد و نزدیک الازهر است، مسجد و مدرسه‌ای که فاطمیان سال ۹۷۰ میلادی بنا کردند. آخر عصر قدم بزنید و در قهوه‌خانه‌ای قدیمی میان آینه‌ها چای بخورید.",
        },
      },
      {
        id: "citadel-sultan-hassan",
        name: { en: "Saladin's Citadel and Sultan Hassan Mosque", fa: "ارگ صلاح‌الدین و مسجد سلطان حسن" },
        coords: { lat: 30.0287, lng: 31.2599 },
        blurb: {
          en: "The citadel, begun by Saladin in the 1170s, rises on a spur above the city, with the domed Muhammad Ali Mosque on top and a view over old Cairo. Below it, the 14th-century Mosque of Sultan Hassan opens onto a courtyard between four enormous vaulted halls.",
          fa: "ارگی که صلاح‌الدین ایوبی در دههٔ ۱۱۷۰ میلادی ساختنش را آغاز کرد، روی برآمدگی‌ای بالای شهر، با مسجد گنبددار محمدعلی و منظرهٔ قاهرهٔ قدیم. پایینش مسجد سلطان حسن از قرن چهاردهم میلادی است با چهار ایوان عظیم رو به یک صحن؛ اگر اصفهان را دیده باشید، این نقشه برایتان آشناست.",
        },
      },
      {
        id: "coptic-cairo",
        name: { en: "Coptic Cairo", fa: "قاهرهٔ قبطی" },
        coords: { lat: 30.0053, lng: 31.2302 },
        blurb: {
          en: "The old Christian quarter, built within the Roman fortress of Babylon. The Hanging Church sits above one of its gates, and the Ben Ezra Synagogue is a short walk away. It makes a calmer morning than the medieval city and is easily reached by metro.",
          fa: "محلهٔ قدیمی مسیحیان که درون دژ رومی بابلیون ساخته شده است. کلیسای معلق بالای یکی از دروازه‌هایش نشسته و کنیسهٔ بن عزرا چند قدم آن‌طرف‌تر است. صبحی آرام‌تر از شهر قدیم، که با مترو هم راحت می‌رسید.",
        },
      },
    ],
  },
}
