import { type ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Counter, Price, Swatches } from './buying-card';
import { AddToBagPill, BagButton, CloseButton, Heart, type PillState, SizeChips } from './controls';
import type { BagLine, GalleryShot, Garment, TurnrailColours, TurnrailLabels } from './types';

type Fonts = { display?: string; text?: string };
type Common = { colours: TurnrailColours; accent: string; labels: TurnrailLabels; fonts: Fonts; formatPrice: (a: number, c: string) => string };

/**
 * A sheet over the rail: a dim layer the rail shows through (never the sheet itself, V15), and
 * a sheet sized to its content up to `max` of the height, with a grab handle (§9.3).
 */
export function Sheet({ children, onClose, colours, height, max = 0.9, full, side, bottomInset, labels }: {
  children: ReactNode;
  onClose: () => void;
  colours: TurnrailColours;
  height: number;
  max?: number;
  full?: boolean;
  /** A side panel instead of a bottom sheet (landscape, tablet). */
  side?: { width: number };
  bottomInset: number;
  labels: TurnrailLabels;
}) {
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colours.dim }]} onPress={onClose} accessibilityLabel={labels.close} accessibilityRole="button" />
      <View
        style={[
          side ? [styles.side, { width: side.width, backgroundColor: colours.surface }] : [styles.sheet, { backgroundColor: colours.surface, maxHeight: height * max }],
          full && !side && { height: height * max },
          { paddingBottom: bottomInset },
        ]}
      >
        {side ? null : <View style={[styles.handle, { backgroundColor: colours.line }]} />}
        {children}
      </View>
    </View>
  );
}

function SheetHead({ title, onClose, colours, fonts, labels, right }: { title?: string; onClose: () => void; colours: TurnrailColours; fonts: Fonts; labels: TurnrailLabels; right?: ReactNode }) {
  return (
    <View style={styles.head}>
      <CloseButton onPress={onClose} colours={colours} label={labels.close} />
      {title ? <Text style={[styles.headTitle, { color: colours.ink, fontFamily: fonts.display }]}>{title}</Text> : <View />}
      <View style={styles.headRight}>{right}</View>
    </View>
  );
}

/** The short drawn rod a piece hangs from in the detail, never a hook running off the screen (V20). */
function Rod({ width, colours }: { width: number; colours: TurnrailColours }) {
  return (
    <View style={{ width, height: 18 }}>
      <Svg width={width} height={18}>
        <Path d={`M8 6 L${width - 8} 6`} stroke={colours.rail} strokeWidth={5} strokeLinecap="round" />
        <Path d={`M10 4.7 L${width - 10} 4.7`} stroke={colours.railLight} strokeOpacity={0.5} strokeWidth={1} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function HangingShot({ shot, hook, boxW, boxH, colours }: { shot: GalleryShot; hook?: [number, number]; boxW: number; boxH: number; colours: TurnrailColours }) {
  const k = Math.min(boxW / shot.width, (boxH - 30) / shot.height);
  const w = shot.width * k;
  const h = shot.height * k;
  const hx = hook ? hook[0] : 0.5;
  return (
    <View style={{ width: boxW, height: boxH, alignItems: 'center' }}>
      <Rod width={Math.min(boxW * 0.5, 150)} colours={colours} />
      <View style={{ width: 2, height: 12, backgroundColor: colours.hook, marginTop: -6, borderRadius: 1, transform: [{ translateX: (hx - 0.5) * w }] }} />
      <Image source={shot.source} style={{ width: w, height: h }} resizeMode="contain" accessibilityLabel={shot.alt} />
    </View>
  );
}

function PhotoShot({ shot, boxW, boxH }: { shot: GalleryShot; boxW: number; boxH: number }) {
  const k = Math.min(boxW / shot.width, boxH / shot.height);
  return (
    <View style={{ width: boxW, height: boxH, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={shot.source} style={{ width: shot.width * k, height: shot.height * k, borderRadius: 10 }} accessibilityLabel={shot.alt} />
    </View>
  );
}

export type DetailProps = Common & {
  garment: Garment;
  index: number;
  count: number;
  colourway: number;
  size: string | null;
  pill: PillState;
  saved: boolean;
  bagCount: number;
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  onClose: () => void;
  onStep: (d: number) => void;
  onColourway: (i: number) => void;
  onSize: (s: string) => void;
  onAdd: () => void;
  onSave: () => void;
  onGuide: () => void;
  onBag: () => void;
  side?: { width: number };
};

/** A piece up close: the hero hanging from its rod, the gallery, buying and the details (§8.2). */
export function DetailSheet(p: DetailProps) {
  const { garment: g, colours, labels, fonts, accent } = p;
  const cw = g.colourways[Math.min(p.colourway, g.colourways.length - 1)];
  const [page, setPage] = useState(0);
  const W = p.side ? p.side.width : p.width;
  const heroH = Math.round(Math.min(420, Math.max(230, (p.side ? p.height : p.height) * 0.44)));
  const boxW = W - 40;
  const hooks: Partial<Record<GalleryShot['kind'], [number, number]>> = { front: cw.front.hook, side: cw.side?.hook };
  return (
    <Sheet onClose={p.onClose} colours={colours} height={p.height} max={p.side ? 1 : 0.97} full side={p.side} bottomInset={0} labels={labels}>
      <View style={{ paddingTop: p.side ? p.topInset : 0, flex: 1 }}>
        <SheetHead onClose={p.onClose} colours={colours} fonts={fonts} labels={{ ...labels, close: labels.backToRail }}
          right={<BagButton count={p.bagCount} onPress={p.onBag} colours={colours} labels={labels} accent={accent} textFont={fonts.text} />} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: W }}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / W))}>
            {cw.gallery.map((shot) => (
              <View key={shot.kind} style={{ width: W, alignItems: 'center' }}>
                {shot.kind === 'worn' || shot.kind === 'detail' ? (
                  <PhotoShot shot={shot} boxW={boxW} boxH={heroH} />
                ) : (
                  <HangingShot shot={shot} hook={hooks[shot.kind]} boxW={boxW} boxH={heroH} colours={colours} />
                )}
              </View>
            ))}
          </ScrollView>
          <View style={styles.views}>
            {cw.gallery.map((shot, i) => (
              <View key={shot.kind} style={styles.viewItem}>
                <Text style={[styles.viewLabel, { color: i === page ? colours.ink : colours.muted, fontFamily: fonts.text }]}>{labels.views[shot.kind]}</Text>
                <View style={[styles.viewMark, { backgroundColor: i === page ? accent : 'transparent' }]} />
              </View>
            ))}
          </View>
          <View style={styles.body}>
            <View style={styles.rowBetween}>
              <Counter index={p.index} count={p.count} onStep={p.onStep} colours={colours} labels={labels} fonts={fonts} />
              <Price g={g} colours={colours} formatPrice={p.formatPrice} fonts={fonts} big />
            </View>
            <Text style={[styles.dName, { color: colours.ink, fontFamily: fonts.display }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{g.name}</Text>
            <Text style={[styles.dKind, { color: colours.muted, fontFamily: fonts.text }]}>{`${g.kind} · ${cw.name}`}</Text>
            {g.colourways.length > 1 ? <Swatches g={g} colourway={p.colourway} onColourway={p.onColourway} colours={colours} accent={accent} fonts={fonts} names /> : null}
            <View style={styles.rowBetween}>
              <Text style={[styles.label, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart.size}</Text>
              {g.sizeChart ? (
                <Pressable onPress={p.onGuide} accessibilityRole="button" hitSlop={6} style={({ pressed }) => [styles.link, pressed && { backgroundColor: colours.line }]}>
                  <Text style={[styles.linkText, { color: colours.ink, fontFamily: fonts.text }]}>{labels.sizeGuide}</Text>
                </Pressable>
              ) : null}
            </View>
            <SizeChips sizes={cw.sizes} value={p.size} onChange={p.onSize} colours={colours} accent={accent} labels={labels} textFont={fonts.text} />
            {g.description || g.material || g.care ? (
              <View style={[styles.details, { borderTopColor: colours.line }]}>
                <Text style={[styles.detailsTitle, { color: colours.ink, fontFamily: fonts.text }]}>{labels.details}</Text>
                {g.description ? <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text }]}>{g.description}</Text> : null}
                {g.material ? <Fact k={labels.material} v={g.material} colours={colours} fonts={fonts} /> : null}
                {g.care ? <Fact k={labels.care} v={g.care} colours={colours} fonts={fonts} /> : null}
                {g.sizeChart?.fitNote ? <Fact k={labels.fit} v={g.sizeChart.fitNote} colours={colours} fonts={fonts} /> : null}
              </View>
            ) : null}
          </View>
        </ScrollView>
        <View style={[styles.buyBar, { borderTopColor: colours.line, paddingBottom: 12 + p.bottomInset }]}>
          <View style={{ flex: 1 }}>
            <AddToBagPill state={p.pill} price={p.formatPrice(g.price, g.currency)} onPress={p.onAdd} colours={colours} accent={accent} labels={labels} textFont={fonts.text} />
          </View>
          <Heart on={p.saved} onPress={p.onSave} colours={colours} accent={accent} labels={labels} />
        </View>
      </View>
    </Sheet>
  );
}

function Fact({ k, v, colours, fonts }: { k: string; v: string; colours: TurnrailColours; fonts: Fonts }) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.factK, { color: colours.muted, fontFamily: fonts.text }]}>{k}</Text>
      <Text style={[styles.factV, { color: colours.ink, fontFamily: fonts.text }]}>{v}</Text>
    </View>
  );
}

/** Measurements, with the shopper's chosen size marked (§9). */
export function SizeGuideSheet({ garment: g, size, onClose, colours, accent, labels, fonts, height, bottomInset }: Common & {
  garment: Garment; size: string | null; onClose: () => void; height: number; bottomInset: number;
}) {
  const chart = g.sizeChart;
  if (!chart) return null;
  const cols = (['chest', 'length', 'sleeve', 'waist'] as const).filter((c) => chart.rows.some((r) => r[c] != null));
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels}>
      <SheetHead title={labels.sizeGuide} onClose={onClose} colours={colours} fonts={fonts} labels={labels} />
      <View style={styles.guide}>
        <Text style={[styles.guideName, { color: colours.muted, fontFamily: fonts.text }]}>{`${g.name} · ${chart.unit}`}</Text>
        <View style={[styles.tr, { borderBottomColor: colours.line }]}>
          <Text style={[styles.th, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart.size}</Text>
          {cols.map((c) => <Text key={c} style={[styles.th, styles.num, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart[c]}</Text>)}
        </View>
        {chart.rows.map((r) => {
          const on = r.size === size;
          return (
            <View key={r.size} style={[styles.tr, { borderBottomColor: colours.line }, on && { backgroundColor: accent }]} accessibilityState={{ selected: on }}>
              <Text style={[styles.td, { color: on ? colours.onAccent : colours.ink, fontFamily: fonts.text, fontWeight: '600' }]}>{r.size}</Text>
              {cols.map((c) => (
                <Text key={c} style={[styles.td, styles.num, { color: on ? colours.onAccent : colours.ink, fontFamily: fonts.text }]}>{r[c] ?? '–'}</Text>
              ))}
            </View>
          );
        })}
        {chart.fitNote ? <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text, marginTop: 14 }]}>{chart.fitNote}</Text> : null}
      </View>
    </Sheet>
  );
}

/** The bag: a sheet sized to its lines, never an empty page (V23). */
export function BagSheet({ lines, garments, onClose, onQuantity, onRemove, onCheckout, colours, accent, labels, fonts, formatPrice, height, bottomInset }: Common & {
  lines: BagLine[];
  garments: Garment[];
  onClose: () => void;
  onQuantity: (id: string, q: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
  height: number;
  bottomInset: number;
}) {
  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? 'EUR';
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels}>
      <SheetHead title={labels.yourBag} onClose={onClose} colours={colours} fonts={fonts} labels={labels} />
      {lines.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text, textAlign: 'center' }]}>{labels.emptyBag}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.secondary, { borderColor: colours.ink }, pressed && { backgroundColor: colours.line }]}>
            <Text style={[styles.secondaryText, { color: colours.ink, fontFamily: fonts.text }]}>{labels.backToRail}</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.lines}>
          {lines.map((l) => {
            const g = garments.find((x) => x.id === l.garmentId);
            const cw = g?.colourways.find((c) => c.name === l.colour) ?? g?.colourways[0];
            const thumb = cw?.front;
            return (
              <View key={l.id} style={[styles.line, { borderBottomColor: colours.line }]}>
                <View style={[styles.thumb, { backgroundColor: colours.card }]}>
                  {thumb ? <Image source={thumb.rail ?? thumb.source} style={{ width: 52, height: 64 }} resizeMode="contain" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.lineName, { color: colours.ink, fontFamily: fonts.text }]} numberOfLines={2}>{g?.name ?? l.garmentId}</Text>
                  <Text style={[styles.lineMeta, { color: colours.muted, fontFamily: fonts.text }]}>{`${l.colour} · ${l.size}`}</Text>
                  <View style={styles.lineRow}>
                    <View style={[styles.stepper, { borderColor: colours.line }]} accessibilityLabel={`${labels.quantity} ${l.quantity}`}>
                      <Pressable onPress={() => onQuantity(l.id, Math.max(1, l.quantity - 1))} accessibilityRole="button" accessibilityLabel={labels.decrease} style={styles.step}>
                        <Text style={[styles.stepText, { color: l.quantity > 1 ? colours.ink : colours.muted }]}>−</Text>
                      </Pressable>
                      <Text style={[styles.qty, { color: colours.ink, fontFamily: fonts.text }]}>{l.quantity}</Text>
                      <Pressable onPress={() => onQuantity(l.id, l.quantity + 1)} accessibilityRole="button" accessibilityLabel={labels.increase} style={styles.step}>
                        <Text style={[styles.stepText, { color: colours.ink }]}>+</Text>
                      </Pressable>
                    </View>
                    <Pressable onPress={() => onRemove(l.id)} accessibilityRole="button" hitSlop={6} style={({ pressed }) => [styles.link, pressed && { backgroundColor: colours.line }]}>
                      <Text style={[styles.linkText, { color: colours.muted, fontFamily: fonts.text }]}>{labels.remove}</Text>
                    </Pressable>
                  </View>
                </View>
                <Text style={[styles.linePrice, { color: colours.ink, fontFamily: fonts.text }]}>{formatPrice(l.price * l.quantity, l.currency)}</Text>
              </View>
            );
          })}
          <View style={styles.totalRow}>
            <Text style={[styles.totalK, { color: colours.ink, fontFamily: fonts.text }]}>{labels.subtotal}</Text>
            <Text style={[styles.totalV, { color: colours.ink, fontFamily: fonts.text }]}>{formatPrice(total, currency)}</Text>
          </View>
          <Text style={[styles.note, { color: colours.muted, fontFamily: fonts.text }]}>{labels.taxes}</Text>
          <Pressable onPress={onCheckout} accessibilityRole="button" style={({ pressed }) => [styles.checkout, { backgroundColor: accent, opacity: pressed ? 0.88 : 1 }]}>
            <Text style={[styles.checkoutText, { color: colours.onAccent, fontFamily: fonts.text }]}>{labels.checkout}</Text>
          </Pressable>
          <Text style={[styles.note, { color: colours.muted, fontFamily: fonts.text, textAlign: 'center' }]}>{labels.demoLine}</Text>
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderBottomLeftRadius: 22, overflow: 'hidden' },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, height: 52 },
  headTitle: { fontSize: 26 },
  headRight: { minWidth: 44, alignItems: 'flex-end' },
  views: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 6, paddingBottom: 4 },
  viewItem: { alignItems: 'center', minHeight: 32, justifyContent: 'center' },
  viewLabel: { fontSize: 14 },
  viewMark: { height: 2, width: 18, borderRadius: 1, marginTop: 4 },
  body: { paddingHorizontal: 20, gap: 10, paddingTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dName: { fontSize: 34, lineHeight: 38 },
  dKind: { fontSize: 15, marginTop: -6 },
  label: { fontSize: 15 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 22 },
  linkText: { fontSize: 15, textDecorationLine: 'underline' },
  details: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 4, gap: 8 },
  detailsTitle: { fontSize: 16, fontWeight: '600' },
  para: { fontSize: 15, lineHeight: 22 },
  fact: { flexDirection: 'row', gap: 12 },
  factK: { fontSize: 15, width: 72 },
  factV: { fontSize: 15, flex: 1, lineHeight: 21 },
  buyBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  guide: { paddingHorizontal: 20, paddingBottom: 8 },
  guideName: { fontSize: 15, marginBottom: 10 },
  tr: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 44, alignItems: 'center', borderRadius: 6, paddingHorizontal: 8 },
  th: { flex: 1, fontSize: 13 },
  td: { flex: 1, fontSize: 15, fontVariant: ['tabular-nums'] },
  num: { textAlign: 'right' },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 28, paddingHorizontal: 24 },
  secondary: { minHeight: 48, borderWidth: 1, borderRadius: 24, paddingHorizontal: 22, justifyContent: 'center' },
  secondaryText: { fontSize: 16, fontWeight: '500' },
  lines: { paddingHorizontal: 20, paddingBottom: 8 },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start' },
  thumb: { width: 60, height: 72, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  lineName: { fontSize: 15, fontWeight: '600' },
  lineMeta: { fontSize: 14 },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 22, height: 40 },
  step: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18 },
  qty: { minWidth: 18, textAlign: 'center', fontSize: 15, fontVariant: ['tabular-nums'] },
  linePrice: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14 },
  totalK: { fontSize: 16, fontWeight: '600' },
  totalV: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  note: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  checkout: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  checkoutText: { fontSize: 16, fontWeight: '600' },
});
