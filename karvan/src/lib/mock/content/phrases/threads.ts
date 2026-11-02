import type { ThreadScript } from "@/lib/mock/content/types"

/**
 * Forty whole support conversations. None holds a name, reference, date, amount or place, so any customer on any booking
 * can have had it: the booking they belong to is the thread's own `bookingId`. The two languages are written apart.
 */

export const threadScripts: ThreadScript[] = [
  // ---- booking (10) ----
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Can my mother join us?",
      messages: [
        { from: "customer", body: "Hello, my mother has just said she'd love to come on our trip. Is there still room on the same departure, and how would we sort out her room?" },
        { from: "staff", body: "Hello, and what a nice thing to hear. Let me check the seats on your departure. Could you send her full name as it appears on her passport, and say whether she would like her own room or to share?" },
        { from: "customer", body: "Thanks. She'd happily share a room, and she walks slowly, so please bear that in mind. I'll upload her passport details in a moment." },
        { from: "staff", body: "There is room on your departure, so we've held a seat for her. Her price and the new room arrangement will show as new lines on your booking, and the designer will look at the pace of the days with her in mind. You'll get a confirmation email once her details are in." },
      ],
    },
    fa: {
      subject: "همراه شدن مادرم با سفر",
      messages: [
        { from: "customer", body: "سلام، مادرم هم دوست دارد با ما بیاید. در همین تاریخ حرکت جا هست؟ و اتاق ایشان را چطور باید هماهنگ کنیم؟" },
        { from: "staff", body: "سلام و وقت شما بخیر. چه خبر خوبی. جای خالی را همین حالا بررسی می‌کنم. لطفاً نام کامل ایشان را همان‌طور که در گذرنامه آمده بفرستید و بگویید اتاق جدا می‌خواهند یا هم‌اتاقی با یکی از شما." },
        { from: "customer", body: "ممنون. با یکی از ما هم‌اتاق می‌شوند. فقط یک نکته: ایشان آهسته راه می‌روند، لطفاً در برنامه در نظر بگیرید. مشخصات گذرنامه را هم تا چند دقیقهٔ دیگر بارگذاری می‌کنم." },
        { from: "staff", body: "برای ایشان هم صندلی نگه داشتیم. هزینه و تغییر اتاق به‌صورت ردیف‌های تازه روی رزروتان می‌آید و طراح سفر ریتم روزها را با توجه به راه رفتن ایشان بازبینی می‌کند. بعد از ثبت مشخصاتشان ایمیل تأیید برایتان می‌رسد." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "low",
    en: {
      subject: "Which age counts for my child's price?",
      messages: [
        { from: "customer", body: "Hello, my daughter has a birthday before the trip and I'm not sure which price she falls under. Is it her age when I booked or her age on the trip?" },
        { from: "staff", body: "Hello, thanks for asking. The age that counts is the traveller's age on the first day of the trip, not the day of booking. If she changes price band before the trip starts, tell us and we'll update the booking and show you the difference before anything is charged." },
        { from: "customer", body: "That's clear, thank you. I'll let you know once her birthday has passed." },
      ],
    },
    fa: {
      subject: "سن کودک برای قیمت سفر",
      messages: [
        { from: "customer", body: "سلام، پسرم پیش از سفر تولد دارد و نمی‌دانم قیمتش بر اساس سن او در روز رزرو حساب می‌شود یا در روز سفر." },
        { from: "staff", body: "سلام، ممنون از پرسش‌تان. سن در روز اول سفر ملاک است، نه روز رزرو. اگر پیش از شروع سفر ردهٔ سنی‌اش عوض شد، خبر بدهید تا رزرو را اصلاح کنیم و پیش از هر پرداختی تفاوت را نشانتان بدهیم." },
        { from: "customer", body: "روشن شد، ممنون. بعد از تولدش خبرتان می‌کنم." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Solo traveller: single room or share?",
      messages: [
        { from: "customer", body: "Hello, I'm travelling alone. The booking added a single supplement and I'd rather not pay it if there's someone to share with. Is that possible?" },
        { from: "staff", body: "Hello, thanks for flagging it. On small-group departures we can try to pair you with another solo traveller of the same gender. If a match turns up before the balance is due, the supplement comes off. If not, you keep your own room." },
        { from: "customer", body: "That works. I'd happily share, as long as it's the same gender and a non-smoker." },
        { from: "staff", body: "Noted on your booking. We'll tell you straight away if we find a match, and we won't remove the supplement until you've confirmed. Nothing changes in the meantime." },
      ],
    },
    fa: {
      subject: "اتاق یک‌نفره یا هم‌اتاقی",
      messages: [
        { from: "customer", body: "سلام، تنها سفر می‌کنم و هزینهٔ اتاق یک‌نفره به رزروم اضافه شده. اگر همسفری باشد که هم‌اتاق شویم، دوست دارم این هزینه برداشته شود. امکانش هست؟" },
        { from: "staff", body: "سلام، ممنون که یادآوری کردید. در تورهای گروه کوچک سعی می‌کنیم مسافر تنها را با مسافر تنهای دیگری هم‌جنس هم‌اتاق کنیم. اگر پیش از موعد پرداخت باقی‌مانده کسی پیدا شد، هزینهٔ اتاق یک‌نفره کم می‌شود؛ وگرنه اتاق خودتان را خواهید داشت." },
        { from: "customer", body: "خوب است. هم‌اتاقی برایم مشکلی ندارد، فقط ترجیحاً هم‌جنس باشد و غیرسیگاری." },
        { from: "staff", body: "روی رزروتان ثبت شد. اگر همسفر مناسبی پیدا شود فوراً خبر می‌دهیم و تا تأیید شما چیزی کم نمی‌کنیم. تا آن موقع هیچ‌چیز تغییر نمی‌کند." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "high",
    en: {
      subject: "Dietary needs",
      messages: [
        { from: "customer", body: "Hello, I'm vegetarian and I have a serious nut allergy. Could you make sure this is passed on to every place we eat and sleep?" },
        { from: "staff", body: "Hello, thank you for telling us now. We'll note both on your booking and send them to your guide and to every place on the trip. Could you tell us how severe the allergy is, and whether you carry medication?" },
        { from: "customer", body: "It can cause a serious reaction, and yes, I carry an auto-injector. Traces are a problem as well, not only whole nuts." },
        { from: "staff", body: "Understood. We'll ask each kitchen to treat it as a trace allergy, and your guide will carry a card in the local language explaining it. We'd also suggest keeping your medication on you at all times, including on long drives." },
        { from: "customer", body: "That's reassuring, thank you. I'll bring a letter from my doctor as well." },
      ],
    },
    fa: {
      subject: "ملاحظات غذایی",
      messages: [
        { from: "customer", body: "سلام، گیاه‌خوارم و به آجیل حساسیت شدید دارم. لطفاً هماهنگ کنید همه‌جا، چه برای غذا چه برای اقامت، در جریان باشند." },
        { from: "staff", body: "سلام، ممنون که از همین حالا اطلاع دادید. هر دو مورد را روی رزروتان ثبت می‌کنیم و برای راهنما و همهٔ جاهای سفر می‌فرستیم. شدت حساسیت چقدر است و دارو همراهتان هست؟" },
        { from: "customer", body: "حساسیتم می‌تواند خطرناک باشد و قلم آدرنالین همراهم هست. حتی ذره‌ای آجیل هم مشکل دارد، فقط خود آجیل نیست." },
        { from: "staff", body: "متوجه شدم. از هر آشپزخانه می‌خواهیم حتی ذره‌ای آجیل وارد غذای شما نشود و راهنما کارتی به زبان محلی همراه دارد که موضوع را توضیح می‌دهد. پیشنهاد می‌کنیم دارو همیشه همراهتان باشد، حتی در مسیرهای طولانی." },
        { from: "customer", body: "خیالم راحت شد، ممنون. نامهٔ پزشکم را هم با خودم می‌آورم." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Is my booking confirmed?",
      messages: [
        { from: "customer", body: "Hello, I paid the deposit a little while ago, but the booking still says pending. Has something gone wrong?" },
        { from: "staff", body: "Hello, nothing has gone wrong. A booking stays pending until we have confirmed your seats with the local partners, which normally takes little time. I've just checked, and your deposit has arrived. We'll send the confirmation by email as soon as the seats are secured." },
        { from: "customer", body: "Great, thank you. I'll keep an eye on my inbox." },
      ],
    },
    fa: {
      subject: "رزرو من تأیید شده؟",
      messages: [
        { from: "customer", body: "سلام، بیعانه را واریز کرده‌ام ولی رزرو هنوز تأیید نشده نشان می‌دهد. مشکلی پیش آمده؟" },
        { from: "staff", body: "سلام، مشکلی نیست. رزرو تا وقتی صندلی‌ها با شرکای محلی قطعی نشود در انتظار می‌ماند و این معمولاً زمان زیادی نمی‌برد. همین حالا بررسی کردم و بیعانه‌تان رسیده است. به‌محض قطعی شدن صندلی‌ها ایمیل تأیید می‌فرستیم." },
        { from: "customer", body: "عالی، ممنون. ایمیلم را دنبال می‌کنم." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Walking and stairs on the trip",
      messages: [
        { from: "customer", body: "Hello, I can walk a fair distance on the flat but steps and steep slopes are hard for me. Is this trip realistic, or should I choose another?" },
        { from: "staff", body: "Hello, thank you for being so clear. Many days include steps, but the designer can often change routes, choose ground-floor rooms and swap out the hardest stops. Could you tell us roughly how far you can walk comfortably, and whether you use a stick or other aid?" },
        { from: "customer", body: "About half an hour at an easy pace, with breaks. I use a stick on uneven ground." },
        { from: "staff", body: "That helps a lot. We'll review each day with those limits in mind, and mark anything that needs more effort so you can say yes or no to it beforehand. The designer will send you the adjusted plan to look at before you pay anything more." },
        { from: "customer", body: "That's very kind. I'd rather know in advance than find out on the day." },
      ],
    },
    fa: {
      subject: "پله و پیاده‌روی در سفر",
      messages: [
        { from: "customer", body: "سلام، روی زمین صاف تا حد خوبی راه می‌روم ولی پله و سربالایی تند برایم سخت است. این سفر برایم عملی است یا باید جای دیگری را انتخاب کنم؟" },
        { from: "staff", body: "سلام، ممنون که شفاف نوشتید. در بسیاری از روزها پله هست، اما طراح سفر معمولاً می‌تواند مسیر را تغییر بدهد، اتاق طبقهٔ همکف بگیرد و سخت‌ترین توقف‌ها را عوض کند. تقریباً چقدر می‌توانید راحت راه بروید و از عصا یا وسیلهٔ کمکی استفاده می‌کنید؟" },
        { from: "customer", body: "حدود نیم ساعت با سرعت آرام و با استراحت. روی زمین ناهموار عصا دارم." },
        { from: "staff", body: "خیلی کمک کرد. هر روز را با همین محدودیت‌ها بازبینی می‌کنیم و بخش‌های پرزحمت را مشخص می‌کنیم تا از قبل بتوانید قبول یا رد کنید. برنامهٔ اصلاح‌شده را پیش از هر پرداخت دیگری برایتان می‌فرستیم." },
        { from: "customer", body: "لطف می‌کنید. ترجیح می‌دهم از قبل بدانم تا اینکه همان روز بفهمم." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "low",
    en: {
      subject: "A small surprise for a birthday",
      messages: [
        { from: "customer", body: "Hello, someone on this trip has a milestone birthday while we are away. Is it possible to arrange something small, like a cake or flowers, without making a fuss?" },
        { from: "staff", body: "Hello, what a lovely idea. Yes, we can arrange a cake or flowers at one of the places you stay, and we'll brief your guide quietly. Tell us who it's for, what they like, and whether any dietary needs apply." },
        { from: "customer", body: "A small cake, no candles, and nothing flowery. They're not keen on being the centre of attention." },
        { from: "staff", body: "Understood: a small cake, no candles, nothing public. We'll keep it between you, the guide and the kitchen. The cost will appear as a line on your booking for you to approve first." },
      ],
    },
    fa: {
      subject: "سورپرایز تولد",
      messages: [
        { from: "customer", body: "سلام، یکی از همسفرها در طول سفر تولدش است. می‌شود سورپرایز کوچکی هماهنگ کرد، مثلاً یک کیک یا گل، بی‌آنکه سروصدایی راه بیفتد؟" },
        { from: "staff", body: "سلام، چه فکر خوبی. بله، می‌توانیم در یکی از اقامتگاه‌ها کیک یا گل هماهنگ کنیم و آرام به راهنما هم بگوییم. بگویید برای چه کسی است، چه چیزی دوست دارد و ملاحظهٔ غذایی خاصی هست یا نه." },
        { from: "customer", body: "یک کیک کوچک، بدون شمع و بدون تزئین. ایشان اصلاً دوست ندارند مرکز توجه باشند." },
        { from: "staff", body: "متوجه شدیم؛ کیک کوچک، بی‌شمع، بی‌سروصدا. فقط خودتان، راهنما و آشپزخانه در جریان هستند. هزینه‌اش پیش از انجام کار به‌صورت یک ردیف روی رزروتان می‌آید تا تأییدش کنید." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Adding a night before the trip",
      messages: [
        { from: "customer", body: "Hello, my flight lands the day before the trip starts. Can you book an extra night at the first place we stay, and could someone meet me at the airport?" },
        { from: "staff", body: "Hello, yes, we can add a night before the departure, as long as the first stay has a room. A private airport transfer can be added to the same booking. Do you know your arrival time yet?" },
        { from: "customer", body: "Not yet, but it should be in the afternoon. I'll send the flight details as soon as the schedule is confirmed." },
        { from: "staff", body: "Perfect. We'll add the extra night and the transfer now, and confirm both once we've seen the flight details. The extra lines will show on your booking, and you'll see the cost before you pay for them." },
      ],
    },
    fa: {
      subject: "یک شب اضافه پیش از سفر",
      messages: [
        { from: "customer", body: "سلام، پروازم یک روز قبل از شروع سفر می‌نشیند. می‌شود یک شب اضافه در همان اقامتگاه اول رزرو کنید و کسی هم در فرودگاه دنبالم بیاید؟" },
        { from: "staff", body: "سلام، بله، به شرط اینکه اتاق خالی باشد یک شب پیش از حرکت اضافه می‌کنیم و ترانسفر اختصاصی فرودگاه هم به همین رزرو اضافه می‌شود. ساعت رسیدنتان مشخص شده؟" },
        { from: "customer", body: "هنوز نه، ولی احتمالاً بعدازظهر است. وقتی ساعت پرواز قطعی شد برایتان می‌فرستم." },
        { from: "staff", body: "عالی. شب اضافه و ترانسفر را الان ثبت می‌کنیم و بعد از دیدن اطلاعات پرواز قطعی‌شان می‌کنیم. هزینهٔ هر دو به‌صورت ردیف تازه روی رزروتان نشان داده می‌شود و پیش از پرداخت می‌بینیدش." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Will this departure definitely run?",
      messages: [
        { from: "customer", body: "Hello, before I book flights I need to be sure this departure will go ahead. How do I know it's guaranteed?" },
        { from: "staff", body: "Hello, sensible question. Small-group departures need a minimum number of travellers, and we confirm whether it runs well before the balance is due. Your booking page shows when it's confirmed. If it can't run, we tell you straight away and offer another date or a refund of what you've paid." },
        { from: "customer", body: "Thanks. I'll wait for that confirmation before buying the flights." },
      ],
    },
    fa: {
      subject: "قطعی بودن تاریخ حرکت",
      messages: [
        { from: "customer", body: "سلام، پیش از خرید بلیت پرواز باید مطمئن باشم این تاریخ حتماً برگزار می‌شود. از کجا بفهمم قطعی است؟" },
        { from: "staff", body: "سلام، سؤال بجایی است. تورهای گروه کوچک حداقل تعدادی مسافر لازم دارند و ما خیلی پیش از موعد پرداخت باقی‌مانده اعلام می‌کنیم برگزار می‌شود یا نه. وقتی قطعی شود در صفحهٔ رزروتان می‌بینید. اگر برگزار نشود فوراً خبر می‌دهیم و تاریخ دیگری پیشنهاد می‌کنیم یا مبلغ پرداختی را برمی‌گردانیم." },
        { from: "customer", body: "ممنون. تا تأیید قطعی نیاید بلیت نمی‌خرم." },
      ],
    },
  },
  {
    topic: "booking",
    priority: "normal",
    en: {
      subject: "Travelling with a baby",
      messages: [
        { from: "customer", body: "Hello, we'd like to bring our baby along. Will there be a cot in the room, and is there space for her in the transfer vehicles?" },
        { from: "staff", body: "Hello, lovely news. Babies are added to the booking as infants. We can request a cot at each stay, but it depends on the place, so we'll confirm them one by one. For transfers, we can arrange a vehicle with space for a car seat, which you'd bring from home." },
        { from: "customer", body: "Perfect, we'll bring the car seat. Please also note that she's still on formula and will need warm water now and then." },
        { from: "staff", body: "Noted for the guide and for each stay. A flask of hot water and a quiet corner at mealtimes are easy to arrange, and we'll mention both when we confirm the cots." },
      ],
    },
    fa: {
      subject: "سفر با نوزاد",
      messages: [
        { from: "customer", body: "سلام، می‌خواهیم نوزادمان را هم ببریم. در اتاق تخت کودک هست؟ و در ترانسفرها برایش جا هست؟" },
        { from: "staff", body: "سلام، چه خبر خوبی. نوزاد در رزرو به‌عنوان نوزاد ثبت می‌شود. برای هر اقامتگاه تخت کودک درخواست می‌کنیم، ولی بسته به آنجا فرق می‌کند و یکی‌یکی تأییدشان می‌کنیم. برای ترانسفر می‌توانیم خودرویی هماهنگ کنیم که جای صندلی ایمنی کودک داشته باشد؛ صندلی را خودتان از خانه بیاورید." },
        { from: "customer", body: "عالی، صندلی را می‌آوریم. لطفاً یادداشت کنید که هنوز شیر خشک می‌خورد و گاهی آب گرم لازم دارد." },
        { from: "staff", body: "برای راهنما و هر اقامتگاه یادداشت شد. فلاسک آب جوش و گوشه‌ای آرام سر غذا آسان هماهنگ می‌شود و هنگام تأیید تخت‌ها به این دو هم اشاره می‌کنیم." },
      ],
    },
  },

  // ---- payment (8) ----
  {
    topic: "payment",
    priority: "normal",
    en: {
      subject: "My balance reminder arrived but I'd already paid",
      messages: [
        { from: "customer", body: "Hello, I've just had an email saying my balance is due, but I paid it already. I have the receipt. Can you check before I worry about the deadline?" },
        { from: "staff", body: "Hello, thanks for writing, and please don't worry. Reminders go out automatically, and sometimes cross with a payment that is still being matched. I'm checking your booking now. Could you send the receipt or a screenshot of the payment, so we can match it quickly?" },
        { from: "customer", body: "Sent just now. The receipt shows the payment went through from my account." },
        { from: "staff", body: "Found it. Your payment arrived and has now been matched to the booking, so the balance shows as paid. The reminder went out before it had been matched. You can ignore it, and your payments page now shows the updated status." },
      ],
    },
    fa: {
      subject: "یادآوری پرداخت آمد ولی پرداخت کرده بودم",
      messages: [
        { from: "customer", body: "سلام، ایمیلی آمده که باقی‌مانده را باید پرداخت کنم، در حالی که پرداخت کرده‌ام و رسیدش را دارم. لطفاً بررسی کنید، نگران مهلتش هستم." },
        { from: "staff", body: "سلام، ممنون که پیام دادید و لطفاً نگران نباشید. یادآوری‌ها خودکار ارسال می‌شوند و گاهی با پرداختی که هنوز تطبیق داده نشده هم‌زمان می‌شوند. همین حالا رزروتان را نگاه می‌کنم. اگر ممکن است رسید یا تصویر پرداخت را بفرستید تا سریع‌تر تطبیقش بدهیم." },
        { from: "customer", body: "همین الان فرستادم. رسید نشان می‌دهد پرداخت انجام شده." },
        { from: "staff", body: "پیدایش کردیم. پرداخت‌تان رسیده و با رزرو تطبیق داده شد، پس باقی‌مانده پرداخت‌شده نشان داده می‌شود. یادآوری پیش از تطبیق فرستاده شده بود. نیازی به اقدام نیست و صفحهٔ پرداخت‌ها هم به‌روز شده است." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "urgent",
    en: {
      subject: "My card keeps being declined",
      messages: [
        { from: "customer", body: "Hello, my card was declined repeatedly at checkout and the seat hold is about to run out. I've called my bank and they say nothing is wrong on their side. Please help." },
        { from: "staff", body: "Hello, I'm sorry about the trouble, and I know the hold is ticking. Card declines are often caused by the bank's security checks on larger or international payments, even when the bank says all is well. The quickest way round it is to pay by bank transfer or PayPal instead, and I can extend your seat hold while you do." },
        { from: "customer", body: "Please extend it, I'd like to use PayPal. Will the amount be the same?" },
        { from: "staff", body: "I've extended the hold so your seats are safe while you pay. Yes, the amount is the same. You'll see the total, and any charge your provider adds for the exchange rate, before confirming. The payment link is on your booking page." },
        { from: "customer", body: "Done, it went through. Thank you for the quick help." },
      ],
    },
    fa: {
      subject: "پرداخت تتر انجام شد ولی تأیید نشده",
      messages: [
        { from: "customer", body: "سلام، مبلغ را با تتر واریز کردم و تراکنش در شبکه تأیید شده، ولی هنوز در رزرو پرداخت‌شده نشان داده نمی‌شود. مهلت نگه داشتن صندلی‌ها هم دارد تمام می‌شود. لطفاً زود بررسی کنید." },
        { from: "staff", body: "سلام، متوجه فوریتش هستم. شناسهٔ تراکنش یا همان TXID را بفرستید تا همین حالا در شبکه پیگیری کنیم. تا روشن شدن موضوع، مهلت صندلی‌هایتان را هم تمدید می‌کنم که جایتان نپرد." },
        { from: "customer", body: "شناسه را فرستادم. همان شبکه‌ای را که در صفحهٔ پرداخت نوشته بود انتخاب کردم و مبلغ را هم دقیقاً مطابق همان فرستادم." },
        { from: "staff", body: "تراکنش را دیدیم و رسیده است. فقط چند تأییدیهٔ شبکه باقی مانده بود. صندلی‌ها نگه داشته شد و پرداخت الان ثبت شد؛ وضعیت رزروتان را نگاه کنید. اگر اختلافی دیدید همین‌جا بنویسید." },
        { from: "customer", body: "دیدم، ثبت شد. ممنون از رسیدگی سریع." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "normal",
    en: {
      subject: "How do I pay by bank transfer?",
      messages: [
        { from: "customer", body: "Hello, I'd like to pay the deposit by bank transfer. Where do I find the details, and what should I put as the payment reference?" },
        { from: "staff", body: "Hello, the account details appear after you choose bank transfer at checkout, and they're also on your booking page. Please put your booking reference as the payment reference, nothing else, so we can match it without delay." },
        { from: "customer", body: "Thanks. How long until it shows as paid once I've sent it?" },
        { from: "staff", body: "We match transfers by hand as they arrive, usually within the working day after the bank releases the funds. International transfers can take longer, and some banks deduct fees on their side, so it's worth asking yours to send the full amount." },
      ],
    },
    fa: {
      subject: "پرداخت با حوالهٔ بانکی",
      messages: [
        { from: "customer", body: "سلام، می‌خواهم بیعانه را با حوالهٔ بانکی بپردازم. مشخصات حساب را کجا ببینم و در توضیحات حواله چه بنویسم؟" },
        { from: "staff", body: "سلام، مشخصات حساب بعد از انتخاب حوالهٔ بانکی در مرحلهٔ پرداخت و همچنین در صفحهٔ رزروتان می‌آید. فقط شمارهٔ رزرو را در توضیحات بنویسید، چیز دیگری نیاز نیست، تا بدون معطلی تطبیقش بدهیم." },
        { from: "customer", body: "ممنون. بعد از ارسال، چقدر طول می‌کشد تا پرداخت‌شده نشان بدهد؟" },
        { from: "staff", body: "حواله‌ها را دستی و به‌محض رسیدن تطبیق می‌دهیم، معمولاً در همان روز کاری بعد از آزاد شدن وجه توسط بانک. حواله‌های بین‌المللی ممکن است بیشتر طول بکشد و بعضی بانک‌ها کارمزد را از مبلغ کم می‌کنند، پس بهتر است از بانک بخواهید مبلغ کامل برسد." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "normal",
    en: {
      subject: "Paying with USDT: which network?",
      messages: [
        { from: "customer", body: "Hello, I'd like to pay with USDT. Which network should I use, and do I need to send an exact amount?" },
        { from: "staff", body: "Hello, please use only the network shown on the payment page, because a payment sent on a different one can't be recovered. Send the exact amount displayed, and keep the transaction ID, which we may ask for." },
        { from: "customer", body: "Understood. If the rate moves while I'm sending, does that matter?" },
        { from: "staff", body: "The amount shown is fixed for the countdown on the payment page, so as long as you send within that window, the rate won't matter. If the timer runs out, refresh the page and a new amount is shown, so please don't send from the old one." },
      ],
    },
    fa: {
      subject: "کارمزد شبکه در پرداخت با تتر",
      messages: [
        { from: "customer", body: "سلام، موقع ارسال تتر کارمزد شبکه هم کم می‌شود. اگر مبلغ را دقیق بفرستم ولی کارمزد از کیف پولم کم شود، مبلغ ناقص نمی‌رسد؟" },
        { from: "staff", body: "سلام، سؤال درستی است. کارمزد شبکه جدا از مبلغ حساب می‌شود، یعنی باید طوری ارسال کنید که کل مبلغ نمایش‌داده‌شده به دست ما برسد، نه اینکه کارمزد از آن کم شود. اگر صرافی یا کیف پولتان کارمزد را از خود مبلغ برمی‌دارد، همان مقدار را اضافه کنید." },
        { from: "customer", body: "پس باید مبلغ را کمی بیشتر بفرستم. اگر نرخ در حین ارسال تغییر کند مشکلی پیش می‌آید؟" },
        { from: "staff", body: "مبلغ در مدت شمارش معکوس صفحهٔ پرداخت ثابت است، پس اگر در همان مهلت بفرستید نرخ مهم نیست. اگر زمان تمام شد صفحه را تازه کنید تا مبلغ جدید نشان داده شود و از روی مبلغ قدیمی ارسال نکنید. شناسهٔ تراکنش را هم نگه دارید." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "low",
    en: {
      subject: "Invoice in a company name",
      messages: [
        { from: "customer", body: "Hello, I need the invoice made out to my company rather than to me, for my accounts. Can you change it?" },
        { from: "staff", body: "Hello, yes. Please send the company name, its registered address and any tax number you'd like shown. We'll reissue the invoice and mark the old one void, and the new one will appear in your account." },
        { from: "customer", body: "Thank you. I'll send those details in my next message." },
      ],
    },
    fa: {
      subject: "فاکتور به نام شرکت",
      messages: [
        { from: "customer", body: "سلام، فاکتور باید به نام شرکتم صادر شود، نه شخصی، برای حسابداری. امکانش هست؟" },
        { from: "staff", body: "سلام، بله. نام شرکت، نشانی ثبتی و در صورت نیاز شناسهٔ مالیاتی را بفرستید. فاکتور تازه صادر می‌کنیم، فاکتور قبلی را باطل می‌کنیم و نسخهٔ جدید در حساب‌تان قرار می‌گیرد." },
        { from: "customer", body: "ممنون. مشخصات را همین حالا می‌فرستم." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "high",
    en: {
      subject: "I was charged twice",
      messages: [
        { from: "customer", body: "Hello, I can see two charges on my card statement for the same payment. I only paid once. Can you look into it?" },
        { from: "staff", body: "Hello, I'm sorry for the worry. Please could you send the last digits of the card or a screenshot of the statement, so we can match both entries? We're checking our own records straight away." },
        { from: "customer", body: "Both show on the statement, and both have the same amount. One is marked as pending." },
        { from: "staff", body: "Thanks, that points to what we suspect. When a payment is retried, the bank can show the first attempt as a pending hold, and it drops off by itself after a few days. We can see only one successful payment on our side. If both are still there in a few days, tell us and we'll raise it with the processor." },
        { from: "customer", body: "That makes sense. I'll check again in a few days and write back if it's still there." },
      ],
    },
    fa: {
      subject: "دو بار پول از کارتم کم شده",
      messages: [
        { from: "customer", body: "سلام، در صورت‌حساب کارتم برای یک پرداخت دو بار مبلغ کسر شده. من فقط یک بار پرداخت کرده‌ام. لطفاً بررسی کنید." },
        { from: "staff", body: "سلام، بابت نگرانی‌تان متأسفیم. اگر ممکن است چند رقم آخر کارت یا تصویر صورت‌حساب را بفرستید تا هر دو مورد را تطبیق بدهیم. همین حالا سوابق خودمان را هم نگاه می‌کنیم." },
        { from: "customer", body: "هر دو در صورت‌حساب هست و مبلغشان یکی است. یکی‌شان در انتظار نوشته شده." },
        { from: "staff", body: "ممنون، همین حدس ما را تأیید می‌کند. وقتی پرداخت دوباره تلاش می‌شود، بانک ممکن است اولی را موقتاً به‌صورت مبلغ مسدودشده نشان بدهد که بعد از چند روز خودش حذف می‌شود. در سوابق ما فقط یک پرداخت موفق هست. اگر بعد از چند روز هر دو مانده بود خبر بدهید تا با درگاه پیگیری کنیم." },
        { from: "customer", body: "منطقی است. چند روز دیگر دوباره نگاه می‌کنم و اگر مانده بود می‌نویسم." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "low",
    en: {
      subject: "Can I pay the balance in parts?",
      messages: [
        { from: "customer", body: "Hello, could I pay the balance in a few smaller payments rather than all at once? The due date is a little tight for me." },
        { from: "staff", body: "Hello, thanks for asking early. Yes, you can make several smaller payments toward the balance, as long as the full amount is in by the due date. Each payment is recorded on your booking as it arrives." },
        { from: "customer", body: "That helps. Can I choose different methods, say a card now and a transfer later?" },
        { from: "staff", body: "Yes, each payment can use a different method. Just make sure the final one lands before the due date, and allow extra time if it's a bank transfer." },
      ],
    },
    fa: {
      subject: "پرداخت باقی‌مانده در چند نوبت",
      messages: [
        { from: "customer", body: "سلام، می‌شود باقی‌مانده را در چند نوبت کوچک‌تر بدهم؟ یک‌جا پرداختش برایم کمی سخت است." },
        { from: "staff", body: "سلام، ممنون که زود پرسیدید. بله، می‌توانید چند پرداخت کوچک‌تر انجام دهید، به شرط اینکه کل مبلغ تا مهلت مقرر برسد. هر پرداخت به‌محض رسیدن روی رزروتان ثبت می‌شود." },
        { from: "customer", body: "عالی. هر نوبت را می‌شود به روش متفاوتی بپردازم؟ مثلاً یک بار تتر و یک بار حواله؟" },
        { from: "staff", body: "بله، هر پرداخت می‌تواند روش جدا داشته باشد. فقط آخری حتماً پیش از مهلت برسد و برای حواله زمان بیشتری در نظر بگیرید." },
      ],
    },
  },
  {
    topic: "payment",
    priority: "low",
    en: {
      subject: "Which currency will I be charged in?",
      messages: [
        { from: "customer", body: "Hello, the prices on the site are in dollars, but I'd rather pay in my own currency. Will I be charged in dollars or in the currency I see?" },
        { from: "staff", body: "Hello, prices are held in dollars. When you pay, the amount is converted at the rate shown on the payment page, and that is what you're charged. Your card provider may add its own conversion fee, which we can't see or control." },
        { from: "customer", body: "Clear, thank you. I'll check the rate on the payment page before confirming." },
      ],
    },
    fa: {
      subject: "پرداخت به تومان یا دلار؟",
      messages: [
        { from: "customer", body: "سلام، قیمت‌ها را به تومان می‌بینم. پرداخت واقعاً به تومان انجام می‌شود یا به دلار؟ و نرخ از کجا آمده؟" },
        { from: "staff", body: "سلام، قیمت‌ها در سامانه به دلار نگه داشته می‌شود و تومان فقط برای نمایش است. هنگام پرداخت، مبلغ با نرخی که در صفحهٔ پرداخت می‌بینید تبدیل می‌شود و همان ثبت می‌شود. این نرخ ممکن است با نرخ لحظه‌ای بازار کمی فرق داشته باشد." },
        { from: "customer", body: "روشن شد، ممنون. پیش از تأیید نرخ صفحهٔ پرداخت را نگاه می‌کنم." },
      ],
    },
  },

  // ---- documents (7) ----
  {
    topic: "documents",
    priority: "normal",
    en: {
      subject: "Visa letter",
      messages: [
        { from: "customer", body: "Hello, the embassy asks for a letter confirming my trip. Can you send one with my itinerary and the dates?" },
        { from: "staff", body: "Hello, yes. We can provide a letter confirming your booking, the itinerary and where you'll be staying. It's issued once the deposit has been paid and the traveller details are complete. Please check first that the passport details on the booking are correct." },
        { from: "customer", body: "They're correct. Does the letter guarantee the visa?" },
        { from: "staff", body: "No, and we'd rather be clear about that. The letter supports your application, but the decision belongs to the embassy. If they ask for anything else, such as proof of insurance or a bank statement, tell us and we'll help with whatever we can supply." },
      ],
    },
    fa: {
      subject: "نامهٔ تأیید رزرو برای ویزا",
      messages: [
        { from: "customer", body: "سلام، سفارت نامه‌ای می‌خواهد که تأیید کند این سفر رزرو شده. می‌توانید نامه‌ای همراه برنامهٔ سفر و تاریخ‌ها بدهید؟" },
        { from: "staff", body: "سلام، بله. می‌توانیم نامه‌ای صادر کنیم که رزرو، برنامهٔ سفر و محل اقامت را تأیید کند. نامه بعد از پرداخت بیعانه و تکمیل مشخصات مسافران صادر می‌شود. لطفاً پیش از آن مشخصات گذرنامه‌تان را در رزرو یک بار دیگر بررسی کنید." },
        { from: "customer", body: "مشخصات درست است. آیا نامه ویزا را تضمین می‌کند؟" },
        { from: "staff", body: "نه، و بهتر است صریح بگوییم. نامه فقط از درخواست‌تان پشتیبانی می‌کند و تصمیم با سفارت است. اگر مدرک دیگری خواستند، مثل بیمه‌نامه یا گردش حساب، خبر بدهید تا در حد توانمان کمک کنیم." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "high",
    en: {
      subject: "My name is misspelled on the booking",
      messages: [
        { from: "customer", body: "Hello, I've just noticed my surname is spelled wrongly on the booking, with a letter missing. Tickets haven't been issued yet, have they?" },
        { from: "staff", body: "Hello, thanks for catching it so early. No tickets have been issued, so this is easy to fix. Please send a clear photo of the page of your passport with your photo and name, and we'll correct the booking and every document to match." },
        { from: "customer", body: "Sent. Please make sure the first and middle names are in the right order too." },
        { from: "staff", body: "Done: the surname is corrected, and we've checked all your names against the passport page, in the right order. You'll get updated documents shortly, and anything already generated has been replaced." },
      ],
    },
    fa: {
      subject: "غلط املایی نام در رزرو",
      messages: [
        { from: "customer", body: "سلام، متوجه شدم نام خانوادگی‌ام در رزرو با حروف لاتین اشتباه نوشته شده و یک حرف کم دارد. هنوز بلیت صادر نشده، درست است؟" },
        { from: "staff", body: "سلام، ممنون که زود متوجه شدید. بلیتی صادر نشده و اصلاحش ساده است. لطفاً عکس واضحی از صفحهٔ مشخصات گذرنامه‌تان بفرستید تا رزرو و همهٔ مدارک را با آن یکی کنیم." },
        { from: "customer", body: "فرستادم. لطفاً ترتیب نام و نام میانی را هم نگاه کنید." },
        { from: "staff", body: "انجام شد: نام خانوادگی اصلاح شد و همهٔ نام‌ها را با گذرنامه و به ترتیب درست تطبیق دادیم. مدارک به‌روز به‌زودی می‌رسد و آنچه پیش‌تر ساخته شده بود جایگزین شد." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "urgent",
    en: {
      subject: "My passport may expire too soon",
      messages: [
        { from: "customer", body: "Hello, I've just checked and my passport expires not long after the trip ends. Will that be a problem for entry? I'm worried." },
        { from: "staff", body: "Hello, you were right to check. Many countries require a passport to be valid for some months beyond the day you leave, and some airlines enforce it at check-in. Please tell us which country issued your passport so we can check the exact rule for this trip with the local team." },
        { from: "customer", body: "I'm happy to renew, but it takes time and the departure is close. What should I do first?" },
        { from: "staff", body: "Renew now and don't wait for our answer: a fresh passport does no harm and removes the worry. We'll confirm the rule today, and once the new passport arrives, upload the details in your account and we'll update every document." },
      ],
    },
    fa: {
      subject: "اعتبار گذرنامه کم است",
      messages: [
        { from: "customer", body: "سلام، همین الان دیدم گذرنامه‌ام کمی بعد از پایان سفر منقضی می‌شود. در ورود مشکلی پیش نمی‌آید؟ نگرانم." },
        { from: "staff", body: "سلام، کار درستی کردید که بررسی کردید. بسیاری از کشورها می‌خواهند گذرنامه چند ماه بعد از روز خروج هم اعتبار داشته باشد و بعضی شرکت‌های هواپیمایی هنگام پرواز سخت‌گیری می‌کنند. لطفاً بنویسید گذرنامه‌تان متعلق به کدام کشور است تا قاعدهٔ دقیق این سفر را با تیم محلی بررسی کنیم." },
        { from: "customer", body: "برای تمدید حاضرم ولی وقت می‌برد و تاریخ حرکت نزدیک است. اول چه کار کنم؟" },
        { from: "staff", body: "همین حالا اقدام کنید و منتظر جواب ما نمانید؛ گذرنامهٔ تازه ضرری ندارد و خیال شما را راحت می‌کند. قاعده را امروز مشخص می‌کنیم و وقتی گذرنامهٔ جدید رسید، مشخصاتش را در حساب‌تان بارگذاری کنید تا همهٔ مدارک را به‌روز کنیم." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "low",
    en: {
      subject: "Where are my vouchers and e-tickets?",
      messages: [
        { from: "customer", body: "Hello, I'm trying to find my vouchers and tickets for the trip but my account shows nothing under documents. Have I missed something?" },
        { from: "staff", body: "Hello, you haven't missed anything. Documents are released once the balance is paid and every traveller's details are complete. On your booking, one traveller's passport details are still missing. Add them in your account and the documents will appear straight away." },
        { from: "customer", body: "Found it, one passport page was missing. I've added it and the documents are there now. Thank you." },
      ],
    },
    fa: {
      subject: "ووچرها و بلیت‌ها کجاست؟",
      messages: [
        { from: "customer", body: "سلام، دنبال ووچرها و بلیت‌های سفر می‌گردم ولی بخش مدارک حسابم خالی است. چیزی را از قلم انداخته‌ام؟" },
        { from: "staff", body: "سلام، چیزی از قلم نیفتاده. مدارک وقتی آزاد می‌شود که باقی‌مانده پرداخت شده و مشخصات همهٔ مسافران کامل باشد. در رزرو شما مشخصات گذرنامهٔ یکی از مسافران هنوز ثبت نشده. آن را در حساب‌تان وارد کنید تا مدارک بلافاصله ظاهر شود." },
        { from: "customer", body: "پیدا شد، گذرنامهٔ یکی از همسفرها را اضافه نکرده بودم. حالا مدارک آمد. ممنون." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "normal",
    en: {
      subject: "Can I use my own travel insurance?",
      messages: [
        { from: "customer", body: "Hello, I already have an annual travel insurance policy. Can I use it instead of buying yours, and where do I upload the certificate?" },
        { from: "staff", body: "Hello, yes, you can use your own policy if it covers medical care and emergency evacuation for the whole trip. Upload the certificate in the documents section of your account, and we'll remove the insurance line from the booking if one was added." },
        { from: "customer", body: "It covers both, I believe. Do you check it?" },
        { from: "staff", body: "Our team reads the certificate to make sure it covers the right things and the right dates. If something's missing we'll tell you before you travel, not at the airport." },
      ],
    },
    fa: {
      subject: "استفاده از بیمهٔ شخصی",
      messages: [
        { from: "customer", body: "سلام، خودم بیمهٔ مسافرتی سالانه دارم. می‌شود از همان استفاده کنم و بیمهٔ شما را نخرم؟ گواهی را کجا بارگذاری کنم؟" },
        { from: "staff", body: "سلام، بله، اگر بیمه‌نامه‌تان هزینهٔ درمان و انتقال اضطراری را در تمام مدت سفر پوشش بدهد. گواهی را در بخش مدارک حساب‌تان بارگذاری کنید و اگر بیمه به رزرو اضافه شده بود، ردیفش را حذف می‌کنیم." },
        { from: "customer", body: "فکر می‌کنم هر دو را پوشش می‌دهد. شما بررسی‌اش می‌کنید؟" },
        { from: "staff", body: "بله، همکارانمان گواهی را می‌خوانند تا پوشش و تاریخ‌ها درست باشد. اگر چیزی کم بود پیش از سفر خبر می‌دهیم، نه در فرودگاه." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "low",
    en: {
      subject: "Do I need any vaccinations?",
      messages: [
        { from: "customer", body: "Hello, are any vaccinations required for this trip? I'd like to book a clinic appointment in good time." },
        { from: "staff", body: "Hello, sensible planning. Requirements depend on your nationality and where you travel from, so the safest answer comes from a travel clinic or your doctor. We'll send a health note with the trip documents, listing what the country asks for and what is commonly recommended, but please treat your doctor's advice as final." },
        { from: "customer", body: "Thank you, I'll book the appointment and take your note with me." },
      ],
    },
    fa: {
      subject: "واکسن لازم است؟",
      messages: [
        { from: "customer", body: "سلام، برای این سفر واکسن خاصی لازم است؟ می‌خواهم به‌موقع وقت دکتر بگیرم." },
        { from: "staff", body: "سلام، برنامه‌ریزی خوبی است. الزام‌ها به ملیت و محل شروع سفر بستگی دارد و مطمئن‌ترین جواب را پزشک یا کلینیک سفر می‌دهد. همراه مدارک سفر یادداشت سلامت می‌فرستیم که شامل واکسن‌های الزامی و توصیه‌شده است، اما نظر پزشک‌تان مقدم است." },
        { from: "customer", body: "ممنون. وقت می‌گیرم و یادداشت‌تان را هم همراهم می‌برم." },
      ],
    },
  },
  {
    topic: "documents",
    priority: "normal",
    en: {
      subject: "Entry requirements for my passport",
      messages: [
        { from: "customer", body: "Hello, do I need a visa for this trip with my passport? I can't tell from the website." },
        { from: "staff", body: "Hello, it depends on your nationality, so thank you for asking before you go further. Which country issued your passport, and do you hold any residence permit in another country?" },
        { from: "customer", body: "It's issued in one country, and I live in another. No other permits." },
        { from: "staff", body: "Thanks. The rule follows the passport, not where you live. We'll check the current requirement for your passport on this trip and write back with the exact steps and how long they take. Rules change, so we'll confirm it again before you pay the balance." },
      ],
    },
    fa: {
      subject: "ویزا با گذرنامهٔ ایرانی",
      messages: [
        { from: "customer", body: "سلام، با گذرنامهٔ ایرانی برای این سفر ویزا لازم است؟ از روی سایت متوجه نشدم." },
        { from: "staff", body: "سلام، ممنون که پیش از اقدام بعدی پرسیدید. قاعده به گذرنامه بستگی دارد. لطفاً بگویید آیا اقامت یا اجازهٔ کار در کشور دیگری هم دارید؟ ممکن است روی مسیر اثر بگذارد." },
        { from: "customer", body: "نه، فقط همین گذرنامه را دارم." },
        { from: "staff", body: "ممنون. شرایط ورود برای گذرنامهٔ ایرانی را بررسی می‌کنیم و مراحل دقیق و زمان لازم را برایتان می‌نویسیم. قوانین ممکن است تغییر کند، برای همین پیش از پرداخت باقی‌مانده دوباره تأییدش می‌کنیم." },
      ],
    },
  },

  // ---- change (7) ----
  {
    topic: "change",
    priority: "normal",
    en: {
      subject: "Moving to a later departure",
      messages: [
        { from: "customer", body: "Hello, my plans have changed and I can't make this departure. Can I move the booking to a later one instead of cancelling?" },
        { from: "staff", body: "Hello, sorry your plans shifted. Yes, we can move you to another departure of the same trip if there are seats. Changes made well ahead are free of charge, and closer to departure a fee may apply, as set out in the booking conditions. Which period would suit you?" },
        { from: "customer", body: "Any time in the quieter season would be ideal, as long as it doesn't cost much more." },
        { from: "staff", body: "We'll look at the departures with seats in that season and send you the options with the price difference, if there is one. Nothing will change on your booking until you've picked one and confirmed." },
      ],
    },
    fa: {
      subject: "جابه‌جایی به تاریخ دیگر",
      messages: [
        { from: "customer", body: "سلام، برنامه‌ام عوض شد و نمی‌توانم در این تاریخ بیایم. می‌شود به جای لغو، رزرو را به تاریخ دیگری ببرم؟" },
        { from: "staff", body: "سلام، متأسفیم که برنامه‌تان تغییر کرد. بله، اگر در تاریخ دیگری از همین سفر جا باشد جابه‌جا می‌کنیم. تغییر در فاصلهٔ زیاد تا حرکت رایگان است و نزدیک به حرکت ممکن است طبق شرایط رزرو مبلغی اعمال شود. چه بازه‌ای برایتان مناسب‌تر است؟" },
        { from: "customer", body: "هر زمان که خلوت‌تر باشد خوب است، به شرطی که خیلی گران‌تر نشود." },
        { from: "staff", body: "تاریخ‌های دارای جا را در آن بازه نگاه می‌کنیم و همراه تفاوت قیمت، اگر باشد، برایتان می‌فرستیم. تا انتخاب و تأیید شما چیزی در رزروتان عوض نمی‌شود." },
      ],
    },
  },
  {
    topic: "change",
    priority: "normal",
    en: {
      subject: "Replacing one traveller",
      messages: [
        { from: "customer", body: "Hello, one of the people on our booking can't come any more, and a friend would like to take their place. Is that possible?" },
        { from: "staff", body: "Hello, usually yes. We'll need the new traveller's full name as in their passport, their date of birth and their nationality. A small fee may apply if tickets are already issued, but if not, it's a simple change. Please send the details when you can." },
        { from: "customer", body: "Thank you. I'll send those today." },
      ],
    },
    fa: {
      subject: "عوض کردن یکی از مسافران",
      messages: [
        { from: "customer", body: "سلام، یکی از همسفرهای رزرومان دیگر نمی‌تواند بیاید و دوستی می‌خواهد جایش را بگیرد. امکانش هست؟" },
        { from: "staff", body: "سلام، معمولاً بله. نام کامل مسافر جدید مطابق گذرنامه، تاریخ تولد و ملیتش را لازم داریم. اگر بلیت صادر شده باشد ممکن است هزینهٔ کوچکی داشته باشد، وگرنه تغییر ساده‌ای است. هر وقت آماده بود مشخصات را بفرستید." },
        { from: "customer", body: "ممنون. امروز می‌فرستم." },
      ],
    },
  },
  {
    topic: "change",
    priority: "low",
    en: {
      subject: "Upgrading to a better room",
      messages: [
        { from: "customer", body: "Hello, I'd like to upgrade to a better room for the whole trip, if it's available. Can you tell me what's possible?" },
        { from: "staff", body: "Hello, happy to look. Upgrades depend on what each stay still has free, so we'll check them one by one. Some places will offer a better category and others won't. We'll tell you which, and what each upgrade would add to the price." },
        { from: "customer", body: "That's fine. Please go ahead and send me the options." },
        { from: "staff", body: "We'll ask the stays and add the options to your booking as lines you can accept or leave. Nothing is charged until you accept." },
      ],
    },
    fa: {
      subject: "ارتقای اتاق",
      messages: [
        { from: "customer", body: "سلام، اگر امکانش هست می‌خواهم اتاق را برای کل سفر ارتقا بدهم. چه گزینه‌هایی هست؟" },
        { from: "staff", body: "سلام، با کمال میل بررسی می‌کنیم. ارتقا به ظرفیت خالی هر اقامتگاه بستگی دارد و یکی‌یکی از آن‌ها می‌پرسیم. بعضی جاها ردهٔ بهتری دارند و بعضی نه. نتیجه را می‌گوییم و اینکه هر ارتقا چقدر به قیمت اضافه می‌کند." },
        { from: "customer", body: "خوب است، لطفاً گزینه‌ها را بفرستید." },
        { from: "staff", body: "از اقامتگاه‌ها می‌پرسیم و گزینه‌ها را به‌صورت ردیف‌هایی در رزروتان می‌گذاریم که می‌توانید بپذیرید یا نه. تا قبول نکنید چیزی پرداخت نمی‌شود." },
      ],
    },
  },
  {
    topic: "change",
    priority: "low",
    en: {
      subject: "Adding a private transfer",
      messages: [
        { from: "customer", body: "Hello, can I add a private airport transfer to my booking? I'd rather not use the shared one." },
        { from: "staff", body: "Hello, yes. I've added private transfers for your arrival and departure to the booking as new lines, so you can see the cost. If your flight times change, tell us and we'll update the pickup." },
        { from: "customer", body: "Perfect, thank you. I'll send my flight times once they're confirmed." },
      ],
    },
    fa: {
      subject: "اضافه کردن ترانسفر اختصاصی",
      messages: [
        { from: "customer", body: "سلام، می‌شود ترانسفر اختصاصی فرودگاه را هم به رزروم اضافه کنید؟ ترجیح می‌دهم با خودروی مشترک نباشم." },
        { from: "staff", body: "سلام، بله. ترانسفر اختصاصی رفت و برگشت را به‌صورت ردیف‌های جدید به رزروتان اضافه کردم تا هزینه‌اش را ببینید. اگر ساعت پروازها عوض شد خبر بدهید تا زمان استقبال را اصلاح کنیم." },
        { from: "customer", body: "عالی، ممنون. ساعت پروازها که قطعی شد می‌فرستم." },
      ],
    },
  },
  {
    topic: "change",
    priority: "high",
    en: {
      subject: "I need to cancel my booking",
      messages: [
        { from: "customer", body: "Hello, I'm sorry to say I have to cancel my booking because of a family emergency. What happens to the money I've paid?" },
        { from: "staff", body: "Hello, I'm very sorry to hear that, and thank you for telling us so soon. What you get back depends on how close we are to departure, as set out in the cancellation terms on your booking. Before you decide, would a change of date instead suit you?" },
        { from: "customer", body: "Thank you. I'm not sure when things will settle, so I think I do need to cancel. Could you tell me the exact refund?" },
        { from: "staff", body: "Of course. I'm working it out from the terms and your payment record, and I'll send you the exact figure with a breakdown before anything is done. Please confirm in writing that you want to go ahead, and tell us whether the refund should return to the original payment method." },
        { from: "customer", body: "I confirm. Please return it to the original method." },
      ],
    },
    fa: {
      subject: "لغو رزرو",
      messages: [
        { from: "customer", body: "سلام، متأسفانه به‌خاطر یک اتفاق خانوادگی مجبورم رزرو را لغو کنم. پولی که پرداخت کرده‌ام چه می‌شود؟" },
        { from: "staff", body: "سلام، خیلی متأسفیم و ممنون که زود خبر دادید. مبلغ بازگشتی به فاصلهٔ لغو تا زمان حرکت بستگی دارد، همان‌طور که در شرایط لغو روی رزروتان آمده. پیش از تصمیم، آیا تغییر تاریخ به جای لغو می‌تواند برایتان مناسب باشد؟" },
        { from: "customer", body: "ممنون. نمی‌دانم کی اوضاع آرام می‌شود، پس فکر می‌کنم باید لغو کنم. مبلغ دقیق برگشتی را می‌گویید؟" },
        { from: "staff", body: "حتماً. بر اساس شرایط و سوابق پرداخت‌تان محاسبه می‌کنم و پیش از هر اقدامی مبلغ دقیق را با جزئیات برایتان می‌فرستم. لطفاً کتباً تأیید کنید که می‌خواهید ادامه بدهیم و بگویید وجه به همان روش پرداخت برگردد یا نه." },
        { from: "customer", body: "تأیید می‌کنم. لطفاً به همان روش برگردانید." },
      ],
    },
  },
  {
    topic: "change",
    priority: "normal",
    en: {
      subject: "Making our trip private",
      messages: [
        { from: "customer", body: "Hello, we've booked a small-group departure, but we'd now prefer to travel privately, just our party, with our own guide. Can that be done?" },
        { from: "staff", body: "Hello, yes, it can usually be arranged, although the price changes, as a private trip has its own guide and vehicle. I'll ask the designer to quote it for your party and the same dates." },
        { from: "customer", body: "Please do. If the difference is reasonable we'd move over." },
        { from: "staff", body: "We'll send the quote with a clear comparison to what you've paid so far. If you accept, your payments carry over and nothing is lost." },
      ],
    },
    fa: {
      subject: "تبدیل به سفر اختصاصی",
      messages: [
        { from: "customer", body: "سلام، تور گروه کوچک رزرو کرده‌ایم، ولی حالا ترجیح می‌دهیم فقط خودمان و با راهنمای اختصاصی سفر کنیم. امکانش هست؟" },
        { from: "staff", body: "سلام، معمولاً بله، فقط قیمت تغییر می‌کند، چون سفر اختصاصی راهنما و خودروی جدا دارد. از طراح سفر می‌خواهم برای جمع شما و همان تاریخ‌ها قیمت بدهد." },
        { from: "customer", body: "لطفاً. اگر تفاوتش معقول باشد منتقل می‌شویم." },
        { from: "staff", body: "قیمت را همراه مقایسهٔ روشن با آنچه تا حالا پرداخته‌اید می‌فرستیم. اگر قبول کنید، پرداخت‌های قبلی منتقل می‌شود و چیزی از دست نمی‌رود." },
      ],
    },
  },
  {
    topic: "change",
    priority: "urgent",
    en: {
      subject: "My flight time has changed",
      messages: [
        { from: "customer", body: "Hello, the airline has moved my flight and I'll now land much later than planned. Please tell the driver, I don't want to be left waiting." },
        { from: "staff", body: "Hello, thank you for telling us at once. Please send the new flight details, with the flight number and arrival time, and I'll update the pickup right away and tell the driver and your first stay about the late check-in." },
        { from: "customer", body: "Sending them now. It lands late at night." },
        { from: "staff", body: "Received. The driver and the stay have both been told, and your pickup now matches the new arrival. We'll track the flight, so if it slips again you won't be left waiting. You also have our out-of-hours number in your documents if anything changes." },
      ],
    },
    fa: {
      subject: "تغییر ساعت پرواز",
      messages: [
        { from: "customer", body: "سلام، پرواز من جابه‌جا شده و خیلی دیرتر از برنامه می‌رسم. لطفاً به راننده اطلاع بدهید که سرگردان نمانم." },
        { from: "staff", body: "سلام، ممنون که فوراً خبر دادید. لطفاً شمارهٔ پرواز و ساعت جدید رسیدن را بفرستید تا همین الان زمان استقبال را اصلاح کنم و به راننده و اقامتگاه اول هم دربارهٔ ورود دیروقت بگویم." },
        { from: "customer", body: "شمارهٔ پرواز جدید را الان فرستادم. اواخر شب می‌رسم." },
        { from: "staff", body: "دریافت شد. راننده و اقامتگاه هر دو در جریان‌اند و استقبال با ساعت جدید هماهنگ شد. پرواز را دنبال می‌کنیم تا اگر باز تأخیر خورد معطل نشوید. شمارهٔ تماس خارج از ساعت کاری هم در مدارکتان هست." },
      ],
    },
  },

  // ---- complaint (4) ----
  {
    topic: "complaint",
    priority: "urgent",
    en: {
      subject: "The room is not as described",
      messages: [
        { from: "customer", body: "Hello, we've just arrived at tonight's stay and the room is nothing like the photos: it's damp, the window doesn't close and there's a smell of mould. We're tired and would like a different room tonight." },
        { from: "staff", body: "Hello, I'm so sorry, that's not acceptable. I'm contacting the property and your guide right now. Could you send a couple of photos so we can show the problem and ask for an immediate change?" },
        { from: "customer", body: "Photos sent. The reception says there are no other rooms." },
        { from: "staff", body: "Thank you, the photos are clear. We're arranging an alternative for tonight, in a comparable or better place nearby, at our cost. Your guide is coming to help move your bags and will stay until you're settled." },
        { from: "customer", body: "Thank you. That's a relief, we're being shown the new place now." },
      ],
    },
    fa: {
      subject: "اتاق مطابق توضیحات نیست",
      messages: [
        { from: "customer", body: "سلام، همین الان به اقامتگاه امشب رسیدیم و اتاق هیچ شباهتی به عکس‌ها ندارد: نم دارد، پنجره بسته نمی‌شود و بوی کپک می‌آید. خسته‌ایم و برای امشب اتاق دیگری می‌خواهیم." },
        { from: "staff", body: "سلام، خیلی متأسفیم، این قابل قبول نیست. همین حالا با اقامتگاه و راهنمای شما تماس می‌گیرم. چند عکس بفرستید تا مشکل را نشان بدهیم و تغییر فوری بخواهیم." },
        { from: "customer", body: "عکس‌ها را فرستادم. پذیرش می‌گوید اتاق دیگری ندارند." },
        { from: "staff", body: "ممنون، عکس‌ها واضح است. برای امشب جای دیگری در نزدیکی، هم‌ردیف یا بهتر، هماهنگ می‌کنیم و هزینه‌اش با ما. راهنما برای جابه‌جایی چمدان‌ها می‌آید و تا جاگیر شدن کنارتان می‌ماند." },
        { from: "customer", body: "ممنون، خیالمان راحت شد. الان محل جدید را نشانمان می‌دهند." },
      ],
    },
  },
  {
    topic: "complaint",
    priority: "normal",
    en: {
      subject: "The guide was very late",
      messages: [
        { from: "customer", body: "Hello, on the first morning of our trip the guide arrived very late and the first visit was cut short. We'd planned our whole day around it." },
        { from: "staff", body: "Hello, I'm sorry. That's not the start we want for anyone, and I understand why you're annoyed. I'm asking the guide and our local team what happened, and I'll write to you with an answer." },
        { from: "customer", body: "Thank you. We'd just like to know it won't happen again, and some acknowledgement of the lost time." },
        { from: "staff", body: "That's fair. We've confirmed it was a transport delay that wasn't communicated properly. We've changed how the team checks pickups, and we'd like to offer a goodwill credit toward a future trip as an apology. Please tell us if you'd prefer something else." },
      ],
    },
    fa: {
      subject: "تأخیر زیاد راهنما",
      messages: [
        { from: "customer", body: "سلام، صبح روز اول سفر راهنما خیلی دیر رسید و بازدید اول نصفه ماند. برنامهٔ کل روزمان را بر اساس آن چیده بودیم." },
        { from: "staff", body: "سلام، متأسفیم. شروع سفر نباید این‌طور باشد و ناراحتی شما را درک می‌کنم. از راهنما و تیم محلی دلیلش را می‌پرسم و نتیجه را برایتان می‌نویسم." },
        { from: "customer", body: "ممنون. فقط می‌خواهیم مطمئن شویم تکرار نمی‌شود و بابت وقت از دست‌رفته هم جبرانی باشد." },
        { from: "staff", body: "منصفانه است. مشخص شد تأخیر خودرو بوده و درست اطلاع داده نشده. نحوهٔ بررسی استقبال‌ها را در تیم عوض کرده‌ایم و برای عذرخواهی می‌خواهیم اعتباری برای سفر بعدی در نظر بگیریم. اگر چیز دیگری را ترجیح می‌دهید بفرمایید." },
      ],
    },
  },
  {
    topic: "complaint",
    priority: "high",
    en: {
      subject: "My refund hasn't arrived",
      messages: [
        { from: "customer", body: "Hello, my refund was approved a while ago, but nothing has reached my account. I've checked with my bank. Where is it?" },
        { from: "staff", body: "Hello, I'm sorry for the wait. I can see the refund was sent on our side. Banks and payment providers can take several working days to show it, longer for international payments. Could you check whether it appears as a pending credit or under a different description?" },
        { from: "customer", body: "Nothing under any description. It's been well beyond the time you gave." },
        { from: "staff", body: "Understood, and thank you for your patience. I've asked our finance team to trace it with the processor and to send you the proof of payment, which your bank can use to follow it up. You'll have that in your account today, and we'll update you here as soon as we hear back." },
      ],
    },
    fa: {
      subject: "بازپرداخت هنوز نرسیده",
      messages: [
        { from: "customer", body: "سلام، مدتی پیش گفتند بازپرداخت تأیید شده، ولی هنوز به حسابم نرسیده. از بانک هم پرسیده‌ام. کجاست؟" },
        { from: "staff", body: "سلام، بابت انتظار پوزش می‌خواهم. در سوابق ما بازپرداخت ارسال شده است. بانک‌ها و درگاه‌ها ممکن است چند روز کاری طول بکشند تا نشانش بدهند و در پرداخت‌های بین‌المللی بیشتر. بررسی کنید که شاید به‌صورت واریز در انتظار یا با شرح دیگری آمده باشد." },
        { from: "customer", body: "با هیچ شرحی نیست. خیلی بیشتر از مهلتی که گفتید گذشته." },
        { from: "staff", body: "متوجه‌ام و بابت صبرتان ممنونم. از تیم مالی خواسته‌ام با درگاه پیگیری کنند و سند پرداخت را بفرستند تا بانک‌تان هم بتواند با آن پیگیری کند. امروز در حساب‌تان می‌گذاریمش و به‌محض دریافت پاسخ همین‌جا خبر می‌دهیم." },
      ],
    },
  },
  {
    topic: "complaint",
    priority: "high",
    en: {
      subject: "The trip was not what I booked",
      messages: [
        { from: "customer", body: "Hello, I've just got home and I need to tell you plainly that the trip was nothing like the description. Several things advertised as included were not, and the days were much more rushed." },
        { from: "staff", body: "Hello, thank you for telling us, and I'm sorry the trip let you down. I'd like to understand properly. Could you tell us which inclusions were missing and which days felt rushed, so we can compare with what was promised?" },
        { from: "customer", body: "A few meals and an entrance fee I had to pay myself, and long drives each day that cut visits short." },
        { from: "staff", body: "That's very helpful. We'll check these against the itinerary and the supplier records, and speak to the guide. If we promised something that wasn't delivered, we'll refund the difference. Expect a full answer from us in writing." },
        { from: "customer", body: "Thank you. I'll send my receipts for what I paid myself." },
      ],
    },
    fa: {
      subject: "سفر با توضیحاتش فرق داشت",
      messages: [
        { from: "customer", body: "سلام، تازه برگشته‌ام و باید صریح بنویسم که سفر هیچ شباهتی به توضیحاتش نداشت. چند چیز که در برنامه جزو خدمات بود ارائه نشد و روزها خیلی عجله‌ای بود." },
        { from: "staff", body: "سلام، ممنون که گفتید و متأسفم که سفر آن‌طور که باید نبود. می‌خواهم درست بفهمم. کدام خدمات ارائه نشد و کدام روزها پرعجله بود تا با آنچه وعده داده شده بود مقایسه کنیم؟" },
        { from: "customer", body: "چند وعده غذا و ورودی یک جا را خودم پرداخت کردم و هر روز مسیرهای طولانی بازدیدها را کوتاه می‌کرد." },
        { from: "staff", body: "خیلی کمک می‌کند. این‌ها را با برنامه و سوابق تأمین‌کنندگان تطبیق می‌دهیم و با راهنما هم صحبت می‌کنیم. اگر چیزی وعده داده شده و انجام نشده باشد، تفاوتش را برمی‌گردانیم. پاسخ کامل را کتبی دریافت می‌کنید." },
        { from: "customer", body: "ممنون. رسید آنچه خودم پرداخته‌ام را می‌فرستم." },
      ],
    },
  },

  // ---- general (4) ----
  {
    topic: "general",
    priority: "low",
    en: {
      subject: "Can you design a trip for our group?",
      messages: [
        { from: "customer", body: "Hello, a few of us want to travel together and none of the departures quite fits. Can your designers put a trip together for us?" },
        { from: "staff", body: "Hello, yes, that's what our designers do. Use the plan-a-trip form on the site to tell us who's coming, the pace you like and roughly what you'd like to spend, and a designer will come back to you with a first outline." },
        { from: "customer", body: "Perfect, I'll fill it in tonight." },
      ],
    },
    fa: {
      subject: "طراحی سفر برای جمع دوستانه",
      messages: [
        { from: "customer", body: "سلام، چند نفر از ما می‌خواهیم با هم سفر کنیم و هیچ‌کدام از تاریخ‌های موجود کاملاً مناسب نیست. طراح‌های شما می‌توانند برای ما برنامه بچینند؟" },
        { from: "staff", body: "سلام، بله، کار طراحان ما همین است. فرم طراحی سفر در سایت را پر کنید و بنویسید چه کسانی می‌آیند، چه ریتمی دوست دارید و تقریباً چه بودجه‌ای مدنظر است؛ یکی از طراحان با یک طرح اولیه سراغتان می‌آید." },
        { from: "customer", body: "عالی، امشب پرش می‌کنم." },
      ],
    },
  },
  {
    topic: "general",
    priority: "low",
    en: {
      subject: "Is this suitable for a first solo trip?",
      messages: [
        { from: "customer", body: "Hello, I've never travelled alone and I'm nervous. Is a small-group tour a good place to start?" },
        { from: "staff", body: "Hello, many of our travellers begin exactly there. In a small group you have people around you and a guide to handle the logistics, but you still get time on your own whenever you want it." },
        { from: "customer", body: "That's reassuring. Are there other solo travellers, or is it mostly families and couples?" },
        { from: "staff", body: "It varies by departure, but solo travellers are common on small-group trips. We can tell you the mix on your date closer to departure, and we'll help with room-sharing if you'd like it." },
      ],
    },
    fa: {
      subject: "اولین سفر تنها",
      messages: [
        { from: "customer", body: "سلام، تا حالا تنها سفر نرفته‌ام و کمی دلهره دارم. تور گروه کوچک برای شروع خوب است؟" },
        { from: "staff", body: "سلام، خیلی از مسافرهای ما دقیقاً از همین‌جا شروع کرده‌اند. در گروه کوچک آدم‌هایی کنارتان هستند و راهنما کارهای رفت‌وآمد را حل می‌کند، اما هر وقت بخواهید وقت خودتان را هم دارید." },
        { from: "customer", body: "خیالم راحت شد. بقیه هم معمولاً تنها هستند یا بیشتر خانواده‌اند؟" },
        { from: "staff", body: "بسته به تاریخ فرق می‌کند، ولی مسافر تنها در تورهای گروه کوچک زیاد است. ترکیب گروه را نزدیک‌تر به حرکت می‌گوییم و اگر خواستید برای هم‌اتاقی هم کمک می‌کنیم." },
      ],
    },
  },
  {
    topic: "general",
    priority: "low",
    en: {
      subject: "Changing my email address",
      messages: [
        { from: "customer", body: "Hello, I've changed my email address and still get everything at the old one. How do I update my account?" },
        { from: "staff", body: "Hello, go to your account, then settings and profile, and enter the new address there. We'll send a verification link to it, and once you click, all messages will go to the new address. For security we'll also notify the old one." },
        { from: "customer", body: "Done, the link arrived and it's working. Thanks." },
      ],
    },
    fa: {
      subject: "عوض کردن نشانی ایمیل",
      messages: [
        { from: "customer", body: "سلام، ایمیلم را عوض کرده‌ام ولی هنوز همه‌چیز به ایمیل قدیمی می‌رود. حسابم را چطور به‌روز کنم؟" },
        { from: "staff", body: "سلام، از حساب کاربری‌تان به تنظیمات و بعد مشخصات بروید و نشانی جدید را وارد کنید. برای آن لینک تأیید می‌فرستیم و بعد از زدن لینک، همه‌چیز به نشانی تازه می‌رود. به دلایل امنیتی به نشانی قدیمی هم اطلاع می‌دهیم." },
        { from: "customer", body: "انجام شد، لینک رسید و کار می‌کند. ممنون." },
      ],
    },
  },
  {
    topic: "general",
    priority: "normal",
    en: {
      subject: "Using a gift card for the deposit",
      messages: [
        { from: "customer", body: "Hello, I was given a gift card. Can I use it to pay the deposit, and what happens to any balance left on it?" },
        { from: "staff", body: "Hello, lovely gift. Yes, enter the code in the payment step and it will be applied to what you owe. If the card is worth more than the deposit, the rest stays on it for later payments. If it's worth less, you can pay the difference by another method." },
        { from: "customer", body: "Can I use it for the balance later too?" },
        { from: "staff", body: "Yes, as long as the card hasn't expired. You'll see the remaining value in your account, and you can apply it to any later payment on the same booking or a new one." },
      ],
    },
    fa: {
      subject: "استفاده از کارت هدیه برای بیعانه",
      messages: [
        { from: "customer", body: "سلام، یک کارت هدیه گرفته‌ام. می‌شود برای بیعانه استفاده کنم؟ باقی‌ماندهٔ آن چه می‌شود؟" },
        { from: "staff", body: "سلام، هدیهٔ خوبی است. بله، کد را در مرحلهٔ پرداخت وارد کنید تا از مبلغ بدهی کم شود. اگر ارزش کارت بیشتر از بیعانه باشد، باقی‌مانده برای پرداخت‌های بعدی روی کارت می‌ماند و اگر کمتر باشد، تفاوت را با روش دیگری می‌پردازید." },
        { from: "customer", body: "برای باقی‌ماندهٔ رزرو هم بعداً می‌شود استفاده کرد؟" },
        { from: "staff", body: "بله، به شرط اینکه کارت منقضی نشده باشد. ارزش باقی‌مانده را در حساب‌تان می‌بینید و می‌توانید برای هر پرداخت بعدی، در همین رزرو یا رزرو جدید، از آن استفاده کنید." },
      ],
    },
  },
]
