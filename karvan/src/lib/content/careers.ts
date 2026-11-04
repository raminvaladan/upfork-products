import type { CareersContent } from "@/lib/content/types"

/** The careers page: an invented company's invented openings, with no salary or benefit a real company would have to back up. */
export const careersContent: CareersContent = {
  lead: {
    en: "We are a small company, which means the person who designs a trip also answers for it. If that sounds like a good kind of trouble, these are the jobs we have open.",
    fa: "شرکت کوچکی هستیم و این یعنی کسی که سفری را طراحی می‌کند، جوابش را هم خودش می‌دهد. اگر این به نظرتان دردسر خوبی است، این‌ها کارهایی است که الان داریم.",
  },

  culture: [
    {
      id: "walk-the-routes",
      title: { en: "Designers walk the routes", fa: "طراح‌ها مسیرها را می‌روند" },
      body: {
        en: "If you design a trip, you do it first, on the ground and at the group's pace. That is part of the job, so the days come out of the work calendar, not your holiday.",
        fa: "اگر سفری را طراحی می‌کنید، اول خودتان می‌روید، روی زمین و با سرعت گروه. این جزو کار است و روزهایش از تقویم کاری کم می‌شود، نه از مرخصی‌تان.",
      },
    },
    {
      id: "takes-the-call",
      title: { en: "Whoever designs it takes the call", fa: "هر کس طراحی کرده، جواب می‌دهد" },
      body: {
        en: "When a boat is cancelled on day four, the phone rings for the person who planned day four. It makes for careful planning and the occasional ruined Sunday.",
        fa: "وقتی روز چهارم سفر قایقی لغو می‌شود، تلفن کسی زنگ می‌زند که روز چهارم را چیده است. نتیجه‌اش برنامه‌ریزی بادقت است و گاهی هم یکشنبه‌ای خراب.",
      },
    },
    {
      id: "two-languages",
      title: { en: "Two languages in every meeting", fa: "دو زبان در هر جلسه" },
      body: {
        en: "Persian and English, often in one sentence, with Turkish at the tea urn. Not everyone has both, so someone is always stopping to explain the joke.",
        fa: "فارسی و انگلیسی، گاهی در یک جمله، و کنار سماور هم ترکی. همه هر دو زبان را بلد نیستند، پس همیشه یکی مجبور است وسط جلسه شوخی را توضیح بدهد.",
      },
    },
    {
      id: "shared-rota",
      title: { en: "The founder is on the rota", fa: "بنیان‌گذار هم نوبت دارد" },
      body: {
        en: "The phone for travelers on the road is shared, and Daniel takes his turn like anyone else. His nights are no shorter than yours.",
        fa: "تلفن مسافرهای در راه نوبتی است و دانیال هم مثل بقیه نوبتش را می‌گیرد. شب‌های او کوتاه‌تر از شب‌های شما نیست.",
      },
    },
  ],

  afterApplying: {
    en: "A person reads every application within ten working days and answers either way. If it looks right, the next step is a conversation with the people you would work beside.",
    fa: "هر درخواست را آدمی ظرف ده روز کاری می‌خواند و جواب می‌دهد، چه مثبت باشد چه منفی. اگر به نظرمان مناسب بود، قدم بعدی گفت‌وگو با کسانی است که کنارشان کار خواهید کرد.",
  },

  roles: [
    {
      slug: "trip-designer-east-africa",
      team: "design",
      kind: "full_time",
      where: "remote",
      title: { en: "Trip Designer, East Africa", fa: "طراح سفر، شرق آفریقا" },
      summary: {
        en: "Take over the Mara and Zanzibar trip from Mina, and build what comes after it.",
        fa: "سفر مارا و زنگبار را از مینا تحویل بگیرید و سفرهای بعدی این منطقه را بسازید.",
      },
      about: {
        en: "Mina Sohrabi has designed our East Africa trip from Istanbul, and she is the first to say it needs someone closer. You would work from wherever you live in the region, do the routes yourself and answer for them.",
        fa: "مینا سهرابی سفر شرق آفریقا را تا امروز از استانبول طراحی کرده و خودش اولین کسی است که می‌گوید این کار آدمی نزدیک‌تر می‌خواهد. از همان‌جا که در منطقه زندگی می‌کنید کار می‌کنید، مسیرها را خودتان می‌روید و جوابشان را هم خودتان می‌دهید.",
      },
      doing: [
        { en: "Take over the Mara and Zanzibar trip, and rewrite whatever you would do differently.", fa: "سفر مارا و زنگبار را تحویل بگیرید و هر جا به نظرتان باید جور دیگری باشد، از نو بنویسید." },
        { en: "Do every new route before it goes on sale, at the pace a group will do it.", fa: "هر مسیر تازه را پیش از فروش خودتان بروید، با همان سرعتی که گروه خواهد رفت." },
        { en: "Choose the camps and guides, and know them by name.", fa: "کمپ‌ها و راهنماها را انتخاب کنید و همه را به اسم بشناسید." },
        { en: "Take the call when something goes wrong on one of your trips.", fa: "اگر در یکی از سفرهایتان چیزی به‌هم خورد، تلفن را خودتان جواب بدهید." },
      ],
      need: [
        { en: "You have lived or worked in East Africa, and you know the Mara's seasons from being there.", fa: "در شرق آفریقا زندگی یا کار کرده‌اید و فصل‌های مارا را از نزدیک دیده‌اید." },
        { en: "You have planned trips for other people and seen some of them go wrong.", fa: "برای دیگران سفر چیده‌اید و دیده‌اید که گاهی به‌هم می‌خورد." },
        { en: "You write clear English. Swahili helps.", fa: "انگلیسی را روشن می‌نویسید. سواحیلی هم اگر بلد باشید، خیلی به کار می‌آید." },
        { en: "You will say what you can't promise, such as a river crossing.", fa: "چیزی را که نمی‌شود قول داد، مثل گذر گله‌ها از رودخانه، صریح می‌گویید." },
      ],
      offer: [
        { en: "Time on the road, in the work calendar, to do the routes.", fa: "وقت سفر در تقویم کاری، برای رفتن مسیرها." },
        { en: "Your name on the trips you design.", fa: "اسم خودتان روی سفرهایی که طراحی می‌کنید." },
        { en: "A say in what we stop selling.", fa: "حق نظر در اینکه چه سفری را دیگر نفروشیم." },
      ],
    },
    {
      slug: "route-checker-iran",
      team: "design",
      kind: "contract",
      where: "isfahan",
      title: { en: "Route Checker, Iran", fa: "بازبین مسیر، ایران" },
      summary: {
        en: "Go back over our Iran routes each season and tell us what has changed.",
        fa: "هر فصل مسیرهای ایران را دوباره بروید و بگویید چه چیزی عوض شده است.",
      },
      about: {
        en: "A route goes off quietly. A guesthouse changes hands, a road is dug up, a good lunch stops being good. This is a contract for the spring and autumn seasons, based at the Isfahan desk, and its whole job is to notice.",
        fa: "مسیر بی‌سروصدا خراب می‌شود: اقامتگاهی دست‌به‌دست می‌شود، جاده‌ای را می‌کنند، ناهاری که خوب بود دیگر خوب نیست. این قرارداد برای فصل‌های بهار و پاییز است، با میز اصفهان، و همهٔ کارش دقت کردن به همین چیزهاست.",
      },
      doing: [
        { en: "Travel the routes through Shiraz, Yazd and Isfahan, stop by stop.", fa: "مسیرهای شیراز و یزد و اصفهان را منزل‌به‌منزل بروید." },
        { en: "Eat the lunches, sleep in the beds and time the drives.", fa: "ناهارها را بخورید، در تخت‌ها بخوابید و زمان رانندگی‌ها را بگیرید." },
        { en: "Write a plain report: what to keep, what to change, what to drop.", fa: "گزارشی ساده بنویسید: چه بماند، چه عوض شود و چه حذف شود." },
        { en: "Sit down with Parisa Karimi while the day gets rewritten.", fa: "وقتی آن روز از نو نوشته می‌شود، کنار پریسا کریمی بنشینید." },
      ],
      need: [
        { en: "You know the roads of central Iran, and long drives don't bother you.", fa: "جاده‌های مرکز ایران را می‌شناسید و رانندگی طولانی خسته‌تان نمی‌کند." },
        { en: "Persian is your first language, and you can write a report in English.", fa: "زبان اولتان فارسی است و می‌توانید گزارشتان را به انگلیسی هم بنویسید." },
        { en: "You write down what you saw, not what you think we want to hear.", fa: "آنچه را دیده‌اید می‌نویسید، نه آنچه فکر می‌کنید دوست داریم بشنویم." },
      ],
      offer: [
        { en: "A contract for each season, agreed before you set off.", fa: "قراردادی برای هر فصل که پیش از راه افتادن بسته می‌شود." },
        { en: "A desk in Isfahan between rounds.", fa: "میزی در اصفهان برای روزهایی که در راه نیستید." },
        { en: "Reports read by the person who will change the page.", fa: "گزارشی که همان کسی می‌خواند که صفحهٔ سفر را تغییر می‌دهد." },
      ],
    },
    {
      slug: "operations-coordinator-asia",
      team: "operations",
      kind: "full_time",
      where: "istanbul",
      title: { en: "Operations Coordinator, Asia", fa: "هماهنگ‌کنندهٔ عملیات، آسیا" },
      summary: {
        en: "Run our Asian departures on the ground, from Kyoto to Bali, from the Istanbul office.",
        fa: "حرکت‌های آسیا را، از کیوتو تا بالی، از دفتر استانبول اداره کنید.",
      },
      about: {
        en: "Omar Haddad looks after the Middle East and Africa, and Lucia Ferrer looks after Europe and the Americas. Asia has been shared between them for longer than it should have been. You would take it on, working with Arash Moradi, who heads operations.",
        fa: "عمر حداد خاورمیانه و آفریقا را اداره می‌کند و لوسیا فرر اروپا و آمریکا را. آسیا بیش از آنچه باید بین این دو تقسیم شده است. این بخش را تحویل می‌گیرید و با آرش مرادی، مدیر عملیات، کار می‌کنید.",
      },
      doing: [
        { en: "Confirm the rooms, guides and transfers for every departure.", fa: "اتاق و راهنما و ترانسفر هر حرکت را قطعی کنید." },
        { en: "Put together the trip pack that reaches travelers about two weeks before they leave.", fa: "بستهٔ سفر را آماده کنید که حدود دو هفته پیش از حرکت به دست مسافرها می‌رسد." },
        { en: "Keep the list of who is on each trip and what they can't eat.", fa: "فهرست مسافران هر سفر را نگه دارید و اینکه هر کدام چه چیزی نمی‌توانند بخورند." },
        { en: "Rebook people when a train or a boat is cancelled.", fa: "اگر قطار یا قایقی لغو شد، جای تازه برای مسافرها بگیرید." },
      ],
      need: [
        { en: "You have worked at a tour operator, or anywhere with many dates that move.", fa: "در شرکت گردشگری کار کرده‌اید، یا هر جایی که تاریخ‌های زیادی مدام جابه‌جا می‌شوند." },
        { en: "You trust a list, and you check it anyway.", fa: "به فهرست اعتماد دارید و باز هم چکش می‌کنید." },
        { en: "Good English. A language from the region is a real help.", fa: "انگلیسی خوب. یکی از زبان‌های منطقه هم کمک بزرگی است." },
        { en: "You stay calm on the phone.", fa: "پشت تلفن آرام می‌مانید." },
      ],
      offer: [
        { en: "A real say when a plan doesn't work on the ground.", fa: "حق نظر جدی، وقتی برنامه‌ای در عمل جواب نمی‌دهد." },
        { en: "Time off to walk a route you have only seen on a screen.", fa: "مرخصی برای رفتن مسیری که تا حالا فقط روی صفحهٔ نمایش دیده‌اید." },
        { en: "Colleagues who cover your turn on the rota when you are away.", fa: "همکارانی که وقتی نیستید، نوبت تلفنتان را می‌گیرند." },
      ],
    },
    {
      slug: "persian-language-support",
      team: "support",
      kind: "part_time",
      where: "isfahan",
      title: { en: "Persian-language Support", fa: "پشتیبانی فارسی" },
      summary: {
        en: "Answer Persian-speaking travelers, part time, from the Isfahan desk.",
        fa: "به مسافران فارسی‌زبان جواب بدهید، پاره‌وقت و از میز اصفهان.",
      },
      about: {
        en: "Persian-speaking travelers ask different questions: what an Iranian passport needs, how to pay without a foreign card, which city to fly through. You would answer them in their own language within one working day, working with Nasrin Vahidi, who leads traveler care.",
        fa: "مسافر فارسی‌زبان سؤال‌های خودش را دارد: گذرنامهٔ ایرانی چه می‌خواهد، از ایران چطور پول بدهد، از کدام شهر پرواز کند. شما تا یک روز کاری به زبان خودشان جواب می‌دهید و با نسرین وحیدی، سرپرست پشتیبانی مسافران، کار می‌کنید.",
      },
      doing: [
        { en: "Answer messages and calls in Persian within one working day.", fa: "پیام‌ها و تماس‌ها را تا یک روز کاری به فارسی جواب بدهید." },
        { en: "Explain the deposit, the balance and the cancellation terms without jargon.", fa: "بیعانه، مانده‌حساب و شرایط لغو را ساده توضیح بدهید." },
        { en: "Say what the designer's notes say about a passport, and never promise what a consulate will do.", fa: "دربارهٔ گذرنامه همان را بگویید که در یادداشت طراح آمده و هیچ‌وقت از طرف کنسولگری قول ندهید." },
        { en: "Hand hard cases to the trip's designer, and see them through.", fa: "کارهای سخت را به طراح سفر بسپارید و تا آخر پیگیری کنید." },
      ],
      need: [
        { en: "Persian is your first language, and you write it cleanly.", fa: "زبان اولتان فارسی است و تمیز می‌نویسید." },
        { en: "Enough English to read what a supplier sends.", fa: "آن‌قدر انگلیسی که نامهٔ تأمین‌کننده‌ها را بخوانید." },
        { en: "You can say you don't know, find out, and come back with the answer.", fa: "می‌توانید بگویید «نمی‌دانم، می‌پرسم» و بعد واقعاً بپرسید." },
      ],
      offer: [
        { en: "Shifts that stay the same from week to week.", fa: "شیفت‌هایی که هر هفته همان است." },
        { en: "A route done with a designer early on, so you know what you are talking about.", fa: "همان اول یک مسیر را با طراح می‌روید تا بدانید از چه حرف می‌زنید." },
        { en: "Nasrin answering your questions for the first weeks.", fa: "در هفته‌های اول، نسرین هر سؤالی را جواب می‌دهد." },
      ],
    },
    {
      slug: "traveller-care-specialist",
      team: "support",
      kind: "full_time",
      where: "istanbul",
      title: { en: "Traveller Care Specialist", fa: "کارشناس پشتیبانی مسافران" },
      summary: {
        en: "Be the person who answers, at the Istanbul desk, in English and Turkish.",
        fa: "در دفتر استانبول کسی باشید که جواب می‌دهد، به انگلیسی و ترکی.",
      },
      about: {
        en: "Most of what reaches the desk is ordinary: a changed date, a misspelt name, a refund to follow up. Some of it isn't, and then you are the first voice someone hears from a bus station. You would work with Nasrin Vahidi and Hana Sato.",
        fa: "بیشتر چیزهایی که به میز پشتیبانی می‌رسد کارهای معمولی است: تاریخی عوض شده، اسمی غلط نوشته شده، بازپرداختی باید پیگیری شود. بعضی‌هایش هم معمولی نیست و آن‌وقت شما اولین صدایی هستید که کسی از ترمینال اتوبوس می‌شنود. با نسرین وحیدی و هانا ساتو کار می‌کنید.",
      },
      doing: [
        { en: "Answer every message within one working day.", fa: "هر پیامی را تا یک روز کاری جواب بدهید." },
        { en: "Take refund requests through review with finance, inside two working days.", fa: "درخواست‌های بازپرداخت را همراه واحد مالی ظرف دو روز کاری بررسی کنید." },
        { en: "Take your turn on the phone rota for travelers on the road.", fa: "نوبت خودتان را پای تلفن مسافرهای در راه بگیرید." },
        { en: "Notice the question that keeps coming back, and get the help page changed.", fa: "سؤالی را که مدام تکرار می‌شود پیدا کنید و صفحهٔ راهنما را اصلاح کنید." },
      ],
      need: [
        { en: "You have worked with customers who were not having a good day.", fa: "با مشتری‌هایی کار کرده‌اید که روز خوبی نداشته‌اند." },
        { en: "Good English and good Turkish, spoken and written.", fa: "انگلیسی و ترکی خوب، هم گفتاری و هم نوشتاری." },
        { en: "You can explain a rule without hiding behind it.", fa: "قانون را توضیح می‌دهید، بی‌آنکه پشتش قایم شوید." },
      ],
      offer: [
        { en: "A rota shared by everyone, the founder included.", fa: "نوبت تلفنی که بین همه تقسیم شده و بنیان‌گذار هم جزوش است." },
        { en: "Time off to walk a route, so the trips stop being just names.", fa: "مرخصی برای رفتن یک مسیر، تا سفرها برایتان فقط اسم نباشند." },
        { en: "Designers who will sit with you and explain a day.", fa: "طراح‌هایی که کنارتان می‌نشینند و یک روز سفر را توضیح می‌دهند." },
      ],
    },
    {
      slug: "frontend-engineer",
      team: "engineering",
      kind: "contract",
      where: "remote",
      title: { en: "Frontend Engineer", fa: "مهندس فرانت‌اند" },
      summary: {
        en: "Keep a booking site fast in two languages and two directions.",
        fa: "سایت رزرو را در دو زبان و دو جهت نوشتن سریع نگه دارید.",
      },
      about: {
        en: "One site, left to right and right to left, and a checkout people open on poor connections. This is a contract for one clear piece of work at a time, from wherever you are. You would work with the designers and the support desk, and hear the same week where travelers got stuck.",
        fa: "یک سایت، از چپ به راست و از راست به چپ، با صفحهٔ پرداختی که خیلی‌ها با اینترنت ضعیف بازش می‌کنند. قراردادی است برای هر بار یک کار مشخص، از هر جا که هستید. با طراح‌های سفر و پشتیبانی کار می‌کنید و همان هفته می‌شنوید مسافرها کجا گیر کرده‌اند.",
      },
      doing: [
        { en: "Build and fix pages in React and TypeScript.", fa: "صفحه‌ها را با React و TypeScript بسازید و درست کنید." },
        { en: "Check every change in both languages and on a slow connection.", fa: "هر تغییر را در هر دو زبان و با اینترنت کند امتحان کنید." },
        { en: "Keep checkout plain about what is paid and what is due.", fa: "در صفحهٔ پرداخت روشن باشد چه پرداخت شده و چه مانده است." },
      ],
      need: [
        { en: "Production work in React and TypeScript that you can show us.", fa: "کار واقعی با React و TypeScript که بتوانید نشانمان بدهید." },
        { en: "You have built right-to-left pages, or you will learn to do it properly.", fa: "صفحهٔ راست‌به‌چپ ساخته‌اید، یا حاضرید درست یاد بگیرید." },
        { en: "You measure page weight instead of guessing.", fa: "حجم صفحه را اندازه می‌گیرید، نه حدس می‌زنید." },
      ],
      offer: [
        { en: "A contract with a clear scope, agreed before you start.", fa: "قراردادی با کار مشخص که پیش از شروع توافق می‌شود." },
        { en: "Feedback from the people answering the phone.", fa: "بازخورد از همان کسانی که تلفن را جواب می‌دهند." },
        { en: "Time off to walk a route, if you want to see what the site is selling.", fa: "مرخصی برای رفتن یک مسیر، اگر بخواهید ببینید سایت چه می‌فروشد." },
      ],
    },
    {
      slug: "travel-writer-editor",
      team: "content",
      kind: "part_time",
      where: "remote",
      title: { en: "Travel Writer and Editor", fa: "نویسنده و ویراستار سفر" },
      summary: {
        en: "Write and edit the site and the journal, Persian first.",
        fa: "سایت و مجله را بنویسید و ویرایش کنید، اول به فارسی.",
      },
      about: {
        en: "Everything here is written twice, and the second version is never a translation. We are looking for someone who writes Persian as a first language and English well, part time, from anywhere. You would work with Aylin Kaya and James Okafor.",
        fa: "هر متن اینجا دو بار نوشته می‌شود و نسخهٔ دوم هیچ‌وقت ترجمه نیست. دنبال کسی هستیم که زبان اولش فارسی است و انگلیسی را هم خوب می‌نویسد، پاره‌وقت و از هر جا. با آیلین کایا و جیمز اوکافور کار می‌کنید.",
      },
      doing: [
        { en: "Write journal pieces and destination pages in Persian, from scratch.", fa: "مقاله‌های مجله و صفحه‌های مقصد را از اول به فارسی بنویسید." },
        { en: "Edit designers' notes without taking the person out of them.", fa: "یادداشت طراح‌ها را ویرایش کنید، بی‌آنکه صدای خودشان از متن برود." },
        { en: "Cut anything nobody can check.", fa: "هر چیزی را که نمی‌شود راستی‌آزمایی کرد، حذف کنید." },
        { en: "Read new pages aloud and catch the sentences that only look right.", fa: "صفحه‌های تازه را بلند بخوانید و جمله‌هایی را بگیرید که فقط درست به نظر می‌رسند." },
      ],
      need: [
        { en: "Two published pieces in Persian that you are still happy with.", fa: "دو نوشتهٔ منتشرشده به فارسی که هنوز از آن‌ها راضی هستید." },
        { en: "English good enough to argue about a sentence.", fa: "آن‌قدر انگلیسی که بشود سر یک جمله بحث کرد." },
        { en: "You check a date before you trust it.", fa: "تاریخ را پیش از آنکه باور کنید، چک می‌کنید." },
      ],
      offer: [
        { en: "Your name on what you write.", fa: "اسم خودتان پای نوشته‌هایتان." },
        { en: "A trip when a piece needs one.", fa: "سفر، وقتی نوشته‌ای به آن نیاز دارد." },
        { en: "An editor who reads every draft.", fa: "ویراستاری که همهٔ پیش‌نویس‌ها را می‌خواند." },
      ],
    },
  ],
}
