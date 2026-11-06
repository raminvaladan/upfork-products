import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Size, TurnrailColours, TurnrailLabels } from './types';

type Common = { colours: TurnrailColours; accent: string; labels: TurnrailLabels; textFont?: string };

/**
 * Size chips in the data's own order (V18). None is chosen until the shopper chooses one, unless
 * the piece has a single size (V17). Exactly one looks chosen at any time (V19); low stock says
 * "2 left" under the chip, and a sold-out size is struck through but still focusable.
 */
export function SizeChips({ sizes, value, onChange, colours, accent, labels, textFont, compact }: Common & {
  sizes: Size[];
  value: string | null;
  onChange: (label: string) => void;
  compact?: boolean;
}) {
  const only = sizes.length === 1 ? sizes[0].label : null;
  const chosen = value ?? only;
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {sizes.map((s) => {
        const on = s.label === chosen;
        const out = s.stock <= 0;
        const low = !out && s.stock <= 2;
        const a11y = out ? `${s.label}, ${labels.soldOut}` : low ? `${s.label}, ${labels.left(s.stock)}` : s.label;
        return (
          <View key={s.label} style={styles.chipCol}>
            <Pressable
              onPress={() => onChange(s.label)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled: false }}
              accessibilityLabel={a11y}
              style={({ pressed }) => [
                styles.chip,
                compact && styles.chipCompact,
                { borderColor: on ? accent : colours.line, backgroundColor: on ? accent : 'transparent' },
                pressed && !on && { backgroundColor: colours.line },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: on ? colours.onAccent : out ? colours.muted : colours.ink, fontFamily: textFont },
                  out && styles.struck,
                ]}
              >
                {s.label}
              </Text>
            </Pressable>
            <Text style={[styles.under, { color: colours.muted, fontFamily: textFont }]}>{low ? labels.left(s.stock) : ' '}</Text>
          </View>
        );
      })}
    </View>
  );
}

export type PillState = 'choose' | 'ready' | 'adding' | 'added' | 'again' | 'failed';

/** The add-to-bag pill: it keeps its colour and width in every state (V21). */
export function AddToBagPill({ state, price, reason, onPress, colours, accent, labels, textFont, nudge }: Common & {
  state: PillState;
  price: string;
  reason?: string;
  onPress: () => void;
  nudge?: boolean;
}) {
  const text =
    state === 'choose' ? labels.chooseSize
    : state === 'adding' ? labels.adding
    : state === 'added' ? labels.inYourBag
    : state === 'again' ? labels.addAnother
    : state === 'failed' ? reason ?? ''
    : labels.addToBag(price);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text}
      style={({ pressed }) => [styles.pill, { backgroundColor: accent, opacity: pressed ? 0.88 : 1 }, nudge && styles.pillNudge]}
    >
      {state === 'added' ? (
        <Svg width={16} height={16} viewBox="0 0 16 16" style={styles.check}>
          <Path d="M3 8.5 L6.5 12 L13 4.5" stroke={colours.onAccent} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
      <Text style={[styles.pillText, { color: colours.onAccent, fontFamily: textFont }]} numberOfLines={1}>{text}</Text>
    </Pressable>
  );
}

/** The bag button with its count. The flight to the bag lands here (§9.2). */
export function BagButton({ count, onPress, colours, labels, textFont, accent }: Common & { count: number; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={labels.bag(count)} hitSlop={6}
      style={({ pressed }) => [styles.bag, pressed && { backgroundColor: colours.line }]}>
      <View>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d="M5.5 8.5 h13 l-1 11.5 h-11 z" stroke={colours.ink} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
          <Path d="M9 8.5 V7 a3 3 0 0 1 6 0 v1.5" stroke={colours.ink} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
      {count > 0 ? (
        <View style={[styles.count, { backgroundColor: accent }]}>
          <Text style={[styles.countText, { color: colours.onAccent, fontFamily: textFont }]}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** One close control for every sheet in the component. */
export function CloseButton({ onPress, colours, label }: { onPress: () => void; colours: TurnrailColours; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => [styles.close, { backgroundColor: pressed ? colours.line : 'transparent' }]}>
      <View>
        <Svg width={20} height={20} viewBox="0 0 20 20">
          <Path d="M5 7.5 L10 12.5 L15 7.5" stroke={colours.ink} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

export function Heart({ on, onPress, colours, accent, labels }: { on: boolean; onPress: () => void; colours: TurnrailColours; accent: string; labels: TurnrailLabels }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? labels.saved : labels.save} hitSlop={6}
      style={({ pressed }) => [styles.heart, { borderColor: colours.line }, pressed && { backgroundColor: colours.line }]}>
      <View>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d="M12 20 C5 15 3 11.5 3 8.6 A4.4 4.4 0 0 1 12 6.4 A4.4 4.4 0 0 1 21 8.6 C21 11.5 19 15 12 20 Z" stroke={on ? accent : colours.ink} fill={on ? accent : 'none'} strokeWidth={1.6} strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipCol: { alignItems: 'center' },
  chip: { minWidth: 48, height: 44, paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipCompact: { minWidth: 44, height: 40 },
  chipText: { fontSize: 15, fontWeight: '500' },
  struck: { textDecorationLine: 'line-through' },
  under: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  pill: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', paddingHorizontal: 22, alignSelf: 'stretch' },
  pillNudge: {},
  pillText: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  check: { marginRight: 8 },
  bag: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', top: 5, right: 4, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countText: { fontSize: 12, fontWeight: '700', lineHeight: 15, fontVariant: ['tabular-nums'] },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  heart: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
