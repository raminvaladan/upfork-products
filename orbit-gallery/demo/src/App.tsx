import { OrbitGallery, type EffectsPreset, type FloorMode, type LayoutName, type QualityMode } from "orbit-gallery";
import { items } from "./data/items";

const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);

export function App() {
  return (
    <main style={{ height: "100svh" }}>
      <OrbitGallery
        items={items}
        filter={(item) => Boolean(item.featured)}
        effects={(params.get("effects") as EffectsPreset) ?? "balanced"}
        floor={(params.get("floor") as FloorMode) ?? "reflective"}
        quality={(params.get("quality") as QualityMode) ?? "auto"}
        layout={(params.get("layout") as LayoutName) ?? "arc"}
        theme={(params.get("theme") as "dark" | "light" | "auto") ?? "dark"}
      />
    </main>
  );
}
