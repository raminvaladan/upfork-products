"use client";
// @upfork layout=full-page background=plain

// A small rail of eight pieces, with no tray: the shortest useful Hangline.
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/hanken-grotesk";
import "../ellund/ellund.css";
import Hangline from "../hangline/hangline";
import { garments } from "../ellund/garments";

export default function SmallRail({ theme = "light" }: { theme?: "light" | "dark" | "auto" }) {
  return (
    <div className="ell-page" data-theme={theme}>
      <Hangline garments={garments.slice(0, 8)} theme={theme} storeName="Ellund" heading="Eight for now." wall={{ src: "/hangline/room/wall-relief.webp" }} />
    </div>
  );
}
