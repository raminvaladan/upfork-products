import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App";
import { items } from "./data/items";

/** The page as static HTML, for scripts/prerender.mjs: the overlay and the accessible list are in it; the 3D stage
 * starts in the browser. */
export function render() {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

/** schema.org description of the page: the component, and the twelve demo projects as an ItemList. */
export function structuredData(site = "") {
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: "OrbitGallery",
      description:
        "An immersive 3D WebGL curved carousel for React: project cards on an arc over a reflective floor, with drag and scroll physics, a shared-element open transition, light and dark themes, an accessible list and a no-WebGL fallback.",
      programmingLanguage: ["TypeScript", "GLSL"],
      runtimePlatform: "React 19, three.js, React Three Fiber",
      keywords: "3D carousel React, WebGL gallery component, curved carousel, React Three Fiber carousel, portfolio showcase",
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "OrbitGallery demo projects",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "CreativeWork",
          name: item.title,
          genre: item.subtitle,
          description: item.description,
          image: `${site}${item.image}`,
          url: `${site}/#${item.id}`,
          keywords: item.tags?.join(", "),
        },
      })),
    },
  ];
}
