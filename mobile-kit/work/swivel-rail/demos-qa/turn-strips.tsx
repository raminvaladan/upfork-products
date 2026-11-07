import { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { COLOURS, defaultFormatPrice, LABELS, pieceGeometry, railLayout, RailView, type RailFrame } from '../components/turnrail';
import { Piece } from '../components/turnrail/piece';
import type { Scheme } from '../lib/use-scheme';
import { garments } from '../lib/demo-garments';

/**
 * The turn, frame by frame: 24 stills of one step along the rail, for checking the turn by eye
 * (no frame see-through, thin or flat). On the web, `?strip=A` or `B` picks the model and
 * `A-front` or `B-front` the front-only turn; `T` (or `T-front`) shows single pieces at 24 angles,
 * those named in `?ids=` (g05,g06…) or the first four real ones.
 */
const CELL = { w: 300, h: 330 };
const FRAMES = 24;

function variant(): { model: 'middle' | 'settle'; frontOnly: boolean; single: boolean; draw: number } {
  // The kit's shell keeps the address's query but not its hash, so the choice rides in `?strip=`.
  const h = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('strip') ?? '' : '';
  return { model: h.startsWith('B') ? 'settle' : 'middle', frontOnly: h.endsWith('front'), single: h.startsWith('T'), draw: h.endsWith('box') ? 1 : 0 };
}

/** The single-piece strips' pieces: `?ids=g05,g06` (in that order), or the first four real ones. */
function pieces(): (typeof garments)[number][] {
  const ids = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ids') : null;
  if (ids) return ids.split(',').map((id) => garments.find((g) => g.id === id)).filter((g): g is (typeof garments)[number] => g !== undefined);
  return [garments[1], garments[2], garments[0], garments[3]];
}

/** One piece at one angle, on its own, for the single-piece strips. */
function Angle({ g, theta, frontOnly, draw, scheme }: { g: (typeof garments)[number]; theta: number; frontOnly: boolean; draw: number; scheme: Scheme }) {
  const c = COLOURS[scheme];
  const layout = useMemo(() => railLayout(124, -6, 236, 80), []);
  const geo = useMemo(() => pieceGeometry(g, 0, layout, frontOnly, draw), [g, layout, frontOnly, draw]);
  const th = frontOnly ? theta * (70 / 90) : theta;
  const frames = useSharedValue<RailFrame[]>([{ x: 62, y: 22, theta: th, z: 1, bunch: 0, d: 0 }]);
  return (
    <View style={{ width: 124, height: 252 }}>
      <View style={{ width: 124, height: 232, overflow: 'hidden' }}>
        <Piece frames={frames} index={0} geo={geo} front={g.colourways[0].front} side={frontOnly ? undefined : g.colourways[0].side} colours={c} scheme={scheme} />
      </View>
      <Text style={[styles.label, { color: c.muted }]}>{`${Math.round(th)}°`}</Text>
    </View>
  );
}

/**
 * Model A: the rail moves one step and the turn follows it. Model B: the piece in front turns back
 * to side-on as the move begins, the rail travels side-on, and the piece that comes to rest turns
 * to face you as it settles. One `settle` value does both ends: 1 to 0 as the move starts, 0 while
 * the front changes hands halfway, 0 to 1 at the end. (The first strip began with every piece
 * already side-on, which hid the turn back.)
 */
function frameAt(k: number, model: 'middle' | 'settle'): { p: number; settle: number } {
  const u = k / (FRAMES - 1);
  if (model === 'middle') return { p: 1 + u, settle: 0 };
  const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
  return { p: 1 + ease((u - 0.08) / 0.6), settle: u < 0.3 ? 1 - ease(u / 0.24) : ease((u - 0.5) / 0.5) };
}

function Cell({ k, model, frontOnly, scheme }: { k: number; model: 'middle' | 'settle'; frontOnly: boolean; scheme: Scheme }) {
  const c = COLOURS[scheme];
  const f = frameAt(k, model);
  const railPos = useSharedValue(f.p);
  const settle = useSharedValue(f.settle);
  const set = useMemo(() => [garments[0], garments[1], garments[2], garments[3], garments[4]], []);
  const longest = Math.max(...set.map((g) => g.length ?? 70));
  const layout = useMemo(() => railLayout(CELL.w, 0, CELL.h - 18, longest), [longest]);
  return (
    <View style={styles.cell}>
      <RailView garments={set} width={CELL.w} height={CELL.h - 18} layout={layout} railPos={railPos} settle={settle} model={model}
        colours={c} scheme={scheme} frontOnly={frontOnly} formatPrice={defaultFormatPrice} marks={LABELS} />
      <Text style={[styles.label, { color: c.muted }]}>{`${k + 1}  p ${f.p.toFixed(2)}${model === 'settle' ? `  settle ${f.settle.toFixed(2)}` : ''}`}</Text>
    </View>
  );
}

export default function TurnStrips({ scheme = 'light' }: { scheme?: Scheme }) {
  const [v, setV] = useState(variant);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const on = () => setV(variant());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const c = COLOURS[scheme];
  if (v.single) {
    return (
      <ScrollView style={{ backgroundColor: c.surface }} contentContainerStyle={styles.grid}>
        <Text style={[styles.title, { color: c.ink }]}>{`One piece at 24 angles, side-on to facing you · ${v.frontOnly ? 'front-only turn' : v.draw ? 'box composite of both photos' : 'perspective turn with a wipe to the side photo'}`}</Text>
        {pieces().map((g) => (
          <View key={g.id} style={styles.row}>
            {Array.from({ length: FRAMES }, (_, k) => (
              <Angle key={k} g={g} theta={90 * (1 - k / (FRAMES - 1))} frontOnly={v.frontOnly} draw={v.draw} scheme={scheme} />
            ))}
          </View>
        ))}
      </ScrollView>
    );
  }
  return (
    <ScrollView style={{ backgroundColor: c.surface }} contentContainerStyle={styles.grid}>
      <Text style={[styles.title, { color: c.ink }]}>
        {`Model ${v.model === 'middle' ? 'A, turn at the middle' : 'B, turn on settle'} · ${v.frontOnly ? 'front-only turn' : 'front and side photos'}`}
      </Text>
      <View style={styles.wrap}>
        {Array.from({ length: FRAMES }, (_, k) => (
          <Cell key={`${v.model}-${v.frontOnly}-${k}`} k={k} model={v.model} frontOnly={v.frontOnly} scheme={scheme} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { padding: 12 },
  title: { fontSize: 15, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row' },
  cell: { width: CELL.w, height: CELL.h },
  label: { fontSize: 12, height: 18, paddingTop: 2, fontVariant: ['tabular-nums'] },
});
