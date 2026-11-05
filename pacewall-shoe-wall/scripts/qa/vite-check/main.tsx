// The component in a plain Vite and React app: no Next.js anywhere. See vite.config.mjs.
import { createRoot } from "react-dom/client";
import { ShoeWall } from "../../../src/components/shoe-wall";
import { shoes } from "../../../src/data/shoes";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <ShoeWall shoes={shoes} headingLevel={1} syncUrl labels={{ eyebrow: "In a Vite app", heading: "No Next.js here." }} />
  </main>,
);
