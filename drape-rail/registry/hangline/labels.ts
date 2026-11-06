import type { HanglineLabels } from "./types";

export const defaultLabels: HanglineLabels = {
  rail: "The rail",
  previous: "Previous piece",
  next: "Next piece",
  seePiece: "See the piece",
  backToRail: "Back to the rail",
  worn: "Worn",
  back: "Back",
  upClose: "Up close",
  sizeGuide: "Size guide",
  chooseSize: "Choose a size",
  addToBag: "Add to bag",
  adding: "Adding",
  inYourBag: "In your bag",
  addFailed: "Could not add it. Try again",
  yourBag: "Your bag",
  bagEmpty: "Nothing in your bag yet.",
  subtotal: "Subtotal",
  checkout: "Checkout",
  remove: "Remove",
  quantity: "Quantity",
  clothing: "Clothing",
  accessories: "Accessories",
  colour: "Colour",
  size: "Size",
  soldOut: "Sold out",
  material: "Material",
  care: "Care",
  wearItWith: "Wear it with",
  save: "Save",
  saved: "Saved",
  close: "Close",
  demoLine: "Demo store. Nothing here is for sale.",
  trayHeading: "Finish the look.",
  trayLine: "Hats, chains and small bags, laid out on the table beside the rail. Pick one up to see it close.",
  counter: (i, n) => `${i} / ${n}`,
  live: (i, n, name, price) => `${i} of ${n}, ${name}, ${price}`,
};

export function defaultFormatPrice(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IE", { style: "currency", currency, maximumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
