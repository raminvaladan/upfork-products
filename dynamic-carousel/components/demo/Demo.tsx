"use client";

import { useState, useSyncExternalStore } from "react";
import { demoFonts } from "./demo-fonts";
import { AtelierPage } from "./sections";
import { ThemeSwitch } from "./ThemeSwitch";
import { DEFAULT_TUNING, TunePanel, type Tuning } from "./TunePanel";

const noop = () => () => {};
const wantsTuning = () => process.env.NODE_ENV === "development" || new URLSearchParams(location.search).has("tune");

/** The demo page: the Atelier Morrow page with a theme switch, and the Tune panel in development or with ?tune. */
export function Demo() {
  const [tuning, setTuning] = useState<Tuning>(DEFAULT_TUNING);
  const tune = useSyncExternalStore(noop, wantsTuning, () => false);
  const { interval, ...rest } = tuning;
  return (
    <div style={demoFonts}>
      <AtelierPage feel={{ ...rest, autoplay: { interval, pauseOnHover: true } }} headerAction={<ThemeSwitch />} />
      {tune && <TunePanel value={tuning} onChange={setTuning} />}
    </div>
  );
}
