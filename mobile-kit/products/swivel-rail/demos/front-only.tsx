import { useFonts } from 'expo-font';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Turnrail, { type Garment } from '../components/turnrail';
import { garments } from '../lib/demo-garments';
import { type Scheme, useScheme } from '../lib/use-scheme';

/**
 * The rail for a shop with only front photos (what `fromShopifyProducts` gives, for one): every
 * piece turns with the front-only turn, resting at 70 degrees so its front is still recognisable,
 * and its gallery shows what the shop has. Same store, the side photos left out.
 */
export default function FrontOnly({ scheme: asked }: { scheme?: Scheme }) {
  const scheme = useScheme(asked);
  const [loaded] = useFonts({ InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf') });
  const pieces = useMemo<Garment[]>(
    () => garments.map((g) => ({
      ...g,
      colourways: g.colourways.map(({ side, ...w }) => ({ ...w, gallery: w.gallery.filter((s) => s.kind !== 'side') })),
    })),
    [],
  );
  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <Turnrail garments={pieces} scheme={scheme} fonts={loaded ? { display: 'InstrumentSerif' } : undefined} storeName="Ostrel" defaultIndex={5} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ page: { flex: 1 } });
