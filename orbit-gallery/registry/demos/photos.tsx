"use client";

import { OrbitGallery, type OrbitItem } from "@/components/orbit-gallery";

// With photographs: pictures from picsum.photos (Unsplash photos, Unsplash licence), served with CORS headers as
// WebGL textures need. Swap in your own; 2048 px WebP posters are ideal.

const PHOTOS: [id: number, title: string, subtitle: string][] = [
  [967, "Low Orbit", "Immersive exhibition · 2026"],
  [953, "Atrium", "Spatial identity · 2025"],
  [893, "Undertow", "Editorial site · 2025"],
  [901, "Borealis", "Data visualisation · 2026"],
  [525, "Dune Sessions", "Campaign · 2025"],
  [942, "Monolith", "Brand system · 2024"],
  [1079, "Halo", "Product launch · 2026"],
  [1069, "Drift", "Aquarium app · 2024"],
  [564, "Slot Canyon", "Hospitality website · 2025"],
  [618, "Lattice", "Pavilion · 2024"],
  [1042, "Nightfall", "Motion identity · 2025"],
  [508, "Nave", "Exhibition design · 2026"],
];

const items: OrbitItem[] = PHOTOS.map(([id, title, subtitle], i) => ({
  id: `photo-${id}`,
  title,
  subtitle,
  image: `https://picsum.photos/id/${id}/1600/1000`,
  placeholder: ["#0b1020", "#2a2018", "#151515", "#06201a", "#3a2416", "#1a1c2a"][i % 6],
  featured: i % 2 === 0,
}));

export default function OrbitGalleryPhotos() {
  return (
    <div className="fixed inset-0 bg-black">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"
      />
      <OrbitGallery
        items={items}
        filter={(item) => Boolean(item.featured)}
        effects="cinematic"
        theme={{
          mode: "dark",
          fontDisplay: '"Instrument Serif", Georgia, serif',
          fontMono: '"Geist Mono", ui-monospace, monospace',
        }}
        brand={<a href="#">Orbit Studio</a>}
        cta={<a href="#">Start a project ↗</a>}
      />
    </div>
  );
}
