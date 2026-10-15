import type { Ingredient, Supplier } from "@/mock/types";

type IngredientDef = Pick<Ingredient, "id" | "name" | "category" | "unit" | "par" | "min" | "max" | "supplierId" | "storage"> & {
  /** USD cents per unit. */
  cost: number;
  /** Shelf life in days for batches. */
  life: number;
  /** Typical daily use, measured from the sample sales (pars are sized from it). */
  daily: number;
};

export const supplierDefs: Supplier[] = [
  { id: "greenfield", name: { en: "Greenfield Produce", fa: "تره‌بار سبزدشت" }, contactName: "Parvin Ghaderi", phone: "+98 912 410 2280", email: "orders@greenfield.example", leadDays: 1, rating: 4.7, categories: ["produce"], monogram: "GP", color: "#3A9462" },
  { id: "alborz", name: { en: "Alborz Butchery", fa: "قصابی البرز" }, contactName: "Hamid Karimi", phone: "+98 912 330 1945", email: "sales@alborz-butchery.example", leadDays: 2, rating: 4.8, categories: ["meat"], monogram: "AB", color: "#C8475E" },
  { id: "caspian", name: { en: "Caspian Fresh Fish", fa: "ماهی تازهٔ کاسپین" }, contactName: "Omid Rostami", phone: "+98 911 125 7720", email: "desk@caspianfish.example", leadDays: 2, rating: 4.3, categories: ["seafood"], monogram: "CF", color: "#1E97A5" },
  { id: "sahar", name: { en: "Sahar Dairy", fa: "لبنیات سحر" }, contactName: "Nasrin Ahmadi", phone: "+98 912 774 0312", email: "b2b@sahardairy.example", leadDays: 1, rating: 4.6, categories: ["dairy"], monogram: "SD", color: "#3F62C4" },
  { id: "golden-pantry", name: { en: "Golden Pantry Wholesale", fa: "عمده‌فروشی انبار طلایی" }, contactName: "Daniel Okafor", phone: "+98 21 8840 1160", email: "trade@goldenpantry.example", leadDays: 3, rating: 4.4, categories: ["dry", "spice", "bakery"], monogram: "GW", color: "#C9831A" },
  { id: "brightwater", name: { en: "Brightwater Beverages", fa: "نوشیدنی آب‌روشن" }, contactName: "Marta Lindqvist", phone: "+98 21 2290 4471", email: "hello@brightwater.example", leadDays: 2, rating: 4.2, categories: ["beverage"], monogram: "BW", color: "#8656A0" },
];

export const ingredientDefs: IngredientDef[] = [
  // Meat
  { id: "beef-mince", name: { en: "Ground beef", fa: "گوشت چرخ‌کردهٔ گوساله" }, category: "meat", unit: "kg", cost: 1400, daily: 14.5, par: 50, min: 15, max: 75, supplierId: "alborz", storage: "walk_in", life: 4 },
  { id: "brisket", name: { en: "Beef brisket", fa: "بریسکت گوساله" }, category: "meat", unit: "kg", cost: 1800, daily: 2.0, par: 7, min: 2, max: 10, supplierId: "alborz", storage: "walk_in", life: 6 },
  { id: "chicken-breast", name: { en: "Chicken breast", fa: "سینهٔ مرغ" }, category: "meat", unit: "kg", cost: 900, daily: 13.5, par: 48, min: 14, max: 70, supplierId: "alborz", storage: "walk_in", life: 4 },
  { id: "chicken-wings", name: { en: "Chicken wings", fa: "بال مرغ" }, category: "meat", unit: "kg", cost: 700, daily: 4.2, par: 15, min: 4, max: 22, supplierId: "alborz", storage: "freezer", life: 60 },
  { id: "lamb", name: { en: "Lamb cutlets", fa: "شیشلیک گوسفندی" }, category: "meat", unit: "kg", cost: 2200, daily: 8.4, par: 30, min: 8, max: 45, supplierId: "alborz", storage: "walk_in", life: 5 },
  { id: "beef-fillet", name: { en: "Beef fillet", fa: "فیلهٔ گوساله" }, category: "meat", unit: "kg", cost: 2800, daily: 3.5, par: 12, min: 3.5, max: 18, supplierId: "alborz", storage: "walk_in", life: 5 },
  { id: "smoked-beef", name: { en: "Smoked beef", fa: "گوشت دودی" }, category: "meat", unit: "kg", cost: 2000, daily: 1.5, par: 5, min: 1.5, max: 8, supplierId: "alborz", storage: "walk_in", life: 14 },
  { id: "pepperoni", name: { en: "Beef pepperoni", fa: "پپرونی گوساله" }, category: "meat", unit: "kg", cost: 1600, daily: 1.2, par: 4.5, min: 1.2, max: 7, supplierId: "alborz", storage: "freezer", life: 60 },
  // Seafood
  { id: "salmon", name: { en: "Salmon fillet", fa: "فیلهٔ سالمون" }, category: "seafood", unit: "kg", cost: 3200, daily: 2.9, par: 10, min: 3, max: 15, supplierId: "caspian", storage: "walk_in", life: 3 },
  // Dairy
  { id: "mozzarella", name: { en: "Mozzarella", fa: "پنیر موتزارلا" }, category: "dairy", unit: "kg", cost: 1100, daily: 10.9, par: 28, min: 9, max: 40, supplierId: "sahar", storage: "walk_in", life: 10 },
  { id: "cheddar", name: { en: "Cheddar", fa: "پنیر چدار" }, category: "dairy", unit: "kg", cost: 1200, daily: 3.4, par: 9, min: 3, max: 13, supplierId: "sahar", storage: "walk_in", life: 21 },
  { id: "parmesan", name: { en: "Parmesan", fa: "پنیر پارمزان" }, category: "dairy", unit: "kg", cost: 2400, daily: 1.5, par: 4, min: 1.2, max: 6, supplierId: "sahar", storage: "walk_in", life: 45 },
  { id: "halloumi", name: { en: "Halloumi & feta", fa: "پنیر حلومی و فتا" }, category: "dairy", unit: "kg", cost: 1800, daily: 2.2, par: 5.5, min: 1.8, max: 8, supplierId: "sahar", storage: "walk_in", life: 20 },
  { id: "butter", name: { en: "Butter", fa: "کره" }, category: "dairy", unit: "kg", cost: 900, daily: 1.6, par: 4, min: 1.3, max: 6, supplierId: "sahar", storage: "walk_in", life: 30 },
  { id: "yoghurt", name: { en: "Yoghurt", fa: "ماست" }, category: "dairy", unit: "kg", cost: 300, daily: 15.5, par: 38, min: 12, max: 55, supplierId: "sahar", storage: "walk_in", life: 7 },
  { id: "cream", name: { en: "Cream", fa: "خامه" }, category: "dairy", unit: "l", cost: 500, daily: 2.7, par: 7, min: 2.2, max: 10, supplierId: "sahar", storage: "walk_in", life: 7 },
  { id: "milk", name: { en: "Milk", fa: "شیر" }, category: "dairy", unit: "l", cost: 120, daily: 7, par: 18, min: 6, max: 26, supplierId: "sahar", storage: "walk_in", life: 6 },
  { id: "eggs", name: { en: "Eggs", fa: "تخم‌مرغ" }, category: "dairy", unit: "pc", cost: 25, daily: 109, par: 270, min: 90, max: 400, supplierId: "sahar", storage: "walk_in", life: 21 },
  { id: "kashk", name: { en: "Kashk", fa: "کشک" }, category: "dairy", unit: "kg", cost: 600, daily: 0.5, par: 1.2, min: 0.4, max: 2, supplierId: "sahar", storage: "walk_in", life: 20 },
  // Produce
  { id: "tomato", name: { en: "Tomatoes", fa: "گوجه‌فرنگی" }, category: "produce", unit: "kg", cost: 250, daily: 22.3, par: 56, min: 18, max: 80, supplierId: "greenfield", storage: "walk_in", life: 6 },
  { id: "cucumber", name: { en: "Cucumbers", fa: "خیار" }, category: "produce", unit: "kg", cost: 200, daily: 9.4, par: 24, min: 8, max: 34, supplierId: "greenfield", storage: "walk_in", life: 6 },
  { id: "onion", name: { en: "Onions", fa: "پیاز" }, category: "produce", unit: "kg", cost: 120, daily: 8.4, par: 21, min: 7, max: 30, supplierId: "greenfield", storage: "dry", life: 21 },
  { id: "lettuce", name: { en: "Lettuce & greens", fa: "کاهو و سبزی برگی" }, category: "produce", unit: "kg", cost: 300, daily: 4.9, par: 12, min: 4, max: 18, supplierId: "greenfield", storage: "walk_in", life: 4 },
  { id: "eggplant", name: { en: "Eggplant", fa: "بادمجان" }, category: "produce", unit: "kg", cost: 280, daily: 5.5, par: 14, min: 4.5, max: 20, supplierId: "greenfield", storage: "walk_in", life: 7 },
  { id: "potato", name: { en: "Potatoes", fa: "سیب‌زمینی" }, category: "produce", unit: "kg", cost: 110, daily: 16.4, par: 41, min: 13, max: 60, supplierId: "greenfield", storage: "dry", life: 21 },
  { id: "mushroom", name: { en: "Mushrooms", fa: "قارچ" }, category: "produce", unit: "kg", cost: 600, daily: 2.05, par: 5, min: 1.7, max: 8, supplierId: "greenfield", storage: "walk_in", life: 5 },
  { id: "herbs", name: { en: "Fresh herbs", fa: "سبزی تازه" }, category: "produce", unit: "kg", cost: 500, daily: 0.95, par: 2.4, min: 0.8, max: 3.5, supplierId: "greenfield", storage: "walk_in", life: 4 },
  { id: "lemon", name: { en: "Lemons & limes", fa: "لیمو و لیموترش" }, category: "produce", unit: "kg", cost: 350, daily: 7.2, par: 18, min: 6, max: 26, supplierId: "greenfield", storage: "walk_in", life: 14 },
  { id: "jalapeno", name: { en: "Jalapeños", fa: "هالاپینو" }, category: "produce", unit: "kg", cost: 700, daily: 0.7, par: 1.8, min: 0.6, max: 2.6, supplierId: "greenfield", storage: "walk_in", life: 10 },
  // Dry, bakery, spice
  { id: "basmati", name: { en: "Basmati rice", fa: "برنج ایرانی" }, category: "dry", unit: "kg", cost: 450, daily: 15.2, par: 130, min: 30, max: 180, supplierId: "golden-pantry", storage: "dry", life: 365 },
  { id: "flour", name: { en: "Pizza flour", fa: "آرد پیتزا" }, category: "dry", unit: "kg", cost: 120, daily: 20.3, par: 170, min: 40, max: 240, supplierId: "golden-pantry", storage: "dry", life: 180 },
  { id: "brioche", name: { en: "Brioche buns", fa: "نان بریوش" }, category: "bakery", unit: "pc", cost: 45, daily: 70, par: 175, min: 60, max: 250, supplierId: "golden-pantry", storage: "dry", life: 4 },
  { id: "lavash", name: { en: "Lavash bread", fa: "نان لواش" }, category: "bakery", unit: "pc", cost: 15, daily: 35, par: 90, min: 30, max: 130, supplierId: "golden-pantry", storage: "dry", life: 3 },
  { id: "pasta", name: { en: "Dried pasta", fa: "پاستای خشک" }, category: "dry", unit: "kg", cost: 300, daily: 2.85, par: 24, min: 6, max: 34, supplierId: "golden-pantry", storage: "dry", life: 365 },
  { id: "saffron", name: { en: "Saffron", fa: "زعفران" }, category: "spice", unit: "g", cost: 300, daily: 17, par: 145, min: 35, max: 200, supplierId: "golden-pantry", storage: "dry", life: 365 },
  { id: "pistachio", name: { en: "Pistachios", fa: "پسته" }, category: "dry", unit: "kg", cost: 2600, daily: 0.16, par: 1.4, min: 0.35, max: 2, supplierId: "golden-pantry", storage: "dry", life: 120 },
  { id: "chocolate", name: { en: "Dark chocolate", fa: "شکلات تلخ" }, category: "dry", unit: "kg", cost: 1500, daily: 0.53, par: 4.5, min: 1.1, max: 6.5, supplierId: "golden-pantry", storage: "dry", life: 180 },
  { id: "quinoa", name: { en: "Quinoa", fa: "کینوا" }, category: "dry", unit: "kg", cost: 700, daily: 0.85, par: 7, min: 1.8, max: 10, supplierId: "golden-pantry", storage: "dry", life: 365 },
  { id: "chickpeas", name: { en: "Chickpeas", fa: "نخود" }, category: "dry", unit: "kg", cost: 250, daily: 1.7, par: 14.5, min: 3.5, max: 20, supplierId: "golden-pantry", storage: "dry", life: 365 },
  // Beverage
  { id: "coffee", name: { en: "Coffee beans", fa: "دانهٔ قهوه" }, category: "beverage", unit: "kg", cost: 2200, daily: 0.59, par: 5, min: 1.2, max: 7, supplierId: "brightwater", storage: "bar", life: 60 },
];

/** Ingredients that are low today (the rest sit between par and min), and the one that runs out. */
export const lowToday = ["parmesan", "herbs", "brioche", "cream"];
export const outToday = "salmon";
