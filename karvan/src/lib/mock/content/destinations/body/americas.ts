import type { DestinationBody } from "@/lib/schemas/catalog"

export const americasBodies: Record<string, DestinationBody> = {
  "dst-machu-picchu": {
    description: {
      en: "Cusco was the capital of the Inca empire, and its Spanish churches still stand on Inca stone. At about 3,400 metres it takes a day or two to get used to, so we usually start lower, in the Sacred Valley. Machu Picchu, built in the 15th century and never found by the conquistadors, sits about 1,000 metres lower on a ridge above the Urubamba. The dry season runs from May to September, with clear days and frost at night; from December to March the rain is heavy, and the Inca Trail closes in February.",
      fa: "کوسکو پایتخت امپراتوری اینکا بود و کلیساهای اسپانیایی‌اش هنوز روی سنگ‌های اینکایی ایستاده‌اند. این شهر حدود ۳٬۴۰۰ متر ارتفاع دارد و یکی دو روز طول می‌کشد تا به آن عادت کنید، برای همین معمولاً سفر را از درهٔ مقدس که پایین‌تر است شروع می‌کنیم. ماچو پیچو که در قرن پانزدهم میلادی ساخته شد و فاتحان اسپانیایی هیچ‌وقت پیدایش نکردند، حدود هزار متر پایین‌تر روی یالی بالای رود اوروبامبا نشسته است. فصل خشک از اردیبهشت تا شهریور است، با روزهای صاف و شب‌های یخ‌زده؛ از آذر تا اسفند باران تند می‌بارد و راه اینکا در ماه فوریه بسته است.",
    },
    highlights: [
      { en: "Machu Picchu at the first entry slot, as the cloud lifts off the terraces", fa: "ماچو پیچو در اولین نوبت ورود، وقتی ابر از روی تراس‌ها کنار می‌رود" },
      { en: "Inca walls under the Spanish churches of Cusco", fa: "دیوارهای اینکایی زیر کلیساهای اسپانیایی کوسکو" },
      { en: "The white salt pans of Maras and the round terraces of Moray", fa: "حوضچه‌های سفید نمک ماراس و تراس‌های گرد مورای" },
      { en: "The Inca streets and water channels of Ollantaytambo", fa: "کوچه‌ها و جوی‌های اینکایی اویانتای‌تامبو" },
    ],
    visaNote: {
      en: "Many nationalities can visit Peru without a visa; others must apply to a Peruvian consulate before travelling. Check with us.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر از کنسولگری پرو ویزا بگیرید و ممکن است چند هفته یا بیشتر طول بکشد. مسیر پرواز هم مهم است: راه‌های معمول از استانبول یا دبی و بعد از اروپا یا آمریکا می‌گذرند و ممکن است برای توقف میانی هم ویزای ترانزیت بخواهند. پیش از خرید بلیت مسیر را از ما بپرسید.",
    },
    moneyNote: {
      en: "Carry soles in small notes for villages, markets and taxis; ATMs are easy to find in Cusco and scarce beyond it. Many hotels and agencies also take dollars, but only clean, untorn notes. Machu Picchu tickets are limited by day and must be bought ahead, which we arrange. Tip around ten per cent at restaurants, and tip your guide and driver at the end.",
      fa: "سول را با اسکناس خرد همراه داشته باشید، برای روستاها و بازار و تاکسی؛ خودپرداز در کوسکو زیاد است و بیرون از آن کم. چون کارت ایرانی کار نمی‌کند، دلار نقد بیاورید، فقط اسکناس تمیز و سالم، چون پاره را نمی‌پذیرند. بلیت ماچو پیچو روزانه محدود است و ما از پیش می‌گیریم. در رستوران حدود ده درصد انعام می‌گذارند و راهنما و راننده هم آخر کار انعام می‌گیرند.",
    },
    climate: {
      high: [19, 19, 19, 20, 20, 20, 20, 21, 21, 22, 22, 20],
      low: [7, 7, 7, 5, 3, 1, 0, 1, 4, 6, 6, 7],
      rainMm: [150, 130, 105, 40, 8, 3, 5, 7, 20, 50, 75, 120],
    },
    stops: [
      {
        id: "cusco-old-town",
        name: { en: "Cusco: Plaza de Armas and Qorikancha", fa: "کوسکو: میدان اصلی و قوریکانچا" },
        coords: { lat: -13.5167, lng: -71.9785 },
        blurb: {
          en: "The square was the centre of the Inca capital, and the cathedral stands on an Inca palace. A few blocks away, the convent of Santo Domingo is built on Qorikancha, the temple of the sun, whose fitted stone walls came through the earthquake of 1950. Walk slowly: you are at about 3,400 metres.",
          fa: "این میدان مرکز پایتخت اینکاها بود و کلیسای جامع روی کاخی اینکایی ساخته شده است. چند کوچه آن‌طرف‌تر، صومعهٔ سانتو دومینگو را روی قوریکانچا، معبد خورشید، بنا کرده‌اند و دیوارهای سنگی جفت‌وجورش از زلزلهٔ ۱۹۵۰ میلادی هم سالم بیرون آمد. آهسته راه بروید، چون در ارتفاع حدود ۳٬۴۰۰ متر هستید.",
        },
      },
      {
        id: "sacsayhuaman",
        name: { en: "Sacsayhuamán", fa: "ساکسای‌وامان" },
        coords: { lat: -13.5097, lng: -71.9819 },
        blurb: {
          en: "A hilltop fortress above Cusco with zigzag walls of stones weighing well over 100 tonnes, cut to fit without mortar. Walk up from San Blas in about half an hour, and stay for the view over the tiled roofs of the city.",
          fa: "دژی بالای کوسکو با دیوارهای زیگزاگ از سنگ‌هایی بسیار سنگین‌تر از صد تن که بی‌ملات کنار هم نشسته‌اند. از سان‌بلاس حدود نیم ساعت پیاده بالا بروید و برای تماشای بام‌های سفالی شهر بمانید.",
        },
      },
      {
        id: "maras-moray",
        name: { en: "Maras Salt Pans and Moray", fa: "نمکزار ماراس و مورای" },
        coords: { lat: -13.3047, lng: -72.1547 },
        blurb: {
          en: "Thousands of small white pools step down a ravine at Maras, fed by one salty spring and worked by local families since before the Incas. A short drive away, the round terraces of Moray sink into the earth like an amphitheatre, perhaps an Inca farming laboratory.",
          fa: "هزاران حوضچهٔ سفید کوچک در دره‌ای در ماراس پله‌پله پایین می‌روند. آبشان از یک چشمهٔ شور می‌آید و خانواده‌های محلی از پیش از اینکاها در آن نمک برداشت می‌کنند. کمی آن‌طرف‌تر، تراس‌های گرد مورای مثل آمفی‌تئاتر در زمین فرو رفته‌اند و شاید آزمایشگاه کشاورزی اینکاها بوده‌اند.",
        },
      },
      {
        id: "ollantaytambo",
        name: { en: "Ollantaytambo", fa: "اویانتای‌تامبو" },
        coords: { lat: -13.2583, lng: -72.2633 },
        blurb: {
          en: "A Sacred Valley town that keeps its Inca street plan and water channels, below stone terraces where Manco Inca beat back the Spanish in the 1530s. Climb the terraces in the morning. The train to Machu Picchu leaves from here.",
          fa: "شهری در درهٔ مقدس که هنوز نقشهٔ کوچه‌ها و جوی‌های آب اینکایی را نگه داشته است، زیر تراس‌های سنگی‌ای که مانکو اینکا در دههٔ ۱۵۳۰ میلادی اسپانیایی‌ها را در آن‌ها عقب راند. صبح از تراس‌ها بالا بروید. قطار ماچو پیچو از همین‌جا راه می‌افتد.",
        },
      },
      {
        id: "machu-picchu",
        name: { en: "Machu Picchu", fa: "ماچو پیچو" },
        coords: { lat: -13.1631, lng: -72.545 },
        blurb: {
          en: "A royal Inca estate of terraces, temples and houses, built around 1450 on a ridge at about 2,430 metres. Entry is by timed ticket on set circuits, so we book the earliest we can. Buses climb from Aguas Calientes in about 25 minutes, and the morning cloud usually clears by mid-morning.",
          fa: "اقامتگاه شاهانهٔ اینکاها با تراس و معبد و خانه که حدود سال ۱۴۵۰ میلادی روی یالی در ارتفاع حدود ۲٬۴۳۰ متر ساخته شد. ورود با بلیت ساعت‌دار و در مسیرهای مشخص است، برای همین زودترین نوبت را می‌گیریم. اتوبوس از آگواس کالینتس حدود ۲۵ دقیقه بالا می‌رود و ابر صبحگاهی معمولاً تا نیمهٔ صبح کنار می‌رود.",
        },
      },
      {
        id: "huayna-picchu",
        name: { en: "Huayna Picchu", fa: "واینا پیچو" },
        coords: { lat: -13.1575, lng: -72.5464 },
        blurb: {
          en: "The sharp peak behind the ruins, about 2,700 metres high. A steep stone path with cables climbs it in about an hour, past Inca terraces, to a view straight down onto Machu Picchu. Tickets are few and sold separately, so book months ahead, and skip it if you fear heights.",
          fa: "قلهٔ تیز پشت خرابه‌ها با ارتفاع حدود ۲٬۷۰۰ متر. راهی سنگی و پرشیب با طناب فلزی، حدود یک ساعت، از کنار تراس‌های اینکایی تا نقطه‌ای که ماچو پیچو درست زیر پایتان است. بلیتش جداگانه و کم‌تعداد است، پس چند ماه زودتر رزرو کنید؛ و اگر از ارتفاع می‌ترسید، نروید.",
        },
      },
    ],
  },
  "dst-patagonia": {
    description: {
      en: "This corner of Patagonia spans two countries: Torres del Paine on the Chilean side, the Perito Moreno glacier and El Chaltén on the Argentine side, five to six hours apart by road. The seasons run the other way round here, so walking is from November to March, when days are long and the huts are open. Expect four seasons in a day, and wind strong enough to stop you on the trail. Book refugios months ahead, since the park allows only as many trekkers as it has beds.",
      fa: "این گوشهٔ پاتاگونیا در دو کشور است: تورس دل پاینه در شیلی و یخچال پریتو مورنو و ال‌چالتن در آرژانتین، با پنج‌شش ساعت راه زمینی میانشان. فصل‌ها اینجا برعکس ماست: فصل پیاده‌روی آبان تا اسفند است که روزها بلند است و پناهگاه‌ها باز. هر روز ممکن است هر چهار فصل را ببینید و باد آن‌قدر تند می‌شود که وسط راه نگهتان می‌دارد. پناهگاه‌ها را چند ماه زودتر رزرو کنید، چون پارک فقط به اندازهٔ تخت‌هایش کوهنورد می‌پذیرد.",
    },
    highlights: [
      { en: "Sunrise at the base of the Torres, if you start in the dark", fa: "طلوع آفتاب پای برج‌ها، اگر در تاریکی راه بیفتید" },
      { en: "The W trek in Torres del Paine, from the French Valley to Grey Glacier", fa: "مسیر دبلیو در تورس دل پاینه، از درهٔ فرانسوی تا یخچال گری" },
      { en: "Ice falling from the front of Perito Moreno", fa: "تخته‌یخ‌هایی که از پیشانی پریتو مورنو به آب می‌افتند" },
      { en: "Fitz Roy at first light from Laguna de los Tres", fa: "فیتز روی در نور اول صبح، از لاگونا د لوس ترس" },
    ],
    visaNote: {
      en: "Many nationalities can visit Chile and Argentina without a visa, though some need one for each. Check with us.",
      fa: "این سفر از دو کشور می‌گذرد و با گذرنامهٔ ایرانی برای هر دو باید جداگانه و پیش از سفر ویزا بگیرید. اگر برگشتتان از شیلی است، ویزای چندبار ورود بخواهید. روند هر دو ممکن است ماه‌ها طول بکشد، پس زود شروع کنید و مسیر پرواز را هم از ما بپرسید، چون توقف در اروپا یا آمریکا ممکن است ویزای ترانزیت بخواهد.",
    },
    moneyNote: {
      en: "You'll need two currencies. In Chile, cards work in Puerto Natales, but carry pesos for small shops. In Argentina the exchange rate can move fast, and US dollars in cash are welcome. El Chaltén's few ATMs often run out, so arrive with enough. Tip guides and porters at the end of a trek, and about ten per cent at restaurants.",
      fa: "دو پول لازم دارید: پزوی شیلی و پزوی آرژانتین. چون کارت ایرانی کار نمی‌کند، دلار نقد بیاورید و اسکناس‌ها سالم باشد. در آرژانتین نرخ زود عوض می‌شود و دلار نقد خریدار دارد. خودپردازهای ال‌چالتن کم‌اند و زود خالی می‌شوند، پس با پول کافی برسید. آخر هر پیاده‌روی به راهنما و باربر انعام بدهید و در رستوران حدود ده درصد.",
    },
    climate: {
      high: [16, 16, 14, 10, 6, 4, 3, 5, 8, 12, 14, 16],
      low: [7, 7, 5, 3, 0, -1, -2, -1, 1, 3, 4, 6],
      rainMm: [40, 35, 45, 50, 45, 35, 40, 35, 25, 25, 30, 40],
    },
    stops: [
      {
        id: "puerto-natales",
        name: { en: "Puerto Natales", fa: "پوئرتو ناتالس" },
        coords: { lat: -51.7236, lng: -72.4875 },
        blurb: {
          en: "The Chilean gateway to the park, a low town of tin roofs on the Last Hope Sound, with gear shops and good lamb. Spend a night here to sort your bags. Nearby is the Milodón Cave, where the remains of a giant ground sloth were found in the 1890s.",
          fa: "دروازهٔ شیلیایی پارک، شهری کم‌ارتفاع با بام‌های حلبی کنار خلیج «آخرین امید»، پر از مغازهٔ لوازم کوه و برهٔ خوب. یک شب بمانید تا کوله‌ها را آماده کنید. نزدیکش غار میلودون است که دههٔ ۱۸۹۰ میلادی بقایای تنبل غول‌پیکر زمینی را در آن پیدا کردند.",
        },
      },
      {
        id: "base-of-the-towers",
        name: { en: "Base of the Towers", fa: "پای برج‌های پاینه" },
        coords: { lat: -50.9417, lng: -72.9667 },
        blurb: {
          en: "The day walk that gives the park its name, about 20 kilometres and nine hours there and back through the Ascencio valley. The last hour is a steep climb over boulders to a lake under three granite towers. If the forecast is clear, go in the dark for sunrise: the rock turns orange for a few minutes.",
          fa: "پیاده‌روی یک‌روزه‌ای که پارک نامش را از آن دارد، حدود ۲۰ کیلومتر و نه ساعت رفت و برگشت از درهٔ آسنسیو. ساعت آخر سربالایی تند روی تخته‌سنگ‌هاست تا دریاچه‌ای پای سه برج گرانیتی. اگر هوا صاف است، در تاریکی راه بیفتید و طلوع را ببینید: صخره چند دقیقه نارنجی می‌شود.",
        },
      },
      {
        id: "french-valley",
        name: { en: "French Valley", fa: "درهٔ فرانسوی" },
        coords: { lat: -51.01, lng: -73.05 },
        blurb: {
          en: "The middle stroke of the W, a valley that climbs between the black-capped Cuernos and the hanging glaciers of Paine Grande. You hear the ice crack before you see it fall. Allow a long day, and carry a windproof layer for the upper viewpoint.",
          fa: "خط میانی مسیر دبلیو، دره‌ای که میان کورنوس با کلاهک سیاهش و یخچال‌های آویزان پاینه گرانده بالا می‌رود. صدای ترک خوردن یخ پیش از افتادنش به گوش می‌رسد. یک روز کامل وقت بگذارید و برای دیدگاه بالایی بادگیر بردارید.",
        },
      },
      {
        id: "grey-glacier",
        name: { en: "Grey Glacier", fa: "یخچال گری" },
        coords: { lat: -50.985, lng: -73.23 },
        blurb: {
          en: "The western arm of the W ends at a wall of blue ice, part of the Southern Patagonian Icefield, at the head of Lake Grey. Walk along the lake to the viewpoints and hanging bridges, or take the boat that sails up it past broken-off icebergs.",
          fa: "شاخهٔ غربی مسیر دبلیو به دیواری از یخ آبی می‌رسد، بخشی از یخ‌کلاهک جنوبی پاتاگونیا، در انتهای دریاچهٔ گری. کنار دریاچه تا دیدگاه‌ها و پل‌های معلق پیاده بروید، یا با قایقی که در دریاچه بالا می‌رود از کنار کوه‌های یخ جداشده بگذرید.",
        },
      },
      {
        id: "perito-moreno",
        name: { en: "Perito Moreno Glacier", fa: "یخچال پریتو مورنو" },
        coords: { lat: -50.4967, lng: -73.1376 },
        blurb: {
          en: "On the Argentine side, about 80 kilometres from El Calafate, a glacier front about five kilometres wide and some 70 metres above the water. Steel walkways face it at close range. Stay an hour and you will probably see and hear a block fall. Boats and guided ice walks go closer.",
          fa: "در خاک آرژانتین، حدود ۸۰ کیلومتر دورتر از ال‌کالافاته، پیشانی یخی به پهنای حدود پنج کیلومتر که حدود ۷۰ متر از آب بالاتر است. راه‌های فلزی درست روبه‌رویش کشیده‌اند. یک ساعت بمانید تا به احتمال زیاد افتادن تخته‌یخی را ببینید و صدایش را بشنوید. قایق‌ها و پیاده‌روی با راهنما روی یخ نزدیک‌تر می‌روند.",
        },
      },
      {
        id: "el-chalten",
        name: { en: "El Chaltén and Fitz Roy", fa: "ال‌چالتن و فیتز روی" },
        coords: { lat: -49.3315, lng: -72.8863 },
        blurb: {
          en: "A small trekking town founded in 1985 at the foot of Fitz Roy, three hours' drive from El Calafate. Most trails start from the last street and are free. The big walk is to Laguna de los Tres, about 20 kilometres there and back, with a steep last hour to the lake under the peak.",
          fa: "شهر کوچک کوهنوردان که سال ۱۹۸۵ میلادی پای فیتز روی بنا شد، سه ساعت با ماشین از ال‌کالافاته. بیشتر راه‌ها از آخرین خیابان شهر شروع می‌شوند و رایگان‌اند. پیاده‌روی اصلی لاگونا د لوس ترس است، حدود ۲۰ کیلومتر رفت و برگشت، با ساعت آخری پرشیب تا دریاچهٔ پای قله.",
        },
      },
    ],
  },
  "dst-new-york": {
    description: {
      en: "New York rewards walking more than any other American city, and its neighbourhoods change every few blocks. Start in Brooklyn, walk the bridge into Manhattan and let the subway do the rest. Spring and autumn are comfortable; July and August are hot and humid, and January can drop below freezing with snow. Many of its best views are free: the ferry past the Statue of Liberty, the High Line, a bench in Central Park.",
      fa: "نیویورک را بیش از هر شهر دیگر آمریکا می‌شود پیاده گشت و هر چند خیابان حال‌وهوای محله عوض می‌شود. از بروکلین شروع کنید، از پل پیاده به منهتن بیایید و بقیه‌اش را با مترو بروید. بهار و پاییز هوا خوب است؛ تیر و مرداد گرم و شرجی است و دی و بهمن زیر صفر و برف دارد. خیلی از بهترین منظره‌هایش هم رایگان‌اند: کشتی‌ای که از کنار مجسمهٔ آزادی می‌گذرد، های‌لاین، نیمکتی در سنترال پارک.",
    },
    highlights: [
      { en: "Brooklyn Bridge at first light, walking towards Manhattan", fa: "پل بروکلین در روشنایی صبح، پیاده به سمت منهتن" },
      { en: "The free Staten Island Ferry past the Statue of Liberty", fa: "کشتی رایگان استتن آیلند از کنار مجسمهٔ آزادی" },
      { en: "The Islamic galleries at the Met, with a tiled mihrab from Isfahan", fa: "تالارهای هنر اسلامی موزهٔ متروپولیتن و محراب کاشی‌کاری از اصفهان" },
      { en: "A slice of pizza and a plate from a halal cart on the corner", fa: "برش پیتزا و ظرف غذای گاری‌های حلال سر خیابان" },
    ],
    visaNote: {
      en: "Many nationalities can travel under the visa waiver with an online authorisation; others need a visa and an interview at a US consulate. Check with us.",
      fa: "این مقصد برای گذرنامهٔ ایرانی سخت‌ترین است. آمریکا در ایران سفارت ندارد و درخواست و مصاحبه باید در کشور دیگری انجام شود. مقررات ورود ایرانی‌ها به آمریکا این سال‌ها بارها سخت‌تر شده و ممکن است فعلاً ویزا عملاً صادر نشود؛ اگر هم صادر شود، انتظار به ماه‌ها و گاهی بیشتر می‌کشد. پیش از هر هزینه‌ای وضعیت روز را از ما بپرسید و اگر گذرنامهٔ کشور دیگری هم دارید، بگویید.",
    },
    moneyNote: {
      en: "Cards and phones work almost everywhere, including subway gates, and a few shops now refuse cash altogether. Prices don't include sales tax, which adds about 9 per cent at the till. Tips are a real part of people's wages: 18 to 20 per cent at a restaurant and a dollar or two per drink.",
      fa: "کارت ایرانی کار نمی‌کند، پس دلار نقد بیاورید و یک کارت بین‌المللی پیش‌پرداخت هم داشته باشید، چون بعضی مغازه‌ها نقد نمی‌گیرند و مترو با کارت راحت‌تر است. بیش از ۱۰ هزار دلار نقد را باید در گمرک اعلام کرد. حدود ۹ درصد مالیات فروش موقع پرداخت به قیمت‌ها اضافه می‌شود. انعام اینجا بخشی از درآمد واقعی آدم‌هاست: ۱۸ تا ۲۰ درصد در رستوران و یکی دو دلار برای هر نوشیدنی.",
    },
    climate: {
      high: [4, 6, 10, 17, 22, 27, 29, 29, 25, 18, 12, 7],
      low: [-3, -2, 1, 7, 12, 18, 21, 20, 17, 11, 5, 0],
      rainMm: [92, 80, 102, 97, 102, 116, 117, 116, 110, 101, 86, 102],
    },
    stops: [
      {
        id: "brooklyn-bridge",
        name: { en: "Brooklyn Bridge", fa: "پل بروکلین" },
        coords: { lat: 40.7061, lng: -73.9969 },
        blurb: {
          en: "Opened in 1883, with granite towers and a wooden walkway above the traffic. Start on the Brooklyn side, in DUMBO, at first light and walk about two kilometres towards the Manhattan skyline. By midday the path is full of bicycles and selfie sticks.",
          fa: "پلی که سال ۱۸۸۳ میلادی باز شد، با برج‌های سنگی و راه چوبی بالای خیابان. صبح زود از سمت بروکلین در محلهٔ دامبو راه بیفتید و حدود دو کیلومتر به سمت برج‌های منهتن پیاده بروید. ظهر که بشود راه پر از دوچرخه و سلفی‌گیر است.",
        },
      },
      {
        id: "september-11-memorial",
        name: { en: "9/11 Memorial", fa: "یادبود ۱۱ سپتامبر" },
        coords: { lat: 40.7115, lng: -74.0134 },
        blurb: {
          en: "Two square pools set in the footprints of the Twin Towers, with water falling into a central void and the names of nearly 3,000 victims cut in bronze. Visit in the early morning or the evening, when it is quieter. The plaza itself is free.",
          fa: "دو حوض مربع درست جای دو برج، با آبی که به حفره‌ای در میانه می‌ریزد و نام نزدیک به سه هزار قربانی که روی برنز کنده شده است. صبح زود یا شب بروید که خلوت‌تر است. ورود به میدان رایگان است.",
        },
      },
      {
        id: "staten-island-ferry",
        name: { en: "Staten Island Ferry", fa: "کشتی استتن آیلند" },
        coords: { lat: 40.701, lng: -74.0129 },
        blurb: {
          en: "A free orange commuter ferry from Whitehall at the tip of Manhattan, crossing the harbour in about 25 minutes. Stand on the right going out for the Statue of Liberty, then get off and ride straight back at sunset for the skyline.",
          fa: "کشتی نارنجی و رایگان مردم شهر، از وایت‌هال در نوک منهتن که حدود ۲۵ دقیقه از خلیج می‌گذرد. در راه رفت سمت راست بایستید تا مجسمهٔ آزادی را ببینید و هنگام غروب پیاده شوید و با کشتی بعدی برگردید تا منهتن روبه‌رویتان باشد.",
        },
      },
      {
        id: "high-line",
        name: { en: "The High Line", fa: "های‌لاین" },
        coords: { lat: 40.748, lng: -74.0048 },
        blurb: {
          en: "A freight railway high above the West Side, opened as a park in 2009 and about two kilometres long. Walk it north from the Whitney Museum through planted tracks and past apartment windows, with a stop at Chelsea Market for lunch.",
          fa: "خط راه‌آهن باری قدیمی بالای غرب منهتن که از سال ۲۰۰۹ میلادی پارک شده و حدود دو کیلومتر طول دارد. از موزهٔ ویتنی به سمت شمال، میان گیاهان روی ریل‌ها و کنار پنجرهٔ آپارتمان‌ها بروید و برای ناهار در بازار چلسی توقف کنید.",
        },
      },
      {
        id: "central-park",
        name: { en: "Central Park", fa: "سنترال پارک" },
        coords: { lat: 40.7829, lng: -73.9654 },
        blurb: {
          en: "More than 300 hectares laid out from 1858, every rock and lake of it planned. Enter at Columbus Circle, walk through the Mall to Bethesda Terrace, and rent a rowing boat on the lake if it is warm. Early morning belongs to runners and dog walkers.",
          fa: "بیش از ۳۰۰ هکتار که از سال ۱۸۵۸ میلادی طراحی شد و هر سنگ و دریاچه‌اش حساب‌شده است. از میدان کلمبوس وارد شوید، از خیابان درخت‌دار مال تا ایوان بتسدا بروید و اگر هوا گرم است، روی دریاچه قایق بگیرید. صبح زود پارک مال دونده‌هاست و کسانی که سگشان را می‌گردانند.",
        },
      },
      {
        id: "met-museum",
        name: { en: "The Metropolitan Museum of Art", fa: "موزهٔ متروپولیتن" },
        coords: { lat: 40.7794, lng: -73.9632 },
        blurb: {
          en: "On the east side of the park, and impossible to finish, so choose two or three rooms: the Temple of Dendur, the Vermeers, and the Islamic galleries, with a 14th-century tile mihrab from Isfahan. It closes on Wednesdays.",
          fa: "کنار شرقی پارک، و تمام‌نشدنی؛ پس دو سه بخش را انتخاب کنید. برای ما تالارهای هنر اسلامی از همه نزدیک‌تر است، با محراب معرق قرن هشتم هجری از مدرسهٔ امامی اصفهان، فرش‌های ایرانی و نگاره‌های شاهنامه. چهارشنبه‌ها تعطیل است.",
        },
      },
    ],
  },
  "dst-banff": {
    description: {
      en: "Banff became Canada's first national park in 1885, after railway workers found hot springs on the side of Sulphur Mountain. The lakes owe their colour to rock flour, a fine dust ground down by glaciers that hangs in the water from June onward. Come from June to September for walking, knowing that some high trails hold snow into July. Winter means skiing and real cold, with nights of minus fifteen or lower. Keep your distance from elk, and carry bear spray on the trails.",
      fa: "بنف سال ۱۸۸۵ میلادی نخستین پارک ملی کانادا شد، بعد از آنکه کارگران راه‌آهن چشمه‌های آب گرم را در دامنهٔ کوه سولفور پیدا کردند. رنگ دریاچه‌ها از گرد سنگی است که یخچال‌ها می‌سایند و از خرداد به بعد در آب معلق می‌ماند. برای پیاده‌روی خرداد تا شهریور بیایید و بدانید بعضی راه‌های بالادست تا تیر برف دارند. زمستان فصل اسکی و سرمای واقعی است، با شب‌های منفی پانزده درجه یا سردتر. از گوزن‌ها فاصله بگیرید و در راه‌ها اسپری خرس همراه داشته باشید.",
    },
    highlights: [
      { en: "Lake Louise at sunrise, before the day's shuttles fill up", fa: "دریاچهٔ لوییز هنگام طلوع، پیش از پر شدن اتوبوس‌ها" },
      { en: "The Valley of the Ten Peaks above Moraine Lake", fa: "درهٔ ده قله، بالای دریاچهٔ موراین" },
      { en: "The drive up the Icefields Parkway to Peyto Lake", fa: "جادهٔ یخ‌دشت‌ها تا دریاچهٔ پیتو" },
      { en: "The steel catwalks of Johnston Canyon, in rushing water or winter ice", fa: "راه‌های فلزی درهٔ جانستون، با آب خروشان یا یخ زمستان" },
    ],
    visaNote: {
      en: "Many nationalities need only an online travel authorisation, while others need a visitor visa. Check with us.",
      fa: "با گذرنامهٔ ایرانی ویزای توریستی کانادا لازم است. درخواست آنلاین ثبت می‌شود، ولی کانادا در ایران سفارت ندارد و برای انگشت‌نگاری باید به مرکزی در کشور دیگر بروید. بررسی معمولاً ماه‌ها طول می‌کشد و جواب مثبت تضمینی نیست. پیش از قطعی کردن تاریخ با ما صحبت کنید؛ مسیر پرواز هم ممکن است ویزای ترانزیت بخواهد.",
    },
    moneyNote: {
      en: "Cards and tap payment work almost everywhere, even at mountain huts. You need a national park pass for each day in the park, around 11 Canadian dollars an adult. A 5 per cent tax is added at the till, and restaurant tips run from 15 to 20 per cent.",
      fa: "تقریباً همه‌جا کارت می‌گیرند، حتی کلبه‌های کوهستانی. کارت ایرانی کار نمی‌کند، پس دلار نقد بیاورید و یک کارت بین‌المللی پیش‌پرداخت هم همراه داشته باشید. برای پارک ملی پروانهٔ روزانه لازم است، حدود ۱۱ دلار کانادا برای هر بزرگ‌سال. موقع پرداخت حدود ۵ درصد مالیات اضافه می‌شود و در رستوران ۱۵ تا ۲۰ درصد انعام رسم است.",
    },
    climate: {
      high: [-3, 1, 5, 10, 15, 19, 22, 22, 17, 10, 1, -4],
      low: [-12, -10, -7, -2, 2, 6, 7, 7, 3, -1, -7, -12],
      rainMm: [33, 25, 24, 28, 55, 65, 55, 50, 35, 30, 28, 30],
    },
    stops: [
      {
        id: "banff-town",
        name: { en: "Banff Town and Sulphur Mountain", fa: "شهر بنف و کوه سولفور" },
        coords: { lat: 51.1784, lng: -115.5708 },
        blurb: {
          en: "A small town at about 1,380 metres with a main street that runs straight at Cascade Mountain. Ride the gondola up Sulphur Mountain to 2,281 metres, walk the boardwalk to the old weather station, and soak in the hot springs below on your way back.",
          fa: "شهری کوچک در ارتفاع حدود ۱٬۳۸۰ متر با خیابان اصلی‌ای که درست رو به کوه کسکید می‌رود. با تله‌کابین تا ارتفاع ۲٬۲۸۱ متر بالای کوه سولفور بروید، راه چوبی را تا ایستگاه هواشناسی قدیمی پیاده بروید و در برگشت در چشمهٔ آب گرم پایین کوه خستگی در کنید.",
        },
      },
      {
        id: "johnston-canyon",
        name: { en: "Johnston Canyon", fa: "درهٔ جانستون" },
        coords: { lat: 51.245, lng: -115.8394 },
        blurb: {
          en: "A limestone canyon about 25 kilometres from town, with steel catwalks bolted to the rock above the rushing water. The Lower Falls are about a kilometre in, the Upper Falls about 2.5. Start before nine in summer. In winter the falls freeze, and guided ice walks run with crampons.",
          fa: "درهٔ آهکی حدود ۲۵ کیلومتری شهر با راه‌های فلزی که به صخره پیچ شده‌اند، بالای آبی که تند می‌گذرد. آبشار پایینی حدود یک کیلومتر از ابتدای راه فاصله دارد و بالایی حدود ۲٫۵ کیلومتر. تابستان پیش از ساعت نُه راه بیفتید. زمستان آبشارها یخ می‌زنند و با راهنما و کرامپون روی یخ راه می‌روند.",
        },
      },
      {
        id: "lake-louise",
        name: { en: "Lake Louise", fa: "دریاچهٔ لوییز" },
        coords: { lat: 51.4254, lng: -116.1773 },
        blurb: {
          en: "A turquoise lake at about 1,730 metres below the Victoria Glacier. Arrive by shuttle around sunrise, since the car park fills before dawn in summer. Walk the easy shore path, then climb about 3.5 kilometres to the old teahouse at Lake Agnes for soup and a wider view.",
          fa: "دریاچه‌ای فیروزه‌ای در ارتفاع حدود ۱٬۷۳۰ متر پای یخچال ویکتوریا. با اتوبوس و نزدیک طلوع آفتاب برسید، چون تابستان پارکینگش پیش از روشن شدن هوا پر می‌شود. راه آسان کنار ساحل را بروید و بعد حدود ۳٫۵ کیلومتر تا چای‌خانهٔ قدیمی دریاچهٔ اگنس بالا بروید؛ سوپش خوب است و منظره‌اش بازتر.",
        },
      },
      {
        id: "moraine-lake",
        name: { en: "Moraine Lake", fa: "دریاچهٔ موراین" },
        coords: { lat: 51.3217, lng: -116.186 },
        blurb: {
          en: "A smaller, deeper-coloured lake under the Valley of the Ten Peaks, at about 1,880 metres. Private cars have been barred since 2023, so you come by shuttle or with us. Climb the rock pile by the outlet for the classic view. The road is usually open from June to mid-October.",
          fa: "دریاچه‌ای کوچک‌تر و پررنگ‌تر پای درهٔ ده قله، در ارتفاع حدود ۱٬۸۸۰ متر. از سال ۲۰۲۳ میلادی خودروی شخصی به آن راه ندارد و با اتوبوس ویژه یا با ما می‌رسید. از تودهٔ سنگ کنار خروجی آب بالا بروید تا همان منظرهٔ عکس‌ها را ببینید. جاده معمولاً از خرداد تا اواخر مهر باز است.",
        },
      },
      {
        id: "icefields-parkway",
        name: { en: "Icefields Parkway and Peyto Lake", fa: "جادهٔ یخ‌دشت‌ها و دریاچهٔ پیتو" },
        coords: { lat: 51.7256, lng: -116.5089 },
        blurb: {
          en: "Highway 93 runs 232 kilometres north from Lake Louise to Jasper between walls of ice and rock. Stop at Bow Summit for the walk to the viewpoint over Peyto Lake, whose long shape is said to look like a wolf's head. Fill the tank first: there is only one petrol station on the way, and little phone signal.",
          fa: "جادهٔ ۹۳ با ۲۳۲ کیلومتر از دریاچهٔ لوییز تا جاسپر از میان دیوارهای یخ و سنگ می‌گذرد. در بو سامیت بایستید و تا دیدگاه دریاچهٔ پیتو پیاده بروید که می‌گویند شکلش به سر گرگ می‌ماند. پیش از راه افتادن باک را پر کنید، چون در مسیر فقط یک پمپ‌بنزین هست و موبایل بیشتر راه آنتن ندارد.",
        },
      },
    ],
  },
}
