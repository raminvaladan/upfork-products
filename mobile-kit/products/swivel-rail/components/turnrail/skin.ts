import { createContext, useContext } from 'react';
import type { TextStyle } from 'react-native';

/**
 * How the controls and the wall are drawn, as one family: every button, chip, swatch, arrow and
 * panel takes its corner, its label style and its shape from here, so they always match.
 */
export type TurnrailSkin = {
  /** Corner radius of buttons, chips, the badge and panels, in points; 'pill' rounds them fully. */
  radius: number | 'pill';
  /** A colour swatch's shape. */
  swatch: 'circle' | 'square';
  /** Button and chip labels as written, or in small tracked capitals. */
  labelCase: 'sentence' | 'upper';
  /** The wall behind the rail: its material, at low contrast. */
  wall: 'limewash' | 'linen' | 'plaster';
};

/** The default: limewash, a 4 pt corner, labels as written. */
export const SKIN: TurnrailSkin = { radius: 4, swatch: 'circle', labelCase: 'sentence', wall: 'limewash' };

export const Skin = createContext<TurnrailSkin>(SKIN);
export const useSkin = () => useContext(Skin);

/** The corner for a control `h` points tall. */
export function cornerOf(skin: TurnrailSkin, h: number): number {
  return skin.radius === 'pill' ? h / 2 : Math.min(skin.radius, h / 2);
}

/** A button's or chip's label, as the skin writes it. */
export function labelOf(skin: TurnrailSkin, size = 15): TextStyle {
  return skin.labelCase === 'upper'
    ? { textTransform: 'uppercase', letterSpacing: 1.2, fontSize: Math.round(size * 0.84) }
    : { letterSpacing: 0.15, fontSize: size };
}

/**
 * The fonts, families already loaded. A phone does not pick a weight from one custom family, so
 * each weight of the interface face has its own family name; without them the system face is
 * used, which does.
 */
export type TurnrailFonts = { display?: string; text?: string; textMedium?: string; textSemibold?: string };

export const Fonts = createContext<TurnrailFonts>({});

export type Weight = '400' | '500' | '600' | '700';

/** The interface face at a weight: its own family where loaded, else the weight on the text family. */
export function face(fonts: TurnrailFonts, weight: Weight = '400'): TextStyle {
  if (weight === '500' && fonts.textMedium) return { fontFamily: fonts.textMedium, fontWeight: 'normal' };
  if ((weight === '600' || weight === '700') && fonts.textSemibold) return { fontFamily: fonts.textSemibold, fontWeight: 'normal' };
  return fonts.text ? { fontFamily: fonts.text, fontWeight: weight } : { fontWeight: weight };
}

export function useFace() {
  const fonts = useContext(Fonts);
  return (weight: Weight = '400') => face(fonts, weight);
}
