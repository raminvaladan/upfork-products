import type { DestinationBody } from "@/lib/schemas/catalog"

const schengenVisa = {
  en: "Many nationalities can enter the Schengen area without a visa for up to 90 days in any 180; others need a visa in advance. Entry rules are changing, so check with us before you book.",
  fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزای شنگن بگیرید. درخواست را به سفارت کشوری می‌دهید که بیشترین شب‌ها را در آن می‌مانید. نوبت سخت پیدا می‌شود و بررسی پرونده هم زمان می‌برد، پس دست‌کم سه ماه زودتر شروع کنید و تا جواب نیامده بلیت و هتل غیرقابل‌استرداد نخرید. پروازها معمولاً از استانبول یا دبی می‌گذرند.",
}

const turkeyVisa = {
  en: "Many nationalities enter visa-free or apply online for an e-Visa before flying; some need a visa from a consulate. Rules change, so check with us.",
  fa: "با گذرنامهٔ ایرانی برای سفر کوتاه گردشگری به ترکیه ویزا لازم نیست و معمولاً تا ۹۰ روز می‌توانید بمانید. گذرنامه‌تان باید دست‌کم شش ماه اعتبار داشته باشد. این قانون گاهی عوض می‌شود، پس پیش از خرید بلیت از ما بپرسید.",
}

export const europeBodies: Record<string, DestinationBody> = {
  "dst-santorini": {
    description: {
      en: "Santorini is what remains of a volcano that blew itself apart around 1600 BC. The sea filled the crater, and the villages now sit along its rim, some 300 metres above the water. Come in May or late September, when the cliff path is good for walking and the cruise-ship crowds are thinner. In the south of the island, vines grow low in woven baskets against the wind, and a Bronze Age town still lies under the ash at Akrotiri.",
      fa: "حدود ۱۶۰۰ سال پیش از میلاد، آتشفشانی اینجا از هم پاشید و دریا جای دهانه‌اش را گرفت. سانتورینی امروز همان لبهٔ باقی‌مانده است: روستاهای سفیدی که حدود سیصد متر بالاتر از آب نشسته‌اند. اردیبهشت یا اواخر شهریور بیایید که هوا برای پیاده‌روی روی صخره‌ها خوب است و مسافران کشتی‌های تفریحی کمترند. جنوب جزیره تاک‌ها را برای فرار از باد مثل سبد نزدیک زمین می‌بافند و در آکروتیری شهری از عصر مفرغ زیر خاکستر مانده است.",
    },
    highlights: [
      { en: "The walk along the caldera rim from Fira to Oia, about ten kilometres", fa: "پیاده‌روی حدود ده‌کیلومتری روی لبهٔ دهانه، از فیرا تا اویا" },
      { en: "Sunset below the castle at Oia, if you get there an hour early", fa: "غروب پای قلعهٔ اویا، اگر یک ساعت زودتر برسید" },
      { en: "The Bronze Age streets of Akrotiri under their great roof", fa: "کوچه‌های عصر مفرغی آکروتیری زیر سقف بزرگشان" },
      { en: "Assyrtiko white wine and tomato fritters in Pyrgos", fa: "کوکوی گوجه‌فرنگی و فاوای زرد در رستوران‌های کوچک پیرگوس" },
    ],
    visaNote: schengenVisa,
    moneyNote: {
      en: "Cards work almost everywhere, but carry some cash for small tavernas, buses and boat trips. ATMs in Fira and Oia charge a fee and can run low in high season. Service is usually included, so rounding up or leaving the small change is enough.",
      fa: "کارت‌های بانکی ایرانی در خارج کار نمی‌کنند، پس یورو نقد بیاورید یا کارت بین‌المللی پیش‌پرداخت بگیرید. اگر نقدتان به ۱۰ هزار یورو یا بیشتر می‌رسد، باید موقع ورود به اتحادیهٔ اروپا در گمرک اعلامش کنید. اتوبوس و رستوران‌های کوچک بیشتر نقد می‌خواهند. انعام اجباری نیست و گذاشتن باقی پول روی میز کافی است.",
    },
    climate: {
      high: [14, 14, 16, 19, 23, 26, 28, 28, 26, 22, 19, 16],
      low: [10, 10, 11, 13, 16, 20, 23, 23, 21, 18, 14, 11],
      rainMm: [67, 49, 40, 16, 8, 3, 0, 1, 9, 32, 48, 64],
    },
    stops: [
      {
        id: "oia",
        name: { en: "Oia", fa: "اویا" },
        coords: { lat: 36.4618, lng: 25.3753 },
        blurb: {
          en: "The northern tip of the island, where blue domes and cave houses step down the cliff to Ammoudi Bay. Walk the lanes in the morning, then take the long stair down to the fish tavernas at the water.",
          fa: "نوک شمالی جزیره، جایی که گنبدهای آبی و خانه‌های کنده‌شده در صخره تا خلیج آمودی پله‌پله پایین می‌روند. صبح در کوچه‌ها قدم بزنید و بعد از پله‌های بلند تا رستوران‌های ماهی لب آب پایین بروید.",
        },
      },
      {
        id: "fira",
        name: { en: "Fira and the Caldera Path", fa: "فیرا و راه لبهٔ دهانه" },
        coords: { lat: 36.4167, lng: 25.4317 },
        blurb: {
          en: "The island's small capital, right on the cliff edge. From here a path runs north along the rim through Firostefani and Imerovigli to Oia: about ten kilometres and three to four hours. Start early and carry water.",
          fa: "مرکز کوچک جزیره، درست لب پرتگاه. از اینجا راهی روی لبهٔ دهانه از فیروستفانی و ایمروویگلی تا اویا می‌رود: حدود ده کیلومتر و سه تا چهار ساعت. صبح زود راه بیفتید و آب بردارید.",
        },
      },
      {
        id: "akrotiri",
        name: { en: "Akrotiri", fa: "آکروتیری" },
        coords: { lat: 36.3517, lng: 25.4033 },
        blurb: {
          en: "A Bronze Age town buried by the eruption around 1600 BC and still being dug. You walk under a great roof past streets and three-storey houses. No skeletons have been found, so it seems the people left in time.",
          fa: "شهری از عصر مفرغ که فوران حدود ۱۶۰۰ پیش از میلاد زیر خاکستر دفنش کرد و هنوز کاوش در آن ادامه دارد. زیر سقفی بزرگ از میان کوچه‌ها و خانه‌های سه‌طبقه می‌گذرید. اسکلتی پیدا نشده، پس به نظر می‌رسد مردم پیش از فاجعه رفته‌اند.",
        },
      },
      {
        id: "nea-kameni",
        name: { en: "Nea Kameni", fa: "نئا کامنی" },
        coords: { lat: 36.4044, lng: 25.3961 },
        blurb: {
          en: "A black lava island in the middle of the caldera, last active in 1950. Take a boat from the old port below Fira, climb for half an hour to the steaming crater, then swim in the warm, rust-coloured water off nearby Palea Kameni.",
          fa: "جزیره‌ای از گدازهٔ سیاه وسط دهانه که آخرین بار سال ۱۹۵۰ میلادی فعال شد. با قایق از بندر قدیمی زیر فیرا می‌روید، نیم ساعت تا دهانهٔ بخارآلود بالا می‌روید و بعد در آب ولرم و نارنجی‌رنگ کنار جزیرهٔ پالئا کامنی شنا می‌کنید.",
        },
      },
      {
        id: "pyrgos",
        name: { en: "Pyrgos", fa: "پیرگوس" },
        coords: { lat: 36.3833, lng: 25.45 },
        blurb: {
          en: "A hill village of tight lanes that climb to a Venetian castle, with the sea on both sides. Around it the vines grow low in woven baskets against the wind, and small cellars pour the local white assyrtiko.",
          fa: "روستایی روی تپه با کوچه‌های تنگی که تا قلعه‌ای ونیزی بالا می‌روند و از آنجا دریا را از دو طرف می‌بینید. دور و برش تاک‌ها را برای فرار از باد مثل سبد نزدیک زمین می‌بافند و رستوران‌های کوچکش کوکوی گوجه‌فرنگی و فاوای زرد دارند.",
        },
      },
    ],
  },
  "dst-amalfi-coast": {
    description: {
      en: "The Amalfi Coast is about 50 kilometres of road cut into a cliff south of Naples, with a town wedged into every gap in the rock. In the Middle Ages Amalfi was a rich sea republic that traded with Constantinople and Egypt; its wealth today is fist-sized lemons, grown on terraces held up by dry-stone walls. July and August mean traffic and full beaches, so come in May or late September, walk the high paths, and take the ferry between towns.",
      fa: "ساحل آمالفی جاده‌ای است حدود پنجاه کیلومتری که جنوب ناپل به دل صخره بریده‌اند و شهرهای کوچکش هر جا شکافی در کوه بوده جا گرفته‌اند. آمالفی در قرون وسطا جمهوری دریایی ثروتمندی بود که با قسطنطنیه و مصر داد و ستد می‌کرد؛ ثروت امروزش لیموهای درشتی است که روی تراس‌های سنگ‌چین می‌رویند. تیر و مرداد جاده پر از ماشین است و ساحل‌ها پر از آدم، پس اردیبهشت یا اواخر شهریور بیایید، از راه‌های بالادست پیاده بروید و میان شهرها با قایق جابه‌جا شوید.",
    },
    highlights: [
      { en: "The Path of the Gods, from Bomerano along the cliffs to Nocelle", fa: "راه خدایان، روی صخره‌ها از بومرانو تا نوچله" },
      { en: "The terrace of Villa Rufolo, high above the sea at Ravello", fa: "ایوان ویلا روفولو، بلند بالای دریا در راولو" },
      { en: "The striped cathedral of Amalfi and its cloister of white columns", fa: "کلیسای جامع راه‌راه آمالفی و صحن ستون‌های سفیدش" },
      { en: "Spaghetti with colatura, the anchovy sauce of Cetara", fa: "اسپاگتی با کولاتورا، سس آنچوی چتارا" },
    ],
    visaNote: schengenVisa,
    moneyNote: {
      en: "Bills often include a small cover charge, the coperto, so tipping isn't expected; round up if you liked the service. Carry cash for small bars and for bus tickets, which are sold at tobacconists and news stands. Hotels add a city tax per night, usually paid when you leave.",
      fa: "کارت ایرانی اینجا هم کار نمی‌کند؛ یورو نقد بیاورید یا کارت بین‌المللی پیش‌پرداخت بگیرید. اگر نقدتان به ۱۰ هزار یورو می‌رسد، در گمرک اعلامش کنید. روی صورتحساب رستوران معمولاً هزینهٔ کوچکی به اسم کوپرتو هست، پس انعام لازم نیست. بلیت اتوبوس را از دکه‌ها می‌خرند و هتل‌ها عوارض شهری هر شب را جدا می‌گیرند.",
    },
    climate: {
      high: [13, 13, 15, 18, 22, 26, 29, 30, 26, 22, 18, 14],
      low: [6, 6, 8, 10, 14, 18, 21, 21, 18, 14, 10, 7],
      rainMm: [105, 95, 85, 80, 50, 30, 20, 35, 85, 130, 155, 130],
    },
    stops: [
      {
        id: "positano",
        name: { en: "Positano", fa: "پوزیتانو" },
        coords: { lat: 40.6281, lng: 14.485 },
        blurb: {
          en: "Pale houses stacked down a ravine to a grey pebble beach, under the tiled dome of Santa Maria Assunta. Arrive by boat in the morning, when the view from the water is at its best and the one road through town is still quiet.",
          fa: "خانه‌های رنگ‌روشنی که از دل دره تا ساحل سنگ‌ریزه‌ای خاکستری پایین رفته‌اند و گنبد کاشی سانتا ماریا آسونتا وسطشان پیداست. صبح با قایق بیایید که منظره از روی آب بهتر است و تنها جادهٔ شهر هنوز خلوت.",
        },
      },
      {
        id: "path-of-the-gods",
        name: { en: "Path of the Gods", fa: "راه خدایان" },
        coords: { lat: 40.628, lng: 14.53 },
        blurb: {
          en: "About eight kilometres along the cliffs from Bomerano to Nocelle, several hundred metres above the sea, past goats and old terraces. Allow three hours, start early and wear proper shoes: the path is narrow and stony in places.",
          fa: "حدود هشت کیلومتر روی صخره‌ها از بومرانو تا نوچله، چند صد متر بالاتر از دریا، از کنار بزها و تراس‌های قدیمی. سه ساعتی وقت بگذارید، صبح زود راه بیفتید و کفش درست بپوشید، چون راه جاهایی باریک و سنگلاخ است.",
        },
      },
      {
        id: "amalfi-town",
        name: { en: "Amalfi", fa: "آمالفی" },
        coords: { lat: 40.634, lng: 14.6027 },
        blurb: {
          en: "The old sea republic's small capital, climbing from the harbour to a striped cathedral at the top of a long flight of steps. Its 13th-century cloister is the quiet part. Walk on up the valley to the paper museum, set in a medieval mill.",
          fa: "پایتخت کوچک جمهوری دریایی قدیم که از بندر تا کلیسای جامع راه‌راه با پلکان بلندش بالا می‌رود. صحن قرن سیزدهم میلادی کلیسا آرام‌ترین گوشهٔ شهر است. بعد در دره بالاتر بروید تا موزهٔ کاغذ، در آسیابی از قرون وسطا.",
        },
      },
      {
        id: "ravello",
        name: { en: "Ravello", fa: "راولو" },
        coords: { lat: 40.649, lng: 14.6117 },
        blurb: {
          en: "A quiet town on a ridge about 350 metres above the sea. The gardens of Villa Rufolo, where Wagner came in 1880 and found a setting for Parsifal, have one of the widest views on the coast. Stay for the evening, when the day buses have gone.",
          fa: "شهری آرام روی یال کوه، حدود ۳۵۰ متر بالاتر از دریا. باغ‌های ویلا روفولو، که واگنر سال ۱۸۸۰ میلادی به آن رفت و صحنهٔ پارسیفال را همان‌جا پیدا کرد، از بازترین منظره‌های این ساحل را دارند. تا غروب بمانید که اتوبوس‌های روزانه رفته‌اند.",
        },
      },
      {
        id: "cetara",
        name: { en: "Cetara", fa: "چتارا" },
        coords: { lat: 40.648, lng: 14.7 },
        blurb: {
          en: "A working fishing town at the quiet eastern end of the coast, known for tuna and colatura, an amber anchovy sauce descended from Roman garum. Order it on spaghetti at a harbour table, then walk up among the lemon terraces above town.",
          fa: "شهری ماهیگیر در انتهای آرام شرقی ساحل که به تن و کولاتورا معروف است، سس کهربایی آنچوی که نسبش به گاروم رومی‌ها می‌رسد. لب بندر یک بشقاب اسپاگتی با این سس بخورید و بعد لای باغ‌های لیموی بالای شهر قدم بزنید.",
        },
      },
    ],
  },
  "dst-paris": {
    description: {
      en: "Paris rewards people who walk it slowly, one quarter at a time. Haussmann's 19th-century boulevards were cut through a medieval street plan that still shows in the Marais and on the Left Bank, and the Seine makes it hard to get lost. Spring and early autumn are the easy seasons; August is hot and many small shops close for the holidays. Book the big museums ahead and leave the afternoons free for a bench in the Luxembourg Gardens.",
      fa: "پاریس را باید محله‌به‌محله و پیاده دید. بلوارهای قرن نوزدهمی اوسمان را از میان نقشه‌ای قرون‌وسطایی بریده‌اند که هنوز در ماره و ساحل چپ پیداست، و رود سن نمی‌گذارد گم شوید. بهار و اوایل پاییز بهترین وقت سفرند؛ مرداد گرم است و خیلی از مغازه‌های کوچک برای تعطیلات می‌بندند. موزه‌های بزرگ را از پیش رزرو کنید و عصرها را برای نشستن روی نیمکتی در باغ لوکزامبورگ خالی بگذارید.",
    },
    highlights: [
      { en: "Sainte-Chapelle's stained glass on a bright morning", fa: "شیشه‌های رنگی سنت‌شاپل در صبحی آفتابی" },
      { en: "The Impressionists under the great clock of the Musée d'Orsay", fa: "امپرسیونیست‌ها زیر ساعت بزرگ موزهٔ اورسی" },
      { en: "The glazed archers from Susa in the Louvre's Near Eastern rooms", fa: "کمانداران شوش و سرستون کاخ داریوش در لوور" },
      { en: "An evening in the back lanes of Montmartre", fa: "غروبی در کوچه‌پس‌کوچه‌های مون‌مارتر" },
    ],
    visaNote: schengenVisa,
    moneyNote: {
      en: "Contactless cards work almost everywhere, even for a single coffee. Service is included by law, so a tip is a small extra: a coin for a coffee and a few euros after a good dinner. Carry a little cash for street markets and the odd bakery.",
      fa: "کارت بانکی ایرانی در فرانسه کار نمی‌کند، پس یورو نقد بیاورید یا کارت بین‌المللی پیش‌پرداخت بگیرید تا برای مترو و موزه دستتان بسته نباشد. نقد ۱۰ هزار یورو یا بیشتر را باید در گمرک اعلام کنید. هزینهٔ سرویس در قیمت رستوران‌ها هست و انعام فقط چند یوروی اضافه است.",
    },
    climate: {
      high: [7, 8, 12, 15, 19, 23, 25, 25, 21, 16, 11, 8],
      low: [3, 3, 5, 7, 11, 14, 16, 16, 13, 10, 6, 4],
      rainMm: [51, 41, 48, 52, 63, 50, 63, 54, 47, 62, 52, 59],
    },
    stops: [
      {
        id: "louvre",
        name: { en: "The Louvre", fa: "موزهٔ لوور" },
        coords: { lat: 48.8606, lng: 2.3376 },
        blurb: {
          en: "A royal palace that became a museum in 1793, and far too big for one visit, so pick a wing. The Near Eastern rooms hold the Code of Hammurabi and the glazed archers from Darius's palace at Susa. Book a time slot, and note that it closes on Tuesdays.",
          fa: "کاخی شاهی که سال ۱۷۹۳ میلادی موزه شد و در یک بار دیدن نمی‌گنجد، پس یک بخش را انتخاب کنید. برای ما بخش شرق باستان از همه نزدیک‌تر است: سنگ‌نبشتهٔ حمورابی که در شوش پیدا شد، آجرهای لعابی کمانداران و سرستون غول‌پیکر کاخ داریوش. از پیش ساعت ورود بگیرید و یادتان باشد سه‌شنبه‌ها تعطیل است.",
        },
      },
      {
        id: "ile-de-la-cite",
        name: { en: "Île de la Cité", fa: "جزیرهٔ سیته" },
        coords: { lat: 48.8554, lng: 2.345 },
        blurb: {
          en: "The island where Paris began. Sainte-Chapelle, consecrated in 1248, is nearly all stained glass and at its best on a sunny morning. A few minutes' walk away, Notre-Dame reopened in December 2024 after five years of repair following the fire.",
          fa: "جزیره‌ای که پاریس از آن شروع شد. سنت‌شاپل که سال ۱۲۴۸ میلادی تقدیس شد، تقریباً سراسر شیشهٔ رنگی است و صبح آفتابی بهترین وقتش. چند دقیقه آن‌طرف‌تر، نوتردام که آتش‌سوزی ۲۰۱۹ میلادی به آن آسیب زد، آذر ۱۴۰۳ دوباره باز شد.",
        },
      },
      {
        id: "marais",
        name: { en: "Le Marais", fa: "محلهٔ ماره" },
        coords: { lat: 48.8556, lng: 2.3655 },
        blurb: {
          en: "The old Right Bank quarter that escaped Haussmann's rebuilding. Start at the Place des Vosges, finished in 1612, wander past courtyard mansions and join the falafel queue on the Rue des Rosiers, in the old Jewish quarter.",
          fa: "محلهٔ قدیمی ساحل راست که از نوسازی اوسمان جان به در برد. از میدان وژ که سال ۱۶۱۲ میلادی تمام شد راه بیفتید، از کنار عمارت‌های حیاط‌دار بگذرید و در خیابان روزیه، محلهٔ قدیمی یهودی‌ها، در صف فلافل بایستید.",
        },
      },
      {
        id: "orsay",
        name: { en: "Musée d'Orsay", fa: "موزهٔ اورسی" },
        coords: { lat: 48.86, lng: 2.3266 },
        blurb: {
          en: "A railway station built for the 1900 World's Fair and opened as a museum in 1986. Go straight to the top floor for Monet, Renoir and Van Gogh, and look out through the giant clock over the Seine. It closes on Mondays.",
          fa: "ایستگاه قطاری که برای نمایشگاه جهانی ۱۹۰۰ میلادی ساخته شد و از ۱۹۸۶ موزه است. یکراست به طبقهٔ بالا بروید سراغ مونه و رنوار و ون گوگ و از پشت ساعت بزرگش رود سن را تماشا کنید. دوشنبه‌ها تعطیل است.",
        },
      },
      {
        id: "montmartre",
        name: { en: "Montmartre", fa: "مون‌مارتر" },
        coords: { lat: 48.8867, lng: 2.3431 },
        blurb: {
          en: "The hill in the north of the city, with the white domes of Sacré-Cœur on top and painters' studios in its past. Climb the back way along the Rue de l'Abreuvoir, away from the crowded square, and watch the city turn gold from the steps at dusk.",
          fa: "تپهٔ شمال شهر، با گنبدهای سفید ساکره‌کور در بالا و کارگاه‌های نقاشان قدیم در دامنه. از پشت و از خیابان آبروار بالا بروید تا از میدان شلوغ دور بمانید و غروب از پله‌ها طلایی شدن شهر را ببینید.",
        },
      },
      {
        id: "eiffel-tower",
        name: { en: "Eiffel Tower", fa: "برج ایفل" },
        coords: { lat: 48.8584, lng: 2.2945 },
        blurb: {
          en: "Built for the 1889 World's Fair, meant to stand for twenty years, and about 330 metres tall today. The best view is from Trocadéro, across the river. After dark it sparkles for five minutes on the hour.",
          fa: "برای نمایشگاه جهانی ۱۸۸۹ میلادی ساخته شد و قرار بود بیست سال بیشتر نماند؛ حالا حدود ۳۳۰ متر بلندی دارد. بهترین منظره‌اش از تروکادرو در آن سوی رود است. شب‌ها سر هر ساعت پنج دقیقه چشمک می‌زند.",
        },
      },
    ],
  },
  "dst-swiss-alps": {
    description: {
      en: "We build this trip on two valleys. Interlaken lies between two lakes below the Eiger, Mönch and Jungfrau, with a railway that tunnels through the Eiger to Europe's highest station. Zermatt, a little over two hours away by train, has no petrol cars and the Matterhorn at the end of its valley. Summer is for walking and winter for skiing; in May and November many lifts close for maintenance.",
      fa: "این سفر را روی دو دره می‌چینیم. اینترلاکن میان دو دریاچه است، پایین کوه‌های آیگر و مونش و یونگفرائو، و راه‌آهنی دارد که از دل آیگر می‌گذرد و به بلندترین ایستگاه قطار اروپا می‌رسد. زرمات کمی بیش از دو ساعت با قطار فاصله دارد؛ ماشین بنزینی در آن نیست و ماترهورن ته دره ایستاده است. تابستان برای پیاده‌روی است و زمستان برای اسکی؛ اردیبهشت و آبان خیلی از تله‌کابین‌ها برای تعمیر بسته‌اند.",
    },
    highlights: [
      { en: "The train through the Eiger to the Jungfraujoch, at 3,454 metres", fa: "قطاری که از دل آیگر تا یونگفرائویوخ در ارتفاع ۳٬۴۵۴ متر می‌رود" },
      { en: "The 72 waterfalls of the Lauterbrunnen valley", fa: "هفتادودو آبشار درهٔ لاوتربرونن" },
      { en: "First light on the Matterhorn from the Gornergrat railway", fa: "نخستین نور صبح روی ماترهورن، از قطار گورنرگرات" },
      { en: "Cheese fondue in a mountain hut after a day's walking", fa: "فوندوی پنیر در کلبه‌ای کوهستانی پس از یک روز راه رفتن" },
    ],
    visaNote: schengenVisa,
    moneyNote: {
      en: "Switzerland uses francs, not euros, and it is expensive: a simple lunch can cost 25 francs. Cards work almost everywhere, including mountain stations. Tourist shops often take euros but give change in francs at a poor rate. Service is included, so rounding up is enough, and a national travel pass can pay for itself on trains and boats.",
      fa: "واحد پول سوئیس فرانک است نه یورو، و همه‌چیز گران است: یک ناهار ساده ممکن است ۲۵ فرانک بشود. کارت ایرانی کار نمی‌کند و کارت بین‌المللی پیش‌پرداخت بهترین راه است، چون ایستگاه‌های کوهستانی هم کارت می‌گیرند. مغازه‌های توریستی یورو هم می‌پذیرند، ولی باقی پول را با نرخ بد به فرانک پس می‌دهند. سرویس در قیمت هست و انعام لازم نیست. کارت سراسری قطار و کشتی اغلب به‌صرفه است.",
    },
    climate: {
      high: [3, 5, 10, 14, 18, 22, 24, 24, 20, 15, 8, 3],
      low: [-3, -3, 0, 3, 7, 10, 12, 12, 9, 6, 1, -2],
      rainMm: [65, 60, 75, 80, 110, 130, 140, 140, 100, 85, 80, 85],
    },
    stops: [
      {
        id: "harder-kulm",
        name: { en: "Interlaken and Harder Kulm", fa: "اینترلاکن و هاردر کولم" },
        coords: { lat: 46.6975, lng: 7.8519 },
        blurb: {
          en: "Interlaken lies on the flat ground between Lake Thun and Lake Brienz, and paragliders land on the meadow in the middle of town. Take the ten-minute funicular to Harder Kulm, 1,322 metres up, for the whole picture: both lakes below and the Jungfrau ahead.",
          fa: "اینترلاکن روی زمین صافی میان دریاچهٔ تون و دریاچهٔ برینتس است و پاراگلایدرها وسط شهر روی چمن فرود می‌آیند. با قطار کوهستانی ده‌دقیقه‌ای تا هاردر کولم در ارتفاع ۱٬۳۲۲ متر بالا بروید تا هر دو دریاچه را زیر پا و یونگفرائو را روبه‌رو ببینید.",
        },
      },
      {
        id: "lauterbrunnen",
        name: { en: "Lauterbrunnen", fa: "لاوتربرونن" },
        coords: { lat: 46.5935, lng: 7.9091 },
        blurb: {
          en: "A deep valley with 72 waterfalls, the Staubbach dropping almost 300 metres beside the village. Walk the flat floor to Trümmelbach, where glacier water thunders down inside the rock, then ride up to car-free Mürren.",
          fa: "دره‌ای ژرف با دیواره‌های عمودی و هفتادودو آبشار که آبشار اشتاوباخ نزدیک به ۳۰۰ متر کنار روستا پایین می‌ریزد. کف صاف دره را پیاده بروید تا تروملباخ که آب یخچال‌ها در دل سنگ می‌غرد، و بعد با تله‌کابین به مورن بالا بروید، روستایی بی‌ماشین.",
        },
      },
      {
        id: "jungfraujoch",
        name: { en: "Jungfraujoch", fa: "یونگفرائویوخ" },
        coords: { lat: 46.5472, lng: 7.9853 },
        blurb: {
          en: "The railway, opened in 1912, climbs through a tunnel inside the Eiger to a station at 3,454 metres, the highest in Europe. Step out onto the snow above the Aletsch, the longest glacier in the Alps. The air is thin, so move slowly, and go only on a clear day.",
          fa: "راه‌آهنی که سال ۱۹۱۲ میلادی افتتاح شد و از تونلی در دل آیگر تا ایستگاهی در ارتفاع ۳٬۴۵۴ متر بالا می‌رود؛ بلندترین ایستگاه اروپا. روی برف بالای آلچ، درازترین یخچال طبیعی آلپ، قدم می‌گذارید. هوا رقیق است، پس آهسته راه بروید و فقط در روز صاف بیایید.",
        },
      },
      {
        id: "zermatt",
        name: { en: "Zermatt", fa: "زرمات" },
        coords: { lat: 46.0207, lng: 7.7491 },
        blurb: {
          en: "A car-free village at about 1,600 metres, with electric taxis and old larch barns raised on stone discs to keep out the mice. Walk to the church bridge at dusk, when the last sun stays on the summit of the Matterhorn, 4,478 metres up.",
          fa: "روستایی بی‌ماشین در ارتفاع حدود ۱٬۶۰۰ متر، با تاکسی‌های برقی و انبارهای چوبی قدیمی که برای دور ماندن موش روی صفحه‌های سنگی ایستاده‌اند. غروب تا پل کلیسا بروید که آخرین آفتاب روی قلهٔ ماترهورن، در ارتفاع ۴٬۴۷۸ متر، می‌ماند.",
        },
      },
      {
        id: "gornergrat",
        name: { en: "Gornergrat", fa: "گورنرگرات" },
        coords: { lat: 45.9829, lng: 7.7846 },
        blurb: {
          en: "Since 1898 a cog railway has climbed from Zermatt to 3,089 metres in about half an hour. At the top, the Matterhorn stands on one side and the Gorner Glacier runs down from Monte Rosa on the other. Walk part of the way back past the Riffelsee, which holds the peak's reflection on a still morning.",
          fa: "از سال ۱۸۹۸ میلادی قطاری دنده‌ای از زرمات تا ارتفاع ۳٬۰۸۹ متر را حدود نیم ساعت می‌رود. بالا که برسید، یک طرف ماترهورن است و طرف دیگر یخچال گورنر که از مونته‌روزا پایین می‌آید. بخشی از برگشت را پیاده بیایید تا ریفل‌زه، دریاچه‌ای که صبح‌های بی‌باد قله را در خود نشان می‌دهد.",
        },
      },
    ],
  },
  "dst-iceland": {
    description: {
      en: "Iceland is a young island still being made: the plates of North America and Europe are pulling apart across it, and the ground steams, shakes and now and then erupts. Route 1 circles the country in about 1,300 kilometres, past waterfalls, black beaches and tongues of glacier. June and July have almost no night. From September to March you may see the northern lights, but days are short and the weather can close the road for a day.",
      fa: "ایسلند جزیره‌ای جوان است که هنوز دارد ساخته می‌شود: صفحه‌های آمریکای شمالی و اروپا از وسطش از هم دور می‌شوند و زمین بخار می‌کند، می‌لرزد و گاهی فوران می‌کند. جادهٔ شمارهٔ ۱ با حدود ۱٬۳۰۰ کیلومتر دور تمام کشور می‌چرخد و از کنار آبشارها، ساحل‌های سیاه و زبانه‌های یخ می‌گذرد. خرداد و تیر تقریباً شب ندارد. از مهر تا اسفند ممکن است شفق قطبی ببینید، ولی روزها کوتاه است و هوا گاهی جاده را یک روز می‌بندد.",
    },
    highlights: [
      { en: "Walking the rift between two continental plates at Thingvellir", fa: "قدم زدن در شکاف میان دو صفحهٔ زمین در تینگ‌ولیر" },
      { en: "Icebergs drifting out of Jökulsárlón to a black beach", fa: "کوه‌های یخی که از یوکولسارلون تا ساحلی سیاه می‌روند" },
      { en: "The walk behind the falling water at Seljalandsfoss", fa: "راه رفتن پشت پردهٔ آب در آبشار سلیالاندفوس" },
      { en: "Steaming vents at Mývatn, then a warm milky bath", fa: "زمین بخارآلود میواتن و بعد آب‌تنی در آب گرم و شیری‌رنگ" },
    ],
    visaNote: {
      en: "Many nationalities can enter the Schengen area, which includes Iceland, without a visa for up to 90 days in any 180; others need a visa in advance. Entry rules are changing, so check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزای شنگن بگیرید. ایسلند در تهران سفارت ندارد و درخواست معمولاً از راه کشور دیگری ثبت می‌شود؛ پیش از هر کاری از ما بپرسید تا راه درست را پیدا کنیم. دست‌کم چهار ماه زودتر شروع کنید و تا جواب نیامده بلیت و هتل غیرقابل‌استرداد نخرید.",
    },
    moneyNote: {
      en: "Iceland runs on cards: even public toilets take them, and many petrol pumps need a card with a PIN. You'll rarely need cash, so change very little. Tipping isn't part of the culture, as service is included. Food is expensive, so supermarkets help on a long drive.",
      fa: "در ایسلند تقریباً همه‌چیز با کارت است، حتی پمپ‌بنزین و سرویس بهداشتی، و خیلی از پمپ‌ها کارت با رمز می‌خواهند. کارت ایرانی اینجا به کار نمی‌آید، پس حتماً کارت بین‌المللی پیش‌پرداخت بگیرید و کمی نقد هم کنار بگذارید. انعام رسم نیست. غذا گران است و سوپرمارکت در سفر طولانی جاده‌ای به دادتان می‌رسد.",
    },
    climate: {
      high: [3, 3, 4, 6, 10, 12, 14, 14, 11, 7, 4, 3],
      low: [-2, -2, -1, 1, 4, 7, 9, 8, 6, 3, 0, -2],
      rainMm: [76, 72, 82, 58, 44, 50, 52, 62, 67, 86, 73, 79],
    },
    stops: [
      {
        id: "reykjavik",
        name: { en: "Reykjavík", fa: "ریکیاویک" },
        coords: { lat: 64.1466, lng: -21.9426 },
        blurb: {
          en: "The world's northernmost capital, small enough to walk in an afternoon. Climb the tower of Hallgrímskirkja for the coloured rooftops, then walk down to the harbour and the glass honeycomb of Harpa, the concert hall.",
          fa: "شمالی‌ترین پایتخت جهان، آن‌قدر کوچک که یک عصر پیاده تمام می‌شود. از برج کلیسای هالگریمسکیرکیا بالا بروید تا بام‌های رنگی را ببینید و بعد تا بندر و تالار موسیقی شیشه‌ای هارپا پایین بیایید.",
        },
      },
      {
        id: "thingvellir",
        name: { en: "Thingvellir", fa: "تینگ‌ولیر" },
        coords: { lat: 64.2559, lng: -21.1295 },
        blurb: {
          en: "Iceland's parliament first met here in 930, on a rift where the North American and Eurasian plates are drawing apart. Walk the Almannagjá gorge between walls of black rock, and look down into water clear enough to count the stones.",
          fa: "مجلس ایسلند نخستین بار سال ۹۳۰ میلادی اینجا تشکیل شد، درست روی شکافی که صفحه‌های آمریکای شمالی و اوراسیا در آن از هم فاصله می‌گیرند. در تنگهٔ آلماناگیا میان دو دیوار سنگ سیاه راه بروید و به آبی نگاه کنید که آن‌قدر زلال است که سنگ‌های کفش را می‌شود شمرد.",
        },
      },
      {
        id: "geysir-gullfoss",
        name: { en: "Geysir and Gullfoss", fa: "گیسیر و گولفوس" },
        coords: { lat: 64.3271, lng: -20.1199 },
        blurb: {
          en: "Two stops on the Golden Circle, ten minutes apart. At Geysir, the Strokkur spout throws water some twenty metres into the air every few minutes. At Gullfoss, the Hvítá river drops in two steps into a narrow canyon, and the spray hangs over the path.",
          fa: "دو توقف در مسیر حلقهٔ طلایی، با ده دقیقه فاصله. در گیسیر، چشمهٔ استروکور هر چند دقیقه آب را حدود بیست متر بالا می‌اندازد. در گولفوس، رود هویتا در دو پله به درون دره‌ای تنگ می‌ریزد و غبار آب روی راه می‌نشیند.",
        },
      },
      {
        id: "south-coast",
        name: { en: "South Coast and Reynisfjara", fa: "ساحل جنوبی و رینیسفیارا" },
        coords: { lat: 63.4044, lng: -19.045 },
        blurb: {
          en: "A day along the south coast: Seljalandsfoss, which you can walk behind, the 60-metre curtain of Skógafoss, and the black sand and basalt columns of Reynisfjara near Vík. Stay well back from the water there, where sudden waves have swept people out to sea.",
          fa: "یک روز کنار ساحل جنوبی: آبشار سلیالاندفوس که می‌شود پشتش راه رفت، پردهٔ ۶۰ متری اسکوگافوس و ماسهٔ سیاه و ستون‌های بازالتی رینیسفیارا نزدیک ویک. آنجا از آب فاصله بگیرید، چون موج‌های ناگهانی تا حالا آدم‌ها را با خود برده‌اند.",
        },
      },
      {
        id: "jokulsarlon",
        name: { en: "Jökulsárlón", fa: "یوکولسارلون" },
        coords: { lat: 64.0784, lng: -16.2306 },
        blurb: {
          en: "A lagoon at the foot of a tongue of the Vatnajökull glacier, filled with icebergs that drift slowly under the bridge and out to sea. Across the road, the pieces wash up on black sand. Seals often swim in the channel.",
          fa: "تالابی پای زبانه‌ای از یخچال واتنایوکول، پر از کوه‌های یخی که آرام از زیر پل رد می‌شوند و به دریا می‌روند. آن سوی جاده تکه‌های یخ روی ماسهٔ سیاه می‌افتند. فُک‌ها هم اغلب در آبراه شنا می‌کنند.",
        },
      },
      {
        id: "myvatn",
        name: { en: "Mývatn", fa: "میواتن" },
        coords: { lat: 65.6039, lng: -16.9961 },
        blurb: {
          en: "A shallow lake in the north ringed by volcanic ground. Walk among the lava towers of Dimmuborgir and the boiling mud pools at Hverir, which smell strongly of sulphur, then end the day in the warm, milky water of the local nature baths.",
          fa: "دریاچه‌ای کم‌عمق در شمال که دورش زمین آتشفشانی است. میان برج‌های گدازه در دیموبورگیر راه بروید، گل‌های جوشان هوریر را که بوی تند گوگرد می‌دهند ببینید و روز را در آب گرم و شیری چشمه‌های طبیعی آنجا تمام کنید.",
        },
      },
    ],
  },
  "dst-norwegian-fjords": {
    description: {
      en: "Glaciers cut the fjords of western Norway far below sea level: the Sognefjord reaches about 1,300 metres down and runs more than 200 kilometres inland. Come between May and September, when the waterfalls are full and the ferries and mountain roads are all open. Pack a rain jacket whatever the month. Bergen, the usual gateway, has rain on some 200 days a year, though the inland villages are noticeably drier.",
      fa: "یخچال‌های طبیعی غرب نروژ را بریده‌اند و دره‌هایی ساخته‌اند که دریا پرشان کرده است؛ سوگنه‌فیورد حدود ۱٬۳۰۰ متر عمق دارد و بیش از ۲۰۰ کیلومتر در خشکی پیش می‌رود. از اردیبهشت تا شهریور بیایید که آبشارها پرآب‌اند و همهٔ کشتی‌ها و جاده‌های کوهستانی باز. هر ماهی که بیایید بارانی بردارید. برگن که معمولاً سفر از آنجا شروع می‌شود، سالی حدود ۲۰۰ روز بارانی دارد، هرچند روستاهای داخلی خشک‌ترند.",
    },
    highlights: [
      { en: "The train from Myrdal to Flåm, dropping about 860 metres in twenty kilometres", fa: "قطار میردال تا فلوم که در بیست کیلومتر حدود ۸۶۰ متر پایین می‌آید" },
      { en: "A ferry through the Nærøyfjord, only 250 metres wide at its narrowest", fa: "کشتی در نرویفیورد که تنگ‌ترین جایش ۲۵۰ متر است" },
      { en: "The Seven Sisters falls on the Geirangerfjord", fa: "آبشارهای هفت‌خواهر در گیرانگرفیورد" },
      { en: "The leaning wooden wharf of Bryggen in Bergen", fa: "خانه‌های چوبی کج اسکلهٔ بریگن در برگن" },
    ],
    visaNote: schengenVisa,
    moneyNote: {
      en: "Norway is close to cashless: cards and phones work everywhere, and some places refuse notes altogether. It is also one of Europe's dearest countries, so a supermarket picnic on the ferry is a good habit. Tips aren't expected, though people round up after a good meal.",
      fa: "نروژ تقریباً بی‌پول نقد شده است: همه‌جا کارت می‌گیرند و بعضی جاها اصلاً اسکناس قبول نمی‌کنند. کارت ایرانی کار نمی‌کند، پس کارت بین‌المللی پیش‌پرداخت لازم دارید. اینجا از گران‌ترین کشورهای اروپاست و خرید از سوپرمارکت برای ناهار روی کشتی عادت خوبی است. انعام اجباری نیست.",
    },
    climate: {
      high: [4, 5, 6, 10, 14, 17, 19, 19, 15, 11, 7, 5],
      low: [0, 0, 1, 3, 7, 10, 12, 12, 10, 6, 3, 1],
      rainMm: [190, 152, 170, 114, 106, 132, 148, 190, 283, 271, 259, 235],
    },
    stops: [
      {
        id: "bryggen",
        name: { en: "Bryggen, Bergen", fa: "بریگن، برگن" },
        coords: { lat: 60.3975, lng: 5.3245 },
        blurb: {
          en: "Bergen's old Hanseatic wharf, a row of leaning wooden houses rebuilt after the fire of 1702 and listed by UNESCO. Walk the narrow passages behind the fronts, and take the funicular up Mount Fløyen if the cloud lifts.",
          fa: "اسکلهٔ قدیمی بازرگانان هانزایی در برگن، ردیفی از خانه‌های چوبی کج که بعد از آتش‌سوزی سال ۱۷۰۲ میلادی دوباره ساخته شدند و در فهرست یونسکو هستند. راهروهای باریک پشت نما را بگردید و اگر ابر کنار رفت، با قطار کوهستانی به فلوین بروید.",
        },
      },
      {
        id: "flam-railway",
        name: { en: "Flåm Railway", fa: "راه‌آهن فلوم" },
        coords: { lat: 60.8628, lng: 7.1136 },
        blurb: {
          en: "Twenty kilometres from the mountain station at Myrdal down to the fjord at Flåm, on one of the steepest ordinary railways in Europe. It takes about an hour, runs through twenty tunnels, and stops at the Kjosfossen falls so you can step out into the spray.",
          fa: "بیست کیلومتر از ایستگاه کوهستانی میردال تا کنار آب در فلوم، از شیب‌دارترین راه‌آهن‌های معمولی اروپا. حدود یک ساعت طول می‌کشد، از بیست تونل می‌گذرد و کنار آبشار کیوسفوسن می‌ایستد تا پیاده شوید و نم آب را روی صورتتان حس کنید.",
        },
      },
      {
        id: "naeroyfjord",
        name: { en: "Nærøyfjord", fa: "نرویفیورد" },
        coords: { lat: 60.91, lng: 6.88 },
        blurb: {
          en: "A UNESCO-listed arm of the Sognefjord, about 17 kilometres long and 250 metres wide at its narrowest, with walls rising more than 1,000 metres. Take the ferry between Flåm and Gudvangen and stay on deck: goats, farms and waterfalls pass close on both sides.",
          fa: "شاخه‌ای از سوگنه‌فیورد در فهرست یونسکو، حدود ۱۷ کیلومتر طول و در تنگ‌ترین جا ۲۵۰ متر عرض، با دیواره‌هایی بیش از هزار متر. از فلوم تا گودفانگن با کشتی بروید و روی عرشه بمانید تا بزها و مزرعه‌ها و آبشارها از دو طرف نزدیک شما بگذرند.",
        },
      },
      {
        id: "stegastein",
        name: { en: "Stegastein Viewpoint", fa: "دیدگاه استگاستاین" },
        coords: { lat: 60.9106, lng: 7.2068 },
        blurb: {
          en: "A wooden platform that juts out over the Aurlandsfjord about 650 metres above the water, at the end of a winding road from Aurland. The far end is glass-edged, with the whole fjord below. Go up early, before the coaches.",
          fa: "سکویی چوبی که حدود ۶۵۰ متر بالای اورلاندفیورد از کوه بیرون زده و جاده‌ای پیچ‌درپیچ از اورلاند به آن می‌رسد. لبه‌اش شیشه‌ای است و همهٔ فیورد زیر پایتان. صبح زود، پیش از اتوبوس‌ها بروید.",
        },
      },
      {
        id: "geirangerfjord",
        name: { en: "Geirangerfjord", fa: "گیرانگرفیورد" },
        coords: { lat: 62.1008, lng: 7.2058 },
        blurb: {
          en: "A long drive north of Flåm, a narrow winding fjord with abandoned clifftop farms and the Seven Sisters falls. See it from the water first, then from the Flydalsjuvet viewpoint above the village. Its mountain roads usually open only from May.",
          fa: "راهی طولانی در شمال فلوم، فیوردی تنگ و ماربیچ با مزرعه‌های متروک بالای صخره و آبشارهای هفت‌خواهر. اول از روی آب تماشایش کنید و بعد از دیدگاه فلیدالسیوت بالای روستا. جاده‌های کوهستانی‌اش معمولاً تازه از اردیبهشت باز می‌شوند.",
        },
      },
    ],
  },
  "dst-istanbul": {
    description: {
      en: "Istanbul was a capital for about 1,600 years, Byzantine and then Ottoman, and it shows on every hill. Hagia Sophia and the Blue Mosque face each other across a garden, Sinan's domes line the ridge above the Golden Horn, and commuter ferries cross between Europe and Asia for the price of a bus fare. Spring and autumn are the seasons to come; summer is hot and crowded, and winter is wet but quiet.",
      fa: "استانبول برای خیلی از ایرانی‌ها آشناترین شهر خارجی است، ولی بیشتر آدم‌ها فقط تقسیم و خرید را می‌بینند. نزدیک به هزار و ششصد سال پایتخت بیزانس و عثمانی بوده: ایاصوفیه و مسجد سلطان‌احمد روبه‌روی هم ایستاده‌اند، گنبدهای سنان روی تپهٔ بالای شاخ طلایی ردیف شده‌اند و کشتی‌های مسافربری با قیمت بلیت اتوبوس از اروپا به آسیا می‌روند. بهار و پاییز بهترین وقت سفر است؛ تابستان گرم و شلوغ است و زمستان بارانی ولی خلوت.",
    },
    highlights: [
      { en: "Sinan's Süleymaniye, with the Golden Horn below its terrace", fa: "سلیمانیه، کار سنان، و ایوانی که شاخ طلایی زیر پایش است" },
      { en: "A public ferry from Eminönü to Asia at sunset", fa: "کشتی عمومی امینونو به سمت آسیا، هنگام غروب" },
      { en: "A whirling ceremony at the Galata Mevlevi Lodge", fa: "سماع مولویه در خانقاه گالاتا" },
      { en: "A long Turkish breakfast in Kadıköy", fa: "صبحانهٔ مفصل ترکی در قاضی‌کوی" },
    ],
    visaNote: turkeyVisa,
    moneyNote: {
      en: "Lira prices change often, so don't change more than you need, and avoid the airport kiosks: exchange offices in the city give better rates. Cards work in most shops and restaurants. A city transit card, sold at machines by the piers, covers ferries, trams and metro. Leave about ten per cent in cash at a restaurant.",
      fa: "کارت ایرانی اینجا هم کار نمی‌کند؛ دلار یا یورو نقد بیاورید و در صرافی‌های شهر تبدیل کنید، نه فرودگاه. نرخ لیر زود عوض می‌شود، پس همه را یک‌جا خرد نکنید. کارت شهری را از دستگاه‌های کنار اسکله بخرید تا با همان سوار کشتی و تراموا و مترو بشوید. در رستوران حدود ده درصد انعام نقد می‌گذارند.",
    },
    climate: {
      high: [9, 9, 11, 16, 21, 26, 28, 28, 25, 20, 15, 11],
      low: [4, 3, 4, 8, 12, 17, 20, 21, 17, 13, 9, 6],
      rainMm: [100, 80, 70, 45, 30, 25, 20, 30, 45, 80, 95, 120],
    },
    stops: [
      {
        id: "hagia-sophia",
        name: { en: "Hagia Sophia", fa: "ایاصوفیه" },
        coords: { lat: 41.0086, lng: 28.9802 },
        blurb: {
          en: "Finished in 537 under Justinian, a church for nine centuries, then a mosque, then a museum, and a mosque again since 2020. Visitors now go up to the gallery, where Byzantine mosaics look down over the floor beneath the great dome. Go early, and dress for a mosque.",
          fa: "سال ۵۳۷ میلادی در زمان ژوستینین تمام شد؛ نُه قرن کلیسا بود، بعد مسجد، بعد موزه و از ۲۰۲۰ میلادی دوباره مسجد است. گردشگران حالا از طبقهٔ بالا می‌بینندش، جایی که موزاییک‌های بیزانسی به تالار زیر گنبد نگاه می‌کنند. صبح زود بروید و لباسی بپوشید که برای مسجد مناسب باشد.",
        },
      },
      {
        id: "topkapi",
        name: { en: "Topkapı Palace", fa: "کاخ توپکاپی" },
        coords: { lat: 41.0115, lng: 28.9834 },
        blurb: {
          en: "The Ottoman sultans ruled from these courtyards for nearly 400 years. Buy the ticket that includes the Harem, walk through its tiled rooms and the treasury, and finish on the terrace where the Bosphorus meets the Sea of Marmara. It closes on Tuesdays.",
          fa: "سلطان‌های عثمانی نزدیک به ۴۰۰ سال از این حیاط‌ها حکومت کردند. بلیت حرم را هم بگیرید، از اتاق‌های کاشی‌کاری اندرونی و خزانه بگذرید و روی ایوانی تمام کنید که بسفر از پیش چشمتان به دریای مرمره می‌رسد. سه‌شنبه‌ها تعطیل است.",
        },
      },
      {
        id: "suleymaniye",
        name: { en: "Süleymaniye Mosque", fa: "مسجد سلیمانیه" },
        coords: { lat: 41.0162, lng: 28.9639 },
        blurb: {
          en: "Built for Suleiman the Magnificent by his architect Sinan and finished in 1557. The interior is calm and full of light, and the terrace behind looks over the Golden Horn. Sinan's own small tomb stands at a corner outside the walls. Visit outside prayer times.",
          fa: "سنان، معمار بزرگ عثمانی، این مسجد را برای سلطان سلیمان ساخت و سال ۱۵۵۷ میلادی تمامش کرد. درونش آرام و پر از نور است و ایوان پشتی رو به شاخ طلایی باز می‌شود. آرامگاه کوچک خود سنان هم نبش همین دیوارهاست. بیرون از وقت نماز بروید.",
        },
      },
      {
        id: "grand-bazaar",
        name: { en: "Grand Bazaar", fa: "بازار بزرگ" },
        coords: { lat: 41.0106, lng: 28.9681 },
        blurb: {
          en: "One of the oldest covered markets in the world, begun in the 1450s and now around 4,000 shops under painted vaults. Walk downhill from here through the old wholesale lanes to the Spice Bazaar at Eminönü. The Grand Bazaar closes on Sundays.",
          fa: "از قدیمی‌ترین بازارهای سرپوشیدهٔ دنیا که ساختش از دههٔ ۱۴۵۰ میلادی شروع شد و امروز حدود چهار هزار مغازه زیر طاق‌های نقاشی‌شده دارد. از اینجا در سراشیبی کوچه‌های عمده‌فروشی قدیم پایین بروید تا بازار ادویهٔ امینونو. بازار بزرگ یکشنبه‌ها بسته است.",
        },
      },
      {
        id: "galata",
        name: { en: "Galata Tower and Mevlevi Lodge", fa: "برج گالاتا و خانقاه مولویه" },
        coords: { lat: 41.0256, lng: 28.9741 },
        blurb: {
          en: "Across the Golden Horn, the Genoese tower of 1348 and the steep lanes below it. A few minutes up the road, the Galata Mevlevi Lodge, founded in 1491, still holds the whirling ceremony of Rumi's followers on some evenings. Ask us for the dates.",
          fa: "آن سوی شاخ طلایی، برج جنوایی‌ها از سال ۱۳۴۸ میلادی و کوچه‌های سراشیب پایینش. کمی بالاتر، خانقاه مولویهٔ گالاتا که سال ۱۴۹۱ میلادی بنا شد، هنوز بعضی شب‌ها مراسم سماع پیروان مولانا را برگزار می‌کند؛ تاریخش را از ما بپرسید.",
        },
      },
      {
        id: "bosphorus-ferry",
        name: { en: "The Bosphorus by Public Ferry", fa: "بسفر با کشتی عمومی" },
        coords: { lat: 41.0173, lng: 28.974 },
        blurb: {
          en: "Skip the tourist cruises and board a commuter ferry at Eminönü for Kadıköy or Üsküdar in Asia, about twenty minutes for the price of a bus ride. Longer public routes run up the strait, past palaces, wooden mansions and the fortress of Rumeli Hisarı, built in 1452. Buy tea from the man with the tray.",
          fa: "قایق‌های تفریحی را رها کنید و از امینونو سوار کشتی مسافربری قاضی‌کوی یا اسکودار بشوید: حدود بیست دقیقه تا آسیا، با قیمت بلیت اتوبوس. خط‌های طولانی‌تر هم از کنار کاخ‌ها، عمارت‌های چوبی و قلعهٔ روملی حصار، ساخت ۱۴۵۲ میلادی، در تنگه بالا می‌روند. چای را از مردی که سینی به دست می‌گردد بخرید.",
        },
      },
    ],
  },
  "dst-cappadocia": {
    description: {
      en: "Eruptions from Mount Erciyes and Mount Hasan buried this plateau in soft volcanic rock millions of years ago, and wind and rain have been carving it ever since. People carved too: in the Byzantine centuries Christians cut churches and whole underground towns into it, and some cave houses are still lived in. Balloons rise at dawn on calm mornings, always subject to the wind. Spring and autumn are best; summer days are hot and dry, and winter brings snow and cold nights.",
      fa: "میلیون‌ها سال پیش، آتشفشان‌های ارجیس و حسن‌داغ این فلات را زیر سنگی نرم دفن کردند و باد و باران هنوز دارد آن را می‌تراشد. آدم‌ها هم تراشیدند: مسیحیان دورهٔ بیزانس کلیسا و حتی شهرهای زیرزمینی کامل در دل این سنگ کندند و بعضی خانه‌های غاری هنوز مسکونی‌اند. صبح‌های آرام بالن‌ها با طلوع آفتاب بالا می‌روند، البته اگر باد اجازه بدهد. بهار و پاییز بهترین وقت است؛ تابستان روزها گرم و خشک است و زمستان برف دارد و شب‌های سرد.",
    },
    highlights: [
      { en: "A balloon at first light over the valleys of Göreme, if the wind allows", fa: "پرواز با بالن در سپیده‌دم بر فراز دره‌های گورمه، اگر باد بگذارد" },
      { en: "The frescoes of the Dark Church in the Göreme Open-Air Museum", fa: "نقاشی‌های کلیسای تاریک در موزهٔ روباز گورمه" },
      { en: "Several levels down, in the underground town of Derinkuyu", fa: "چند طبقه زیر زمین، در شهر درینکویو" },
      { en: "A late-afternoon walk through the Rose Valley", fa: "پیاده‌روی آخر عصر در درهٔ گل سرخ" },
    ],
    visaNote: turkeyVisa,
    moneyNote: {
      en: "Bring lira for village cafés, small pottery shops and tips. ATMs are easy to find in Göreme, Ürgüp and Avanos, less so in the villages. Hotels and balloon companies take cards, and balloon flights are often priced in euros. About ten per cent is the usual tip at a restaurant.",
      fa: "دلار یا یورو نقد بیاورید و در گورمه یا اورگوپ تبدیل کنید، چون در روستاها صرافی پیدا نمی‌شود. قیمت بالن را معمولاً به یورو می‌گویند. کمی لیر خرد هم برای قهوه‌خانه‌های روستا و انعام کنار بگذارید. کارت ایرانی کار نمی‌کند، پس برای هتل هم یا نقد ببرید یا کارت بین‌المللی. در رستوران حدود ده درصد انعام می‌گذارند.",
    },
    climate: {
      high: [3, 5, 10, 15, 20, 25, 29, 29, 25, 18, 11, 5],
      low: [-5, -4, -1, 4, 8, 11, 14, 14, 10, 6, 0, -3],
      rainMm: [45, 40, 40, 50, 50, 30, 8, 5, 12, 30, 35, 50],
    },
    stops: [
      {
        id: "goreme-open-air-museum",
        name: { en: "Göreme Open-Air Museum", fa: "موزهٔ روباز گورمه" },
        coords: { lat: 38.6404, lng: 34.8449 },
        blurb: {
          en: "A monastic settlement of rock-cut churches, most of them from the 10th to 12th centuries, with frescoes still bright on their walls. Pay the small extra for the Dark Church, whose paintings survived because so little light gets in. Arrive at opening, before the groups.",
          fa: "مجموعه‌ای از صومعه‌ها و کلیساهای کنده‌شده در صخره، بیشترشان از قرن دهم تا دوازدهم میلادی، با نقاشی‌هایی که هنوز رنگ دارند. بلیت جدای کلیسای تاریک را هم بگیرید؛ نقاشی‌هایش چون نور کمی به آن می‌رسد سالم مانده‌اند. صبح زود، پیش از گروه‌ها برسید.",
        },
      },
      {
        id: "rose-valley",
        name: { en: "Rose Valley", fa: "درهٔ گل سرخ" },
        coords: { lat: 38.6583, lng: 34.8675 },
        blurb: {
          en: "A walk of about two hours near Çavuşin, through pink rock and tunnels cut by hand, past small unattended churches. Start in the late afternoon, so that you reach the viewpoint as the cliffs turn red.",
          fa: "پیاده‌روی حدود دو ساعته نزدیک چاووشین، از میان سنگ‌های صورتی و تونل‌های دست‌کند و کلیساهای کوچکی که نگهبانی ندارند. آخر عصر راه بیفتید تا وقتی صخره‌ها سرخ می‌شوند به دیدگاه رسیده باشید.",
        },
      },
      {
        id: "uchisar-castle",
        name: { en: "Uçhisar Castle", fa: "قلعهٔ اوچ‌حصار" },
        coords: { lat: 38.6304, lng: 34.8049 },
        blurb: {
          en: "The tallest rock in the region, honeycombed with old rooms and topped by a viewpoint. Climb it at the end of the day for all of Göreme and Pigeon Valley below you, with Mount Erciyes on the horizon when the air is clear.",
          fa: "بلندترین صخرهٔ منطقه که مثل لانهٔ زنبور پر از اتاق‌های قدیمی است و بالایش دیدگاهی دارد. آخر روز بالا بروید تا گورمه و درهٔ کبوتر را زیر پا ببینید و در هوای صاف، کوه ارجیس را در افق.",
        },
      },
      {
        id: "derinkuyu",
        name: { en: "Derinkuyu Underground City", fa: "شهر زیرزمینی درینکویو" },
        coords: { lat: 38.3736, lng: 34.7349 },
        blurb: {
          en: "An underground town dug about 85 metres down, with stables, chapels, wells and round stone doors that could seal a corridor from inside. Only part of it is open, and the passages are low and tight, so skip it if you dislike small spaces.",
          fa: "شهری زیرزمینی که تا عمق حدود ۸۵ متر کنده شده است، با اصطبل، نمازخانه، چاه و درهای گرد سنگی که از داخل راهرو را می‌بستند. فقط بخشی از آن باز است و راهروها کوتاه و تنگ‌اند، پس اگر از جای بسته بدتان می‌آید، نروید.",
        },
      },
      {
        id: "ihlara-valley",
        name: { en: "Ihlara Valley", fa: "درهٔ ایهلارا" },
        coords: { lat: 38.2419, lng: 34.2986 },
        blurb: {
          en: "A green gorge about 14 kilometres long, cut by the Melendiz stream, with rock churches in its walls. Go down the long stair near the village of Ihlara and follow the water to Belisırma for lunch at a table by the stream.",
          fa: "دره‌ای سبز به طول حدود ۱۴ کیلومتر که رود ملندیز آن را بریده و در دیواره‌هایش کلیساهای سنگی هست. از پله‌های بلند نزدیک روستای ایهلارا پایین بروید و کنار آب پیش بروید تا بلیسیرما، جایی که ناهار را کنار رود می‌خورید.",
        },
      },
    ],
  },
}
