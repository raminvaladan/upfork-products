import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { useScheme } from '../../lib/use-scheme';
import { BuyingCard } from './buying-card';
import { BagButton, type PillState } from './controls';
import { Pool } from './rail';
import { railLayout, RailView } from './rail-view';
import { BagSheet, DetailSheet, SizeGuideSheet } from './sheets';
import { ACCENT, accentFor, COLOURS, defaultFormatPrice, LABELS } from './theme';
import type { BagLine, Garment, SwivelProps } from './types';

const SYSTEM_SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
const ZERO = { top: 0, bottom: 0, left: 0, right: 0 };

type Open = { kind: 'detail' | 'guide' | 'bag' } | null;

/**
 * Swivel: a rail of garments on hangers across the top of the screen. The piece in front faces
 * you and can be bought right under the rail; the others hang side-on and bunch at the ends.
 * Every size comes from the component's own layout, never the window (kit rule window-size).
 */
export default function Swivel(props: SwivelProps) {
  const { garments, chrome = 'full', storeName = 'Ostrel', turn = 'swivel', dir = 'ltr' } = props;
  const scheme = useScheme(props.scheme);
  const colours = useMemo(() => ({ ...COLOURS[scheme], ...props.theme }), [scheme, props.theme]);
  const accent = accentFor(props.accent ?? ACCENT, scheme);
  const labels = useMemo(() => ({ ...LABELS, ...props.labels }), [props.labels]);
  const formatPrice = props.formatPrice ?? defaultFormatPrice;
  const fonts = useMemo(() => ({ display: props.fonts?.display ?? SYSTEM_SERIF, text: props.fonts?.text }), [props.fonts]);
  const safe = useContext(SafeAreaInsetsContext);
  const insets = props.insets ?? safe ?? ZERO;

  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - box.w) > 0.5 || Math.abs(height - box.h) > 0.5) setBox({ w: width, h: height });
  };

  const n = garments.length;
  const [ownIndex, setOwnIndex] = useState(Math.min(n - 1, Math.max(0, props.defaultIndex ?? 0)));
  const index = props.index ?? ownIndex;
  const [ways, setWays] = useState<Record<string, number>>({});
  const [sizes, setSizes] = useState<Record<string, string | null>>({});
  const [ownBag, setOwnBag] = useState<BagLine[]>([]);
  const bag = props.bag ?? ownBag;
  const [ownSaved, setOwnSaved] = useState<string[]>([]);
  const saved = props.saved ?? ownSaved;
  const [open, setOpen] = useState<Open>(props.openId ? { kind: 'detail' } : null);
  const [pill, setPill] = useState<{ id: string; state: PillState; reason?: string } | null>(null);
  // One short hint on first view, gone once the rail has moved (§5).
  const [moved, setMoved] = useState(false);

  const railPos = useSharedValue(index);
  const settle = useSharedValue(1);
  useEffect(() => {
    railPos.value = index;
    settle.value = 1;
  }, [index, railPos, settle]);

  const g = garments[index];
  const way = g ? ways[g.id] ?? 0 : 0;
  const size = g ? sizes[g.id] ?? null : null;
  const cw = g ? g.colourways[Math.min(way, g.colourways.length - 1)] : undefined;

  const goTo = useCallback(
    (i: number) => {
      const next = Math.min(n - 1, Math.max(0, i));
      setMoved(true);
      if (props.index == null) setOwnIndex(next);
      props.onIndexChange?.(next);
    },
    [n, props],
  );
  const setBag = (lines: BagLine[]) => {
    if (!props.bag) setOwnBag(lines);
    props.onBagChange?.(lines);
  };
  const pillState: PillState = pill && g && pill.id === g.id ? pill.state : size || (cw && cw.sizes.length === 1) ? 'ready' : 'choose';
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const add = async () => {
    if (!g || !cw) return;
    const label = size ?? (cw.sizes.length === 1 ? cw.sizes[0].label : null);
    if (!label) {
      setPill({ id: g.id, state: 'choose' });
      return;
    }
    const chosen = cw.sizes.find((s) => s.label === label)!;
    setPill({ id: g.id, state: 'adding' });
    try {
      await props.onAddToBag?.(g, { colour: cw.name, size: chosen });
      const id = `${g.id}|${cw.name}|${label}`;
      const found = bag.find((l) => l.id === id);
      setBag(found ? bag.map((l) => (l.id === id ? { ...l, quantity: l.quantity + 1 } : l)) : [...bag, { id, garmentId: g.id, colour: cw.name, size: label, quantity: 1, price: g.price, currency: g.currency }]);
      setPill({ id: g.id, state: 'added' });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPill({ id: g.id, state: 'again' }), 1600);
    } catch (e) {
      setPill({ id: g.id, state: 'failed', reason: e instanceof Error ? e.message : String(e) });
    }
  };

  const W = box.w;
  const H = box.h;
  const tablet = Math.min(W, H) >= 700;
  const landscape = W > H && !tablet;
  const small = H < 640 && !landscape;
  const topBar = chrome === 'full' ? 52 + insets.top : insets.top;
  const railW = landscape ? Math.round(W * 0.6) : W;
  const railTop = topBar + (small ? 26 : 36);
  const railZone = landscape ? H - railTop - insets.bottom : Math.round(H * (small ? 0.4 : tablet ? 0.48 : 0.45));
  const longest = Math.max(1, ...garments.map((x) => x.length ?? 70));
  const layout = useMemo(() => railLayout(railW, railTop, railTop + railZone, longest), [railW, railTop, railZone, longest]);
  // The card starts under the longest hem, not at a share of the height chosen for long coats.
  const railBottom = landscape ? railTop + railZone : Math.min(railTop + railZone, Math.ceil(layout.used));
  const colourways = useMemo(() => garments.map((x) => ways[x.id] ?? 0), [garments, ways]);
  const stepped = open?.kind === 'detail' && !tablet && !landscape;

  const card = g ? (
    <BuyingCard garment={g} index={index} count={n} colourway={way} size={size} pill={pillState} pillReason={pill?.reason}
      onColourway={(i) => setWays({ ...ways, [g.id]: i })} onSize={(s) => { setSizes({ ...sizes, [g.id]: s }); setPill(null); }}
      onAdd={add} onOpen={() => { setOpen({ kind: 'detail' }); props.onOpenChange?.(g.id); }} onStep={(d) => goTo(index + d)}
      colours={colours} accent={accent} labels={labels} formatPrice={formatPrice} fonts={fonts} tight={small} />
  ) : null;

  return (
    <View style={[styles.root, { backgroundColor: colours.surface }, props.style]} onLayout={onLayout}>
      {W > 0 ? (
        <View style={[StyleSheet.absoluteFill, stepped && styles.stepped]}>
          <Pool width={W} height={H} colours={colours} reach={Math.max(260, railBottom * 1.15)} />
          <View style={{ position: 'absolute', left: 0, top: 0, width: railW, height: railBottom }}>
            <RailView garments={garments} colourways={colourways} width={railW} height={railBottom} layout={layout} railPos={railPos} settle={settle}
              model={turn} colours={colours} scheme={scheme} dir={dir} formatPrice={formatPrice} marks={labels} tagFont={fonts.text} pool={false} />
          </View>
          {chrome === 'full' ? (
            <View style={[styles.topBar, { paddingTop: insets.top, height: topBar, width: W }]}>
              <Text style={[styles.store, { color: colours.ink, fontFamily: fonts.display }]} accessibilityRole="header">{storeName}</Text>
              <BagButton count={bag.reduce((s, l) => s + l.quantity, 0)} onPress={() => setOpen({ kind: 'bag' })} colours={colours} labels={labels} accent={accent} textFont={fonts.text} />
            </View>
          ) : null}
          <View style={[styles.heading, { top: topBar + 2 }]} pointerEvents="none">
            <Text style={[styles.headingText, { color: colours.ink, fontFamily: fonts.display }]}>{labels.heading}</Text>
            {!small ? <Text style={[styles.sub, { color: colours.muted, fontFamily: fonts.text }]}>{labels.subheading}</Text> : null}
          </View>
          {!moved && n > 1 && layout.used - 26 + 26 <= railBottom ? (
            <Text pointerEvents="none" style={[styles.hint, { top: railBottom - 22, width: railW, color: colours.muted, fontFamily: fonts.text }]}>{labels.hint}</Text>
          ) : null}
          {landscape ? (
            <ScrollView style={{ position: 'absolute', left: railW, top: topBar, width: W - railW, bottom: 0 }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 + insets.bottom }}>
              {card}
            </ScrollView>
          ) : (
            <ScrollView style={{ position: 'absolute', left: 0, top: railBottom, width: W, bottom: 0 }} contentContainerStyle={{ paddingBottom: 12 + insets.bottom, maxWidth: tablet ? 560 : undefined, alignSelf: tablet ? 'center' : undefined, width: tablet ? Math.min(560, W) : undefined }}>
              {card}
            </ScrollView>
          )}
        </View>
      ) : null}

      {W > 0 && g && open?.kind === 'detail' ? (
        <DetailSheet garment={g} index={index} count={n} colourway={way} size={size} pill={pillState} saved={saved.includes(g.id)} bagCount={bag.reduce((s, l) => s + l.quantity, 0)}
          width={W} height={H} topInset={insets.top} bottomInset={insets.bottom} side={tablet || landscape ? { width: Math.min(460, Math.round(W * (landscape ? 0.5 : 0.48))) } : undefined}
          onClose={() => { setOpen(null); props.onOpenChange?.(null); }} onStep={(d) => goTo(index + d)}
          onColourway={(i) => setWays({ ...ways, [g.id]: i })} onSize={(s) => { setSizes({ ...sizes, [g.id]: s }); setPill(null); }} onAdd={add}
          onSave={() => { const next = saved.includes(g.id) ? saved.filter((x) => x !== g.id) : [...saved, g.id]; if (!props.saved) setOwnSaved(next); props.onSavedChange?.(next); }}
          onGuide={() => setOpen({ kind: 'guide' })} onBag={() => setOpen({ kind: 'bag' })}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && g && open?.kind === 'guide' ? (
        <SizeGuideSheet garment={g} size={size} onClose={() => setOpen({ kind: 'detail' })} height={H} bottomInset={insets.bottom}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && open?.kind === 'bag' ? (
        <BagSheet lines={bag} garments={garments} onClose={() => setOpen(null)} height={H} bottomInset={insets.bottom}
          onQuantity={(id, q) => setBag(bag.map((l) => (l.id === id ? { ...l, quantity: q } : l)))} onRemove={(id) => setBag(bag.filter((l) => l.id !== id))}
          onCheckout={() => props.onCheckout?.()} colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
    </View>
  );
}

export type { Garment };

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  stepped: { transform: [{ scale: 0.94 }] },
  topBar: { position: 'absolute', left: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  store: { fontSize: 26, lineHeight: 30 },
  heading: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  headingText: { fontSize: 20, lineHeight: 24 },
  sub: { fontSize: 13 },
  hint: { position: 'absolute', left: 0, textAlign: 'center', fontSize: 13 },
});
