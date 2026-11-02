import type { DestinationBody } from "@/lib/schemas/catalog"

const visaNote = {
  en: "Most nationalities apply in advance through an authorisation code we arrange, which takes about three weeks. Citizens of the US, UK and Canada travel only on a guided itinerary approved beforehand. Rules change, so we confirm yours before you pay.",
  fa: "ایرانی‌ها با گذرنامهٔ ایرانی ویزا نمی‌خواهند. اگر همسفر خارجی دارید، کد ویزا را ما می‌گیریم و حدود سه هفته طول می‌کشد؛ شهروندان آمریکا، بریتانیا و کانادا فقط با برنامهٔ راهنمادار از پیش تأییدشده می‌توانند سفر کنند.",
}

const moneyNote = {
  en: "Foreign bank cards don't work in Iran, so bring euros or US dollars in cash and change them in the city. Prices are written in rials but spoken in tomans, one toman being ten rials. Your guide will show you the difference on the first day.",
  fa: "کارت‌های بانکی خارجی در ایران کار نمی‌کنند؛ همسفران خارجی‌تان یورو یا دلار نقد بیاورند و در صرافی‌های شهر تبدیل کنند. قیمت‌ها را به تومان می‌گویند و گاهی به ریال می‌نویسند، پس پیش از پرداخت یک بار بپرسید. انعام اجباری نیست، ولی راننده و راهنما از آن خوشحال می‌شوند.",
}

export const iranBodies: Record<string, DestinationBody> = {
  "dst-isfahan": {
    description: {
      en: "Isfahan is a city to walk slowly. Shah Abbas made it his capital in 1598 and built Naqsh-e Jahan, a square so large that polo was played on it, with a palace, a bazaar and two great mosques around its edges. The dome of Sheikh Lotfollah still changes colour with the hour. The Zayandeh Rud now runs only part of the year, but people still gather under the arches of its old bridges at dusk, and sometimes someone sings.",
      fa: "اصفهان را باید پیاده دید و بی‌عجله. شاه عباس سال ۹۷۷ خورشیدی پایتخت را به این شهر آورد و میدانی ساخت که روزگاری در آن چوگان بازی می‌کردند؛ کاخ و بازار و دو مسجد بزرگ دورتادورش. گنبد شیخ لطف‌الله هنوز با گذر ساعت‌ها رنگ عوض می‌کند. زاینده‌رود این سال‌ها بیشتر وقت‌ها خشک است، ولی غروب‌ها مردم باز هم زیر طاق پل‌ها جمع می‌شوند و گاهی کسی آواز می‌خواند.",
    },
    highlights: [
      { en: "Naqsh-e Jahan Square at first light, before the bazaar opens", fa: "میدان نقش جهان در روشنایی صبح، پیش از باز شدن بازار" },
      { en: "The peacock of light inside the dome of Sheikh Lotfollah", fa: "طاووس نور زیر گنبد شیخ لطف‌الله" },
      { en: "Dusk under the arches of Si-o-se-pol and Khaju Bridge", fa: "غروب زیر طاق‌های سی‌وسه‌پل و پل خواجو" },
      { en: "The frescoes of Vank Cathedral in Armenian Julfa", fa: "نقاشی‌های کلیسای وانک در جلفا" },
    ],
    visaNote,
    moneyNote,
    climate: {
      high: [9, 13, 18, 24, 29, 35, 37, 36, 32, 26, 17, 11],
      low: [-2, 0, 5, 10, 14, 19, 22, 20, 15, 9, 3, -1],
      rainMm: [17, 13, 18, 18, 9, 1, 1, 0, 0, 5, 13, 18],
    },
    stops: [
      {
        id: "naqsh-e-jahan",
        name: { en: "Naqsh-e Jahan Square", fa: "میدان نقش جهان" },
        coords: { lat: 32.6575, lng: 51.6777 },
        blurb: {
          en: "The great square of Shah Abbas, more than 500 metres long, framed by two mosques, a palace and the gate to the bazaar. Come early, when the fountains are the loudest thing in it.",
          fa: "میدان بزرگ شاه عباس با بیش از پانصد متر طول، میان دو مسجد و یک کاخ و سردر بازار. صبح زود بیایید که هنوز صدای فواره‌ها از همه‌چیز بلندتر است.",
        },
      },
      {
        id: "sheikh-lotfollah",
        name: { en: "Sheikh Lotfollah Mosque", fa: "مسجد شیخ لطف‌الله" },
        coords: { lat: 32.6574, lng: 51.679 },
        blurb: {
          en: "A royal chapel with no minaret and no courtyard, reached by a dim winding corridor. Under the dome, a shaft of light draws the tail of a peacock.",
          fa: "مسجدی خصوصی برای دربار، بی‌مناره و بی‌صحن، که از راهرویی نیمه‌تاریک و پیچ‌درپیچ به آن می‌رسید. زیر گنبد، باریکه‌ای از نور دم طاووس می‌کشد.",
        },
      },
      {
        id: "shah-mosque",
        name: { en: "Shah Mosque (Imam Mosque)", fa: "مسجد امام (مسجد شاه)" },
        coords: { lat: 32.6548, lng: 51.6776 },
        blurb: {
          en: "Seven-colour tile from floor to dome, turned towards Mecca at an angle to the square. Stand on the black stone under the main dome and clap once to hear the echo.",
          fa: "کاشی هفت‌رنگ از کف تا گنبد، با بنایی که برای رو به قبله ماندن نسبت به میدان چرخیده است. زیر گنبد اصلی روی سنگ سیاه بایستید و یک بار دست بزنید تا پژواکش را بشنوید.",
        },
      },
      {
        id: "ali-qapu",
        name: { en: "Ali Qapu Palace", fa: "کاخ عالی‌قاپو" },
        coords: { lat: 32.6571, lng: 51.6762 },
        blurb: {
          en: "Six floors above the square, with the terrace where Shah Abbas watched polo. At the top, the music room's ceiling is cut into the shapes of vases and instruments.",
          fa: "شش طبقه بالای میدان، با ایوانی که شاه عباس از آن چوگان تماشا می‌کرد. بالاتر، سقف تالار موسیقی را به شکل گلدان و ساز بریده‌اند.",
        },
      },
      {
        id: "chehel-sotoun",
        name: { en: "Chehel Sotoun", fa: "کاخ چهلستون" },
        coords: { lat: 32.6578, lng: 51.6728 },
        blurb: {
          en: "A garden pavilion of twenty wooden columns that become forty in the long pool. Inside, Safavid frescoes show the banquets and battles of the court.",
          fa: "کوشکی در باغ با بیست ستون چوبی که در آب حوض چهل تا می‌شوند. در تالار، نقاشی‌های صفوی مجلس‌های بزم و جنگ دربار را نشان می‌دهند.",
        },
      },
      {
        id: "si-o-se-pol",
        name: { en: "Si-o-se-pol", fa: "سی‌وسه‌پل" },
        coords: { lat: 32.6447, lng: 51.6673 },
        blurb: {
          en: "The bridge of thirty-three arches, built around 1602. Best at dusk, when the lamps come on and the city comes out to walk.",
          fa: "پلی با سی‌وسه دهانه از حدود سال ۹۸۰ خورشیدی. غروب بهترین وقتش است، وقتی چراغ‌ها روشن می‌شوند و شهر برای قدم زدن بیرون می‌آید.",
        },
      },
      {
        id: "vank-cathedral",
        name: { en: "Vank Cathedral", fa: "کلیسای وانک" },
        coords: { lat: 32.6347, lng: 51.656 },
        blurb: {
          en: "The heart of New Julfa, where Shah Abbas settled Armenian merchants in the early 1600s. A plain brick shell opens onto walls covered in gold and painted scenes.",
          fa: "دل جلفا، محله‌ای که شاه عباس اوایل قرن یازدهم هجری ارمنی‌های بازرگان را در آن ساکن کرد. پوستهٔ آجری ساده‌اش به دیوارهایی پر از طلا و نقاشی باز می‌شود.",
        },
      },
    ],
  },
  "dst-shiraz": {
    description: {
      en: "Shiraz is the city Iranians go to for poetry and a slower pace. Hafez and Saadi are buried here, and at Hafez's tomb people still open his book at random to ask it a question. In spring the old streets smell of orange blossom. The stained glass of Nasir al-Mulk throws colour across its carpets on winter mornings, and Persepolis is an hour's drive away.",
      fa: "شیراز جایی است که ایرانی‌ها برای شعر و کمی آهسته‌تر زندگی کردن به آن می‌روند. حافظ و سعدی اینجا خفته‌اند و هنوز هم کنار آرامگاه حافظ کتابش را باز می‌کنند تا از او چیزی بپرسند. بهار که می‌شود، کوچه‌های قدیمی بوی بهارنارنج می‌گیرند. صبح‌های زمستان نور از شیشه‌های رنگی نصیرالملک روی فرش‌ها می‌ریزد و تخت جمشید فقط یک ساعت با شهر فاصله دارد.",
    },
    highlights: [
      { en: "Morning colour through the windows of Nasir al-Mulk", fa: "رنگ‌های صبح از پشت ارسی‌های نصیرالملک" },
      { en: "The columns of Persepolis and the royal tombs of Naqsh-e Rostam", fa: "ستون‌های تخت جمشید و آرامگاه‌های شاهی نقش رستم" },
      { en: "Evening at the tomb of Hafez, with a verse chosen at random", fa: "غروب در حافظیه و فالی از دیوان" },
      { en: "Saffron ice cream in Vakil Bazaar", fa: "بستنی زعفرانی در بازار وکیل" },
    ],
    visaNote,
    moneyNote,
    climate: {
      high: [12, 15, 20, 25, 31, 36, 38, 37, 34, 28, 20, 14],
      low: [0, 2, 6, 10, 14, 18, 21, 20, 15, 10, 5, 2],
      rainMm: [84, 50, 46, 24, 6, 0, 1, 0, 0, 6, 30, 82],
    },
    stops: [
      {
        id: "nasir-al-mulk",
        name: { en: "Nasir al-Mulk Mosque", fa: "مسجد نصیرالملک" },
        coords: { lat: 29.6083, lng: 52.5483 },
        blurb: {
          en: "Built in the 1880s with rose-pink tile and stained glass. Arrive soon after it opens, between October and March, when the low sun sets the prayer hall alight.",
          fa: "یادگار دورهٔ قاجار با کاشی‌های صورتی و ارسی‌های رنگی. از مهر تا اسفند صبح زود بروید که آفتاب کم‌ارتفاع شبستان را پر از رنگ می‌کند.",
        },
      },
      {
        id: "hafez-tomb",
        name: { en: "Tomb of Hafez", fa: "حافظیه" },
        coords: { lat: 29.6255, lng: 52.5583 },
        blurb: {
          en: "A small pavilion in an orange garden, where 14th-century verses are quoted by heart. Come at dusk, and let someone open the book for you.",
          fa: "کوشکی کوچک در باغی پر از نارنج، جایی که شعرهای شش‌صد سال پیش را از بر می‌خوانند. غروب بیایید و بگذارید کسی برایتان فال بگیرد.",
        },
      },
      {
        id: "vakil-bazaar",
        name: { en: "Vakil Bazaar and Mosque", fa: "بازار و مسجد وکیل" },
        coords: { lat: 29.6099, lng: 52.54 },
        blurb: {
          en: "The vaulted market of Karim Khan Zand, an 18th-century ruler who refused the title of king. Spices, inlaid boxes and tribal rugs, with a hall of carved stone columns next door.",
          fa: "بازار طاق‌دار کریم‌خان زند، فرمانروایی که به جای شاه خود را وکیل‌الرعایا خواند. ادویه و خاتم و گلیم عشایری، و در همسایگی‌اش شبستانی با ستون‌های سنگی تراشیده.",
        },
      },
      {
        id: "eram-garden",
        name: { en: "Eram Garden", fa: "باغ ارم" },
        coords: { lat: 29.6361, lng: 52.5256 },
        blurb: {
          en: "A Persian garden of cypress and water channels around a Qajar mansion, now a botanical garden of Shiraz University. At its best when the roses open in spring.",
          fa: "باغی ایرانی با سرو و جوی آب گرد عمارتی قاجاری که حالا باغ گیاه‌شناسی دانشگاه شیراز است. بهار که گل‌های سرخ باز می‌شوند، بهترین وقتش است.",
        },
      },
      {
        id: "persepolis",
        name: { en: "Persepolis", fa: "تخت جمشید" },
        coords: { lat: 29.9344, lng: 52.8914 },
        blurb: {
          en: "The ceremonial capital of the Achaemenid kings, begun by Darius around 518 BC. On the Apadana stairway, envoys from 23 nations still climb in stone, bringing their gifts.",
          fa: "پایتخت آیینی شاهان هخامنشی که داریوش حدود ۵۱۸ پیش از میلاد ساختنش را آغاز کرد. روی پلکان آپادانا، نمایندگان بیست‌وسه ملت هنوز با پیشکش‌هایشان از سنگ بالا می‌روند.",
        },
      },
      {
        id: "naqsh-e-rostam",
        name: { en: "Naqsh-e Rostam", fa: "نقش رستم" },
        coords: { lat: 29.9889, lng: 52.8747 },
        blurb: {
          en: "Four Achaemenid royal tombs cut high into a cliff, with Sasanian reliefs of victories carved below them eight centuries later.",
          fa: "چهار آرامگاه شاهان هخامنشی بر دل صخره، و زیرشان نقش‌برجسته‌های پیروزی ساسانیان که هشت قرن بعد تراشیده شدند.",
        },
      },
      {
        id: "pasargadae",
        name: { en: "Pasargadae", fa: "پاسارگاد" },
        coords: { lat: 30.2003, lng: 53.1794 },
        blurb: {
          en: "The plain stone tomb of Cyrus the Great, standing alone on a windy plateau. Around it are the traces of what may be the first Persian garden.",
          fa: "آرامگاه سادهٔ سنگی کوروش بزرگ، تنها بر دشتی بادخیز. اطرافش نشانه‌هایی از آن چیزی است که شاید نخستین باغ ایرانی بوده باشد.",
        },
      },
    ],
  },
  "dst-yazd": {
    description: {
      en: "Yazd sits between two deserts and has spent centuries working out how to live there. Windcatchers pull air down into its mud-brick houses, and qanats bring water from the mountains through tunnels dug by hand. It is also the old heart of Iran's Zoroastrians: the flame in the city's fire temple is said to have burned since the fifth century. Walk the lanes of the old town at dusk, when the walls turn the colour of bread.",
      fa: "یزد میان دو کویر نشسته و قرن‌هاست که راه زندگی با آن را یاد گرفته است. بادگیرها هوا را به خانه‌های خشتی می‌کشند و قنات‌ها آب را از دل کوه می‌آورند، از تونل‌هایی که با دست کنده شده‌اند. زرتشتیان ایران هم ریشه در این شهر دارند و می‌گویند آتش آتشکده‌اش از قرن پنجم میلادی روشن مانده است. غروب‌ها در کوچه‌های بافت قدیم قدم بزنید، وقتی کاهگل دیوارها رنگ نان می‌گیرد.",
    },
    highlights: [
      { en: "Rooftops and windcatchers of the old town at sunset", fa: "بام‌ها و بادگیرهای بافت قدیم در غروب" },
      { en: "The twin minarets and tile of the Jameh Mosque", fa: "مناره‌های دوقلو و کاشی‌کاری مسجد جامع" },
      { en: "An evening of zurkhaneh in an old water reservoir", fa: "شبی با زورخانه در یک آب‌انبار قدیمی" },
      { en: "Fresh qottab and baklava from the old confectioners", fa: "قطاب و باقلوای تازه از قنادی‌های قدیمی" },
    ],
    visaNote,
    moneyNote,
    climate: {
      high: [12, 16, 21, 27, 33, 38, 40, 38, 35, 28, 20, 14],
      low: [-1, 2, 7, 12, 17, 21, 24, 22, 17, 11, 5, 0],
      rainMm: [10, 8, 12, 8, 4, 0, 0, 0, 0, 1, 4, 9],
    },
    stops: [
      {
        id: "jameh-mosque-yazd",
        name: { en: "Jameh Mosque of Yazd", fa: "مسجد جامع یزد" },
        coords: { lat: 31.9017, lng: 54.3691 },
        blurb: {
          en: "One of the tallest entrance portals in Iran, crowned by twin minarets, opens onto 14th-century mosaic tile. It's at its finest in the last light of the afternoon.",
          fa: "سردری از بلندترین سردرهای ایران با مناره‌های دوقلو، و پشتش کاشی‌های معرق قرن هشتم هجری. نور آخر عصر بهترین وقت دیدنش است.",
        },
      },
      {
        id: "amir-chakhmaq",
        name: { en: "Amir Chakhmaq Complex", fa: "مجموعهٔ امیرچخماق" },
        coords: { lat: 31.8941, lng: 54.3697 },
        blurb: {
          en: "Three tiers of arches around a square where the city gathers each evening. Behind it, the confectioners have been selling qottab for generations.",
          fa: "سه طبقه طاق‌نما گرد میدانی که شب‌ها پاتوق شهر است. پشتش قنادی‌هایی‌اند که نسل‌هاست قطاب می‌فروشند.",
        },
      },
      {
        id: "towers-of-silence",
        name: { en: "Towers of Silence", fa: "دخمه‌های زرتشتیان" },
        coords: { lat: 31.8417, lng: 54.3753 },
        blurb: {
          en: "Two round hilltop towers where Zoroastrians laid out their dead until the 1970s. Climb at the end of the day for a wide view over the city and the desert.",
          fa: "دو برج گرد بر تپه که زرتشتیان تا دههٔ پنجاه خورشیدی مردگانشان را در آن می‌گذاشتند. آخر روز بالا بروید تا شهر و کویر را یک‌جا ببینید.",
        },
      },
      {
        id: "fire-temple",
        name: { en: "Yazd Fire Temple", fa: "آتشکدهٔ یزد" },
        coords: { lat: 31.8853, lng: 54.371 },
        blurb: {
          en: "Behind glass burns a sacred flame said to have been alight since around 470 AD. Zoroastrian families still come here to pray.",
          fa: "پشت شیشه آتشی می‌سوزد که می‌گویند از حدود ۴۷۰ میلادی خاموش نشده است. خانواده‌های زرتشتی هنوز برای نیایش به اینجا می‌آیند.",
        },
      },
      {
        id: "dolat-abad",
        name: { en: "Dolat-Abad Garden", fa: "باغ دولت‌آباد" },
        coords: { lat: 31.8979, lng: 54.3534 },
        blurb: {
          en: "An 18th-century garden with one of the tallest windcatchers in Iran, about 33 metres high. Stand under it in the heat to feel how well it still works.",
          fa: "باغی از دورهٔ زندیه با یکی از بلندترین بادگیرهای ایران، حدود ۳۳ متر. در گرما زیرش بایستید تا ببینید هنوز چقدر خوب کار می‌کند.",
        },
      },
      {
        id: "kharanaq",
        name: { en: "Kharanaq", fa: "خرانق" },
        coords: { lat: 32.3383, lng: 54.6594 },
        blurb: {
          en: "An abandoned mud-brick village above a green valley, with a 17th-century minaret that really does rock when someone climbs it, a caravanserai and a small working bakery nearby.",
          fa: "روستایی خشتی و متروک بالای دره‌ای سبز، با مناره‌ای که واقعاً وقتی از آن بالا می‌روند می‌لرزد، یک کاروانسرا و نانوایی کوچکی که هنوز کار می‌کند.",
        },
      },
      {
        id: "meybod",
        name: { en: "Meybod", fa: "میبد" },
        coords: { lat: 32.2325, lng: 54.0155 },
        blurb: {
          en: "An old caravan town with the Narin Castle, a pigeon tower, a domed ice house and workshops that still weave zilu floor mats by hand.",
          fa: "شهر قدیمی کاروان‌ها با قلعهٔ نارین، کبوترخانه، یخچال گنبدی و کارگاه‌هایی که هنوز با دست زیلو می‌بافند.",
        },
      },
    ],
  },
}
