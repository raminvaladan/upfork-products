"use client";
// @upfork layout=fullscreen background=light

// A small rail of eight pieces, with no tray: the shortest useful Hangline.
import Hangline from "@/registry/hangline/hangline";
import { garments } from "@/src/data/garments";

export default function SmallRail({ theme = "light" }: { theme?: "light" | "dark" | "auto" }) {
  return (
    <div className="ell-page" data-theme={theme}>
      <Hangline garments={garments.slice(0, 8)} theme={theme} storeName="Ellund" heading="Eight for now." wall={{ src: "/hangline/room/wall-relief.webp" }} />
    </div>
  );
}
