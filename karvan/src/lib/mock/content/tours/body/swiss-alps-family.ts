import type { TourBody } from "@/lib/schemas/catalog"

export const swissAlpsFamilyBody: TourBody = {
  highlights: [
    {
      text: { en: "The train through the inside of the Eiger to the Jungfraujoch, 3,454 metres up", fa: "قطاری که از دل آیگر تا یونگفرائویوخ بالا می‌رود، تا ارتفاع ۳۴۵۴ متر" },
      photoId: "dest-swiss-alps-landmark",
    },
    {
      text: { en: "The Matterhorn from the right-hand windows of the Gornergrat railway, running since 1898", fa: "ماترهورن از پنجره‌های سمت راست قطار گورنرگرات که از سال ۱۸۹۸ میلادی کار می‌کند" },
      photoId: "dest-swiss-alps-cover",
    },
    {
      text: { en: "Mürren and Zermatt, two villages without ordinary cars", fa: "مورن و زرمات، دو روستا بدون خودروی بنزینی" },
      photoId: "dest-swiss-alps-street",
    },
    {
      text: { en: "A boat on Lake Thun in summer, or a first sledge run in winter", fa: "قایق دریاچهٔ تون در تابستان، یا اولین سورتمه‌سواری در زمستان" },
      photoId: "dest-swiss-alps-nature",
    },
  ],
  designerNote: {
    en: "I've tested this one with tired children, which is the only test that counts. Nothing here asks for more than an hour's walking at a stretch, most big rides end at a playground or a snack, and we go up in steps, so the Jungfraujoch comes after a day at 2,168 metres. Pick your season for the right reason. Summer gives children more to do. Winter gives them snow, and a slower trip.",
    fa: "این برنامه را با بچه‌های خسته امتحان کرده‌ام، که تنها امتحان درست همین است. هیچ‌جا بیشتر از یک ساعت پشت سر هم پیاده نمی‌رویم، ته بیشتر قطارها و تله‌کابین‌ها یک زمین بازی یا خوراکی منتظر است و ارتفاع را پله‌پله بالا می‌رویم: اول یک روز در ۲۱۶۸ متر، بعد یونگفرائویوخ. فصل را درست انتخاب کنید. تابستان کار بیشتری برای بچه‌ها دارد؛ زمستان برف دارد و سفری آرام‌تر.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Zurich to Interlaken", fa: "از زوریخ تا اینترلاکن" },
      body: {
        en: "The railway station is right under Zurich Airport, so your first Swiss train is an escalator ride from arrivals. A little over two hours to Interlaken, usually with one change at Bern, and we help with the bags on the platform. In the evening, a walk on the Höhematte meadow, where the paragliders land, and dinner together.",
        fa: "ایستگاه قطار درست زیر فرودگاه زوریخ است و از سالن ورودی تا اولین قطار سوئیسی یک پله‌برقی راه است. کمی بیش از دو ساعت تا اینترلاکن، معمولاً با یک تعویض در برن، و سر سکو در جابه‌جایی چمدان‌ها کمکتان می‌کنیم. عصر در چمنزار هوهه‌ماته قدم می‌زنیم، همان‌جا که پاراگلایدرها فرود می‌آیند، و شام را با هم می‌خوریم.",
      },
      stops: [
        { name: { en: "Zurich Airport", fa: "فرودگاه زوریخ" }, coords: { lat: 47.4502, lng: 8.5618 } },
        { name: { en: "Interlaken Ost", fa: "ایستگاه اینترلاکن اوست" }, coords: { lat: 46.6905, lng: 7.8691 } },
        { name: { en: "Höhematte", fa: "چمنزار هوهه‌ماته" }, coords: { lat: 46.6858, lng: 7.8586 } },
      ],
      meals: ["dinner"],
      stayId: "sty-swiss-interlaken-chalet",
      photoId: "dest-swiss-alps-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "First, at 2,168 metres", fa: "فیرست، در ارتفاع ۲۱۶۸ متر" },
      body: {
        en: "We go up in steps, so today is lower than tomorrow. The mountain train reaches Grindelwald in about 35 minutes, and a gondola lifts you to First, where a steel walkway hangs off the cliff. In summer we walk an hour on a wide path to the Bachalpsee, the lake with the Schreckhorn in its water, and children who are tall enough can ride down by mountain cart or scooter. In winter the lake is under snow, and the slopes around Grindelwald are for sledges.",
        fa: "پله‌پله بالا می‌رویم، برای همین امروز پایین‌تر از فرداست. قطار کوهستانی حدود ۳۵ دقیقه‌ای به گریندل‌والد می‌رسد و تله‌کابین شما را تا فیرست می‌برد، جایی که راهرویی فلزی از صخره بیرون زده. تابستان یک ساعت در راهی پهن تا دریاچهٔ باخ‌آلپ پیاده می‌رویم که تصویر قلهٔ شرک‌هورن در آبش می‌افتد، و بچه‌هایی که قدشان برسد، می‌توانند پایین آمدن را با ماشینک کوهستانی یا اسکوتر طی کنند. زمستان دریاچه زیر برف است و شیب‌های اطراف گریندل‌والد مال سورتمه است.",
      },
      stops: [
        { name: { en: "Grindelwald", fa: "گریندل‌والد" }, coords: { lat: 46.6242, lng: 8.0414 } },
        { name: { en: "First", fa: "فیرست" }, coords: { lat: 46.6598, lng: 8.0547 } },
        { name: { en: "Bachalpsee", fa: "دریاچهٔ باخ‌آلپ" }, coords: { lat: 46.6693, lng: 8.0223 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-swiss-interlaken-chalet",
      photoId: "dest-swiss-alps-nature",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "The Jungfraujoch", fa: "یونگفرائویوخ" },
      body: {
        en: "The big one. From Grindelwald the Eiger Express gondola climbs to the Eigergletscher station in about 15 minutes, and from there the Jungfrau Railway, opened in 1912, runs inside the Eiger and the Mönch to Europe's highest station, at 3,454 metres. Ice tunnels, the Sphinx terrace over the Aletsch Glacier, a snow plateau to run about on. It operates all year. Walk slowly at this height and drink water, and if a child gets a headache we come down early. Home by way of Kleine Scheidegg and Lauterbrunnen. If the forecast is poor, we swap today with yesterday.",
        fa: "روز بزرگ سفر. از گریندل‌والد تله‌کابین آیگر اکسپرس حدود ۱۵ دقیقه‌ای به ایستگاه آیگرگلچر می‌رسد و از آنجا قطار یونگفرائو، که سال ۱۹۱۲ میلادی افتتاح شد، از دل آیگر و مونش بالا می‌رود تا بلندترین ایستگاه راه‌آهن اروپا در ارتفاع ۳۴۵۴ متر. تونل‌های یخی، تراس اسفینکس رو به یخچال آلچ و دشتی برفی برای دویدن. این خط همهٔ سال کار می‌کند. در این ارتفاع آرام راه بروید و آب بنوشید؛ اگر بچه‌ای سردرد گرفت، زودتر پایین می‌آییم. برگشت از کلاینه شایدگ و لاوتربرونن است. اگر پیش‌بینی هوا بد بود، امروز را با دیروز عوض می‌کنیم.",
      },
      stops: [
        { name: { en: "Eigergletscher", fa: "آیگرگلچر" }, coords: { lat: 46.5744, lng: 7.9748 } },
        { name: { en: "Jungfraujoch", fa: "یونگفرائویوخ" }, coords: { lat: 46.5472, lng: 7.9853 } },
        { name: { en: "Kleine Scheidegg", fa: "کلاینه شایدگ" }, coords: { lat: 46.5853, lng: 7.9612 } },
        { name: { en: "Lauterbrunnen", fa: "لاوتربرونن" }, coords: { lat: 46.5939, lng: 7.9078 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-swiss-interlaken-chalet",
      photoId: "dest-swiss-alps-landmark",
      optionalExtraIds: [],
    },
    {
      day: 4,
      title: { en: "Lauterbrunnen and car-free Mürren", fa: "لاوتربرونن و مورن بی‌خودرو" },
      body: {
        en: "The Staubbach Falls drop nearly 300 metres off the cliff beside Lauterbrunnen's main street. A cable car and a small train carry us up to Mürren, a village with no through traffic and the Eiger, Mönch and Jungfrau straight ahead, for lunch and an easy walk. In summer we also stop at Trümmelbach, where glacier water crashes through the inside of the rock; it shuts in winter and doesn't admit children under four. In winter Mürren is for first ski lessons and sledges. Back in Interlaken the late afternoon is free, and it's the time to fly if you've added paragliding.",
        fa: "آبشار اشتاوب‌باخ نزدیک ۳۰۰ متر از صخرهٔ کنار خیابان اصلی لاوتربرونن پایین می‌افتد. با تله‌کابین و قطاری کوچک بالا می‌رویم تا مورن، روستایی بدون رفت‌وآمد خودرو که آیگر و مونش و یونگفرائو روبه‌رویش‌اند؛ ناهار و پیاده‌روی آسان آنجاست. تابستان سری هم به تروملباخ می‌زنیم که آب یخچال‌ها از دل سنگ فرو می‌ریزد؛ زمستان بسته است و بچه‌های زیر چهار سال را راه نمی‌دهند. زمستان مورن جای اولین درس اسکی و سورتمه است. عصر در اینترلاکن آزادید و اگر پرواز پاراگلایدر را اضافه کرده‌اید، وقتش همین است.",
      },
      stops: [
        { name: { en: "Staubbach Falls", fa: "آبشار اشتاوب‌باخ" }, coords: { lat: 46.5898, lng: 7.9054 } },
        { name: { en: "Mürren", fa: "مورن" }, coords: { lat: 46.5588, lng: 7.8923 } },
        { name: { en: "Trümmelbach Falls", fa: "آبشار تروملباخ" }, coords: { lat: 46.57, lng: 7.9132 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-swiss-interlaken-chalet",
      photoId: "dest-swiss-alps-aerial",
      optionalExtraIds: ["ext-paragliding-interlaken"],
    },
    {
      day: 5,
      title: { en: "Under the Alps to Zermatt", fa: "از زیر آلپ تا زرمات" },
      body: {
        en: "In summer we start on the water, with a boat on Lake Thun from Interlaken West to Spiez, a little over an hour. Winter boats are fewer, so then the train does the whole trip. From Spiez the Lötschberg Base Tunnel runs nearly 35 km under the mountains to Visp, and a narrow red train climbs the last hour up the Matter valley. Cars stop at Täsch, so Zermatt is feet and small electric taxis. Your big bags have gone ahead by rail. Dinner at the lodge.",
        fa: "تابستان روز را روی آب شروع می‌کنیم: قایق دریاچهٔ تون از اینترلاکن وست تا اشپیتس، کمی بیشتر از یک ساعت. زمستان قایق‌ها کمتر است و همهٔ راه را با قطار می‌رویم. از اشپیتس تونل لوچبرگ نزدیک ۳۵ کیلومتر از زیر کوه‌ها می‌گذرد تا فیسپ و بعد قطار قرمز باریکی یک ساعت از درهٔ ماتر بالا می‌رود. خودروها در تش می‌مانند و در زرمات فقط پیاده یا با تاکسی‌های برقی کوچک می‌شود رفت. چمدان‌های بزرگ از پیش با قطار رفته‌اند. شام در اقامتگاه.",
      },
      stops: [
        { name: { en: "Interlaken West", fa: "اینترلاکن وست" }, coords: { lat: 46.6826, lng: 7.8512 } },
        { name: { en: "Spiez", fa: "اشپیتس" }, coords: { lat: 46.6863, lng: 7.68 } },
        { name: { en: "Visp", fa: "فیسپ" }, coords: { lat: 46.2935, lng: 7.8814 } },
        { name: { en: "Zermatt", fa: "زرمات" }, coords: { lat: 46.024, lng: 7.7476 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-swiss-zermatt-lodge",
      photoId: "dest-swiss-alps-street",
      optionalExtraIds: ["ext-transfer-train-first"],
    },
    {
      day: 6,
      title: { en: "The Gornergrat and the Matterhorn", fa: "گورنرگرات و ماترهورن" },
      body: {
        en: "The cog railway from Zermatt has climbed to the Gornergrat since 1898. It takes about 33 minutes to reach 3,089 metres, and it runs all year; sit on the right going up for the Matterhorn. At the top, the Gorner Glacier and Monte Rosa, which holds the highest summit in Switzerland. In summer we get off at Rotenboden on the way down and walk past the Riffelsee, with the Matterhorn in its water, to Riffelberg. In winter the same stretch is a sledge run.",
        fa: "قطار دنده‌ای زرمات از سال ۱۸۹۸ میلادی تا گورنرگرات بالا می‌رود. حدود ۳۳ دقیقه‌ای به ارتفاع ۳۰۸۹ متر می‌رسد و همهٔ سال کار می‌کند؛ برای دیدن ماترهورن سمت راست قطار بنشینید. بالای کوه یخچال گورنر است و مونته‌روزا که بلندترین قلهٔ سوئیس را دارد. تابستان در راه برگشت در روتن‌بودن پیاده می‌شویم و از کنار دریاچهٔ ریفل، که ماترهورن در آبش پیداست، تا ریفل‌برگ پایین می‌رویم. زمستان همین تکه راه مسیر سورتمه است.",
      },
      stops: [
        { name: { en: "Gornergrat", fa: "گورنرگرات" }, coords: { lat: 45.9838, lng: 7.7853 } },
        { name: { en: "Riffelsee", fa: "دریاچهٔ ریفل" }, coords: { lat: 45.9834, lng: 7.762 } },
        { name: { en: "Riffelberg", fa: "ریفل‌برگ" }, coords: { lat: 45.9929, lng: 7.7551 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-swiss-zermatt-lodge",
      photoId: "dest-swiss-alps-cover",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Sunnegga, Wolli and the story of the mountain", fa: "زونگا، وولی و داستان ماترهورن" },
      body: {
        en: "An underground funicular takes about five minutes to reach Sunnegga, at 2,288 metres. In summer the Leisee has a small beach, a raft and a playground. In winter the children's ski area there, named after Wolli, the black-nosed Valais sheep, is the place for a first run. Back in the village, the Matterhorn Museum tells the story of the first ascent in 1865 and shows the rope that broke on the way down. Our last dinner together is raclette.",
        fa: "قطار زیرزمینی حدود پنج دقیقه‌ای به زونگا می‌رسد، در ارتفاع ۲۲۸۸ متر. تابستان کنار دریاچهٔ لای‌زه ساحلی کوچک و کلک چوبی و زمین بازی هست. زمستان محوطهٔ اسکی بچه‌ها که نامش را از وولی، گوسفند پوزه‌سیاه این کوه‌ها، گرفته، جای خوبی برای اولین اسکی است. در روستا، موزهٔ ماترهورن داستان نخستین صعود را در سال ۱۸۶۵ میلادی تعریف می‌کند و طنابی را نشان می‌دهد که در راه برگشت پاره شد. شام آخر راکلت است: پنیر آب‌شده روی سیب‌زمینی.",
      },
      stops: [
        { name: { en: "Sunnegga", fa: "زونگا" }, coords: { lat: 46.0172, lng: 7.7698 } },
        { name: { en: "Leisee", fa: "دریاچهٔ لای‌زه" }, coords: { lat: 46.015, lng: 7.7727 } },
        { name: { en: "Matterhorn Museum", fa: "موزهٔ ماترهورن" }, coords: { lat: 46.0198, lng: 7.7465 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-swiss-zermatt-lodge",
      photoId: "dest-swiss-alps-food",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Home from Zermatt", fa: "برگشت از زرمات" },
      body: {
        en: "The red train down the valley, a change at Visp, and the fast line to Zurich Airport, about three and a half hours in all. If you'd rather fly home from Geneva, we'll change the ticket.",
        fa: "قطار قرمز تا پایین دره، یک تعویض در فیسپ و بعد خط سریع تا فرودگاه زوریخ؛ روی هم حدود سه ساعت و نیم. اگر ترجیح می‌دهید از ژنو پرواز کنید، بلیت را عوض می‌کنیم.",
      },
      stops: [
        { name: { en: "Zermatt", fa: "زرمات" }, coords: { lat: 46.024, lng: 7.7476 } },
        { name: { en: "Zurich Airport", fa: "فرودگاه زوریخ" }, coords: { lat: 47.4502, lng: 8.5618 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-swiss-alps-street",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Seven nights in family rooms: four in a chalet in Interlaken, three in a lodge in Zermatt", fa: "هفت شب در اتاق‌های خانوادگی: چهار شب در شاله‌ای چوبی در اینترلاکن و سه شب در اقامتگاهی چوبی در زرمات" },
    { en: "Every train, cable car, gondola and boat on the plan, including the Jungfraujoch and Gornergrat", fa: "همهٔ قطارها، تله‌کابین‌ها و قایق‌های برنامه، از جمله یونگفرائویوخ و گورنرگرات" },
    { en: "A guide with the group from Zurich Airport back to Zurich Airport", fa: "راهنمای همراه از فرودگاه زوریخ تا برگشت به همان‌جا" },
    { en: "Seven breakfasts, four lunches and three dinners", fa: "هفت صبحانه، چهار ناهار و سه شام" },
    { en: "Big bags sent ahead by rail from Interlaken to Zermatt", fa: "فرستادن چمدان‌های بزرگ با قطار از اینترلاکن به زرمات" },
    { en: "Entry to every site on the itinerary", fa: "ورودی همهٔ جاهایی که در برنامه آمده" },
  ],
  exclusions: [
    { en: "International flights to and from Zurich", fa: "بلیت پرواز بین‌المللی تا زوریخ و برگشت" },
    { en: "Schengen visa fees and travel insurance", fa: "هزینهٔ ویزای شنگن و بیمهٔ مسافرتی" },
    { en: "Ski hire and ski lessons in winter, and mountain carts or scooters at First", fa: "کرایهٔ وسایل و کلاس اسکی در زمستان، و ماشینک یا اسکوتر فیرست" },
    { en: "Meals not listed, drinks, tips and personal shopping", fa: "وعده‌هایی که در برنامه نیامده، نوشیدنی، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "Summer or winter: which suits children better?", fa: "برای بچه‌ها تابستان بهتر است یا زمستان؟" },
      a: {
        en: "More is open in summer: the lake boats run often, the walks are clear and the playgrounds are out. In winter the Jungfrau Railway, the Gornergrat and the village lifts all run, and there's snow and sledging, but Trümmelbach is shut, the Bachalpsee walk is under snow and the days are short. We don't run this trip in spring or late autumn, when many lifts close for maintenance.",
        fa: "تابستان چیزهای بیشتری باز است: قایق‌های دریاچه زیادند، راه‌های پیاده باز است و زمین‌های بازی به راه. زمستان قطار یونگفرائو، گورنرگرات و تله‌کابین‌های روستاها کار می‌کنند و برف و سورتمه هست، ولی تروملباخ بسته است، راه دریاچهٔ باخ‌آلپ زیر برف است و روزها کوتاه‌اند. بهار و اواخر پاییز این سفر را برگزار نمی‌کنیم، چون خیلی از تله‌کابین‌ها برای تعمیر تعطیل‌اند.",
      },
    },
    {
      q: { en: "Is the Jungfraujoch safe for a five-year-old?", fa: "یونگفرائویوخ برای بچهٔ پنج‌ساله خطر ندارد؟" },
      a: {
        en: "Most children are fine. At 3,454 metres some get a headache or feel sick, and it passes quickly once you come down. Keep them walking slowly, give them water, and ask your doctor first if your child has a heart or lung condition. Five is our minimum age for this trip.",
        fa: "بیشتر بچه‌ها مشکلی ندارند. در ارتفاع ۳۴۵۴ متر بعضی‌ها سردرد یا حالت تهوع می‌گیرند که با پایین آمدن زود خوب می‌شود. آرام راهشان ببرید و آب بدهید. اگر فرزندتان بیماری قلبی یا تنفسی دارد، اول با پزشکش حرف بزنید. حداقل سن این سفر پنج سال است.",
      },
    },
    {
      q: { en: "What visa do we need for Switzerland?", fa: "برای سوئیس چه ویزایی لازم است؟" },
      a: {
        en: "Switzerland is in the Schengen area, though not in the EU. If you need a visa, apply for a Schengen visa at a Swiss mission. Each child needs their own passport and visa.",
        fa: "سوئیس عضو شنگن است و ویزا را باید از نمایندگی سوئیس بگیرید. هر بچه گذرنامه و ویزای جدا می‌خواهد و معمولاً شناسنامهٔ ترجمه‌شده هم لازم می‌شود. با گذرنامهٔ ایرانی دست‌کم سه ماه زودتر شروع کنید؛ برای سفر تیرماه، از فروردین اقدام کنید. زوریخ از استانبول و دبی پرواز مستقیم دارد.",
      },
    },
    {
      q: { en: "Can you arrange halal meals?", fa: "غذای حلال پیدا می‌شود؟" },
      a: {
        en: "In Interlaken, easily: many visitors come from the Gulf, and there are several halal restaurants. Zermatt has fewer, so tell us early and we'll plan the group meals around you.",
        fa: "در اینترلاکن راحت: مسافران زیادی از کشورهای خلیج فارس می‌آیند و چند رستوران حلال دارد. در زرمات کمتر است، پس زودتر بگویید تا غذاهای گروهی را با شما هماهنگ کنیم. فوندو پنیر معمولاً شراب سفید دارد، ولی راکلت شام آخر ندارد.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required. Tap water and village fountains are safe to drink unless a sign says otherwise. At altitude the sun is much stronger and children burn quickly, even in winter. Swiss medical care is excellent and expensive, and a Schengen visa requires travel insurance with at least 30,000 euros of medical cover. The insurance we offer meets that.",
      fa: "واکسن خاصی لازم نیست. آب لوله‌کشی و آبخوری‌های سنگی روستاها سالم است، مگر تابلویی خلافش را بگوید. بالای کوه آفتاب خیلی تندتر است و پوست بچه‌ها حتی زمستان زود می‌سوزد. درمان در سوئیس عالی و گران است و برای ویزای شنگن، بیمهٔ مسافرتی با پوشش درمانی دست‌کم ۳۰ هزار یورو الزامی است. بیمه‌هایی که اینجا پیشنهاد می‌کنیم این شرط را دارند.",
    },
    packing: [
      { en: "Warm layers, gloves and a hat for the Jungfraujoch, even in July", fa: "لباس گرم، دستکش و کلاه برای یونگفرائویوخ، حتی در تیرماه" },
      { en: "Sunglasses and strong sunscreen for every child, because snow throws the light back", fa: "عینک آفتابی و کرم ضدآفتاب قوی برای هر بچه، چون برف نور را برمی‌گرداند" },
      { en: "Shoes with good grip, and a small pack and water bottle for each child", fa: "کفش با کف خوب و برای هر بچه یک کولهٔ کوچک و قمقمه" },
      { en: "A few Swiss francs in cash, though cards work almost everywhere", fa: "فرانک سوئیس نقد، چون کارت ایرانی کار نمی‌کند؛ یورو را هم بعضی جاها می‌گیرند، ولی با نرخ بد" },
    ],
    customs: [
      { en: "Trains leave on the minute and don't wait, so we reach the platform early.", fa: "قطار سر دقیقه حرکت می‌کند و منتظر نمی‌ماند؛ ما زودتر روی سکو می‌رویم." },
      { en: "Say Grüezi when you walk into a shop or pass someone on a path.", fa: "وارد مغازه که می‌شوید یا در راه کوهستان به کسی می‌رسید، یک «گروتسی» بگویید؛ سلام سوئیسی همین است." },
      { en: "Villages and hotels go quiet after ten at night, corridors included.", fa: "روستاها و هتل‌ها از ساعت ده شب ساکت می‌شوند؛ راهروها هم، حتی برای بچه‌ها." },
    ],
    connectivity: {
      en: "Switzerland is outside EU roaming, so check your plan or buy a Swiss SIM or eSIM at Zurich Airport. Signal is good in the villages and even at the Jungfraujoch. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "سوئیس جزو رومینگ اتحادیهٔ اروپا نیست؛ در فرودگاه زوریخ سیم‌کارت یا ای‌سیم سوئیسی بگیرید. آنتن روستاها خوب است و حتی بالای یونگفرائویوخ هم قطع نمی‌شود. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Switzerland Family Tour: Interlaken and Zermatt in 8 Days",
      fa: "تور خانوادگی سوئیس: اینترلاکن و زرمات در هشت روز",
    },
    description: {
      en: "A family trip by train and cable car: the Jungfraujoch, First, car-free Mürren and Zermatt, the Gornergrat and the Matterhorn, in summer or in snow.",
      fa: "سفری خانوادگی با قطار و تله‌کابین: یونگفرائویوخ، فیرست، مورن و زرمات بی‌خودرو، گورنرگرات و ماترهورن، در تابستان یا زمستان.",
    },
  },
}
