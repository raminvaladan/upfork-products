import { useFonts } from 'expo-font';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Turnrail from '../components/turnrail';
import type { Scheme } from '../lib/use-scheme';
import { garments } from '../lib/demo-garments';

/**
 * A clothing store's rail: fourteen pieces, both colourways of the puffer, sizes with stock.
 * The display serif is Instrument Serif (SIL Open Font Licence, assets/fonts/OFL.txt); until it
 * loads, and anywhere it cannot, the system's serif is used. The demo brings its own safe-area
 * provider, because UpFork's preview gives demos none (kit README).
 */
export default function Store({ scheme = 'light' }: { scheme?: Scheme }) {
  const [loaded] = useFonts({ InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf') });
  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <Turnrail garments={garments} scheme={scheme} fonts={loaded ? { display: 'InstrumentSerif' } : undefined} storeName="Ostrel" defaultIndex={3}
          onAddToBag={pretendRequest} />
      </View>
    </SafeAreaProvider>
  );
}

/** Stands in for the store's own request: the pill shows its progress for as long as it takes. */
function pretendRequest() {
  return new Promise<void>((done) => setTimeout(done, 600));
}

const styles = StyleSheet.create({ page: { flex: 1 } });
