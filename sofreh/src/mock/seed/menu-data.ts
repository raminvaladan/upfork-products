/**
 * The sample menu: 8 categories, 46 dishes, bilingual. Prices are USD cents; the seed converts them
 * when the store currency is not USD. Recipes reference ingredients in inventory-data.ts.
 */
import type { Allergen, Badge, CategoryKey, Course, DietTag, Localized } from "@/mock/types";

export type CategoryDef = {
  id: string;
  key: CategoryKey;
  name: Localized;
  description: Localized;
  icon: string;
  angle: number;
  station: string;
  course: Course;
  heroItem: string;
  channels?: ("dine_in" | "takeaway" | "delivery" | "qr")[];
};

export const categoryDefs: CategoryDef[] = [
  {
    id: "burgers",
    key: "burgers",
    name: { en: "Burgers", fa: "برگر" },
    description: { en: "Fresh-ground beef, brioche and house sauces", fa: "گوشت تازه‌چرخ‌شده، نان بریوش و سس‌های خانگی" },
    icon: "Sandwich",
    angle: 15,
    station: "grill",
    course: "main",
    heroItem: "double-smash-burger",
  },
  {
    id: "pizza",
    key: "pizza",
    name: { en: "Pizza", fa: "پیتزا" },
    description: { en: "Slow-proofed dough from a blistering-hot oven", fa: "خمیر با تخمیر آرام، پخته در تنور داغ" },
    icon: "Pizza",
    angle: 70,
    station: "pizza",
    course: "main",
    heroItem: "pepperoni-hot-honey",
  },
  {
    id: "grill",
    key: "grill",
    name: { en: "Grill & Kebab", fa: "کباب و گریل" },
    description: { en: "Charcoal kebabs with saffron rice and grilled tomato", fa: "کباب روی زغال با برنج زعفرانی و گوجهٔ کبابی" },
    icon: "Flame",
    angle: 45,
    station: "grill",
    course: "main",
    heroItem: "saffron-joojeh",
  },
  {
    id: "bowls",
    key: "bowls",
    name: { en: "Bowls & Salads", fa: "سالاد و بول" },
    description: { en: "Crisp, bright and built to order", fa: "تازه، خوش‌رنگ و آماده به سفارش شما" },
    icon: "Salad",
    angle: 50,
    station: "cold",
    course: "starter",
    heroItem: "quinoa-power-bowl",
  },
  {
    id: "pasta",
    key: "pasta",
    name: { en: "Pasta", fa: "پاستا" },
    description: { en: "Silky sauces, finished in the pan", fa: "سس‌های لطیف، تمام‌شده در تابه" },
    icon: "Soup",
    angle: 45,
    station: "hot",
    course: "main",
    heroItem: "chicken-alfredo",
  },
  {
    id: "sides",
    key: "sides",
    name: { en: "Sides & Starters", fa: "پیش‌غذا و ساید" },
    description: { en: "For the table, or for yourself", fa: "برای کل میز، یا فقط برای خودتان" },
    icon: "Popcorn",
    angle: 35,
    station: "fryer",
    course: "starter",
    heroItem: "truffle-fries",
  },
  {
    id: "desserts",
    key: "desserts",
    name: { en: "Desserts", fa: "دسر" },
    description: { en: "Saffron, pistachio and a little chocolate", fa: "زعفران، پسته و کمی شکلات" },
    icon: "IceCreamCone",
    angle: 30,
    station: "pastry",
    course: "dessert",
    heroItem: "chocolate-lava-cake",
  },
  {
    id: "drinks",
    key: "drinks",
    name: { en: "Drinks", fa: "نوشیدنی" },
    description: { en: "House doogh, fresh lemonade and cold coffee", fa: "دوغ خانگی، لیموناد تازه و قهوهٔ سرد" },
    icon: "CupSoda",
    angle: 10,
    station: "bar",
    course: "drink",
    heroItem: "fresh-lemonade",
  },
];

export type ItemDef = {
  id: string;
  cat: CategoryKey;
  en: string;
  fa: string;
  dEn: string;
  dFa: string;
  price: number;
  diet: DietTag[];
  allergens: Allergen[];
  station: string;
  min: number;
  badges?: Badge[];
  spice?: 0 | 1 | 2 | 3;
  groups: string[];
  course?: Course;
  kcal: number;
  recipe: [ingredient: string, qty: number][];
};

const M: DietTag[] = ["contains_meat"];
const MH: DietTag[] = ["contains_meat", "halal"];
const V: DietTag[] = ["vegetarian"];
const VG: DietTag[] = ["vegan", "vegetarian"];

export const itemDefs: ItemDef[] = [
  // ── Burgers ──
  { id: "smoked-brisket-burger", cat: "burgers", en: "Smoked Brisket Burger", fa: "برگر بریسکت دودی", dEn: "Twelve-hour smoked brisket, aged cheddar and pickled onion on brioche", dFa: "بریسکت دودی دوازده‌ساعته، چدار کهنه و پیاز ترشی روی نان بریوش", price: 1290, diet: M, allergens: ["gluten", "milk", "eggs", "mustard"], station: "grill", min: 12, badges: ["chef"], groups: ["bun", "burger-extras", "doneness"], kcal: 860, recipe: [["brisket", 0.18], ["brioche", 1], ["cheddar", 0.03], ["onion", 0.03], ["lettuce", 0.02]] },
  { id: "double-smash-burger", cat: "burgers", en: "Double Smash Burger", fa: "دبل اسمش برگر", dEn: "Two crispy-edged patties, melted cheese, pickles and house sauce", dFa: "دو پتی با لبه‌های ترد، پنیر آب‌شده، خیارشور و سس مخصوص خانه", price: 1150, diet: M, allergens: ["gluten", "milk", "eggs", "mustard"], station: "grill", min: 10, badges: ["bestseller"], groups: ["bun", "burger-extras", "doneness"], kcal: 940, recipe: [["beef-mince", 0.2], ["brioche", 1], ["cheddar", 0.04], ["onion", 0.02], ["lettuce", 0.015]] },
  { id: "crispy-chicken-burger", cat: "burgers", en: "Crispy Chicken Burger", fa: "برگر مرغ سوخاری", dEn: "Buttermilk-fried chicken thigh, slaw and a smoky mayo", dFa: "مرغ سوخاری خوابانده در دوغ، کلم‌سالاد و مایونز دودی", price: 990, diet: M, allergens: ["gluten", "eggs", "milk"], station: "grill", min: 11, groups: ["bun", "burger-extras", "spice-level"], kcal: 780, recipe: [["chicken-breast", 0.16], ["brioche", 1], ["flour", 0.03], ["eggs", 1], ["lettuce", 0.02]] },
  { id: "mushroom-swiss-burger", cat: "burgers", en: "Mushroom & Swiss Burger", fa: "برگر قارچ و پنیر سوئیسی", dEn: "Seared beef, garlic-thyme mushrooms and nutty Swiss cheese", dFa: "گوشت سرخ‌شده، قارچ با سیر و آویشن و پنیر سوئیسی خوش‌عطر", price: 1120, diet: M, allergens: ["gluten", "milk", "eggs"], station: "grill", min: 11, groups: ["bun", "burger-extras", "doneness"], kcal: 820, recipe: [["beef-mince", 0.16], ["brioche", 1], ["mushroom", 0.06], ["cheddar", 0.03]] },
  { id: "halloumi-garden-burger", cat: "burgers", en: "Halloumi Garden Burger", fa: "برگر سبزیجات و حلومی", dEn: "Grilled halloumi, roasted peppers, rocket and walnut pesto", dFa: "حلومی گریل‌شده، فلفل کبابی، روکولا و پستوی گردو", price: 950, diet: V, allergens: ["gluten", "milk", "nuts"], station: "grill", min: 9, badges: ["new"], groups: ["bun", "burger-extras"], kcal: 690, recipe: [["halloumi", 0.1], ["brioche", 1], ["tomato", 0.04], ["lettuce", 0.03]] },
  { id: "jalapeno-fire-burger", cat: "burgers", en: "Jalapeño Fire Burger", fa: "برگر تند هالاپینو", dEn: "Pepper-jack, charred jalapeños and a chipotle glaze. It bites back", dFa: "پنیر فلفلی، هالاپینوی کبابی و سس چیپوتله؛ واقعاً تند است", price: 1080, diet: M, allergens: ["gluten", "milk", "eggs"], station: "grill", min: 10, spice: 3, groups: ["bun", "burger-extras", "doneness"], kcal: 880, recipe: [["beef-mince", 0.16], ["brioche", 1], ["jalapeno", 0.03], ["cheddar", 0.03]] },
  // ── Pizza ──
  { id: "margherita", cat: "pizza", en: "Margherita", fa: "پیتزا مارگاریتا", dEn: "Plum tomato, fior di latte, basil and good olive oil", dFa: "گوجهٔ تازه، موتزارلای تازه، ریحان و روغن زیتون مرغوب", price: 1100, diet: V, allergens: ["gluten", "milk"], station: "pizza", min: 9, groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 820, recipe: [["flour", 0.18], ["mozzarella", 0.12], ["tomato", 0.1], ["herbs", 0.005]] },
  { id: "pepperoni-hot-honey", cat: "pizza", en: "Pepperoni Hot Honey", fa: "پیتزا پپرونی با عسل تند", dEn: "Beef pepperoni cups, mozzarella and a drizzle of chilli honey", dFa: "پپرونی گوساله، موتزارلا و کمی عسل با فلفل تند", price: 1350, diet: M, allergens: ["gluten", "milk"], station: "pizza", min: 10, spice: 1, badges: ["bestseller"], groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 980, recipe: [["flour", 0.18], ["mozzarella", 0.12], ["pepperoni", 0.06], ["tomato", 0.08]] },
  { id: "truffle-funghi", cat: "pizza", en: "Truffle Funghi", fa: "پیتزا قارچ و ترافل", dEn: "Wild mushrooms, truffle cream, thyme and shaved parmesan", dFa: "قارچ‌های وحشی، خامهٔ ترافل، آویشن و پارمزان رنده‌شده", price: 1490, diet: V, allergens: ["gluten", "milk"], station: "pizza", min: 11, badges: ["chef"], groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 910, recipe: [["flour", 0.18], ["mozzarella", 0.1], ["mushroom", 0.1], ["parmesan", 0.01], ["cream", 0.03]] },
  { id: "bbq-chicken-pizza", cat: "pizza", en: "BBQ Chicken", fa: "پیتزا مرغ باربیکیو", dEn: "Smoky barbecue base, roast chicken, red onion and coriander", dFa: "سس باربیکیوی دودی، مرغ تنوری، پیاز قرمز و گشنیز", price: 1320, diet: M, allergens: ["gluten", "milk"], station: "pizza", min: 11, groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 940, recipe: [["flour", 0.18], ["mozzarella", 0.1], ["chicken-breast", 0.08], ["onion", 0.03]] },
  { id: "garden-veggie-pizza", cat: "pizza", en: "Garden Veggie", fa: "پیتزا سبزیجات", dEn: "Peppers, olives, mushrooms, red onion and cherry tomatoes", dFa: "فلفل دلمه، زیتون، قارچ، پیاز قرمز و گوجه‌گیلاسی", price: 1200, diet: V, allergens: ["gluten", "milk"], station: "pizza", min: 10, groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 790, recipe: [["flour", 0.18], ["mozzarella", 0.1], ["tomato", 0.06], ["mushroom", 0.04], ["onion", 0.03]] },
  { id: "quattro-formaggi", cat: "pizza", en: "Four Cheese", fa: "پیتزا چهار پنیر", dEn: "Mozzarella, aged cheddar, parmesan and grilled halloumi", dFa: "موتزارلا، چدار کهنه، پارمزان و حلومی گریل‌شده", price: 1300, diet: V, allergens: ["gluten", "milk"], station: "pizza", min: 10, groups: ["pizza-size", "pizza-crust", "pizza-toppings"], kcal: 1010, recipe: [["flour", 0.18], ["mozzarella", 0.1], ["cheddar", 0.03], ["parmesan", 0.02], ["halloumi", 0.03]] },
  // ── Grill & Kebab ──
  { id: "koobideh", cat: "grill", en: "Koobideh Kebab", fa: "چلوکباب کوبیده", dEn: "Two hand-pressed skewers over charcoal, saffron rice and tomato", dFa: "دو سیخ کوبیدهٔ دست‌ساز روی زغال، با چلوی زعفرانی و گوجه", price: 1450, diet: MH, allergens: ["milk"], station: "grill", min: 14, badges: ["bestseller"], groups: ["rice-choice", "kebab-extras"], kcal: 980, recipe: [["beef-mince", 0.22], ["onion", 0.04], ["basmati", 0.12], ["saffron", 0.1], ["butter", 0.015], ["tomato", 0.08]] },
  { id: "saffron-joojeh", cat: "grill", en: "Saffron Joojeh Kebab", fa: "جوجه‌کباب زعفرانی", dEn: "Chicken marinated in saffron, lemon and yoghurt, charred and juicy", dFa: "مرغ خوابانده در زعفران، لیمو و ماست؛ برشته و آبدار", price: 1550, diet: MH, allergens: ["milk"], station: "grill", min: 16, badges: ["bestseller", "chef"], groups: ["rice-choice", "kebab-extras"], kcal: 860, recipe: [["chicken-breast", 0.24], ["saffron", 0.3], ["lemon", 0.03], ["basmati", 0.12], ["butter", 0.015], ["yoghurt", 0.04]] },
  { id: "barg", cat: "grill", en: "Barg Kebab", fa: "چلوکباب برگ", dEn: "Thin-cut beef fillet, onion-marinated and grilled fast and hot", dFa: "فیلهٔ گوسالهٔ نازک، خوابانده در پیاز و کبابی روی آتش تند", price: 2100, diet: MH, allergens: ["milk"], station: "grill", min: 16, groups: ["rice-choice", "kebab-extras"], kcal: 920, recipe: [["beef-fillet", 0.22], ["basmati", 0.12], ["saffron", 0.1], ["butter", 0.02], ["tomato", 0.08]] },
  { id: "lamb-shishlik", cat: "grill", en: "Lamb Shishlik", fa: "شیشلیک", dEn: "Bone-in lamb cutlets with saffron, onion and a smoky char", dFa: "شیشلیک گوسفندی با استخوان، زعفران، پیاز و عطر دود", price: 2400, diet: MH, allergens: ["milk"], station: "grill", min: 20, badges: ["chef"], groups: ["rice-choice", "kebab-extras"], kcal: 1120, recipe: [["lamb", 0.4], ["basmati", 0.12], ["saffron", 0.1], ["tomato", 0.08]] },
  { id: "grilled-salmon", cat: "grill", en: "Grilled Salmon", fa: "ماهی سالمون کبابی", dEn: "Salmon fillet with lemon-herb butter and saffron rice", dFa: "فیلهٔ سالمون با کرهٔ لیمو و سبزی، همراه چلوی زعفرانی", price: 2250, diet: ["seafood"], allergens: ["fish", "milk"], station: "grill", min: 15, groups: ["rice-choice"], kcal: 760, recipe: [["salmon", 0.2], ["lemon", 0.03], ["basmati", 0.12], ["butter", 0.015]] },
  { id: "mixed-grill-platter", cat: "grill", en: "Mixed Grill Platter (for two)", fa: "پلاتر کباب مخلوط (دونفره)", dEn: "Koobideh, joojeh and lamb with rice, bread and grilled vegetables", dFa: "کوبیده، جوجه و گوسفندی با برنج، نان و سبزیجات کبابی", price: 3800, diet: MH, allergens: ["gluten", "milk"], station: "grill", min: 22, groups: ["rice-choice", "kebab-extras"], kcal: 2100, recipe: [["beef-mince", 0.22], ["chicken-breast", 0.2], ["lamb", 0.15], ["basmati", 0.25], ["saffron", 0.3], ["tomato", 0.15], ["lavash", 1]] },
  // ── Bowls & Salads ──
  { id: "caesar-salad", cat: "bowls", en: "Caesar Salad", fa: "سالاد سزار", dEn: "Little gem, garlic croutons, parmesan and a classic dressing", dFa: "کاهوی ترد، کروتون سیر، پارمزان و سس کلاسیک سزار", price: 950, diet: [], allergens: ["gluten", "milk", "eggs", "fish"], station: "cold", min: 7, groups: ["dressing", "protein-addon"], kcal: 480, recipe: [["lettuce", 0.15], ["parmesan", 0.02], ["eggs", 1], ["flour", 0.02], ["lemon", 0.01]] },
  { id: "shirazi-salad", cat: "bowls", en: "Shirazi Salad", fa: "سالاد شیرازی", dEn: "Diced cucumber, tomato and onion with lime and dried mint", dFa: "خیار، گوجه و پیاز ریز خردشده با آبلیمو و نعنا خشک", price: 550, diet: [...VG, "gluten_free"], allergens: [], station: "cold", min: 5, badges: ["bestseller"], groups: ["dressing", "protein-addon"], kcal: 120, recipe: [["cucumber", 0.12], ["tomato", 0.1], ["onion", 0.03], ["lemon", 0.02], ["herbs", 0.005]] },
  { id: "greek-salad", cat: "bowls", en: "Greek Salad", fa: "سالاد یونانی", dEn: "Tomato, cucumber, olives, red onion and a slab of feta", dFa: "گوجه، خیار، زیتون، پیاز قرمز و یک تکه پنیر فتا", price: 890, diet: [...V, "gluten_free"], allergens: ["milk"], station: "cold", min: 6, groups: ["dressing", "protein-addon"], kcal: 360, recipe: [["tomato", 0.1], ["cucumber", 0.08], ["halloumi", 0.04], ["onion", 0.02]] },
  { id: "quinoa-power-bowl", cat: "bowls", en: "Quinoa Power Bowl", fa: "بول کینوا", dEn: "Quinoa, roast chickpeas, avocado, greens and tahini", dFa: "کینوا، نخود برشته، آووکادو، سبزی تازه و سس ارده", price: 1150, diet: [...VG, "gluten_free"], allergens: ["sesame"], station: "cold", min: 8, badges: ["new"], groups: ["dressing", "protein-addon"], course: "main", kcal: 610, recipe: [["quinoa", 0.08], ["tomato", 0.06], ["cucumber", 0.05], ["chickpeas", 0.05], ["lemon", 0.01]] },
  { id: "teriyaki-chicken-bowl", cat: "bowls", en: "Teriyaki Chicken Bowl", fa: "بول مرغ ترریاکی", dEn: "Glazed chicken, sticky rice, pickled carrot and sesame", dFa: "مرغ با سس ترریاکی، برنج چسبنده، هویج ترشی و کنجد", price: 1250, diet: M, allergens: ["soy", "sesame", "gluten"], station: "hot", min: 10, groups: ["dressing", "protein-addon"], course: "main", kcal: 720, recipe: [["chicken-breast", 0.15], ["basmati", 0.1], ["onion", 0.02]] },
  { id: "falafel-bowl", cat: "bowls", en: "Falafel Bowl", fa: "بول فلافل", dEn: "Herby falafel, hummus, pickles, greens and warm flatbread", dFa: "فلافل معطر، حمص، ترشی، سبزی تازه و نان گرم", price: 1050, diet: VG, allergens: ["sesame", "gluten"], station: "fryer", min: 9, groups: ["dressing", "protein-addon"], course: "main", kcal: 680, recipe: [["chickpeas", 0.12], ["herbs", 0.02], ["flour", 0.02], ["tomato", 0.05], ["lettuce", 0.04]] },
  // ── Pasta ──
  { id: "spaghetti-carbonara", cat: "pasta", en: "Spaghetti Carbonara (smoked beef)", fa: "اسپاگتی کاربونارا با گوشت دودی", dEn: "Egg-yolk sauce, smoked beef, black pepper and parmesan", dFa: "سس زردهٔ تخم‌مرغ، گوشت دودی، فلفل سیاه و پارمزان", price: 1350, diet: M, allergens: ["gluten", "eggs", "milk"], station: "hot", min: 11, groups: ["pasta-extras"], kcal: 890, recipe: [["pasta", 0.12], ["smoked-beef", 0.06], ["eggs", 2], ["parmesan", 0.02]] },
  { id: "penne-arrabbiata", cat: "pasta", en: "Penne Arrabbiata", fa: "پنه آرابیاتا", dEn: "San Marzano tomato, garlic and dried chilli, kept simple", dFa: "گوجهٔ ایتالیایی، سیر و فلفل قرمز خشک؛ ساده و خوش‌طعم", price: 1100, diet: VG, allergens: ["gluten"], station: "hot", min: 10, spice: 2, groups: ["pasta-extras"], kcal: 640, recipe: [["pasta", 0.12], ["tomato", 0.15], ["jalapeno", 0.005]] },
  { id: "chicken-alfredo", cat: "pasta", en: "Chicken Alfredo Fettuccine", fa: "فتوچینی آلفردو با مرغ", dEn: "Fettuccine in a parmesan cream with seared chicken", dFa: "فتوچینی در سس خامه و پارمزان با مرغ سرخ‌شده", price: 1290, diet: M, allergens: ["gluten", "milk", "eggs"], station: "hot", min: 12, badges: ["bestseller"], groups: ["pasta-extras"], kcal: 1040, recipe: [["pasta", 0.12], ["chicken-breast", 0.1], ["cream", 0.1], ["parmesan", 0.02], ["butter", 0.01]] },
  { id: "pesto-gnocchi", cat: "pasta", en: "Pesto Gnocchi with Burrata", fa: "نیوکی پستو با بوراتا", dEn: "Potato gnocchi, pistachio-basil pesto and a whole burrata", dFa: "نیوکی سیب‌زمینی، پستوی پسته و ریحان و یک بوراتای کامل", price: 1300, diet: V, allergens: ["gluten", "milk", "nuts"], station: "hot", min: 11, badges: ["new"], groups: ["pasta-extras"], kcal: 870, recipe: [["potato", 0.15], ["flour", 0.05], ["herbs", 0.02], ["pistachio", 0.01], ["mozzarella", 0.06]] },
  // ── Sides & Starters ──
  { id: "truffle-fries", cat: "sides", en: "Truffle Parmesan Fries", fa: "سیب‌زمینی ترافل و پارمزان", dEn: "Hand-cut fries, truffle oil, parmesan and parsley", dFa: "سیب‌زمینی دست‌برش، روغن ترافل، پارمزان و جعفری", price: 590, diet: V, allergens: ["milk"], station: "fryer", min: 6, badges: ["bestseller"], groups: ["dip"], kcal: 480, recipe: [["potato", 0.25], ["parmesan", 0.01]] },
  { id: "loaded-fries", cat: "sides", en: "Loaded Fries", fa: "سیب‌زمینی ویژه", dEn: "Fries under cheese sauce, smoked beef and pickled jalapeños", dFa: "سیب‌زمینی با سس پنیر، گوشت دودی و هالاپینوی ترشی", price: 750, diet: M, allergens: ["milk"], station: "fryer", min: 7, spice: 1, groups: ["dip"], kcal: 720, recipe: [["potato", 0.25], ["cheddar", 0.04], ["smoked-beef", 0.03], ["jalapeno", 0.01]] },
  { id: "onion-rings", cat: "sides", en: "Onion Rings", fa: "حلقه پیاز سوخاری", dEn: "Thick-cut onion in a crackly beer-free batter", dFa: "حلقه‌های ضخیم پیاز در خمیر سوخاری ترد", price: 490, diet: V, allergens: ["gluten", "eggs"], station: "fryer", min: 6, groups: ["dip"], kcal: 410, recipe: [["onion", 0.15], ["flour", 0.05], ["eggs", 1]] },
  { id: "chicken-wings", cat: "sides", en: "Chicken Wings (8 pcs)", fa: "بال مرغ (۸ عدد)", dEn: "Crisp wings tossed in your sauce, with celery and a cool dip", dFa: "بال مرغ ترد آغشته به سس دلخواه، با کرفس و سس خنک", price: 990, diet: M, allergens: ["celery"], station: "fryer", min: 12, groups: ["wing-sauce"], kcal: 760, recipe: [["chicken-wings", 0.35]] },
  { id: "mirza-ghasemi", cat: "sides", en: "Mirza Ghasemi with bread", fa: "میرزاقاسمی با نان", dEn: "Smoky charred eggplant with garlic, tomato and egg", dFa: "بادمجان کبابی دودی با سیر، گوجه و تخم‌مرغ", price: 650, diet: V, allergens: ["eggs", "gluten"], station: "hot", min: 6, badges: ["chef"], groups: [], kcal: 380, recipe: [["eggplant", 0.3], ["tomato", 0.1], ["eggs", 1], ["lavash", 1]] },
  { id: "kashk-bademjan", cat: "sides", en: "Kashk-e Bademjan with bread", fa: "کشک بادمجان با نان", dEn: "Silky eggplant, kashk, fried mint and crispy onion", dFa: "بادمجان نرم، کشک، نعناداغ و پیاز داغ ترد", price: 650, diet: V, allergens: ["milk", "nuts", "gluten"], station: "hot", min: 6, groups: [], kcal: 420, recipe: [["eggplant", 0.3], ["kashk", 0.05], ["onion", 0.04], ["lavash", 1]] },
  // ── Desserts ──
  { id: "saffron-pistachio-ice-cream", cat: "desserts", en: "Saffron & Pistachio Ice Cream", fa: "بستنی سنتی زعفرانی با پسته", dEn: "Traditional bastani with rose water, saffron and pistachio", dFa: "بستنی سنتی با گلاب، زعفران و پستهٔ فراوان", price: 550, diet: V, allergens: ["milk", "nuts"], station: "pastry", min: 3, badges: ["chef"], groups: ["dessert-extras"], kcal: 340, recipe: [["milk", 0.12], ["cream", 0.05], ["saffron", 0.1], ["pistachio", 0.01]] },
  { id: "ny-cheesecake", cat: "desserts", en: "New York Cheesecake", fa: "چیزکیک نیویورکی", dEn: "Baked vanilla cheesecake with a buttery biscuit base", dFa: "چیزکیک وانیلی پخته روی کف بیسکویتی کره‌ای", price: 690, diet: V, allergens: ["milk", "eggs", "gluten"], station: "pastry", min: 3, groups: ["dessert-extras"], kcal: 520, recipe: [["cream", 0.06], ["eggs", 1], ["flour", 0.03], ["butter", 0.02]] },
  { id: "chocolate-lava-cake", cat: "desserts", en: "Chocolate Lava Cake", fa: "کیک شکلاتی آتشفشانی", dEn: "Molten dark-chocolate centre, vanilla ice cream on the side", dFa: "مغز شکلات تلخ داغ و روان، همراه بستنی وانیلی", price: 750, diet: V, allergens: ["milk", "eggs", "gluten"], station: "pastry", min: 8, badges: ["bestseller"], groups: ["dessert-extras"], kcal: 610, recipe: [["chocolate", 0.06], ["butter", 0.03], ["eggs", 1], ["flour", 0.02]] },
  { id: "tiramisu", cat: "desserts", en: "Tiramisu (alcohol-free)", fa: "تیرامیسو (بدون الکل)", dEn: "Espresso-soaked sponge, mascarpone cream and cocoa", dFa: "کیک آغشته به اسپرسو، کرم ماسکارپونه و پودر کاکائو", price: 690, diet: V, allergens: ["milk", "eggs", "gluten"], station: "pastry", min: 3, groups: ["dessert-extras"], kcal: 480, recipe: [["cream", 0.08], ["eggs", 1], ["coffee", 0.01], ["flour", 0.02]] },
  { id: "faloodeh-shirazi", cat: "desserts", en: "Faloodeh Shirazi", fa: "فالوده شیرازی", dEn: "Frozen rice-noodle sorbet with rose water and sour cherry", dFa: "فالودهٔ یخ‌زده با گلاب و شربت آلبالو", price: 490, diet: [...VG, "gluten_free"], allergens: [], station: "pastry", min: 3, groups: [], kcal: 240, recipe: [["lemon", 0.03]] },
  // ── Drinks ──
  { id: "mint-doogh", cat: "drinks", en: "Mint Doogh", fa: "دوغ نعنایی", dEn: "House-made yoghurt drink, lightly fizzy, with dried mint", dFa: "دوغ خانگی، کمی گازدار، با نعنای خشک", price: 250, diet: V, allergens: ["milk"], station: "bar", min: 1, badges: ["bestseller"], groups: ["drink-size", "ice"], kcal: 90, recipe: [["yoghurt", 0.15], ["herbs", 0.002]] },
  { id: "fresh-lemonade", cat: "drinks", en: "Fresh Lemonade", fa: "لیموناد تازه", dEn: "Squeezed to order with mint and a little cane sugar", dFa: "تازه‌گیری‌شده به سفارش، با نعنا و کمی شکر", price: 390, diet: VG, allergens: [], station: "bar", min: 2, groups: ["drink-size", "ice"], kcal: 140, recipe: [["lemon", 0.08]] },
  { id: "iced-latte", cat: "drinks", en: "Iced Latte", fa: "آیس لاته", dEn: "Double espresso over ice and cold milk", dFa: "اسپرسوی دوبل روی یخ و شیر سرد", price: 450, diet: V, allergens: ["milk"], station: "bar", min: 3, groups: ["drink-size", "ice", "milk"], kcal: 160, recipe: [["coffee", 0.018], ["milk", 0.2]] },
  { id: "saffron-rose-tea", cat: "drinks", en: "Saffron Rose Tea", fa: "چای زعفران و گل‌محمدی", dEn: "Black tea brewed with saffron and Damask rose petals", dFa: "چای سیاه دم‌شده با زعفران و گلبرگ گل‌محمدی", price: 350, diet: VG, allergens: [], station: "bar", min: 3, badges: ["chef"], groups: [], kcal: 10, recipe: [["saffron", 0.05]] },
  { id: "mango-lassi", cat: "drinks", en: "Mango Lassi", fa: "لسی انبه", dEn: "Ripe mango blended with yoghurt and cardamom", dFa: "انبهٔ رسیده با ماست و هل، خنک و غلیظ", price: 490, diet: V, allergens: ["milk"], station: "bar", min: 2, groups: ["drink-size"], kcal: 220, recipe: [["yoghurt", 0.15], ["milk", 0.05]] },
  { id: "sparkling-water", cat: "drinks", en: "Sparkling Water", fa: "آب گازدار", dEn: "Chilled sparkling mineral water", dFa: "آب معدنی گازدار خنک", price: 200, diet: VG, allergens: [], station: "bar", min: 1, groups: ["ice"], kcal: 0, recipe: [] },
  { id: "cola", cat: "drinks", en: "Cola", fa: "نوشابه کولا", dEn: "Ice-cold cola, regular or large", dFa: "نوشابهٔ کولای خنک، معمولی یا بزرگ", price: 250, diet: VG, allergens: [], station: "bar", min: 1, groups: ["drink-size", "ice"], kcal: 140, recipe: [] },
];

export type OptionDef = { id: string; en: string; fa: string; delta?: number; isDefault?: boolean; allowQty?: boolean };
export type GroupDef = { id: string; en: string; fa: string; selection: "single" | "multi"; required: boolean; min: number; max: number; options: OptionDef[] };

export const groupDefs: GroupDef[] = [
  { id: "doneness", en: "Doneness", fa: "درجه پخت", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "medium", en: "Medium", fa: "مدیوم" },
    { id: "medium-well", en: "Medium-well", fa: "مدیوم ول", isDefault: true },
    { id: "well-done", en: "Well-done", fa: "کاملاً پخته" },
  ] },
  { id: "bun", en: "Bun", fa: "نان", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "brioche", en: "Brioche", fa: "بریوش", isDefault: true },
    { id: "sesame", en: "Sesame", fa: "کنجدی" },
    { id: "gf-bun", en: "Gluten-free bun", fa: "نان بدون گلوتن", delta: 150 },
    { id: "lettuce-wrap", en: "Lettuce wrap", fa: "پیچیده در کاهو" },
  ] },
  { id: "burger-extras", en: "Extras", fa: "افزودنی‌ها", selection: "multi", required: false, min: 0, max: 4, options: [
    { id: "extra-patty", en: "Extra patty", fa: "پتی اضافه", delta: 350 },
    { id: "cheddar", en: "Cheddar slice", fa: "برش چدار", delta: 100 },
    { id: "beef-bacon", en: "Beef bacon", fa: "بیکن گوساله", delta: 180 },
    { id: "caramelised-onions", en: "Caramelised onions", fa: "پیاز کاراملی", delta: 80 },
    { id: "avocado", en: "Avocado", fa: "آووکادو", delta: 150 },
    { id: "fried-egg", en: "Fried egg", fa: "تخم‌مرغ نیمرو", delta: 120 },
    { id: "jalapenos", en: "Jalapeños", fa: "هالاپینو", delta: 60 },
  ] },
  { id: "spice-level", en: "Spice level", fa: "میزان تندی", selection: "single", required: false, min: 0, max: 1, options: [
    { id: "mild", en: "Mild", fa: "ملایم" },
    { id: "medium-spice", en: "Medium", fa: "متوسط" },
    { id: "hot", en: "Hot", fa: "تند" },
    { id: "volcano", en: "Volcano", fa: "آتشفشانی" },
  ] },
  { id: "pizza-size", en: "Size", fa: "اندازه", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "small", en: "Small 25 cm", fa: "کوچک ۲۵ سانتی", isDefault: true },
    { id: "medium-size", en: "Medium 30 cm", fa: "متوسط ۳۰ سانتی", delta: 300 },
    { id: "large", en: "Large 35 cm", fa: "بزرگ ۳۵ سانتی", delta: 550 },
  ] },
  { id: "pizza-crust", en: "Crust", fa: "خمیر", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "classic", en: "Classic", fa: "کلاسیک", isDefault: true },
    { id: "thin", en: "Thin & crispy", fa: "نازک و ترد" },
    { id: "cheese-stuffed", en: "Cheese-stuffed", fa: "لبه پنیری", delta: 200 },
    { id: "gf-crust", en: "Gluten-free", fa: "بدون گلوتن", delta: 250 },
  ] },
  { id: "pizza-toppings", en: "Toppings", fa: "تاپینگ", selection: "multi", required: false, min: 0, max: 5, options: [
    { id: "extra-mozzarella", en: "Extra mozzarella", fa: "موتزارلای اضافه", delta: 150 },
    { id: "mushrooms", en: "Mushrooms", fa: "قارچ", delta: 100 },
    { id: "olives", en: "Olives", fa: "زیتون", delta: 90 },
    { id: "peppers", en: "Peppers", fa: "فلفل دلمه", delta: 90 },
    { id: "jalapenos-top", en: "Jalapeños", fa: "هالاپینو", delta: 80 },
    { id: "sweet-corn", en: "Sweet corn", fa: "ذرت", delta: 70 },
    { id: "grilled-chicken", en: "Grilled chicken", fa: "مرغ گریل", delta: 250 },
    { id: "beef-pepperoni", en: "Beef pepperoni", fa: "پپرونی گوساله", delta: 220 },
  ] },
  { id: "rice-choice", en: "Side", fa: "همراه", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "saffron-rice", en: "Saffron rice", fa: "چلوی زعفرانی", isDefault: true },
    { id: "tahdig-rice", en: "Rice with tahdig", fa: "چلو با ته‌دیگ", delta: 200 },
    { id: "sabzi-polo", en: "Herb rice (sabzi polo)", fa: "سبزی‌پلو", delta: 100 },
    { id: "lavash", en: "Lavash bread", fa: "نان لواش" },
    { id: "shirazi-instead", en: "Shirazi salad instead", fa: "سالاد شیرازی به‌جای برنج" },
  ] },
  { id: "kebab-extras", en: "Extras", fa: "افزودنی‌ها", selection: "multi", required: false, min: 0, max: 4, options: [
    { id: "extra-koobideh", en: "Extra koobideh skewer", fa: "سیخ کوبیدهٔ اضافه", delta: 500, allowQty: true },
    { id: "extra-joojeh", en: "Extra joojeh skewer", fa: "سیخ جوجهٔ اضافه", delta: 600, allowQty: true },
    { id: "grilled-tomato", en: "Grilled tomato", fa: "گوجهٔ کبابی", delta: 100 },
    { id: "butter-sumac", en: "Butter & sumac", fa: "کره و سماق", delta: 50 },
    { id: "fresh-herbs", en: "Fresh herbs (sabzi)", fa: "سبزی خوردن", delta: 0 },
  ] },
  { id: "dressing", en: "Dressing", fa: "سس", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "caesar", en: "Caesar", fa: "سزار", isDefault: true },
    { id: "balsamic", en: "Balsamic", fa: "بالزامیک" },
    { id: "lemon-oil", en: "Lemon & olive oil", fa: "آبلیمو و روغن زیتون" },
    { id: "yoghurt-mint", en: "Yoghurt-mint", fa: "ماست و نعنا" },
    { id: "tahini", en: "Tahini", fa: "ارده" },
  ] },
  { id: "protein-addon", en: "Add protein", fa: "پروتئین اضافه", selection: "multi", required: false, min: 0, max: 2, options: [
    { id: "add-chicken", en: "Grilled chicken", fa: "مرغ گریل", delta: 300 },
    { id: "add-salmon", en: "Salmon", fa: "سالمون", delta: 550 },
    { id: "add-halloumi", en: "Halloumi", fa: "حلومی", delta: 250 },
    { id: "add-falafel", en: "Falafel ×3", fa: "فلافل ۳ عدد", delta: 200 },
  ] },
  { id: "pasta-extras", en: "Extras", fa: "افزودنی‌ها", selection: "multi", required: false, min: 0, max: 3, options: [
    { id: "extra-parmesan", en: "Extra parmesan", fa: "پارمزان اضافه", delta: 100 },
    { id: "pasta-chicken", en: "Grilled chicken", fa: "مرغ گریل", delta: 300 },
    { id: "chilli-flakes", en: "Chilli flakes", fa: "پرک فلفل قرمز", delta: 0 },
    { id: "garlic-bread", en: "Garlic bread", fa: "نان سیر", delta: 250 },
  ] },
  { id: "dip", en: "Dips", fa: "سس کنار", selection: "multi", required: false, min: 0, max: 2, options: [
    { id: "garlic-aioli", en: "Garlic aioli", fa: "سس سیر", delta: 60 },
    { id: "chipotle-mayo", en: "Chipotle mayo", fa: "مایونز چیپوتله", delta: 60 },
    { id: "cheese-sauce", en: "Cheese sauce", fa: "سس پنیر", delta: 100 },
    { id: "ketchup", en: "Ketchup", fa: "کچاپ", delta: 0 },
  ] },
  { id: "wing-sauce", en: "Sauce", fa: "سس", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "buffalo", en: "Buffalo", fa: "بوفالو", isDefault: true },
    { id: "smoky-bbq", en: "Smoky BBQ", fa: "باربیکیوی دودی" },
    { id: "honey-garlic", en: "Honey garlic", fa: "عسل و سیر" },
    { id: "lemon-pepper", en: "Lemon pepper", fa: "لیمو و فلفل" },
  ] },
  { id: "drink-size", en: "Size", fa: "اندازه", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "regular", en: "Regular 350 ml", fa: "معمولی ۳۵۰ میلی‌لیتر", isDefault: true },
    { id: "large-drink", en: "Large 500 ml", fa: "بزرگ ۵۰۰ میلی‌لیتر", delta: 100 },
  ] },
  { id: "ice", en: "Ice", fa: "یخ", selection: "single", required: false, min: 0, max: 1, options: [
    { id: "ice-regular", en: "Regular", fa: "معمولی", isDefault: true },
    { id: "ice-light", en: "Light", fa: "کم" },
    { id: "no-ice", en: "No ice", fa: "بدون یخ" },
  ] },
  { id: "milk", en: "Milk", fa: "شیر", selection: "single", required: true, min: 1, max: 1, options: [
    { id: "whole", en: "Whole", fa: "پرچرب", isDefault: true },
    { id: "oat", en: "Oat", fa: "جو دوسر", delta: 60 },
    { id: "almond", en: "Almond", fa: "بادام", delta: 60 },
    { id: "lactose-free", en: "Lactose-free", fa: "بدون لاکتوز", delta: 40 },
  ] },
  { id: "dessert-extras", en: "Extras", fa: "افزودنی‌ها", selection: "multi", required: false, min: 0, max: 3, options: [
    { id: "extra-scoop", en: "Extra scoop", fa: "یک اسکوپ اضافه", delta: 200 },
    { id: "pistachio-crumble", en: "Pistachio crumble", fa: "خردهٔ پسته", delta: 100 },
    { id: "whipped-cream", en: "Whipped cream", fa: "خامهٔ زده", delta: 80 },
  ] },
];

export type ComboDef = {
  id: string;
  en: string;
  fa: string;
  dEn: string;
  dFa: string;
  pricing: { type: "fixed" | "percent_off"; value: number };
  slots: { id: string; en: string; fa: string; categoryIds: string[]; itemIds?: string[]; defaultItemId: string; upcharges?: Record<string, number> }[];
  schedule?: { days: number[]; from: string; to: string }[];
};

export const comboDefs: ComboDef[] = [
  {
    id: "burger-meal",
    en: "Burger Meal",
    fa: "منوی برگر",
    dEn: "Any burger, fries or onion rings, and a soft drink",
    dFa: "هر برگری که دوست دارید، سیب‌زمینی یا حلقه پیاز و یک نوشیدنی",
    pricing: { type: "percent_off", value: 15 },
    slots: [
      { id: "burger", en: "Choose a burger", fa: "برگر را انتخاب کنید", categoryIds: ["burgers"], defaultItemId: "double-smash-burger" },
      { id: "side", en: "Choose a side", fa: "پیش‌غذا را انتخاب کنید", categoryIds: [], itemIds: ["truffle-fries", "onion-rings"], defaultItemId: "truffle-fries" },
      { id: "drink", en: "Choose a drink", fa: "نوشیدنی را انتخاب کنید", categoryIds: [], itemIds: ["cola", "fresh-lemonade", "mint-doogh", "sparkling-water"], defaultItemId: "cola" },
    ],
  },
  {
    id: "kebab-feast",
    en: "Kebab Feast for Two",
    fa: "سفرهٔ کباب دونفره",
    dEn: "Mixed Grill Platter, two Shirazi salads and two doogh",
    dFa: "پلاتر کباب مخلوط، دو سالاد شیرازی و دو دوغ",
    pricing: { type: "fixed", value: 4400 },
    slots: [
      { id: "platter", en: "Platter", fa: "پلاتر", categoryIds: [], itemIds: ["mixed-grill-platter"], defaultItemId: "mixed-grill-platter" },
      { id: "salad-1", en: "Salad", fa: "سالاد", categoryIds: [], itemIds: ["shirazi-salad"], defaultItemId: "shirazi-salad" },
      { id: "salad-2", en: "Salad", fa: "سالاد", categoryIds: [], itemIds: ["shirazi-salad"], defaultItemId: "shirazi-salad" },
      { id: "doogh-1", en: "Drink", fa: "نوشیدنی", categoryIds: [], itemIds: ["mint-doogh"], defaultItemId: "mint-doogh" },
      { id: "doogh-2", en: "Drink", fa: "نوشیدنی", categoryIds: [], itemIds: ["mint-doogh"], defaultItemId: "mint-doogh" },
    ],
  },
  {
    id: "pizza-night",
    en: "Pizza Night",
    fa: "شب پیتزا",
    dEn: "Two pizzas, loaded fries and two drinks to share",
    dFa: "دو پیتزا، سیب‌زمینی ویژه و دو نوشیدنی برای اشتراک",
    pricing: { type: "fixed", value: 3400 },
    slots: [
      { id: "pizza-1", en: "First pizza", fa: "پیتزای اول", categoryIds: ["pizza"], defaultItemId: "margherita", upcharges: { "truffle-funghi": 150 } },
      { id: "pizza-2", en: "Second pizza", fa: "پیتزای دوم", categoryIds: ["pizza"], defaultItemId: "pepperoni-hot-honey", upcharges: { "truffle-funghi": 150 } },
      { id: "fries", en: "Side", fa: "پیش‌غذا", categoryIds: [], itemIds: ["loaded-fries"], defaultItemId: "loaded-fries" },
      { id: "drink-1", en: "Drink", fa: "نوشیدنی", categoryIds: [], itemIds: ["cola", "fresh-lemonade", "sparkling-water"], defaultItemId: "cola" },
      { id: "drink-2", en: "Drink", fa: "نوشیدنی", categoryIds: [], itemIds: ["cola", "fresh-lemonade", "sparkling-water"], defaultItemId: "fresh-lemonade" },
    ],
  },
  {
    id: "lunch-bowl",
    en: "Lunch Bowl Deal",
    fa: "منوی ناهار بول",
    dEn: "Any bowl with a fresh lemonade, weekday lunchtimes",
    dFa: "هر بول دلخواه با یک لیموناد تازه، ظهرهای روزهای کاری",
    pricing: { type: "fixed", value: 1300 },
    schedule: [{ days: [0, 1, 2, 3, 4, 6], from: "11:30", to: "15:00" }],
    slots: [
      { id: "bowl", en: "Choose a bowl", fa: "بول را انتخاب کنید", categoryIds: [], itemIds: ["quinoa-power-bowl", "teriyaki-chicken-bowl", "falafel-bowl"], defaultItemId: "quinoa-power-bowl" },
      { id: "drink", en: "Drink", fa: "نوشیدنی", categoryIds: [], itemIds: ["fresh-lemonade"], defaultItemId: "fresh-lemonade" },
    ],
  },
];
