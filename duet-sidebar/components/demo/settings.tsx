"use client";

import {
  DuetGlyphs,
  DuetSection,
  DuetSegmented,
  DuetSelect,
  DuetSetting,
  DuetSwatches,
  DuetSwitch,
  DuetView,
  TINTS,
} from "@/components/duet-sidebar";
import { LANGS, type Lang } from "./data";
import type { DemoState, DemoTint } from "./use-demo";

const WORDS: Record<Lang, Record<string, string>> = {
  en: { appearance: "Appearance", light: "Light", dark: "Dark", auto: "Auto", tint: "Glass tint", play: "Autoplay", playHint: "Play the next video", cc: "Captions", ccHint: "When a video has them", lang: "Language" },
  fa: { appearance: "ظاهر", light: "روشن", dark: "تیره", auto: "خودکار", tint: "رنگ شیشه", play: "پخش خودکار", playHint: "ویدیوی بعدی پخش شود", cc: "زیرنویس", ccHint: "وقتی ویدیو زیرنویس دارد", lang: "زبان" },
  de: { appearance: "Darstellung", light: "Hell", dark: "Dunkel", auto: "Auto", tint: "Glasfarbe", play: "Autoplay", playHint: "Nächstes Video abspielen", cc: "Untertitel", ccHint: "Wenn ein Video welche hat", lang: "Sprache" },
  es: { appearance: "Apariencia", light: "Claro", dark: "Oscuro", auto: "Auto", tint: "Tinte del cristal", play: "Reproducción automática", playHint: "Reproducir el siguiente vídeo", cc: "Subtítulos", ccHint: "Cuando el vídeo los tiene", lang: "Idioma" },
};

const TINT_NAMES: Record<DemoTint, string> = { crimson: "Crimson", ocean: "Ocean", violet: "Violet", graphite: "Graphite", clear: "Clear" };

/** The Settings view, built from Duet's exported primitives and wired to the demo's real props. */
export function DemoSettings({ demo }: { demo: DemoState }) {
  const choice = demo.themeChoice;
  const setChoice = demo.setThemeChoice;
  const w = WORDS[demo.lang];
  return (
    <DuetView>
      <DuetSection label={w.appearance}>
        <DuetSegmented
          label={w.appearance}
          value={choice}
          onValueChange={setChoice}
          options={[
            { value: "light", label: w.light, icon: DuetGlyphs.Sun },
            { value: "dark", label: w.dark, icon: DuetGlyphs.Moon },
            { value: "system", label: w.auto, icon: DuetGlyphs.Monitor },
          ]}
        />
      </DuetSection>
      <DuetSection label={w.tint}>
        <DuetSwatches
          label={w.tint}
          value={demo.tint}
          onValueChange={demo.setTint}
          options={(["crimson", "ocean", "violet", "graphite", "clear"] as DemoTint[]).map((t) => ({
            value: t,
            label: TINT_NAMES[t],
            color: t === "clear" ? "clear" : TINTS[t],
          }))}
        />
      </DuetSection>
      <div>
        <DuetSetting icon={DuetGlyphs.PlayCircle} label={w.play} hint={w.playHint}>
          <DuetSwitch label={w.play} checked={demo.autoplay} onCheckedChange={demo.setAutoplay} />
        </DuetSetting>
        <DuetSetting icon={DuetGlyphs.Captions} label={w.cc} hint={w.ccHint}>
          <DuetSwitch label={w.cc} checked={demo.captions} onCheckedChange={demo.setCaptions} />
        </DuetSetting>
        <DuetSetting icon={DuetGlyphs.Globe} label={w.lang}>
          <DuetSelect label={w.lang} value={demo.lang} onValueChange={demo.setLang} options={LANGS} />
        </DuetSetting>
      </div>
    </DuetView>
  );
}
