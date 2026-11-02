import type { TourBody } from "@/lib/schemas/catalog"

export const icelandRingRoadBody: TourBody = {
  highlights: [
    {
      text: { en: "Walking the rift between two tectonic plates at Thingvellir", fa: "پیاده‌روی در شکاف میان دو صفحهٔ زمین در تینگ‌ولیر" },
      photoId: "dest-iceland-landmark",
    },
    {
      text: { en: "Icebergs drifting out of Jökulsárlón, then stranded on Diamond Beach", fa: "کوه‌های یخ یوکولسارلون و تکه‌هایی که روی ساحل الماس جا مانده‌اند" },
      photoId: "dest-iceland-cover",
    },
    {
      text: { en: "Steam, lava towers and a hot bath on the hill above Lake Mývatn", fa: "بخار، برج‌های گدازه و آب گرم بالای دریاچهٔ میواتن" },
      photoId: "dest-iceland-nature",
    },
    {
      text: { en: "An afternoon with the whales of Skjálfandi Bay, out of Húsavík", fa: "عصری با نهنگ‌های خلیج اسکیالفاندی، از بندر هوساویک" },
      photoId: "dest-iceland-aerial",
    },
  ],
  designerNote: {
    en: "I've driven this circle often enough to know where plans on paper go wrong: too many waterfalls before lunch, not enough hours at the end. So this one has two long road days, and I'd rather tell you now than surprise you on the way. Every other day leaves time to stand still. My favourite hour is late at Seljalandsfoss, when the coaches have gone.",
    fa: "این دایره را آن‌قدر رانده‌ام که می‌دانم برنامه‌های روی کاغذ کجا خراب می‌شوند: آبشارهای زیاد پیش از ناهار و ساعت‌های کم آخر روز. برای همین این برنامه دو روز رانندگی طولانی دارد و ترجیح می‌دهم همین حالا بگویم تا وسط راه غافلگیر نشوید. بقیهٔ روزها وقت ایستادن و نگاه کردن هست. ساعت محبوب من دیروقت کنار سلیالاندسفوس است، وقتی اتوبوس‌ها رفته‌اند.",
  },
  itinerary: [
    {
      day: 1,
      title: { en: "Arrive in Reykjavík", fa: "رسیدن به ریکیاویک" },
      body: {
        en: "We meet you at Keflavík, about 45 minutes from the city across a lava field. Once you've checked in, a first walk down Laugavegur to the old harbour, in a light that hardly fades in early summer. Dinner together, with fish from that harbour.",
        fa: "در فرودگاه کفلاویک به استقبالتان می‌آییم و حدود ۴۵ دقیقه از میان گدازه‌ها تا شهر می‌رویم. بعد از گرفتن اتاق، اولین قدم‌زنی در خیابان لاوگاوگور تا بندر قدیمی، زیر نوری که اوایل تابستان تقریباً کم نمی‌شود. شام اول را با هم می‌خوریم، با ماهی همان بندر.",
      },
      stops: [
        { name: { en: "Keflavík Airport", fa: "فرودگاه کفلاویک" }, coords: { lat: 63.985, lng: -22.6056 } },
        { name: { en: "Old Harbour, Reykjavík", fa: "بندر قدیمی ریکیاویک" }, coords: { lat: 64.1505, lng: -21.9408 } },
      ],
      meals: ["dinner"],
      stayId: "sty-iceland-reykjavik",
      photoId: "dest-iceland-street",
      optionalExtraIds: ["ext-transfer-airport-private"],
    },
    {
      day: 2,
      title: { en: "The Golden Circle and the road south", fa: "دایرهٔ طلایی و راه جنوب" },
      body: {
        en: "Thingvellir first, where Iceland's parliament met from the year 930, and where two plates of the earth's crust pull apart and leave a rift you can walk through. Then Strokkur, which throws water 20 metres into the air every few minutes, and the double drop of Gullfoss. We reach Seljalandsfoss late in the day and walk behind the falling water. About four and a half hours on the road, spread across the day.",
        fa: "اول تینگ‌ولیر، جایی که مجلس ایسلند از سال ۹۳۰ میلادی تشکیل می‌شد و دو صفحهٔ زمین از هم دور می‌شوند و شکافی می‌سازند که می‌شود از میانش پیاده گذشت. بعد آب‌فشان استروکور که هر چند دقیقه آب را ۲۰ متر بالا پرتاب می‌کند و آبشار دوطبقهٔ گولفوس. آخر روز به سلیالاندسفوس می‌رسیم و از پشت آبشار رد می‌شویم. حدود چهار ساعت و نیم در راهیم که در طول روز پخش می‌شود.",
      },
      stops: [
        { name: { en: "Thingvellir", fa: "تینگ‌ولیر" }, coords: { lat: 64.2559, lng: -21.1295 } },
        { name: { en: "Strokkur, Geysir", fa: "استروکور، گیسیر" }, coords: { lat: 64.3104, lng: -20.3024 } },
        { name: { en: "Gullfoss", fa: "گولفوس" }, coords: { lat: 64.3271, lng: -20.1199 } },
        { name: { en: "Seljalandsfoss", fa: "سلیالاندسفوس" }, coords: { lat: 63.6156, lng: -19.9886 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-iceland-south-coast-lodge",
      photoId: "dest-iceland-landmark",
      optionalExtraIds: [],
    },
    {
      day: 3,
      title: { en: "A waterfall, a glacier tongue and the black beach", fa: "آبشار، زبانهٔ یخچال و ساحل سیاه" },
      body: {
        en: "Skógafoss in the morning, 60 metres of it, with a stairway up the side for anyone who wants it. Then the tongue of Sólheimajökull, where we walk to the edge of the ice, and where you can go on to it with crampons and an ice axe if you've added the glacier hike. Late in the day the basalt columns of Reynisfjara, and the puffins of Dyrhólaey from May to August. Waves on this beach run far up the sand without warning, so stay well back and never turn away from the water.",
        fa: "صبح اسکوگافوس، با ۶۰ متر ارتفاع و پلکانی کنارش برای هر که حوصله دارد. بعد زبانهٔ یخچال سولهایمایوکول؛ با هم تا لبهٔ یخ پیاده می‌رویم و اگر پیمایش یخچال را اضافه کرده‌اید، با کرامپون و تبر یخ روی آن راه می‌روید. آخر روز ستون‌های بازالتی رینیسفیارا و از اردیبهشت تا مرداد پرنده‌های پافین در دماغهٔ دیرهولائی. موج این ساحل بی‌خبر تا دوردست شن‌ها بالا می‌آید، پس فاصله بگیرید و هرگز پشت به آب نایستید.",
      },
      stops: [
        { name: { en: "Skógafoss", fa: "اسکوگافوس" }, coords: { lat: 63.5321, lng: -19.5114 } },
        { name: { en: "Sólheimajökull", fa: "سولهایمایوکول" }, coords: { lat: 63.5316, lng: -19.3688 } },
        { name: { en: "Dyrhólaey", fa: "دیرهولائی" }, coords: { lat: 63.402, lng: -19.131 } },
        { name: { en: "Reynisfjara", fa: "رینیسفیارا" }, coords: { lat: 63.4042, lng: -19.0446 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-iceland-south-coast-lodge",
      photoId: "dest-iceland-nature",
      optionalExtraIds: ["ext-glacier-hike-iceland"],
    },
    {
      day: 4,
      title: { en: "Skaftafell and the iceberg lagoon", fa: "اسکافتافل و دریاچهٔ کوه‌های یخ" },
      body: {
        en: "East across the moss-covered lava of Eldhraun to Skaftafell, for the walk up to Svartifoss, a waterfall framed by basalt columns, about an hour and a half there and back. In the afternoon, Jökulsárlón: blue icebergs that break off the glacier, drift slowly to the sea, and end up stranded on the black sand of Diamond Beach across the road. Tonight is a small family guesthouse in Höfn, because this far east the road needs a break, and dinner is the langoustine the town is known for.",
        fa: "از گدازه‌های خزه‌پوش الدراون می‌گذریم و به اسکافتافل می‌رسیم؛ یک ساعت و نیم رفت و برگشت پیاده تا سوارتیفوس، آبشاری که از میان ستون‌های بازالتی پایین می‌آید. عصر یوکولسارلون: کوه‌های یخ آبی که از یخچال جدا می‌شوند، آرام تا دریا می‌روند و آن‌سوی جاده روی شن سیاه ساحل الماس به گل می‌نشینند. امشب در مهمان‌خانه‌ای خانوادگی در هوفن می‌مانیم، چون در این نقطه از راه، توقف لازم است. شام هم لانگوستین معروف این شهر است، نوعی میگوی درشت.",
      },
      stops: [
        { name: { en: "Svartifoss, Skaftafell", fa: "سوارتیفوس، اسکافتافل" }, coords: { lat: 64.0275, lng: -16.9753 } },
        { name: { en: "Jökulsárlón", fa: "یوکولسارلون" }, coords: { lat: 64.0784, lng: -16.2306 } },
        { name: { en: "Diamond Beach", fa: "ساحل الماس" }, coords: { lat: 64.044, lng: -16.1775 } },
        { name: { en: "Höfn", fa: "هوفن" }, coords: { lat: 64.2539, lng: -15.2082 } },
      ],
      meals: ["breakfast", "dinner"],
      // None of the three Iceland stays is this far east, and Vík to Lake Mývatn in one day would overstretch the road.
      stayId: null,
      photoId: "dest-iceland-cover",
      optionalExtraIds: [],
    },
    {
      day: 5,
      title: { en: "The Eastfjords and up to Mývatn", fa: "آبدره‌های شرق و بالا رفتن تا میواتن" },
      body: {
        en: "The first of the two long days: about 360 km and five hours at the wheel if the gravel pass at Öxi is open, an hour more by the coast road if it isn't, so we leave at eight. Morning coffee in Djúpivogur, a fishing village at the end of its fjord. Lunch in Egilsstaðir, then the empty ash desert around Möðrudalur, with Herðubreið on the horizon, and down to Lake Mývatn for dinner.",
        fa: "اولین روز از دو روز طولانی: اگر گردنهٔ خاکی اوکسی باز باشد حدود ۳۶۰ کیلومتر و پنج ساعت رانندگی است و اگر نه، از جادهٔ ساحلی یک ساعت بیشتر؛ برای همین هشت صبح راه می‌افتیم. قهوهٔ صبح در دیوپیووگور، روستای ماهیگیری ته آبدره. ناهار در اگیلستادیر و بعد بیابان خالی خاکستر در اطراف مودرودالور، با کوه هردوبرید در افق، و پایین آمدن تا دریاچهٔ میواتن برای شام.",
      },
      stops: [
        { name: { en: "Djúpivogur", fa: "دیوپیووگور" }, coords: { lat: 64.6566, lng: -14.2838 } },
        { name: { en: "Egilsstaðir", fa: "اگیلستادیر" }, coords: { lat: 65.2669, lng: -14.3948 } },
        { name: { en: "Möðrudalur", fa: "مودرودالور" }, coords: { lat: 65.3731, lng: -15.8836 } },
        { name: { en: "Reykjahlíð, Lake Mývatn", fa: "ریکیاهلید، دریاچهٔ میواتن" }, coords: { lat: 65.6456, lng: -16.9178 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-iceland-myvatn-guesthouse",
      photoId: "dest-iceland-aerial",
      optionalExtraIds: [],
    },
    {
      day: 6,
      title: { en: "Around Lake Mývatn", fa: "دور دریاچهٔ میواتن" },
      body: {
        en: "A day with very little driving. The lava towers of Dimmuborgir, the black ring of the Hverfjall crater, a kilometre across, then steam and boiling mud at Hverir. Lunch is by the lake: rye bread baked in the hot ground, with smoked trout. At Krafla we look into the Víti crater lake, and the day ends in warm blue water at the baths on the hill.",
        fa: "امروز تقریباً رانندگی نداریم. برج‌های گدازه‌ای دیموبورگیر، حلقهٔ سیاه دهانهٔ هورفیال با یک کیلومتر پهنا و بعد بخار و گل جوشان در هوریر. ناهار کنار دریاچه است: نان چاودار که در خاک داغ پخته شده، با قزل‌آلای دودی. در کرافلا به دریاچهٔ دهانهٔ ویتی سر می‌زنیم و روز را در آب گرم و آبی چشمه‌های بالای تپه تمام می‌کنیم.",
      },
      stops: [
        { name: { en: "Dimmuborgir", fa: "دیموبورگیر" }, coords: { lat: 65.5909, lng: -16.91 } },
        { name: { en: "Hverfjall", fa: "هورفیال" }, coords: { lat: 65.6053, lng: -16.8719 } },
        { name: { en: "Hverir", fa: "هوریر" }, coords: { lat: 65.6409, lng: -16.8083 } },
        { name: { en: "Víti, Krafla", fa: "ویتی، کرافلا" }, coords: { lat: 65.7183, lng: -16.7475 } },
      ],
      meals: ["breakfast", "lunch"],
      stayId: "sty-iceland-myvatn-guesthouse",
      photoId: "dest-iceland-nature",
      optionalExtraIds: [],
    },
    {
      day: 7,
      title: { en: "Dettifoss and the whales of Húsavík", fa: "دتیفوس و نهنگ‌های هوساویک" },
      body: {
        en: "A paved road takes us to Dettifoss, 45 metres high and one of the most powerful falls in Europe, which you feel underfoot before you see it. Then the horseshoe canyon of Ásbyrgi and on to Húsavík, where an afternoon boat goes out on Skjálfandi Bay for about three hours. Humpback and minke whales feed here through the summer, though no one can promise them. Back to Mývatn for dinner.",
        fa: "جاده‌ای آسفالت ما را به دتیفوس می‌رساند، با ۴۵ متر ارتفاع و از پرقدرت‌ترین آبشارهای اروپا؛ پیش از آنکه ببینیدش، لرزشش را زیر پا حس می‌کنید. بعد درهٔ نعل‌اسبی آسبیرگی و رسیدن به هوساویک؛ عصر قایقی حدود سه ساعت به خلیج اسکیالفاندی می‌رود. نهنگ گوژپشت و مینک در تابستان اینجا غذا می‌خورند، ولی کسی نمی‌تواند قولشان را بدهد. برای شام به میواتن برمی‌گردیم.",
      },
      stops: [
        { name: { en: "Dettifoss", fa: "دتیفوس" }, coords: { lat: 65.8147, lng: -16.3846 } },
        { name: { en: "Ásbyrgi", fa: "آسبیرگی" }, coords: { lat: 66.0167, lng: -16.5 } },
        { name: { en: "Húsavík", fa: "هوساویک" }, coords: { lat: 66.0449, lng: -17.3389 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-iceland-myvatn-guesthouse",
      photoId: "dest-iceland-landmark",
      optionalExtraIds: [],
    },
    {
      day: 8,
      title: { en: "Goðafoss, Akureyri and the long road south", fa: "گوذافوس، آکوریری و راه دراز جنوب" },
      body: {
        en: "The second long day: about 480 km and six hours at the wheel, with good breaks. Goðafoss first, the waterfall of the gods, where by tradition Iceland's lawspeaker threw in his pagan idols around the year 1000. Lunch in Akureyri, then the turf-roofed farm at Glaumbær if time allows, the farmland of the west and the tunnel under Hvalfjörður into Reykjavík. A last dinner in the city.",
        fa: "دومین روز طولانی: حدود ۴۸۰ کیلومتر و شش ساعت رانندگی، با توقف‌های خوب. اول گوذافوس، آبشار خدایان، که به روایت قدیمی، حدود سال ۱۰۰۰ میلادی قانون‌گوی ایسلند بت‌هایش را در آن انداخت. ناهار در آکوریری، اگر وقت شد مزرعهٔ سقف‌چمنی گلاوم‌بایر، بعد کشتزارهای غرب و تونل زیر هوالفیوردور تا ریکیاویک. شام آخر در شهر.",
      },
      stops: [
        { name: { en: "Goðafoss", fa: "گوذافوس" }, coords: { lat: 65.6828, lng: -17.5502 } },
        { name: { en: "Akureyri", fa: "آکوریری" }, coords: { lat: 65.6885, lng: -18.1262 } },
        { name: { en: "Glaumbær", fa: "گلاوم‌بایر" }, coords: { lat: 65.6098, lng: -19.5067 } },
        { name: { en: "Reykjavík", fa: "ریکیاویک" }, coords: { lat: 64.1466, lng: -21.9426 } },
      ],
      meals: ["breakfast", "dinner"],
      stayId: "sty-iceland-reykjavik",
      photoId: "dest-iceland-aerial",
      optionalExtraIds: [],
    },
    {
      day: 9,
      title: { en: "Reykjavík and the road to Keflavík", fa: "ریکیاویک و راه کفلاویک" },
      body: {
        en: "Time for the view from the Hallgrímskirkja tower and a coffee by the harbour, then about 45 minutes to Keflavík. Many flights to Europe leave early in the morning and others late in the afternoon. If yours is an early one, we go straight to the airport.",
        fa: "فرصتی برای دیدن شهر از برج کلیسای هالگریم و یک قهوه کنار بندر، و بعد حدود ۴۵ دقیقه تا کفلاویک. خیلی از پروازهای اروپا صبح زود می‌روند و بقیه آخر بعدازظهر. اگر پروازتان صبح است، یک‌راست به فرودگاه می‌رویم.",
      },
      stops: [
        { name: { en: "Hallgrímskirkja", fa: "کلیسای هالگریم" }, coords: { lat: 64.1417, lng: -21.9267 } },
        { name: { en: "Keflavík Airport", fa: "فرودگاه کفلاویک" }, coords: { lat: 63.985, lng: -22.6056 } },
      ],
      meals: ["breakfast"],
      stayId: null,
      photoId: "dest-iceland-food",
      optionalExtraIds: [],
    },
  ],
  inclusions: [
    { en: "Eight nights: two in Reykjavík, two at a south-coast lodge, one in a family guesthouse in Höfn and three at Lake Mývatn", fa: "هشت شب: دو شب در ریکیاویک، دو شب در اقامتگاهی در ساحل جنوبی، یک شب در مهمان‌خانه‌ای خانوادگی در هوفن و سه شب کنار دریاچهٔ میواتن" },
    { en: "A driver-guide and minibus for the whole circle", fa: "راهنمای راننده و مینی‌بوس در تمام مسیر" },
    { en: "Eight breakfasts, one lunch and seven dinners", fa: "هشت صبحانه، یک ناهار و هفت شام" },
    { en: "The whale-watching boat from Húsavík and the baths at Mývatn", fa: "قایق تماشای نهنگ در هوساویک و آب گرم میواتن" },
    { en: "Park and parking fees, and the drive from and to Keflavík Airport", fa: "ورودی پارک‌ها، هزینهٔ پارکینگ و رفت و برگشت فرودگاه کفلاویک" },
  ],
  exclusions: [
    { en: "International flights to and from Keflavík", fa: "بلیت پرواز بین‌المللی تا کفلاویک و برگشت" },
    { en: "Schengen visa fees and travel insurance", fa: "هزینهٔ ویزای شنگن و بیمهٔ مسافرتی" },
    { en: "The glacier hike and boat trips on Jökulsárlón", fa: "پیمایش یخچال و قایق‌سواری در یوکولسارلون" },
    { en: "Lunches other than the one at Mývatn: allow about 25 dollars a day", fa: "ناهارها، جز ناهار میواتن: روزی حدود ۲۵ دلار کنار بگذارید" },
    { en: "Drinks, tips and personal shopping", fa: "نوشیدنی، انعام و خریدهای شخصی" },
  ],
  questions: [
    {
      q: { en: "Will we see the northern lights?", fa: "شفق قطبی را می‌بینیم؟" },
      a: {
        en: "From May to August, no: the sky doesn't get dark enough. In September there's a real chance on a clear night, especially at Mývatn, and we'll wake you if it happens.",
        fa: "از اردیبهشت تا مرداد نه، چون آسمان به اندازهٔ کافی تاریک نمی‌شود. شهریور شانسش هست، به‌خصوص در میواتن اگر شب صاف باشد؛ اگر پیدا شد، بیدارتان می‌کنیم.",
      },
    },
    {
      q: { en: "How much of the trip is spent in the van?", fa: "چقدر از سفر در ماشین می‌گذرد؟" },
      a: {
        en: "Route 1 itself is about 1,320 km, and with the detours we cover about 1,800. Two days are long: about five hours at the wheel on day 5 and six on day 8. The others are shorter, with a stop every hour or so.",
        fa: "خود جادهٔ شمارهٔ یک حدود ۱۳۲۰ کیلومتر است و با راه‌های فرعی به حدود ۱۸۰۰ کیلومتر می‌رسد. دو روز طولانی است: روز پنجم حدود پنج ساعت و روز هشتم حدود شش ساعت رانندگی. بقیهٔ روزها کوتاه‌تر است و هر یک ساعتی توقف داریم.",
      },
    },
    {
      q: { en: "How does the visa work for Iceland?", fa: "ویزای ایسلند را چطور بگیریم؟" },
      a: {
        en: "Iceland is in the Schengen area, though not in the EU. It has few consulates of its own, so in many countries another Schengen state handles its visas. Tell us where you live and we'll point you to the right office, at least four months ahead.",
        fa: "ایسلند عضو شنگن است، ولی در ایران نمایندگی ندارد و درخواست از راه کشوری انجام می‌شود که کار ویزای ایسلند را برعهده دارد. وقتی رزرو کردید، می‌گوییم کجا مراجعه کنید. با گذرنامهٔ ایرانی دست‌کم چهار ماه زودتر شروع کنید. پرواز معمولاً با توقف در استانبول و یک شهر اروپایی است.",
      },
    },
    {
      q: { en: "Can you arrange halal meals?", fa: "غذای حلال پیدا می‌شود؟" },
      a: {
        en: "Halal meat is easy to find only in Reykjavík. Fish is everywhere, and if you tell us early we'll plan the group dinners around you.",
        fa: "بیرون از ریکیاویک گوشت حلال پیدا نمی‌شود، ولی ماهی همه‌جا هست و اگر زودتر بگویید شام‌های گروهی را با شما هماهنگ می‌کنیم. اگر گوشت خوک نمی‌خورید، دربارهٔ سوپ‌ها و سس‌ها هم بپرسید.",
      },
    },
  ],
  know: {
    health: {
      en: "No vaccinations are required. Tap water is excellent, and the hot tap smells of sulphur but is safe. The Reykjanes peninsula near the airport has erupted repeatedly since 2021, and if plans need to change we follow the civil protection advice. Weather moves fast, so the order of a day can change. A Schengen visa requires travel insurance with at least 30,000 euros of medical cover. The insurance we offer meets that.",
      fa: "واکسن خاصی لازم نیست. آب لوله‌کشی عالی است؛ شیر آب گرم بوی گوگرد می‌دهد، ولی ضرری ندارد. شبه‌جزیرهٔ ریکیانس نزدیک فرودگاه از سال ۲۰۲۱ میلادی چند بار فوران کرده و اگر لازم شد، طبق دستور ستاد مدیریت بحران ایسلند برنامه را عوض می‌کنیم. هوا زود عوض می‌شود و ترتیب یک روز هم ممکن است تغییر کند. برای ویزای شنگن، بیمهٔ مسافرتی با پوشش درمانی دست‌کم ۳۰ هزار یورو الزامی است. بیمه‌هایی که اینجا پیشنهاد می‌کنیم این شرط را دارند.",
    },
    packing: [
      { en: "A waterproof jacket and trousers, even in July", fa: "کاپشن و شلوار ضدآب، حتی در تیرماه" },
      { en: "Warm layers and a hat: summer days are often around 12 degrees", fa: "لباس لایه‌لایه و کلاه، چون روزهای تابستان اغلب حدود ۱۲ درجه است" },
      { en: "A swimsuit and a quick-dry towel", fa: "مایو و حولهٔ زودخشک" },
      { en: "A head net for the midges at Mývatn in summer, and an eye mask for the bright nights", fa: "توری صورت برای پشه‌های میواتن و چشم‌بند برای شب‌های روشن" },
      { en: "A bank card: almost nowhere in Iceland needs cash", fa: "کارت بین‌المللی پیش‌پرداخت: ایسلند تقریباً نقدی کار نمی‌کند و کارت ایرانی هم اینجا بی‌فایده است" },
    ],
    customs: [
      { en: "Before any pool or hot bath, everyone showers without a swimsuit. Changing rooms are separate for men and women, and the rule is taken seriously.", fa: "پیش از ورود به هر استخر یا آب گرم، باید بدون مایو دوش بگیرید. رختکن زن و مرد جداست و این قانون را جدی می‌گیرند." },
      { en: "Stay on marked paths. Trampled moss can take decades to recover.", fa: "از راه‌های علامت‌خورده بیرون نروید. خزهٔ لگدشده تا چند دهه خوب نمی‌شود." },
      { en: "Tipping isn't expected. Service is in the price.", fa: "انعام رسم نیست و در قیمت حساب شده." },
    ],
    connectivity: {
      en: "Signal is good along Route 1 and weak in a few fjords and passes. European SIMs usually roam here, or you can buy an Icelandic SIM at Keflavík arrivals. All stays have Wi-Fi. Your guide and our Istanbul desk can be reached at any hour.",
      fa: "آنتن در جادهٔ شمارهٔ یک خوب است و در چند آبدره و گردنه ضعیف می‌شود. در سالن ورودی کفلاویک می‌توانید سیم‌کارت ایسلندی بگیرید و خط اروپایی هم معمولاً اینجا کار می‌کند. همهٔ اقامتگاه‌ها اینترنت دارند. راهنما و دفتر استانبول هر ساعتی در دسترس‌اند.",
    },
  },
  seo: {
    title: {
      en: "Iceland Ring Road Tour: 9 Days in Summer",
      fa: "تور جادهٔ حلقوی ایسلند در نُه روز",
    },
    description: {
      en: "A small-group circle of Iceland on Route 1: Thingvellir, the south coast, Jökulsárlón, the Eastfjords, Lake Mývatn and whales at Húsavík, from May to September.",
      fa: "سفری با گروه کوچک دور تا دور ایسلند: تینگ‌ولیر، ساحل جنوبی، یوکولسارلون، آبدره‌های شرق، دریاچهٔ میواتن و نهنگ‌های هوساویک، از اردیبهشت تا شهریور.",
    },
  },
}
