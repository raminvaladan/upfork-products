import { useFonts } from 'expo-font';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';

import Turnrail, { COLOURS } from '../components/turnrail';
import { garments } from '../lib/demo-garments';
import { type Scheme, useScheme } from '../lib/use-scheme';

/**
 * A clothing store's rail: fourteen pieces, both colourways of the puffer, sizes with stock.
 * The display serif is Instrument Serif (SIL Open Font Licence, assets/fonts/OFL.txt); until it
 * loads, and anywhere it cannot, the system's serif is used. The demo brings its own safe-area
 * provider, because UpFork's preview gives demos none (kit README).
 *
 * The store's own work stands in two places: adding to the bag takes 600 ms, as a request would,
 * and "Checkout" says where the store's checkout would open, since this demo sells nothing.
 */
export default function Store({ scheme: asked }: { scheme?: Scheme }) {
  const scheme = useScheme(asked);
  const [loaded] = useFonts({ InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf') });
  const [note, setNote] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const checkout = () => {
    setNote(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(false), 2600);
  };
  const c = COLOURS[scheme];
  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <Turnrail garments={garments} scheme={scheme} fonts={loaded ? { display: 'InstrumentSerif' } : undefined} storeName="Ostrel" defaultIndex={3}
          onAddToBag={pretendRequest} onCheckout={checkout} />
        {note ? (
          <SafeAreaInsetsContext.Consumer>
            {(insets) => (
              <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(200)} pointerEvents="none"
                style={[styles.note, { top: (insets?.top ?? 0) + 12, backgroundColor: c.ink }]} accessibilityLiveRegion="polite">
                <Text style={[styles.noteText, { color: c.surface }]}>Your store's checkout opens here. This demo sells nothing.</Text>
              </Animated.View>
            )}
          </SafeAreaInsetsContext.Consumer>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

/** Stands in for the store's own request: the pill shows its progress for as long as it takes. */
function pretendRequest() {
  return new Promise<void>((done) => setTimeout(done, 600));
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  note: { position: 'absolute', left: 16, right: 16, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  noteText: { fontSize: 14, lineHeight: 19, textAlign: 'center' },
});
