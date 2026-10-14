import { StatusBar } from 'expo-status-bar';
import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { loadCanvasKit } from './canvaskit';
import { demos } from './demos.gen';
import { readRoute, writeRoute } from './route';
import type { DemoEntry, DemoProps, Route, Scheme, ThemeChoice } from './types';

const PALETTE = {
  light: {
    page: '#F4F5F7',
    card: '#FFFFFF',
    text: '#0B0C0E',
    muted: '#6B7079',
    line: 'rgba(11, 12, 14, 0.08)',
    chip: 'rgba(11, 12, 14, 0.06)',
    float: 'rgba(255, 255, 255, 0.86)',
  },
  dark: {
    page: '#0A0A0C',
    card: '#151619',
    text: '#F2F3F5',
    muted: '#9A9EA6',
    line: 'rgba(255, 255, 255, 0.08)',
    chip: 'rgba(255, 255, 255, 0.08)',
    float: 'rgba(28, 29, 33, 0.86)',
  },
} as const;

const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = { auto: 'light', light: 'dark', dark: 'auto' };
const THEME_LABEL: Record<ThemeChoice, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' };

/** The kit's dev app: every product's demos in a list, one full screen at a time. Never listed. */
export function Shell() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <ShellContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ShellContent() {
  const [route, setRoute] = useState<Route>(readRoute);
  const system = useColorScheme();
  const scheme: Scheme =
    route.theme === 'auto' ? (system === 'dark' ? 'dark' : 'light') : route.theme;

  useEffect(() => writeRoute(route), [route]);

  const entry = route.demo ? demos.find((d) => d.id === route.demo) : undefined;
  const go = (next: Partial<Route>) => setRoute((current) => ({ ...current, ...next }));
  const cycleTheme = () => go({ theme: NEXT_THEME[route.theme] });

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {entry ? (
        <DemoScreen
          key={entry.id}
          entry={entry}
          scheme={scheme}
          theme={route.theme}
          chrome={route.chrome}
          onBack={() => go({ demo: null })}
          onTheme={cycleTheme}
        />
      ) : (
        <DemoList
          scheme={scheme}
          theme={route.theme}
          missing={route.demo}
          onOpen={(id) => go({ demo: id })}
          onTheme={cycleTheme}
        />
      )}
    </>
  );
}

function DemoList(props: {
  scheme: Scheme;
  theme: ThemeChoice;
  missing: string | null;
  onOpen: (id: string) => void;
  onTheme: () => void;
}) {
  const colors = PALETTE[props.scheme];
  const insets = useSafeAreaInsets();
  const products = groupByProduct(demos);

  return (
    <ScrollView
      style={{ backgroundColor: colors.page }}
      contentContainerStyle={[
        styles.list,
        { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 28 },
      ]}>
      <View style={styles.listHeader}>
        <View style={styles.fill}>
          <Text style={[styles.kicker, { color: colors.muted }]}>UpFork</Text>
          <Text style={[styles.title, { color: colors.text }]}>Mobile Kit</Text>
        </View>
        <Chip label={THEME_LABEL[props.theme]} scheme={props.scheme} onPress={props.onTheme} />
      </View>
      <Text style={[styles.summary, { color: colors.muted }]}>
        {products.length} {products.length === 1 ? 'product' : 'products'} · {demos.length}{' '}
        {demos.length === 1 ? 'demo' : 'demos'}
      </Text>

      {props.missing ? (
        <Text style={[styles.notice, { color: colors.muted, borderColor: colors.line }]}>
          No demo “{props.missing}”. Run npm run index after adding one.
        </Text>
      ) : null}

      {products.map(([product, entries]) => (
        <View key={product} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>
            {entries[0].productTitle}
          </Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            {entries.map((entry, index) => (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                onPress={() => props.onOpen(entry.id)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
                  pressed && { backgroundColor: colors.chip },
                ]}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>{entry.title}</Text>
                {entry.skia ? (
                  <Text style={[styles.tag, { color: colors.muted, backgroundColor: colors.chip }]}>
                    Skia
                  </Text>
                ) : null}
                <Text style={[styles.chevron, { color: colors.muted }]}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

function DemoScreen(props: {
  entry: DemoEntry;
  scheme: Scheme;
  theme: ThemeChoice;
  chrome: boolean;
  onBack: () => void;
  onTheme: () => void;
}) {
  const [Demo, setDemo] = useState<ComponentType<DemoProps> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const colors = PALETTE[props.scheme];
  const { entry } = props;

  useEffect(() => {
    let live = true;
    // On the web, Skia's module may not even be imported before CanvasKit is ready.
    (entry.skia ? loadCanvasKit() : Promise.resolve())
      .then(() => entry.load())
      .then((module) => live && setDemo(() => module.default))
      .catch((reason: unknown) => live && setError(String(reason)));
    return () => {
      live = false;
    };
  }, [entry]);

  return (
    <View style={[styles.fill, { backgroundColor: colors.page }]}>
      {Demo ? (
        <AsOnUpFork scheme={props.scheme}>
          <Demo scheme={props.scheme} />
        </AsOnUpFork>
      ) : (
        <View style={styles.center}>
          {error ? (
            <Text style={[styles.error, { color: colors.text }]}>{error}</Text>
          ) : (
            <ActivityIndicator color={colors.muted} />
          )}
        </View>
      )}
      {props.chrome ? (
        <View pointerEvents="box-none" style={[styles.floatBar, { top: insets.top + 10 }]}>
          <Chip label="‹ Demos" scheme={props.scheme} onPress={props.onBack} floating />
          <Chip label={THEME_LABEL[props.theme]} scheme={props.scheme} onPress={props.onTheme} floating />
        </View>
      ) : null}
    </View>
  );
}

/**
 * A demo as UpFork's preview renders it: under a gesture root but no safe-area provider (the shell's own is hidden), so
 * a demo that needs one and doesn't bring it crashes here too, with the preview's message, instead of only on the site.
 */
function AsOnUpFork(props: { scheme: Scheme; children: ReactNode }) {
  return (
    <SafeAreaFrameContext.Provider value={null}>
      <SafeAreaInsetsContext.Provider value={null}>
        <DemoBoundary scheme={props.scheme}>{props.children}</DemoBoundary>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  );
}

class DemoBoundary extends Component<{ scheme: Scheme; children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }

  render() {
    if (this.state.error === null) return this.props.children;
    const colors = PALETTE[this.props.scheme];
    return (
      <View style={styles.center}>
        <Text style={[styles.error, { color: colors.text }]}>This demo crashed while rendering. {this.state.error}</Text>
      </View>
    );
  }
}

function Chip(props: { label: string; scheme: Scheme; onPress: () => void; floating?: boolean }) {
  const colors = PALETTE[props.scheme];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: props.floating ? colors.float : colors.chip,
          borderColor: colors.line,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Text style={[styles.chipText, { color: colors.text }]}>{props.label}</Text>
    </Pressable>
  );
}

function groupByProduct(entries: DemoEntry[]): [string, DemoEntry[]][] {
  const groups = new Map<string, DemoEntry[]>();
  for (const entry of entries) {
    groups.set(entry.product, [...(groups.get(entry.product) ?? []), entry]);
  }
  return [...groups.entries()];
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  list: { paddingHorizontal: 20, gap: 8 },
  listHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  kicker: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -0.6, marginTop: 2 },
  summary: { fontSize: 14, marginBottom: 12 },
  notice: {
    fontSize: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  section: { marginTop: 12, gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: '600', marginLeft: 4 },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 52, gap: 10 },
  rowTitle: { flex: 1, fontSize: 16, fontWeight: '500' },
  tag: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  chevron: { fontSize: 22, marginTop: -2 },
  floatBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chip: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  error: { fontSize: 14, textAlign: 'center' },
});
