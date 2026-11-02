import type { DestinationBody } from "@/lib/schemas/catalog"

export const oceaniaBodies: Record<string, DestinationBody> = {
  "dst-queenstown": {
    description: {
      en: "Queenstown sits on the long, crooked Lake Wakatipu, with the Remarkables standing straight up on the far shore. It's best known for bungy jumps and jet boats, but its real worth is what's around it: gold-rush Arrowtown, the road to Glenorchy, and the fiords of the south-west. Come from December to March for walking, and in April for the poplars at Arrowtown. July and August bring skiing and short, cold days, and the road to Milford may need chains.",
      fa: "کوئینزتاون کنار دریاچهٔ دراز و پیچ‌دار واکاتیپو نشسته و رشته‌کوه ریمارکبلز آن‌سوی آب یکراست بالا رفته است. بیشتر به پرش بانجی و قایق‌های تندرو معروف است، ولی ارزش اصلی‌اش اطراف آن است: اروتاون، یادگار تب طلا، جادهٔ گلنورکی و آبدره‌های جنوب غربی. فصل‌ها برعکس ایران است: برای کوه‌پیمایی آذر تا اسفند بیایید و برای برگ‌های زرد اروتاون، اواخر فروردین. تیر و مرداد فصل اسکی است و روزها کوتاه و سرد، و جادهٔ میلفورد گاهی زنجیر چرخ می‌خواهد. گوشت حلال اینجا کم است؛ بهتر است از پیش به ما بگویید.",
    },
    highlights: [
      { en: "A long day to Milford Sound and out on the water under Mitre Peak", fa: "یک روز طولانی تا میلفورد ساوند و قایق‌سواری پای کوه میتر" },
      { en: "The lake road to Glenorchy in the early morning", fa: "جادهٔ کنار دریاچه تا گلنورکی در صبح زود" },
      { en: "Autumn poplars and old miners' huts at Arrowtown", fa: "سپیدارهای پاییزی و کلبه‌های معدنچی‌ها در اروتاون" },
      { en: "The view from Bob's Peak at dusk", fa: "منظرهٔ شهر از قلهٔ بابز هنگام غروب" },
    ],
    visaNote: {
      en: "Many nationalities need only an online travel authority and a visitor levy; others apply for a visitor visa in advance. Declare all food and outdoor gear at the border, since New Zealand's rules are strict. Check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزای توریستی نیوزیلند بگیرید. درخواست آنلاین است، ولی بررسی پرونده ممکن است چند ماه طول بکشد، پس زود شروع کنید. عبور از استرالیا معمولاً ویزای ترانزیت می‌خواهد، پس مسیر را با ما بچینید؛ راه معمول از دبی یا استانبول است. هر خوراکی، از پسته تا زعفران و سبزی خشک، را در فرم ورود اعلام کنید، چون جریمه‌اش سنگین است.",
    },
    moneyNote: {
      en: "Cards and contactless payments work almost everywhere, even for a coffee, and you rarely need cash. Tipping isn't expected, though you can round up for good service. Fuel and activities add up quickly, so budget more than you'd expect for a small town.",
      fa: "در نیوزیلند تقریباً همه‌چیز با کارت است و پول نقد کمتر به کار می‌آید. اگر کارت خارجی ندارید، دلار یا یورو نقد بیاورید و در صرافی به دلار نیوزیلند تبدیل کنید؛ بیش از ۱۰ هزار دلار نیوزیلند نقد را باید در ورود اعلام کرد. انعام رسم نیست. سوخت و تفریح‌ها زود خرج را بالا می‌برند، پس برای یک شهر کوچک بیش از آنچه فکر می‌کنید کنار بگذارید.",
    },
    climate: {
      high: [22, 22, 19, 15, 12, 9, 8, 10, 13, 15, 18, 20],
      low: [10, 10, 7, 5, 2, 0, -1, 0, 2, 4, 6, 9],
      rainMm: [72, 51, 49, 58, 75, 62, 56, 53, 62, 62, 61, 60],
    },
    stops: [
      {
        id: "milford-sound",
        name: { en: "Milford Sound", fa: "میلفورد ساوند" },
        coords: { lat: -44.6414, lng: 167.8974 },
        blurb: {
          en: "A fiord, despite its name, about four and a half hours from Queenstown by road through the Homer Tunnel. Mitre Peak rises 1,692 metres from the water, and rain only adds waterfalls. Take a small boat out to the Tasman Sea and back, and look out for seals on the rocks.",
          fa: "با اینکه به آن «ساوند» می‌گویند، آبدره است؛ حدود چهار ساعت و نیم جاده از کوئینزتاون و از راه تونل هومر. کوه میتر ۱۶۹۲ متر از دل آب بالا رفته و باران فقط به تعداد آبشارها اضافه می‌کند. با قایقی کوچک تا دریای تاسمان بروید و برگردید و به فک‌های روی صخره‌ها نگاه کنید.",
        },
      },
      {
        id: "arrowtown",
        name: { en: "Arrowtown", fa: "اروتاون" },
        coords: { lat: -44.9423, lng: 168.8342 },
        blurb: {
          en: "A gold-rush town from the 1860s, 20 minutes from Queenstown, with a main street of old wooden shops and the restored huts of the Chinese miners by the river. April is the month, when the poplars and willows turn.",
          fa: "شهری از روزگار تب طلا در دههٔ ۱۸۶۰، بیست دقیقه از کوئینزتاون، با خیابانی از مغازه‌های چوبی قدیمی و کلبه‌های بازسازی‌شدهٔ معدنچیان چینی کنار رود. بهترین زمانش فروردین و اردیبهشت است که سپیدارها و بیدها رنگ عوض می‌کنند.",
        },
      },
      {
        id: "glenorchy",
        name: { en: "Glenorchy", fa: "گلنورکی" },
        coords: { lat: -44.85, lng: 168.386 },
        blurb: {
          en: "A small town at the head of Lake Wakatipu, 45 minutes along one of the country's finest lake roads. Beyond it lie beech forest, braided rivers and the start of the Routeburn Track. Bring lunch, and walk the short lagoon boardwalk at the edge of town.",
          fa: "شهرکی در سر دریاچهٔ واکاتیپو، ۴۵ دقیقه در یکی از زیباترین جاده‌های کنار آب کشور. آن‌سوترش جنگل راش، رودهای شاخه‌شاخه و آغاز مسیر روت‌برن است. ناهار همراه بیاورید و مسیر چوبی کوتاه کنار تالاب را پیاده بروید.",
        },
      },
      {
        id: "bobs-peak",
        name: { en: "Bob's Peak", fa: "قلهٔ بابز" },
        coords: { lat: -45.027, lng: 168.649 },
        blurb: {
          en: "A gondola lifts you from the edge of town to a lookout about 450 metres above the lake. Go for the view down the lake to the Remarkables at the end of the day. Fit walkers can carry on up the long track to Ben Lomond, at 1,748 metres, if they start early.",
          fa: "تله‌کابین از کنار شهر شما را به دیدگاهی می‌رساند که حدود ۴۵۰ متر بالاتر از دریاچه است. آخر روز برای منظرهٔ دریاچه و ریمارکبلز بروید. آن‌ها که نفس کوه‌پیمایی دارند، اگر صبح زود شروع کنند، می‌توانند تا قلهٔ بن‌لوموند با ۱۷۴۸ متر ارتفاع ادامه دهند.",
        },
      },
      {
        id: "kawarau-bridge",
        name: { en: "Kawarau Gorge Bridge", fa: "پل کاوارائو" },
        coords: { lat: -45.009, lng: 168.899 },
        blurb: {
          en: "A suspension bridge of 1880, 43 metres above the green Kawarau River, and since 1988 the site of the world's first commercial bungy jump. You can simply watch from the viewing deck. The vineyards of the Gibbston Valley are a few minutes up the road.",
          fa: "پلی معلق از سال ۱۸۸۰، ۴۳ متر بالاتر از آب سبز رود کاوارائو، که از ۱۹۸۸ نخستین سکوی بانجی تجاری دنیا شد. لازم نیست بپرید، از سکوی تماشا هم دیدنی است. تاکستان‌های درهٔ گیبستون چند دقیقه آن‌طرف‌تر است.",
        },
      },
    ],
  },
  "dst-sydney": {
    description: {
      en: "Sydney is built around its harbour, and its simplest pleasures are free or close to it: a ferry across to Manly, a swim in an ocean pool, a cliff walk from Bondi. This has been Gadigal land for many thousands of years, and the British landed at The Rocks in 1788. Autumn and spring are the most comfortable seasons. December to February is hot and good for swimming, and winter is mild but rainy.",
      fa: "سیدنی دور بندرش ساخته شده و لذت‌های ساده‌اش تقریباً رایگان است: قایق به منلی، شنا در استخرهای کنار اقیانوس، پیاده‌روی بر صخره‌های بوندی. این سرزمین هزاران سال خانهٔ بومیان گدیگال بوده و انگلیسی‌ها سال ۱۷۸۸ در راکس پیاده شدند. فصل‌ها برعکس ایران است: اسفند تا اردیبهشت و شهریور تا آبان هوا از همیشه دلپذیرتر است، آذر تا بهمن گرم و خوب برای شنا، و خرداد تا مرداد معتدل و بارانی. جامعهٔ ایرانی سیدنی بزرگ است و گوشت حلال و نان و کباب ایرانی کم نیست.",
    },
    highlights: [
      { en: "Circular Quay to Manly on the morning ferry", fa: "قایق صبحگاهی از سیرکولار کی تا منلی" },
      { en: "The cliff walk from Bondi to Coogee", fa: "پیاده‌روی بر صخره‌ها از بوندی تا کوجی" },
      { en: "A tour inside the Opera House, under the shells", fa: "بازدید از داخل خانهٔ اپرا، زیر پوسته‌های سقفش" },
      { en: "The Three Sisters from Echo Point, an easy day from the city", fa: "سه خواهر از دیدگاه اکو پوینت، یک روز با قطار از شهر" },
    ],
    visaNote: {
      en: "Many nationalities can apply online for an electronic travel authority or an eVisitor visa; others need a visitor visa in advance. Australia is also strict about food at the border, so declare anything you bring. Check with us before you book.",
      fa: "با گذرنامهٔ ایرانی باید پیش از سفر ویزای توریستی استرالیا بگیرید. درخواست آنلاین است، با مدارک مالی، و ممکن است چند ماه طول بکشد. مسیر معمول از دبی یا استانبول است. پسته و زعفران و خشکبار را در فرم ورود حتماً اعلام کنید، چون جریمهٔ پنهان کردنش سنگین است.",
    },
    moneyNote: {
      en: "Cards and tap-to-pay work almost everywhere, including trains and ferries, and some places are card-only. Tipping is optional: rounding up, or about 10 per cent at a good restaurant, is plenty. Some cafes add a surcharge on Sundays and public holidays.",
      fa: "در سیدنی تقریباً همه‌جا کارت می‌گیرند و قطار و قایق هم با کارت بانکی بی‌تماس کار می‌کند. اگر کارت خارجی ندارید، دلار یا یورو نقد بیاورید و در صرافی به دلار استرالیا تبدیل کنید. بیش از ۱۰ هزار دلار استرالیا نقد را باید در ورود اعلام کرد. انعام اختیاری است و ۱۰ درصد در رستوران خوب کافی است. بعضی کافه‌ها یکشنبه‌ها و روزهای تعطیل کمی بیشتر می‌گیرند.",
    },
    climate: {
      high: [27, 27, 26, 24, 21, 18, 18, 19, 22, 23, 24, 26],
      low: [20, 20, 18, 15, 12, 10, 9, 10, 12, 15, 17, 18],
      rainMm: [91, 132, 118, 114, 101, 142, 80, 75, 63, 68, 91, 73],
    },
    stops: [
      {
        id: "opera-house",
        name: { en: "Sydney Opera House", fa: "خانهٔ اپرای سیدنی" },
        coords: { lat: -33.8568, lng: 151.2153 },
        blurb: {
          en: "Jørn Utzon's shells were begun in 1959 and opened in 1973, by which time the Danish architect had long since quit and gone home. Take a guided tour inside, then walk round to Mrs Macquarie's Chair for the view back with the bridge behind it.",
          fa: "پوسته‌های طرح یورن اوتزون از ۱۹۵۹ بالا رفت و بنا سال ۱۹۷۳ افتتاح شد، وقتی معمار دانمارکی سال‌ها بود استعفا داده و رفته بود. با تور راهنمادار داخلش را ببینید و بعد تا صندلی خانم مک‌کواری قدم بزنید تا ساختمان را با پل در پس‌زمینه ببینید.",
        },
      },
      {
        id: "harbour-bridge",
        name: { en: "Sydney Harbour Bridge", fa: "پل بندر سیدنی" },
        coords: { lat: -33.8523, lng: 151.2108 },
        blurb: {
          en: "Opened in 1932, its arch rises 134 metres above the water. You can pay to climb it, or walk across the eastern footpath for nothing and go up the 200 steps of the south-east pylon for much the same view at a fraction of the price.",
          fa: "پل سال ۱۹۳۲ افتتاح شد و طاقش ۱۳۴ متر از آب بالاتر است. می‌توانید پول بدهید و از قوس بالا بروید، یا پیاده‌رو شرقی را مجانی طی کنید و از ۲۰۰ پلهٔ برج جنوب شرقی به همان منظره با هزینهٔ خیلی کمتر برسید.",
        },
      },
      {
        id: "the-rocks",
        name: { en: "The Rocks", fa: "راکس" },
        coords: { lat: -33.8591, lng: 151.2082 },
        blurb: {
          en: "The first British settlement, where convicts landed in 1788, is now a few blocks of sandstone terraces, narrow lanes and old pubs under the bridge. Walk it early, then come back at the weekend for the market.",
          fa: "نخستین سکونتگاه انگلیسی‌ها، جایی که محکومان در ۱۷۸۸ از کشتی پیاده شدند، حالا چند بلوک خانه‌های ماسه‌سنگی و کوچه‌های باریک زیر پل است. صبح زود قدم بزنید و آخر هفته برای بازارش برگردید.",
        },
      },
      {
        id: "bondi-to-coogee",
        name: { en: "Bondi to Coogee Walk", fa: "پیاده‌روی بوندی تا کوجی" },
        coords: { lat: -33.8908, lng: 151.2743 },
        blurb: {
          en: "A coastal path of about six kilometres from Bondi Beach past Tamarama, Bronte and Clovelly to Coogee, with ocean pools on the way. Allow two hours and start early in summer. Swim only between the red and yellow flags, because the rips here are strong.",
          fa: "راهی ساحلی به طول حدود شش کیلومتر از ساحل بوندی تا کوجی، از کنار تاماراما و برونته و کلاولی، با چند استخر رو به اقیانوس. دو ساعت وقت بگذارید و در تابستان صبح زود راه بیفتید. فقط میان پرچم‌های قرمز و زرد شنا کنید، چون جریان‌های برگشتی اینجا خطرناک است.",
        },
      },
      {
        id: "manly-ferry",
        name: { en: "Manly Ferry", fa: "قایق منلی" },
        coords: { lat: -33.8, lng: 151.2842 },
        blurb: {
          en: "The big ferry from Circular Quay takes about half an hour and passes the Opera House and the harbour's headlands. At the other end there's a long surf beach and a quiet walk round to Shelly Beach.",
          fa: "قایق بزرگ از سیرکولار کی حدود نیم ساعت راه است و از کنار خانهٔ اپرا و دماغه‌های بندر می‌گذرد. آن سر راه ساحلی دراز برای موج‌سواری است و پیاده‌روی آرامی تا ساحل شلی.",
        },
      },
      {
        id: "three-sisters",
        name: { en: "The Three Sisters", fa: "سه خواهر" },
        coords: { lat: -33.732, lng: 150.312 },
        blurb: {
          en: "Three sandstone pillars at Echo Point in the Blue Mountains, about two hours by train from the city. The haze from eucalyptus oil gives the valley its colour. Walk the cliff path towards Katoomba Falls, and check for bushfire closures in summer.",
          fa: "سه ستون ماسه‌سنگی در دیدگاه اکو پوینت در کوه‌های آبی، حدود دو ساعت با قطار از شهر. مهی که از روغن اکالیپتوس برمی‌خیزد به دره رنگ آبی می‌دهد. راه لبهٔ صخره را تا آبشار کاتومبا بروید و در تابستان پیش از حرکت از بسته نبودن مسیرها به خاطر آتش‌سوزی مطمئن شوید.",
        },
      },
    ],
  },
}
