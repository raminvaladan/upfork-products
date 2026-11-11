// Three looks for Ramin to choose from, each a palette, a wall and a control styling, in light and
// dark. The store demo picks one by `?look=a|b|c` on the web; "a" is the default (and the
// component's own defaults). Once he has chosen, the other two go before listing.
import { useFonts } from 'expo-font';
import { useMemo } from 'react';

import type { TurnrailColours, TurnrailFonts, TurnrailSkin } from '../components/turnrail';

export type Look = {
  name: string;
  idea: string;
  colours: { light: TurnrailColours; dark: TurnrailColours };
  skin: TurnrailSkin;
};

const hangers = { light: { wood: '#C9A982', woodDark: '#8E6E4E' }, dark: { wood: '#A88763', woodDark: '#735A3F' } };

export const LOOKS: Record<'a' | 'b' | 'c', Look> = {
  a: {
    name: 'Gallery',
    idea: 'A quiet limewashed wall and small, sharp graphite controls, so the clothes carry all the colour.',
    skin: { radius: 4, swatch: 'circle', labelCase: 'sentence', wall: 'limewash' },
    colours: {
      light: {
        surface: '#E9E5DE', pool: '#F7F4EF', ink: '#1C1B19', muted: '#5C574F', line: 'rgba(28,27,25,0.14)', card: '#F4F1EC',
        rail: '#26231F', railLight: '#5A544D', ...hangers.light, hook: '#7A766F', shadow: '#2E2721', dim: 'rgba(20,18,16,0.36)',
        accent: '#1C1B19', onAccent: '#F7F4EF', tag: '#FBF9F5', tagInk: '#1C1B19', wallShade: '#7D7365',
      },
      dark: {
        surface: '#1A1917', pool: '#2B2824', ink: '#EEEAE3', muted: '#A7A198', line: 'rgba(238,234,227,0.14)', card: '#211F1C',
        rail: '#0B0A09', railLight: '#66605A', ...hangers.dark, hook: '#9D988F', shadow: '#000000', dim: 'rgba(0,0,0,0.55)',
        accent: '#EEEAE3', onAccent: '#1A1917', tag: '#ECE6DB', tagInk: '#1C1B19', wallShade: '#000000',
      },
    },
  },
  b: {
    name: 'Linen',
    idea: 'Warm natural linen and soft rounded controls in deep espresso, like a small boutique’s fitting room.',
    skin: { radius: 'pill', swatch: 'circle', labelCase: 'sentence', wall: 'linen' },
    colours: {
      light: {
        surface: '#E3D9CB', pool: '#F4ECE1', ink: '#2B231D', muted: '#62564B', line: 'rgba(43,35,29,0.15)', card: '#F1E9DE',
        rail: '#2E2620', railLight: '#64574B', ...hangers.light, hook: '#7C7368', shadow: '#3A2C20', dim: 'rgba(30,22,16,0.36)',
        accent: '#4A3426', onAccent: '#F6EFE5', tag: '#FAF5EC', tagInk: '#2B231D', wallShade: '#86735E',
      },
      dark: {
        surface: '#1F1A16', pool: '#30281F', ink: '#F1E9DE', muted: '#B1A598', line: 'rgba(241,233,222,0.14)', card: '#27211C',
        rail: '#0D0A08', railLight: '#6D6155', ...hangers.dark, hook: '#A39A8F', shadow: '#000000', dim: 'rgba(0,0,0,0.55)',
        accent: '#E3D2BC', onAccent: '#1F1A16', tag: '#EFE5D5', tagInk: '#2B231D', wallShade: '#000000',
      },
    },
  },
  c: {
    name: 'Concrete',
    idea: 'Cool pale plaster, square black controls and small capitals: the strict look of a concept store.',
    skin: { radius: 0, swatch: 'square', labelCase: 'upper', wall: 'plaster' },
    colours: {
      light: {
        surface: '#E0E0DD', pool: '#F1F1EE', ink: '#121314', muted: '#55575A', line: 'rgba(18,19,20,0.16)', card: '#ECECE9',
        rail: '#1A1B1C', railLight: '#5B5D5F', ...hangers.light, hook: '#7A7C7E', shadow: '#22262A', dim: 'rgba(14,15,16,0.38)',
        accent: '#121314', onAccent: '#F4F4F1', tag: '#FFFFFF', tagInk: '#121314', wallShade: '#6B7076',
      },
      dark: {
        surface: '#151617', pool: '#282A2D', ink: '#EDEDEB', muted: '#A1A3A6', line: 'rgba(237,237,235,0.15)', card: '#1C1D1F',
        rail: '#060607', railLight: '#63666A', ...hangers.dark, hook: '#9FA2A5', shadow: '#000000', dim: 'rgba(0,0,0,0.58)',
        accent: '#EDEDEB', onAccent: '#151617', tag: '#F1F1EE', tagInk: '#121314', wallShade: '#000000',
      },
    },
  },
};

/** The look the address asks for (`?look=b`), on the web; "a" otherwise. */
export function lookFromAddress(): 'a' | 'b' | 'c' {
  const g = globalThis as { location?: { search?: string } };
  const asked = g.location?.search ? new URLSearchParams(g.location.search).get('look') : null;
  return asked === 'b' || asked === 'c' ? asked : 'a';
}

/**
 * What a demo hands Turnrail: the look's palette for the scheme, its skin, and the fonts once they
 * have loaded (Instrument Serif for display, Geist for the interface; SIL Open Font Licence,
 * assets/fonts/OFL.txt). Until they load, and anywhere they cannot, the system's faces are used.
 */
export function useLook(scheme: 'light' | 'dark') {
  const [loaded] = useFonts({
    InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf'),
    Geist: require('../assets/fonts/Geist-Regular.ttf'),
    'Geist-Medium': require('../assets/fonts/Geist-Medium.ttf'),
    'Geist-SemiBold': require('../assets/fonts/Geist-SemiBold.ttf'),
  });
  const key = lookFromAddress();
  const look = LOOKS[key];
  const fonts = useMemo<TurnrailFonts | undefined>(
    () => (loaded ? { display: 'InstrumentSerif', text: 'Geist', textMedium: 'Geist-Medium', textSemibold: 'Geist-SemiBold' } : undefined),
    [loaded],
  );
  return { key, look, colours: look.colours[scheme], skin: look.skin, fonts };
}
