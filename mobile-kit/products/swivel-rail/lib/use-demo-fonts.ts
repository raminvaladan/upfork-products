import { useFonts } from 'expo-font';
import { useMemo } from 'react';

import type { TurnrailFonts } from '../components/turnrail';

/**
 * The demos' fonts, once they have loaded: Instrument Serif for display, Geist for the interface
 * (SIL Open Font Licence, assets/fonts/OFL.txt), one family per weight. Until they load, and
 * anywhere they cannot, Turnrail uses the system's faces.
 */
export function useDemoFonts(): TurnrailFonts | undefined {
  const [loaded] = useFonts({
    InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf'),
    Geist: require('../assets/fonts/Geist-Regular.ttf'),
    'Geist-Medium': require('../assets/fonts/Geist-Medium.ttf'),
    'Geist-SemiBold': require('../assets/fonts/Geist-SemiBold.ttf'),
  });
  return useMemo<TurnrailFonts | undefined>(
    () => (loaded ? { display: 'InstrumentSerif', text: 'Geist', textMedium: 'Geist-Medium', textSemibold: 'Geist-SemiBold' } : undefined),
    [loaded],
  );
}
