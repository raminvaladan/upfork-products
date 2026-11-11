"use client";
// @upfork layout=full-page background=plain

// A small rail of eight pieces, with no tray: the shortest useful Hangline.
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/fraunces";
import "../ellund/ellund.css";
import "../ellund/looks.css";
import Hangline from "../hangline/hangline";
import { garments } from "../ellund/garments";

export default function SmallRail({ theme = "light", look = "a" }: { theme?: "light" | "dark" | "auto"; look?: "a" | "b" | "c" }) {
  return (
    <div className="ell-page" data-theme={theme} data-look={look}>
      <Hangline garments={garments.slice(0, 8)} theme={theme} storeName="Ellund" heading="Eight for now." wall={{ src: "/hangline/room/wall-relief.webp" }} />
    </div>
  );
}
