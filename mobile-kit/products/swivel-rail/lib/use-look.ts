import { useFonts } from 'expo-font';
import { useMemo } from 'react';

import type { TurnrailFonts } from '../components/turnrail';
import { LOOKS, lookFromAddress } from './looks';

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
