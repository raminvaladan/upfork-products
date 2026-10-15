/**
 * One recipe per dish id. A recipe is a plain function of the kit returning shapes in a 100×100 box, the dish
 * filling ~78 % of it with its contact shadow near the bottom. Adding a dish = adding a recipe here.
 */
import type { ReactNode } from "react";
import type { Kit } from "./kit";
import { burgers } from "./burgers";
import { bowls } from "./bowls";
import { desserts } from "./desserts";
import { drinks } from "./drinks";
import { grill } from "./grill";
import { pasta } from "./pasta";
import { pizza, pizzas } from "./pizza";
import { sides } from "./sides";

export type Recipe = (k: Kit) => ReactNode;

const pizzaRecipes: Record<string, Recipe> = Object.fromEntries(Object.entries(pizzas).map(([id, spec]) => [id, (k: Kit) => pizza(k, spec)]));

export const recipes: Record<string, Recipe> = {
  ...burgers,
  ...pizzaRecipes,
  ...grill,
  ...bowls,
  ...pasta,
  ...sides,
  ...desserts,
  ...drinks,
};
