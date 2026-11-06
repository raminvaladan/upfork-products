import { useFonts } from 'expo-font';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';

import Turnrail, { ACCENT, accentFor, BagButton, COLOURS, LABELS, type BagLine } from '../components/turnrail';
import { garments } from '../lib/demo-garments';
import { type Scheme, useScheme } from '../lib/use-scheme';

/**
 * Turnrail as one section of a store's page (§11 section mode): the page scrolls past it, and a
 * vertical drag that starts on the rail scrolls the page. The page has its own header with its own
 * bag button (`chrome="none"`): the bag is the page's, and an add flies into the page's button.
 */
export default function InAPage({ scheme: asked }: { scheme?: Scheme }) {
  const scheme = useScheme(asked);
  const c = COLOURS[scheme];
  const [loaded] = useFonts({ InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf') });
  const display = loaded ? 'InstrumentSerif' : undefined;
  const [bag, setBag] = useState<BagLine[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const count = bag.reduce((n, l) => n + l.quantity, 0);
  return (
    <SafeAreaProvider>
      <SafeAreaInsetsContext.Consumer>
        {(insets) => (
          <View style={[styles.page, { backgroundColor: c.surface }]}>
            <View style={[styles.header, { paddingTop: (insets?.top ?? 0) + 6, borderBottomColor: c.line, backgroundColor: c.surface }]}>
              <Text style={[styles.brand, { color: c.ink, fontFamily: display }]} accessibilityRole="header">Ostrel</Text>
              <BagButton count={count} onPress={() => setBagOpen(true)} colours={c} labels={LABELS} accent={accentFor(ACCENT, scheme)} />
            </View>
            <ScrollView contentContainerStyle={{ paddingBottom: (insets?.bottom ?? 0) + 32 }}>
              <View style={styles.intro}>
                <Text style={[styles.kicker, { color: c.muted }]}>Autumn edit</Text>
                <Text style={[styles.title, { color: c.ink, fontFamily: display }]}>Coats and jackets for the cold months</Text>
                <Text style={[styles.body, { color: c.muted }]}>Fourteen pieces, cut and stitched in small runs. Swipe the rail to turn them, and open any piece to see it close up.</Text>
              </View>
              <View style={[styles.section, { borderColor: c.line }]}>
                <Turnrail garments={garments} scheme={scheme} chrome="none" fonts={display ? { display } : undefined} defaultIndex={2}
                  bag={bag} onBagChange={setBag} bagOpen={bagOpen} onBagOpenChange={setBagOpen}
                  insets={{ top: 0, bottom: 0, left: 0, right: 0 }} />
              </View>
              {[
                ['Free returns', 'Send any piece back within 30 days, in its original state, and we refund it in full.'],
                ['Seams and buttons', 'Every seam is taped or bound, and every button is sewn on by hand with a spare in the pocket.'],
                ['Care', 'Most of the rail can be washed cold and dried flat. The labels say which cannot.'],
              ].map(([h, t]) => (
                <View key={h} style={styles.block}>
                  <Text style={[styles.blockTitle, { color: c.ink, fontFamily: display }]}>{h}</Text>
                  <Text style={[styles.body, { color: c.muted }]}>{t}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </SafeAreaInsetsContext.Consumer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  brand: { fontSize: 26, lineHeight: 30 },
  intro: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18, gap: 8 },
  kicker: { fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase' },
  title: { fontSize: 32, lineHeight: 36 },
  body: { fontSize: 15, lineHeight: 22 },
  section: { height: 640, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  block: { paddingHorizontal: 20, paddingTop: 24, gap: 6 },
  blockTitle: { fontSize: 22, lineHeight: 26 },
});
