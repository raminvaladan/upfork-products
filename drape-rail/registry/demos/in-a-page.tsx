"use client";
// @upfork layout=full-page background=plain

// Hangline as one section of an ordinary page: about one screen tall, the page scrolls past it, the vertical
// wheel stays the page's, and a piece opens below the page's own header.
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/fraunces";
import "../ellund/ellund.css";
import "../ellund/looks.css";
import Hangline from "../hangline/hangline";
import { accessories } from "../ellund/accessories";
import { garments } from "../ellund/garments";

const HEADER = 64;

export default function InAPage({ theme = "light", look = "a" }: { theme?: "light" | "dark" | "auto"; look?: "a" | "b" | "c" }) {
  return (
    <div className="pg" data-theme={theme} data-look={look}>
      <header className="pg-head" style={{ height: HEADER }}>
        <span className="pg-logo">Ellund</span>
        <nav className="pg-nav" aria-label="Site">
          <a href="#new">New in</a>
          <a href="#stores">Stores</a>
          <a href="#care">Care</a>
        </nav>
      </header>
      <section className="pg-hero">
        <p className="pg-kicker">This week</p>
        <h1 className="pg-title">Layers for the first cold mornings.</h1>
        <p className="pg-text">A short run of jackets and knits, picked for the season. Browse the rail below, or come and try them on.</p>
      </section>
      <section id="new" className="pg-rail" aria-label="New in">
        <Hangline garments={garments} accessories={accessories} theme={theme} heading="Fresh on the rail." eyebrow="New in, picked to wear now." wall={{ src: "/hangline/room/wall-relief.webp" }} tray={{ src: "/hangline/room/tray.webp" }} detailTop={HEADER} />
      </section>
      <section id="stores" className="pg-more">
        <h2>Visit us</h2>
        <p>Two small shops, open every day but Monday. Bring what you bought online and we will fit it for free.</p>
      </section>
      <section id="care" className="pg-more">
        <h2>Care</h2>
        <p>Wash less, air more. Every piece on the rail carries its own care line; ask us about the rest.</p>
      </section>
    </div>
  );
}
