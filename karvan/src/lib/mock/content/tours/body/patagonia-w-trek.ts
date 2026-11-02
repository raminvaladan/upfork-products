import type { TourBody } from "@/lib/schemas/catalog"

export const patagoniaWTrekBody: TourBody = {
  highlights: [
    {
      text: { en: "The three granite towers from the lake at the top of the Ascencio valley", fa: "سه برج گرانیتی از کنار دریاچهٔ بالای درهٔ آسنسیو" },
      photoId: "dest-patagonia-landmark",
    },
    {
      text: { en: "Ice breaking off the hanging glacier in the French Valley", fa: "صدای کنده شدن یخ از یخچال آویزان درهٔ فرانسوی" },
      photoId: "dest-patagonia-nature",
    },
    {
      text: { en: "The blue front of Grey Glacier at the far end of the W", fa: "پیشانی آبی یخچال گری، در انتهای مسیر دبلیو" },
      photoId: "dest-patagonia-aerial",
    },
    {
      text: { en: "The wall of Fitz Roy from Laguna de los Tres, with a spare day in case of cloud", fa: "دیوارهٔ فیتز روی از لاگونا د لوس ترس، با یک روز ذخیره برای روزهای ابری" },
      photoId: "dest-patagonia-cover",
    },
  ],
  designerNote: {
    en: "People come to Patagonia for the photographs and remember the wind. I've built two margins into this one: a second night at Paine Grande, so a closed Grey trail costs you a morning and not the whole arm, and a spare day under Fitz Roy, because that mountain shows itself when it likes. Train before you come. The people who enjoy day four are the ones who've already walked 15 km at home with a pack.",
    fa: "مردم برای عکس‌ها به پاتاگونیا می‌آیند و باد یادشان می‌ماند. این برنامه دو حاشیهٔ امن دارد: شب دوم در پاینه گرانده، تا اگر راه گری بسته بود فقط یک صبح از دست برود، نه کل آن بازو، و یک روز ذخیره پای فیتز روی، چون این کوه هر وقت خودش بخواهد پیدا می‌شود. پیش از آمدن تمرین کنید. کسانی از روز چهارم لذت می‌برند که ۱۵ کیلومتر را با کوله در شهر خودشان راه رفته باشند.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Santiago to Torres del Paine", fa: "از سانتیاگو تا تورس دل پاینه" },
      body: {
        en: "An early flight south to Punta Arenas, about three and a half hours along the Andes. We meet you there with a van and drive north, with lunch in Puerto Natales, and reach the park in the early evening, about five hours by road. Your first refugio is close to the start of tomorrow's trail. Dinner, and an early night.",
        fa: "صبح زود پرواز به جنوب، حدود سه ساعت و نیم در امتداد آند تا پونتا آرناس. آنجا با خودرو منتظرتانیم و به شمال می‌رویم؛ ناهار در پوئرتو ناتالس و غروب‌نشده می‌رسیم به پارک، روی هم حدود پنج ساعت جاده. اولین پناهگاه نزدیک شروع راه فرداست. شام و خواب زود.",
      },
      stops: [
        { name: { en: "Punta Arenas Airport", fa: "فرودگاه پونتا آرناس" }, coords: { lat: -53.0026, lng: -70.8546 } },
        { name: { en: "Puerto Natales", fa: "پوئرتو ناتالس" }, coords: { lat: -51.7236, lng: -72.4875 } },
        { name: { en: "Las Torres sector, Torres del Paine", fa: "بخش لاس تورس، تورس دل پاینه" }, coords: { lat: -50.9656, lng: -72.866 } },
      ],
      meals: ["dinner"],
      stayId: "sty-patagonia-torres-refugio",
      photoId: "dest-patagonia-street",
      optionalExtraIds: [],
    },
    {
      day: 2,
      title: { en: "Base Torres", fa: "پای برج‌ها" },
      body: {
        en: "The first arm of the W, and a hard first day: up the Ascencio valley to the lake under the three granite towers, about 19 km there and back and eight or nine hours, with the last hour over loose boulders. The big pack stays behind; bring water and layers. If the top is in cloud, wait, because it often lifts. Back to the same refugio for dinner.",
        fa: "بازوی اول مسیر دبلیو و روز اول سختی: از درهٔ آسنسیو بالا می‌رویم تا دریاچهٔ پای سه برج گرانیتی؛ رفت و برگشت حدود ۱۹ کیلومتر و هشت نُه ساعت، که ساعت آخرش از روی تخته‌سنگ‌های لق می‌گذرد. کولهٔ بزرگ همین‌جا می‌ماند؛ فقط آب و لباس گرم بردارید. اگر بالا ابری بود صبر کنید، چون اغلب باز می‌شود. شب به همان پناهگاه برمی‌گردیم.",
      },
      stops: [
        { name: { en: "Ascencio Valley", fa: "درهٔ آسنسیو" }, coords: { lat: -50.9572, lng: -72.9106 } },
        { name: { en: "Base Torres lookout", fa: "دیدگاه پای برج‌ها" }, coords: { lat: -50.9427, lng: -72.9497 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-patagonia-torres-refugio",
      photoId: "dest-patagonia-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "Along Lake Nordenskjöld to Los Cuernos", fa: "کنار دریاچهٔ نوردنشولد تا لوس کوئرنوس" },
      body: {
        en: "A shorter day, with the pack on: about 12 km and five hours west along the turquoise lake, with the dark horns of Los Cuernos rising on your right. There's no road between refugios from here on, so you carry what you need for three nights, about 8 kg. Your main bag goes round by van and meets you on day 6. Tonight's bunks are in the refugio below the horns, on the lake shore.",
        fa: "روزی کوتاه‌تر، این بار با کوله: حدود ۱۲ کیلومتر و پنج ساعت به سمت غرب، کنار دریاچهٔ فیروزه‌ای، با شاخ‌های تیرهٔ لوس کوئرنوس در سمت راست. از اینجا به بعد بین پناهگاه‌ها جاده‌ای نیست و وسایل سه شب را خودتان می‌برید، حدود هشت کیلو. چمدان اصلی با خودرو دور می‌زند و روز ششم به شما می‌رسد. امشب در پناهگاهی زیر شاخ‌ها، کنار دریاچه می‌خوابیم.",
      },
      stops: [
        { name: { en: "Lake Nordenskjöld", fa: "دریاچهٔ نوردنشولد" }, coords: { lat: -51.0353, lng: -72.9653 } },
        { name: { en: "Los Cuernos", fa: "لوس کوئرنوس" }, coords: { lat: -51.0238, lng: -72.9854 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-patagonia-torres-refugio",
      photoId: "dest-patagonia-nature",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "The French Valley", fa: "درهٔ فرانسوی" },
      body: {
        en: "The middle of the W and the longest day: about 17 km and eight hours as far as the Francés lookout. We leave the packs at the Italiano junction and climb beside the French River under the hanging glacier of Paine Grande, where you hear ice breaking off before you see it. Strong walkers can go on to the Británico on a clear day, three hours more, if the rangers have it open. Then down, packs on, and along Lake Skottsberg to the refugio at Paine Grande.",
        fa: "میانهٔ مسیر دبلیو و بلندترین روز: تا دیدگاه فرانسس حدود ۱۷ کیلومتر و هشت ساعت. کوله‌ها را سر دوراهی ایتالیانو می‌گذاریم و کنار رود فرانسوی بالا می‌رویم، زیر یخچال آویزان پاینه گرانده؛ صدای کنده شدن یخ را پیش از دیدنش می‌شنوید. اگر هوا صاف باشد، محیط‌بان‌ها راه را باز گذاشته باشند و پایتان بکشد، می‌شود سه ساعت دیگر تا بریتانیکو رفت. پایین که آمدیم، کوله‌ها را برمی‌داریم و از کنار دریاچهٔ اسکوتسبرگ به پناهگاه پاینه گرانده می‌رویم.",
      },
      stops: [
        { name: { en: "Italiano junction", fa: "دوراهی ایتالیانو" }, coords: { lat: -51.0269, lng: -73.0404 } },
        { name: { en: "Francés lookout", fa: "دیدگاه فرانسس" }, coords: { lat: -51.0199, lng: -73.0453 } },
        { name: { en: "Paine Grande", fa: "پاینه گرانده" }, coords: { lat: -51.0725, lng: -73.0948 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-patagonia-torres-refugio",
      photoId: "dest-patagonia-aerial",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "To Grey Glacier", fa: "تا یخچال گری" },
      body: {
        en: "The last arm. North along Lake Grey, with small icebergs blown against the shore, to the lookout over the glacier's blue front: about 22 km there and back, seven hours, with a light pack. Wind here can knock you off your feet, and the rangers sometimes shut this stretch. If they do, we spend the morning by Lake Pehoé. If your legs have had enough, turn back at the first lookout, about two hours in. A second night at Paine Grande.",
        fa: "آخرین بازو. کنار دریاچهٔ گری به سمت شمال می‌رویم، با تکه‌های یخی که باد به ساحل چسبانده، تا دیدگاه رو به پیشانی آبی یخچال: رفت و برگشت حدود ۲۲ کیلومتر و هفت ساعت، با کولهٔ سبک. باد اینجا آدم را از پا می‌اندازد و محیط‌بان‌ها گاهی این تکه را می‌بندند؛ اگر بستند، صبح را کنار دریاچهٔ پئوئه می‌گذرانیم. اگر پاهایتان دیگر نکشید، از دیدگاه اول برگردید که حدود دو ساعت راه است. شب دوم در پاینه گرانده.",
      },
      stops: [
        { name: { en: "Lake Grey lookout", fa: "دیدگاه دریاچهٔ گری" }, coords: { lat: -51.0401, lng: -73.1472 } },
        { name: { en: "Grey Glacier lookout", fa: "دیدگاه یخچال گری" }, coords: { lat: -51.0022, lng: -73.1813 } },
        { name: { en: "Paine Grande", fa: "پاینه گرانده" }, coords: { lat: -51.0725, lng: -73.0948 } },
      ],
      meals: ["breakfast", "lunch", "dinner"],
      stayId: "sty-patagonia-torres-refugio",
      photoId: "dest-patagonia-aerial",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Across the lake and over the border", fa: "از دریاچه تا آن‌سوی مرز" },
      body: {
        en: "The catamaran crosses Lake Pehoé to Pudeto in about half an hour, and your main bag is waiting. Then a long road day: east to the Chilean post at Cerro Castillo, into Argentina at Cancha Carrera, and north over the steppe past Lake Argentino and La Leona to El Chaltén, about eight hours with the border. Eat any fresh fruit first, because neither side lets it through. We arrive in the evening.",
        fa: "کاتاماران حدود نیم ساعته از دریاچهٔ پئوئه تا پودتو می‌رود و چمدان اصلی آنجا منتظرتان است. بعد روزی طولانی در جاده: پاسگاه شیلی در سرو کاستیو، ورود به آرژانتین از کانچا کاررا و راه شمال از استپ‌های کنار دریاچهٔ آرخنتینو و لا لئونا تا ال‌چالتن؛ با مرز، حدود هشت ساعت. میوهٔ تازه اگر همراهتان است، پیش از مرز بخورید، چون هیچ‌کدام از دو طرف اجازه نمی‌دهند رد شود. عصر می‌رسیم.",
      },
      stops: [
        { name: { en: "Pudeto", fa: "پودتو" }, coords: { lat: -51.0612, lng: -72.9898 } },
        { name: { en: "Cerro Castillo border post", fa: "پاسگاه مرزی سرو کاستیو" }, coords: { lat: -51.2562, lng: -72.3447 } },
        { name: { en: "La Leona", fa: "لا لئونا" }, coords: { lat: -49.8091, lng: -72.0532 } },
        { name: { en: "El Chaltén", fa: "ال‌چالتن" }, coords: { lat: -49.3314, lng: -72.8863 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-patagonia-el-chalten",
      photoId: "dest-patagonia-street",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Laguna Torre", fa: "لاگونا توره" },
      body: {
        en: "El Chaltén was founded only in 1985, and the trails start from its last street, so there's no van today. This is the gentler of the two big walks: up the Fitz Roy river valley to the glacier lake under Cerro Torre, about 18 km there and back and six or seven hours, with little climbing. If the peak is clear, you'll see why climbers argued over it for decades.",
        fa: "ال‌چالتن تازه سال ۱۹۸۵ میلادی بنا شد و راه‌ها از آخرین خیابانش شروع می‌شوند، پس امروز خودرو نمی‌خواهیم. این راه آسان‌تر از دو راه بزرگ اینجاست: از درهٔ رود فیتز روی تا دریاچهٔ یخچالی پای سرو توره، رفت و برگشت حدود ۱۸ کیلومتر و شش هفت ساعت، با شیب کم. اگر قله باز باشد، می‌فهمید چرا کوهنوردها دهه‌ها بر سرش بحث کردند.",
      },
      stops: [
        { name: { en: "El Chaltén", fa: "ال‌چالتن" }, coords: { lat: -49.3314, lng: -72.8863 } },
        { name: { en: "Laguna Torre", fa: "لاگونا توره" }, coords: { lat: -49.3232, lng: -73.0024 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-patagonia-el-chalten",
      photoId: "dest-patagonia-nature",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Laguna de los Tres, under Fitz Roy", fa: "لاگونا د لوس ترس، پای فیتز روی" },
      body: {
        en: "The big one here: about 22 km and nine hours, through lenga forest to Poincenot, then a last hour straight up 400 metres of loose rock to a green lake under the 3,405-metre wall of Fitz Roy. We leave early. If you'd rather skip the final climb, Laguna Capri gives you the same mountain from a much easier path.",
        fa: "روز بزرگ اینجا: حدود ۲۲ کیلومتر و نُه ساعت، از جنگل لنگا تا پوانسنو و بعد یک ساعت شیب تند، ۴۰۰ متر روی سنگ لق، تا دریاچه‌ای سبز پای دیوارهٔ ۳۴۰۵ متری فیتز روی. صبح زود راه می‌افتیم. اگر نخواستید شیب آخر را بالا بروید، لاگونا کاپری همان کوه را با راهی بسیار آسان‌تر نشان می‌دهد.",
      },
      stops: [
        { name: { en: "Laguna Capri", fa: "لاگونا کاپری" }, coords: { lat: -49.3049, lng: -72.9357 } },
        { name: { en: "Laguna de los Tres", fa: "لاگونا د لوس ترس" }, coords: { lat: -49.2784, lng: -72.9895 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-patagonia-el-chalten",
      photoId: "dest-patagonia-cover",
      optionalExtraIds: [],
    },
    {
      day: 9,
      title: { en: "A spare day in El Chaltén", fa: "روز ذخیره در ال‌چالتن" },
      body: {
        en: "Fitz Roy can hide for days at a time, so we keep this day loose. If cloud cost you yesterday's view, we go back up. If not, an easy walk to the Mirador de los Cóndores above the village, the Chorrillo del Salto waterfall, and a last dinner together of Patagonian lamb.",
        fa: "فیتز روی گاهی چند روز پشت ابر می‌ماند، برای همین این روز را خالی گذاشته‌ایم. اگر دیروز ابر نگذاشت ببینید، دوباره بالا می‌رویم. اگر نه، پیاده‌روی آسان تا دیدگاه کندورها بالای روستا و آبشار چوریو دل سالتو، و شام آخر با برهٔ پاتاگونیایی.",
      },
      stops: [
        { name: { en: "Mirador de los Cóndores", fa: "دیدگاه کندورها" }, coords: { lat: -49.3395, lng: -72.8804 } },
        { name: { en: "Chorrillo del Salto", fa: "آبشار چوریو دل سالتو" }, coords: { lat: -49.2998, lng: -72.9036 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-patagonia-el-chalten",
      photoId: "dest-patagonia-food",
      optionalExtraIds: [],
    },
    {
      day: 10,
      title: { en: "El Calafate to Buenos Aires", fa: "از ال‌کالافاته تا بوئنوس آیرس" },
      body: {
        en: "About three hours by road across the steppe to El Calafate airport, then a flight of about three hours to Buenos Aires. Domestic flights mostly land at Aeroparque and international ones leave from Ezeiza, about an hour across the city, so leave a wide margin, or stay a night; we can book a private car to your hotel. If you've added the walk on Perito Moreno, it's a long last day: we leave before dawn, cross the lake by boat, spend an hour and a half on the ice in crampons, and you take the evening flight.",
        fa: "حدود سه ساعت جاده در استپ تا فرودگاه ال‌کالافاته و پروازی حدوداً سه‌ساعته تا بوئنوس آیرس. پروازهای داخلی بیشتر در آئروپارکه می‌نشینند و بین‌المللی‌ها از اسئیسا می‌روند، حدود یک ساعت آن‌سوی شهر، پس فاصله را زیاد بگیرید یا یک شب بمانید؛ خودروی اختصاصی تا هتل را هم می‌توانیم رزرو کنیم. اگر پیاده‌روی روی پریتو مورنو را اضافه کرده‌اید، روز آخر طولانی می‌شود: پیش از سپیده راه می‌افتیم، با قایق از دریاچه می‌گذریم، یک ساعت و نیم با کرامپون روی یخ راه می‌روید و با پرواز عصر می‌روید.",
      },
      stops: [
        { name: { en: "El Calafate Airport", fa: "فرودگاه ال‌کالافاته" }, coords: { lat: -50.2803, lng: -72.0531 } },
        { name: { en: "Aeroparque, Buenos Aires", fa: "فرودگاه آئروپارکه، بوئنوس آیرس" }, coords: { lat: -34.5592, lng: -58.4156 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-patagonia-street",
      optionalExtraIds: ["ext-perito-moreno-patagonia", "ext-transfer-airport-private"],
    },
  ],
  inclusions: [
    { en: "Five nights in mountain refugios in Torres del Paine, in bunk rooms with bedding", fa: "پنج شب در پناهگاه‌های کوهستانی تورس دل پاینه، در اتاق‌های تخت طبقه‌ای با رختخواب" },
    { en: "Four nights in a family guesthouse in El Chaltén", fa: "چهار شب در مهمان‌خانه‌ای خانوادگی در ال‌چالتن" },
    { en: "Two domestic flights: Santiago to Punta Arenas, and El Calafate to Buenos Aires", fa: "دو پرواز داخلی: سانتیاگو به پونتا آرناس و ال‌کالافاته به بوئنوس آیرس" },
    { en: "A mountain guide for the whole trek", fa: "راهنمای کوهستان در تمام پیمایش" },
    { en: "Nine breakfasts, seven lunches (mostly packed for the trail) and six dinners", fa: "نُه صبحانه، هفت ناهار (بیشتر بسته‌ای برای مسیر) و شش شام" },
    { en: "All road transfers, the Lake Pehoé catamaran and Torres del Paine park entry", fa: "همهٔ جابه‌جایی‌های جاده‌ای، کاتاماران پئوئه و ورودی پارک تورس دل پاینه" },
  ],
  exclusions: [
    { en: "International flights to Santiago and home from Buenos Aires", fa: "بلیت پرواز بین‌المللی تا سانتیاگو و از بوئنوس آیرس تا خانه" },
    { en: "A hotel in Santiago the night before and in Buenos Aires after, if you need one", fa: "هتل سانتیاگو در شب پیش از شروع و هتل بوئنوس آیرس بعد از پایان، اگر لازم داشتید" },
    { en: "Visa fees for travelers who need them", fa: "هزینهٔ ویزای شیلی و آرژانتین" },
    { en: "Travel insurance, which must cover mountain walking and evacuation", fa: "بیمهٔ مسافرتی، که باید کوه‌پیمایی و تخلیهٔ اضطراری را پوشش بدهد" },
    { en: "Meals not listed, drinks, tips and personal shopping", fa: "وعده‌هایی که در برنامه نیامده، نوشیدنی، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "How fit do I need to be?", fa: "چقدر باید آماده باشم؟" },
      a: {
        en: "Fit enough to walk 15 to 20 km on consecutive days with a small pack. There's no climbing with ropes, but no vehicle can reach you on the trail either, so train for at least two months, on hills, in the boots you're bringing.",
        fa: "باید بتوانید چند روز پشت سر هم ۱۵ تا ۲۰ کیلومتر با کولهٔ سبک راه بروید. طناب و صعود فنی در کار نیست، ولی خودرویی هم به مسیر نمی‌رسد که سوارتان کند. دست‌کم دو ماه در کوه و با همان کفشی که می‌آورید تمرین کنید. اگر مسیر پیادهٔ توچال را یک‌روزه رفته‌اید، از پس این سفر برمی‌آیید.",
      },
    },
    {
      q: { en: "What is the weather like?", fa: "هوا چطور است؟" },
      a: {
        en: "It changes by the hour. Expect anything from 0 to about 20 degrees, rain at any time and wind that can gust past 100 km/h, most often from December to February. Rangers close exposed trails when it's dangerous, and we change the plan with them.",
        fa: "هر ساعت عوض می‌شود. از صفر تا حدود ۲۰ درجه، باران در هر زمان و بادی که گاهی از ۱۰۰ کیلومتر در ساعت هم می‌گذرد، بیشتر از آذر تا بهمن که تابستان نیمکرهٔ جنوبی است. محیط‌بان‌ها وقتی خطرناک باشد راه‌های بی‌پناه را می‌بندند و ما هم برنامه را با آن‌ها عوض می‌کنیم.",
      },
    },
    {
      q: { en: "What are the refugios like?", fa: "پناهگاه‌ها چطورند؟" },
      a: {
        en: "Bunk rooms for four to eight, shared bathrooms and one long table at dinner. Bedding is booked for you, so you carry no sleeping bag or tent. There are no private rooms on the trail, so a single supplement buys a room of your own in El Chaltén only. Tell us about any diet early, since refugios cook one menu.",
        fa: "اتاق‌های چهار تا هشت‌نفره با تخت طبقه‌ای، سرویس مشترک و یک میز بلند برای شام. رختخواب رزرو شده و کیسه‌خواب و چادر نمی‌خواهید. اتاق جدا در مسیر وجود ندارد و زن و مرد ممکن است هم‌اتاق باشند؛ مبلغ اتاق یک‌نفره فقط برای ال‌چالتن است. پناهگاه‌ها یک منوی ثابت دارند، پس اگر غذای حلال یا رژیم خاصی می‌خواهید، زود بگویید.",
      },
    },
    {
      q: { en: "Do I need visas for Chile and Argentina?", fa: "برای شیلی و آرژانتین چه ویزایی لازم است؟" },
      a: {
        en: "It depends on your passport. You cross the border by road on day 6, so check both countries before you book. We'll confirm yours before you pay.",
        fa: "با گذرنامهٔ ایرانی برای هر دو کشور ویزای جدا لازم است و روز ششم هم از مرز زمینی می‌گذریم. دست‌کم چهار ماه زودتر شروع کنید تا هر دو به موقع برسد؛ نامهٔ برنامهٔ سفر و رزروها را ما می‌دهیم. پرواز معمولاً از استانبول یا دبی و سائوپائولو تا سانتیاگوست و برگشت از بوئنوس آیرس. پیش از خرید بلیت، قانون ترانزیت کشورهای میان راه را بپرسید.",
      },
    },
    {
      q: { en: "Which languages do the guides speak?", fa: "راهنما فارسی حرف می‌زند؟" },
      a: {
        en: "Spanish and English. You'll have the full plan in writing before you leave, and our Istanbul desk answers whenever you have a signal.",
        fa: "راهنماهای اینجا اسپانیایی و انگلیسی حرف می‌زنند. برنامهٔ کامل را به فارسی پیش از سفر برایتان می‌فرستیم و هر وقت آنتن داشتید، دفتر استانبول فارسی جواب می‌دهد.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required, and altitude isn't an issue: nothing here goes above about 1,200 metres. What matters is blisters, cold and the sun, which is unusually strong this far south. The nearest hospital to the trail is in Puerto Natales, so your insurance must cover mountain walking and evacuation. Our premium level does.",
      fa: "واکسن خاصی لازم نیست و ارتفاع هم مسئله نیست: هیچ‌جا از حدود ۱۲۰۰ متر بالاتر نمی‌رویم. مشکل اصلی تاول، سرما و آفتابی است که در این عرض جغرافیایی بیش از حد تند است. نزدیک‌ترین بیمارستان به مسیر در پوئرتو ناتالس است، پس بیمه‌تان باید کوه‌پیمایی و تخلیهٔ اضطراری را پوشش بدهد؛ بیمهٔ ویژهٔ ما این پوشش را دارد.",
    },
    packing: [
      { en: "Boots you've already walked 50 km in", fa: "کفشی که دست‌کم ۵۰ کیلومتر با آن راه رفته‌اید" },
      { en: "A windproof, waterproof jacket and trousers", fa: "کاپشن و شلوار ضدباد و ضدآب" },
      { en: "A 30-litre pack with a rain cover, and walking poles", fa: "کولهٔ ۳۰ لیتری با کاور باران و باتوم" },
      { en: "Strong sunscreen, sunglasses and a hat that won't blow off", fa: "کرم ضدآفتاب قوی، عینک و کلاهی که باد نبرد" },
      { en: "US dollars in small clean notes: cash machines in El Chaltén often run dry", fa: "دلار نقد با اسکناس تمیز و ریز؛ کارت ایرانی کار نمی‌کند و خودپرداز ال‌چالتن هم اغلب خالی است" },
    ],
    customs: [
      { en: "Fire is forbidden on the trail, and stoves are allowed only at marked spots. Fires lit by visitors have burned large parts of this park.", fa: "آتش روشن کردن در مسیر ممنوع است و اجاق فقط در جاهای مشخص مجاز. آتش‌سوزی‌هایی که بازدیدکننده‌ها راه انداختند، بخش بزرگی از این پارک را سوزانده است." },
      { en: "If someone offers you mate, drink it all and hand it back. Saying thank you means you've had enough.", fa: "اگر ماته تعارف کردند، همه‌اش را بنوشید و پس بدهید. «گراسیاس» گفتن یعنی دیگر نمی‌خواهم." },
      { en: "Refugios go quiet at ten. Pack your bag the night before if you're leaving early.", fa: "پناهگاه‌ها ساعت ده ساکت می‌شوند. اگر صبح زود می‌روید، کوله را شب قبل ببندید." },
    ],
    connectivity: {
      en: "Expect almost no signal from day 2 to day 5. Refugios sell slow Wi-Fi, and your guide carries a satellite device for emergencies, so tell your family you'll be out of touch. El Chaltén has patchy Wi-Fi and a weak signal.",
      fa: "از روز دوم تا پنجم تقریباً آنتن ندارید. پناهگاه‌ها اینترنت کند می‌فروشند و راهنما برای مواقع اضطراری دستگاه ماهواره‌ای دارد، پس به خانواده بگویید چند روز بی‌خبرند. اینترنت و آنتن ال‌چالتن هم ضعیف است.",
    },
  },
  seo: {
    title: {
      en: "W Trek and El Chaltén Tour: 10 Days in Patagonia",
      fa: "تور پیمایش مسیر دبلیو و ال‌چالتن: ده روز در پاتاگونیا",
    },
    description: {
      en: "A small-group trek in Patagonia: the full W in Torres del Paine, the road over the border, and Laguna Torre and Laguna de los Tres under Fitz Roy, from October to March.",
      fa: "پیمایش با گروه کوچک در پاتاگونیا: تمام مسیر دبلیو در تورس دل پاینه، گذشتن از مرز و لاگونا توره و لاگونا د لوس ترس پای فیتز روی، از مهر تا اسفند.",
    },
  },
}
