/**
 * Every photo slot (brief §6.1): the 252 ids the seed points at (`scripts/seed/photo-slots.json`) plus the 32 the later phases
 * will name (`hero-n`, `auth-*`, `about-n`, `deal-n`, `system-*`). Queries are the editor's brief: the place and the subject, most
 * specific first, separated by `|`. The fetch script runs them in order and merges the candidates.
 *
 * A slot's alt text is NOT here: it is written after the picture is chosen and looked at, because an alt says what the
 * picture really shows (`scripts/images/images.lock.json`).
 */

export type Orientation = "landscape" | "portrait" | "any"
export type Category = "destinations" | "heroes" | "styles" | "stays" | "activities" | "journal" | "auth" | "about" | "deals" | "system"

export type Slot = {
  id: string
  category: Category
  queries: string[]
  orientation: Orientation
  /** Smallest source width worth keeping. Heroes 2400 (brief §6.3), the rest 1600. */
  minWidth: number
  /** Widest stored file. */
  maxWidth: number
  /** Destination slots only: words that must appear in a fallback result's title, description or categories. */
  place?: string[]
}

const split = (s: string) => s.split("|").map((q) => q.trim()).filter(Boolean)

/** [slug, search name, cover, landmark, street, food, nature, aerial] */
const DESTINATIONS: [string, string, string, string, string, string, string, string][] = [
  ["amalfi-coast", "Amalfi Coast", "Positano Amalfi Coast view|Amalfi Coast Positano houses cliff", "Duomo di Amalfi cathedral|Villa Rufolo Ravello terrace", "Positano street stairs|Ravello alley|Amalfi old town street", "Sfogliatella Neapolitan pastry|Spaghetti alle vongole|Amalfi lemons sfusato", "Sentiero degli Dei Path of the Gods|Amalfi Coast cliffs sea Furore", "Amalfi aerial view|Positano from above|Atrani aerial"],
  ["bali", "Bali", "Pura Ulun Danu Bratan temple lake|Jatiluwih rice terraces", "Tirta Empul temple|Uluwatu Temple cliff|Pura Taman Ayun", "Ubud street Bali|Bali canang sari offerings street|Ubud market", "Nasi campur Bali|Babi guling|Satay lilit Bali", "Mount Batur sunrise|Sidemen valley rice fields|Tegalalang rice terrace", "Bali rice terraces aerial|Mount Batur aerial|Tanah Lot aerial"],
  ["banff", "Banff", "Moraine Lake Valley of the Ten Peaks|Lake Louise Banff", "Peyto Lake Icefields Parkway|Banff Avenue Cascade Mountain", "Banff Avenue street|Banff town main street", "Poutine|Bison burger Alberta|Beaver tail pastry", "Johnston Canyon Lower Falls|Vermilion Lakes Banff sunrise", "Lake Louise aerial|Banff aerial view|Bow Valley aerial"],
  ["cairo-giza", "Cairo", "Pyramids of Giza Sphinx|Giza pyramids sunset camel", "Great Sphinx of Giza|Citadel of Saladin Muhammad Ali Mosque|Sultan Hassan Mosque Cairo", "Khan el-Khalili bazaar|Al-Muizz Street Cairo", "Koshari Egyptian dish|Ful medames|Egyptian ta'amiya falafel", "Nile felucca sunset Cairo|Saqqara Step Pyramid desert", "Giza pyramids aerial|Cairo skyline aerial Nile"],
  ["cape-town", "Cape Town", "Table Mountain Cape Town|Table Mountain from Bloubergstrand", "Cape Point lighthouse|Cape of Good Hope sign|Robben Island", "Bo-Kaap colourful houses Cape Town|Bo-Kaap street", "Bobotie|Cape Malay curry|Gatsby sandwich Cape Town|braai South Africa", "Boulders Beach penguins|Chapman's Peak Drive|Camps Bay beach", "Cape Town aerial Table Mountain|V&A Waterfront aerial Lion's Head"],
  ["cappadocia", "Cappadocia", "Cappadocia hot air balloons Göreme|Göreme balloons sunrise", "Uçhisar Castle|Göreme Open-Air Museum|Devrent Valley fairy chimneys", "Göreme village street|Avanos pottery", "Testi kebab|Turkish manti|Gözleme|Turkish village breakfast", "Rose Valley Cappadocia|Love Valley Cappadocia|Ihlara Valley", "Cappadocia aerial|Göreme from above|Cappadocia balloons aerial"],
  ["dubai", "Dubai", "Dubai skyline Burj Khalifa dusk|Dubai Marina skyline", "Burj Khalifa|Dubai Frame|Sheikh Zayed Grand Mosque", "Al Fahidi Historical Neighbourhood|Dubai Creek abra|Dubai Gold Souk", "Arabic mezze|Shawarma|Luqaimat Emirati|Machboos", "Dubai desert dunes sunset|Dubai Desert Conservation Reserve", "Dubai aerial Palm Jumeirah|Downtown Dubai aerial"],
  ["ha-long-bay", "Ha Long Bay", "Ha Long Bay limestone karsts|Ha Long Bay junk boat", "Sung Sot Cave|Ti Top Island Ha Long Bay|Cua Van floating fishing village", "Cát Bà town street|Ha Long Bay fishing village|Hanoi Old Quarter street", "Chả mực Hạ Long|Vietnamese seafood|Phở|Bánh cuốn", "Lan Ha Bay kayaking|Cat Ba National Park", "Ha Long Bay aerial|Bai Tu Long Bay aerial"],
  ["iceland", "Iceland", "Kirkjufell mountain Iceland|Skógafoss|Seljalandsfoss", "Hallgrímskirkja Reykjavík|Gullfoss|Þingvellir", "Reykjavík colourful houses street|Laugavegur Reykjavík", "Kjötsúpa Icelandic lamb soup|Icelandic hot dog|Skyr|Plokkfiskur", "Jökulsárlón glacier lagoon|Reynisfjara black sand beach|Strokkur geysir", "Iceland aerial|Reykjavík aerial view|Iceland highlands aerial"],
  ["isfahan", "Isfahan", "Naqsh-e Jahan Square Isfahan|Shah Mosque Isfahan Imam Mosque", "Sheikh Lotfollah Mosque dome|Si-o-se-pol bridge|Ali Qapu Palace", "Isfahan Qeysarieh bazaar|Naqsh-e Jahan bazaar copper|Isfahan bazaar", "Beryani Isfahan|Gaz Isfahan nougat|Persian food Isfahan", "Zayandeh Rud river Isfahan|Khaju Bridge|Chehel Sotoun pool garden", "Naqsh-e Jahan Square aerial|Isfahan aerial view|Isfahan from Soffeh mountain"],
  ["istanbul", "Istanbul", "Istanbul skyline Galata Bridge sunset|Sultanahmet Hagia Sophia Blue Mosque", "Hagia Sophia|Süleymaniye Mosque|Topkapı Palace courtyard", "Grand Bazaar Istanbul|Balat Istanbul colourful street|İstiklal Avenue tram", "Turkish breakfast|Balık ekmek Eminönü|Turkish baklava|Simit Istanbul", "Bosphorus ferry Istanbul|Princes' Islands|Bosphorus sunset", "Istanbul aerial Bosphorus|Galata Tower view Golden Horn"],
  ["kerala", "Kerala", "Alleppey backwaters houseboat|Kerala backwaters", "Chinese fishing nets Fort Kochi|Mattancherry Palace|Jew Town Mattancherry", "Fort Kochi street|Mattancherry spice market|Kochi street Kerala", "Kerala sadhya banana leaf|Appam stew|Kerala fish curry", "Munnar tea plantation|Periyar Lake|Varkala cliff beach", "Alappuzha backwaters aerial|Munnar aerial tea"],
  ["kyoto", "Kyoto", "Fushimi Inari Taisha torii|Kinkaku-ji Kyoto", "Kiyomizu-dera|Kinkaku-ji golden pavilion|Ginkaku-ji", "Gion Hanamikoji street Kyoto|Pontocho alley|Ninenzaka Sannenzaka", "Kaiseki|Nishiki Market Kyoto|Wagashi matcha Kyoto|Obanzai Kyoto", "Arashiyama bamboo grove|Kyoto autumn leaves Eikando|Philosopher's Path", "Kyoto aerial|Kyoto skyline Kyoto Tower|Kyoto view from Kiyomizu-dera"],
  ["maasai-mara", "Maasai Mara", "Maasai Mara acacia sunset savanna|Maasai Mara lion", "Mara River wildebeest crossing|Maasai Mara migration", "Maasai village boma|Maasai manyatta Kenya", "Nyama choma Kenya|Ugali sukuma wiki|Kenyan food", "Maasai Mara elephants|Maasai Mara giraffe acacia|Maasai Mara savanna", "Maasai Mara aerial|Maasai Mara hot air balloon|Great Migration aerial"],
  ["machu-picchu", "Machu Picchu", "Machu Picchu sunrise Huayna Picchu|Machu Picchu Peru", "Sacsayhuamán|Ollantaytambo ruins|Qorikancha Cusco", "Cusco Plaza de Armas|Cusco San Blas street|Hatunrumiyoc street Cusco", "Ceviche Peru|Lomo saltado|Peruvian potatoes variety", "Maras salt ponds|Moray terraces|Sacred Valley Peru", "Machu Picchu aerial|Cusco aerial view|Ollantaytambo from above"],
  ["maldives", "Maldives", "Maldives overwater villas lagoon|Maldives beach turquoise", "Hukuru Miskiy Malé Friday Mosque|Malé Maldives Islamic Centre", "Maafushi island street|Malé street Maldives|Maldives local island", "Garudhiya Maldivian fish soup|Mas huni|Maldivian food hedhikaa", "Maldives manta ray|Maldives coral reef snorkeling|Maldives sandbank", "Maldives aerial atoll|Maldives aerial island"],
  ["marrakech", "Marrakech", "Jemaa el-Fnaa square|Koutoubia Mosque Marrakech sunset", "Bahia Palace Marrakech|Ben Youssef Madrasa|Majorelle Garden", "Marrakech souk|Marrakech medina alley|Marrakech spice souk", "Moroccan tagine|Moroccan mint tea|Jemaa el-Fnaa food stalls|Moroccan couscous", "Imlil High Atlas|Ourika Valley|Agafay desert", "Marrakech aerial medina|Marrakech rooftops"],
  ["new-york", "New York", "Manhattan skyline|Brooklyn Bridge sunset", "Statue of Liberty|Brooklyn Bridge|Empire State Building", "New York street yellow cab|Brooklyn brownstone street|SoHo cast iron street", "New York pizza slice|New York bagel lox|Hot dog cart New York|Pastrami sandwich", "Central Park autumn|Bethesda Terrace Central Park|High Line park", "Manhattan aerial|Midtown Manhattan from Top of the Rock"],
  ["norwegian-fjords", "Norwegian fjords", "Geirangerfjord|Nærøyfjord", "Bryggen Bergen|Stegastein viewpoint|Flåm Railway", "Bergen Bryggen street|Flåm village|Ålesund Art Nouveau street", "Norwegian waffles|Norwegian salmon dish|Fiskesuppe Norway|Open sandwich smørbrød", "Preikestolen|Trolltunga|Nærøyfjord kayak", "Geirangerfjord aerial|Norwegian fjord aerial"],
  ["paris", "Paris", "Eiffel Tower Paris sunset|Eiffel Tower Trocadéro", "Louvre Pyramid|Notre-Dame de Paris|Musée d'Orsay clock", "Montmartre street Paris|Le Marais street|Paris Haussmann street café", "Croissant boulangerie Paris|French macarons|Paris café terrace|Baguette Paris", "Jardin du Luxembourg|Seine river Paris|Jardin des Tuileries", "Paris aerial|Paris view from Montmartre|Paris view from Eiffel Tower"],
  ["patagonia", "Patagonia", "Torres del Paine|Fitz Roy Laguna de los Tres", "Perito Moreno Glacier|Base of the Towers Torres del Paine", "Puerto Natales|El Chaltén town|Patagonia estancia gaucho", "Patagonia chilena cordero al palo|Asado de cordero a lo magallánico|asado cordero al palo", "Grey Glacier Torres del Paine|Los Cuernos Torres del Paine|Lago Pehoé", "Torres del Paine aerial|Perito Moreno aerial|Patagonia aerial"],
  ["petra", "Petra", "Petra Treasury Al-Khazneh|Al-Khazneh Petra Jordan", "Petra Monastery Ad Deir|Petra Royal Tombs|Petra Roman Theatre", "Petra Siq|Little Petra Siq al-Barid|Petra Street of Facades", "Mansaf Jordanian|Jordanian falafel hummus|Zarb Bedouin Jordan|Jordanian mezze", "Wadi Rum desert|Wadi Rum sunset", "Petra aerial|Wadi Rum aerial"],
  ["queenstown", "Queenstown", "Queenstown Lake Wakatipu Remarkables|Queenstown from Bob's Peak", "Milford Sound Mitre Peak|Kawarau Gorge Bridge", "Arrowtown autumn street|Queenstown town centre", "Pavlova New Zealand|Hāngī|New Zealand flat white|Green-lipped mussels", "Milford Sound|Glenorchy Lake Wakatipu|Routeburn Track", "Queenstown aerial|Lake Wakatipu aerial|Milford Sound aerial"],
  ["rajasthan", "Rajasthan", "Amber Fort Jaipur|Hawa Mahal Jaipur", "Hawa Mahal|Jantar Mantar Jaipur|City Palace Jaipur|Nahargarh Fort", "Jaipur bazaar|Johari Bazaar Jaipur|Bagru block printing", "Dal baati churma|Rajasthani thali|Pyaaz kachori|Jaipur lassi", "Thar Desert camel dunes Jaisalmer|Maota Lake Amber|Pushkar Lake", "Jaipur aerial|Amber Fort aerial|Jodhpur blue city aerial"],
  ["santorini", "Santorini", "Oia Santorini sunset|Oia blue domes", "Fira Santorini caldera|Akrotiri archaeological site|Three Bells of Fira", "Oia street Santorini|Pyrgos Santorini village|Santorini whitewashed alley", "Greek salad Santorini|Santorini fava|Tomatokeftedes|Greek meze Santorini", "Red Beach Santorini|Nea Kameni volcano|Santorini caldera cruise", "Santorini aerial|Oia aerial|Fira aerial"],
  ["shiraz", "Shiraz", "Nasir al-Mulk Mosque Shiraz|Pink Mosque Shiraz", "Persepolis|Naqsh-e Rostam|Eram Garden Shiraz", "Vakil Bazaar Shiraz|Vakil Mosque Shiraz|Shiraz bazaar", "Faloodeh Shirazi|Persian rice kebab|Shirazi salad|Persian food Shiraz", "Eram Garden|Maharloo lake pink|Pasargadae|Quran Gate Shiraz", "Shiraz aerial|Persepolis aerial|Shiraz view from Quran Gate"],
  ["sydney", "Sydney", "Sydney Opera House Harbour Bridge|Sydney Harbour sunrise", "Sydney Opera House|Sydney Harbour Bridge", "The Rocks Sydney|Paddington Sydney terrace|Circular Quay Sydney", "Meat pie Australia|Sydney Fish Market|Avocado toast brunch|Lamington", "Bondi Beach|Bondi to Coogee walk|Three Sisters Blue Mountains", "Sydney aerial|Sydney Harbour aerial|Bondi aerial"],
  ["swiss-alps", "Swiss Alps", "Matterhorn Zermatt|Lauterbrunnen valley Staubbach", "Jungfraujoch|Matterhorn Gornergrat|Harder Kulm Interlaken", "Zermatt street|Grindelwald village|Interlaken Höheweg", "Swiss cheese fondue|Raclette|Rösti|Swiss chocolate", "Lauterbrunnen valley|Lake Brienz|Eiger Grindelwald", "Interlaken aerial|Swiss Alps aerial|Aletsch Glacier aerial"],
  ["tokyo", "Tokyo", "Tokyo skyline Tokyo Tower|Shibuya Crossing", "Senso-ji Kaminarimon|Meiji Jingu torii|Tokyo Skytree", "Shibuya Crossing|Nakameguro canal|Yanaka Ginza|Omoide Yokocho", "Sushi Tokyo|Ramen Tokyo|Tsukiji Outer Market|Takoyaki", "Shinjuku Gyoen|Chidorigafuchi cherry blossoms|Kamakura Great Buddha", "Tokyo aerial night|Tokyo skyline Mount Fuji|Tokyo Tower aerial"],
  ["yazd", "Yazd", "Yazd skyline mosque minarets|Jameh Mosque of Yazd", "Amir Chakhmaq Complex|Yazd Atash Behram fire temple", "Yazd old town alley adobe|Yazd windcatchers|Yazd Fahadan", "Baghali ghatogh Yazd|Yazd Qottab pastry|Persian food Yazd", "Kavir desert Iran dunes|Kharanaq|Yazd Towers of Silence", "Yazd aerial|Towers of Silence Yazd aerial|Yazd old city rooftops"],
  ["zanzibar", "Zanzibar", "Zanzibar Nungwi beach dhow|Stone Town Zanzibar", "Stone Town Forodhani|House of Wonders Stone Town|Zanzibar carved door", "Stone Town street|Darajani market Zanzibar|Stone Town alley", "Zanzibar pizza Forodhani|Zanzibar spices|Zanzibar seafood|Urojo Zanzibar", "Jozani forest red colobus|Mnemba Atoll|Zanzibar beach palm", "Zanzibar aerial|Nungwi aerial|Zanzibar sandbank aerial"],
]

export const DESTINATION_SLOTS = ["cover", "landmark", "street", "food", "nature", "aerial"] as const

const slot = (id: string, category: Category, queries: string, extra: Partial<Slot> = {}): Slot => ({
  id,
  category,
  queries: split(queries),
  orientation: "landscape",
  minWidth: category === "heroes" ? 2400 : 1600,
  maxWidth: category === "heroes" ? 2400 : 1600,
  ...extra,
})

/** The words of a destination's name that a result must carry to count, without accents ( "Hạ Long" is "ha long"). */
const ALIASES: Record<string, string[]> = {
  "ha long bay": ["halong", "ha long", "ha-long", "cat ba", "lan ha", "bai tu long"],
  "norwegian fjords": ["norway", "norwegian", "fjord", "geiranger", "bergen", "flam", "naeroy"],
  "swiss alps": ["switzerland", "swiss", "zermatt", "interlaken", "lauterbrunnen", "matterhorn", "jungfrau", "grindelwald"],
  "cape town": ["cape town", "table mountain", "cape point", "robben island", "bo-kaap", "boulders", "south africa"],
  "new york": ["new york", "manhattan", "brooklyn"],
  "maasai mara": ["mara", "maasai", "masai", "kenya", "serengeti"],
  "machu picchu": ["machu picchu", "cusco", "cuzco", "peru", "ollantaytambo", "sacred valley"],
  "cairo": ["cairo", "giza", "egypt", "saqqara", "nile"],
  "amalfi coast": ["amalfi", "positano", "ravello", "campania", "atrani", "praiano", "cetara"],
  "rajasthan": ["rajasthan", "jaipur", "amber", "amer", "jodhpur", "jaisalmer", "pushkar", "udaipur", "india"],
  "kerala": ["kerala", "kochi", "cochin", "alleppey", "alappuzha", "munnar", "periyar", "varkala"],
  "bali": ["bali", "ubud", "uluwatu", "batur", "indonesia"],
}
const placeTerms = (name: string) => ALIASES[name.toLowerCase()] ?? [name.toLowerCase()]

const slots: Slot[] = []

for (const [slug, name, ...six] of DESTINATIONS) {
  DESTINATION_SLOTS.forEach((kind, i) => {
    const fallback = kind === "cover" ? `${name} landscape` : kind === "aerial" ? `${name} aerial view` : `${name} ${kind}`
    slots.push(slot(`dest-${slug}-${kind}`, "destinations", `${six[i]}|${fallback}`, { place: placeTerms(name) }))
  })
}

const HEROES: [string, string][] = [
  ["hero-1", "Cappadocia balloons sunrise Göreme|Cappadocia hot air balloons panorama"],
  ["hero-2", "Oia Santorini sunset|Santorini caldera sunset"],
  ["hero-3", "Machu Picchu sunrise|Machu Picchu golden light"],
  ["hero-4", "Naqsh-e Jahan Square Isfahan evening|Imam Mosque Isfahan golden hour"],
  ["hero-5", "Maldives overwater villas sunset|Maldives sunset lagoon"],
  ["hero-6", "Maasai Mara sunset acacia|Serengeti sunset savanna acacia"],
]
for (const [id, q] of HEROES) slots.push(slot(id, "heroes", q))

const STAYS: [string, string][] = [
  ["stay-boutique-1", "boutique hotel room interior|design hotel bedroom"],
  ["stay-boutique-2", "boutique hotel lobby|boutique hotel lounge"],
  ["stay-boutique-3", "boutique hotel courtyard|hotel courtyard garden"],
  ["stay-boutique-4", "boutique hotel terrace|hotel rooftop terrace view"],
  ["stay-camp-1", "luxury safari tent camp|tented camp Africa"],
  ["stay-camp-2", "glamping tent|desert camp tents"],
  ["stay-cruise-1", "river cruise ship Nile|Nile cruise ship"],
  ["stay-cruise-2", "Ha Long Bay cruise junk|junk boat cruise Vietnam"],
  ["stay-cruise-3", "expedition cruise ship|dahabiya Nile sailing"],
  ["stay-guesthouse-1", "traditional guesthouse courtyard|Kashan traditional house hotel courtyard"],
  ["stay-guesthouse-2", "bed and breakfast garden|guesthouse terrace breakfast"],
  ["stay-hotel-1", "hotel building exterior|city hotel facade"],
  ["stay-hotel-2", "hotel lobby interior|hotel bedroom suite"],
  ["stay-hotel-3", "hotel swimming pool terrace|hotel rooftop pool"],
  ["stay-lodge-1", "safari lodge|safari lodge pool Africa"],
  ["stay-lodge-2", "mountain lodge|alpine lodge chalet"],
  ["stay-lodge-3", "Game Lodge Botlierskop|Jaci's Lodge Madikwe|Grumeti River Migration Camp|Honey Badger lodge"],
  ["stay-resort-1", "overwater bungalow resort|overwater villa Maldives"],
  ["stay-resort-2", "resort infinity pool|infinity pool sea view"],
  ["stay-resort-3", "beach resort palm trees|tropical resort beach"],
  ["stay-riad-1", "riad courtyard Marrakech|riad Morocco courtyard fountain"],
  ["stay-riad-2", "riad pool Marrakech|riad rooftop terrace"],
  ["stay-ryokan-1", "ryokan room tatami|ryokan Japan guest room"],
  ["stay-ryokan-2", "Our room at Seikansō Ryokan|Our Japanese-style room Zenkoji shukubo|Shimizuya Ryokan|Matsunoyama Onsen ryokan entrance"],
]
for (const [id, q] of STAYS) slots.push(slot(id, "stays", q))

const ACTIVITIES: [string, string][] = [
  ["activity-balloon-cappadocia", "hot air balloon basket Cappadocia|balloons over Göreme valley"],
  ["activity-balloon-mara", "hot air balloon Maasai Mara|balloon safari Kenya"],
  ["activity-cooking-isfahan", "Cuisine of Iran|Persian cooking|Iranian kitchen"],
  ["activity-desert-night-yazd", "Maranjab Desert|Yazd desert dunes|Iran desert camp night"],
  ["activity-diving-zanzibar", "snorkeling Zanzibar|Mnemba Island|diving Zanzibar"],
  ["activity-felucca-aswan", "felucca Aswan Nile sunset|felucca Nile sailing"],
  ["activity-glacier-hike-iceland", "glacier hiking Sólheimajökull|ice cave Iceland"],
  ["activity-huayna-picchu", "Huayna Picchu stairs|Huayna Picchu view Machu Picchu"],
  ["activity-insurance", "passport and visa travel documents|umbrella rain tropical"],
  ["activity-paragliding-interlaken", "paragliding Interlaken|paragliding Lauterbrunnen"],
  ["activity-perito-moreno-patagonia", "Perito Moreno glacier trekking|Perito Moreno boat"],
  ["activity-spa-bali", "Bali Ubud spa|Bali spa|spa massage"],
  ["activity-sunset-cruise-santorini", "sailboat Santorini caldera|catamaran Santorini sunset"],
  ["activity-tea-ceremony-kyoto", "Japan tea ceremony|tea ceremony|chanoyu"],
  ["activity-transfer", "airport transfer car|safari vehicle Land Cruiser"],
  ["activity-upgrade", "business class cabin|first class suite airplane|hotel suite"],
]
for (const [id, q] of ACTIVITIES) slots.push(slot(id, "activities", q))

const STYLES: [string, string][] = [
  ["style-adventure", "trekking Himalaya mountain|mountaineering ridge Alps|whitewater rafting"],
  ["style-beach", "tropical beach palm trees|beach turquoise water sand"],
  ["style-cultural", "Borobudur temple sunrise|Alhambra courtyard|Blue Mosque interior Istanbul"],
  ["style-family", "family hiking mountain meadow|children beach sand castle|family beach sunset"],
  ["style-honeymoon", "couple beach sunset silhouette|candlelit dinner beach|overwater bungalow sunset"],
  ["style-luxury", "luxury hotel pool terrace sunset|five-star hotel infinity pool|luxury resort villa pool|Burj Al Arab|superyacht sea"],
  ["style-wellness", "yoga beach sunrise|Morning Yoga|spa stones candles|Spa Mood"],
  ["style-wildlife", "lion Serengeti|elephants Amboseli Kilimanjaro|humpback whale breaching"],
]
for (const [id, q] of STYLES) slots.push(slot(id, "styles", q))

const JOURNAL: [string, string][] = [
  ["journal-a-day-in-petra", "Petra Siq light|Petra Monastery steps|Petra Jordan morning"],
  ["journal-applying-for-a-schengen-visa", "passport visa stamp|Schengen visa sticker passport|passport and boarding pass"],
  ["journal-cappadocia-balloons-honestly", "Cappadocia balloons|Göreme balloons dawn|hot air balloons Cappadocia crowd"],
  ["journal-eating-in-istanbul-by-neighbourhood", "Istanbul street food Karaköy|Istanbul Spice Bazaar|Istanbul fish sandwich"],
  ["journal-great-migration-month-by-month", "wildebeest migration Mara River|wildebeest herd Serengeti"],
  ["journal-how-to-read-a-cancellation-policy", "pen and map travel planning|travel planning desk map|contract signing pen"],
  ["journal-iceland-winter-or-summer", "Iceland northern lights|Iceland midnight sun|Iceland winter landscape"],
  ["journal-inca-trail-and-altitude-packing", "Inca Trail hikers|Dead Woman's Pass Inca Trail|hiking backpack gear"],
  ["journal-kyoto-autumn-colours-and-when-to-see-them", "Kyoto autumn maple Eikando|Tofuku-ji autumn|Kyoto autumn leaves temple"],
  ["journal-maldives-on-a-sensible-budget", "Maafushi|Maldives local island|Maldives guesthouse beach"],
  ["journal-small-group-or-private", "small group tour minibus landscape|hiking group mountain trail|tour guide pointing landscape"],
  ["journal-street-food-in-marrakech", "Jemaa el-Fnaa food stalls night|Marrakech street food|Marrakech snail soup stall"],
  ["journal-swiss-alps-with-children", "Swiss Alps meadow cows hiking|Swiss alpine cows bells|toboggan run Switzerland"],
  ["journal-the-first-hour-after-landing", "airport arrivals hall|airplane window wing sunrise|airport baggage claim"],
  ["journal-the-persian-table-in-shiraz", "Persische Küche Hauptspeisen|Khoresht-e fesenjan|Abgoosht dizi|Iranian omelet"],
  ["journal-three-days-in-isfahan", "Si-o-se-pol night|Khaju Bridge evening|Isfahan Imam Mosque evening"],
  ["journal-what-a-tour-designer-does", "old map table|globe desk|travel planning map|world map desk"],
  ["journal-yazd-qanats-and-the-desert-city", "Yazd qanat water|Dolat Abad Garden windcatcher|Yazd old city"],
]
for (const [id, q] of JOURNAL) slots.push(slot(id, "journal", q))

const AUTH: [string, string][] = [
  ["auth-login", "Seceda|Dolomites sunrise|Alpe di Siusi sunrise"],
  ["auth-register", "Antelope Canyon light|Zion canyon light"],
  ["auth-forgot-password", "misty mountains Japan fog|foggy forest path morning"],
  ["auth-reset-password", "sea of clouds sunrise mountain|sunrise above clouds"],
  ["auth-verify-email", "Provence lavender field|lavender field sunset"],
  ["auth-two-factor", "Milky Way desert night|night sky stars desert"],
]
for (const [id, q] of AUTH) slots.push(slot(id, "auth", q, { orientation: "any" }))

const ABOUT: [string, string][] = [
  ["about-1", "map table hands|reading a map|travellers map|atlas"],
  ["about-2", "trekking guide Himalaya|trekkers ridge|mountain guide"],
  ["about-3", "camel caravan desert|Wadi Rum camel caravan"],
  ["about-4", "tent camp dusk lantern|campfire tent night"],
  ["about-5", "4x4 vehicle desert track|Land Cruiser safari road"],
  ["about-6", "vintage compass|antique globe|compass map"],
]
for (const [id, q] of ABOUT) slots.push(slot(id, "about", q))

const DEALS: [string, string][] = [
  ["deal-1", "Zermatt winter|Grindelwald winter snow village|Alps village snow chalet|Swiss village winter"],
  ["deal-2", "Greek island summer beach|Mediterranean island summer boat"],
  ["deal-3", "Kyoto autumn foliage temple|Kyoto autumn Kiyomizu-dera"],
  ["deal-4", "Keukenhof tulips|tulip fields Netherlands"],
  ["deal-5", "cherry blossoms Japan spring|sakura Tokyo spring"],
  ["deal-6", "northern lights Norway Tromsø|aurora borealis lake reflection"],
  ["deal-7", "Maasai Mara dry season safari|Amboseli elephants Kilimanjaro"],
  ["deal-8", "Christmas market Europe|Strasbourg Christmas market"],
]
for (const [id, q] of DEALS) slots.push(slot(id, "deals", q))

const SYSTEM: [string, string][] = [
  ["system-404", "Sahara dunes Merzouga|sand dunes desert sunrise|Rub al Khali dunes"],
  ["system-500", "foggy mountain road|misty valley mountains"],
  ["system-maintenance", "compass on map|antique compass|ship wheel helm"],
  ["system-coming-soon", "sunrise horizon sea|dawn sea horizon boat"],
  ["system-offline", "lighthouse night|lighthouse coast dusk"],
  ["system-empty", "empty beach footprints|open road desert"],
]
for (const [id, q] of SYSTEM) slots.push(slot(id, "system", q))

export const SLOTS: Slot[] = slots
export const SLOT_BY_ID = new Map(slots.map((s) => [s.id, s]))
