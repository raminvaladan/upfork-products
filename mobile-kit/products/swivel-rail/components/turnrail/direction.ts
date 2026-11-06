import { createContext, useContext } from 'react';
import { type GestureResponderEvent, Platform } from 'react-native';

/** 1 left to right, -1 right to left. Turnrail provides it; controls mirror what points. */
export const Direction = createContext<1 | -1>(1);
export const useDirection = () => useContext(Direction);

/**
 * On the web a Pressable with a radio or switch role answers Enter but not Space (L-F6P1): this
 * answers Space too, and stops the page scrolling. Spread onto the Pressable.
 */
export function spaceKey(onPress: () => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: GestureResponderEvent & { nativeEvent: { key?: string }; preventDefault?: () => void }) => {
      if (e.nativeEvent.key === ' ') {
        e.preventDefault?.();
        onPress();
      }
    },
  } as object;
}

/**
 * The size a name is set at so it fits in two lines at this width: it wraps first, then shrinks to
 * no less than 70%, and is never cut off (§11). Worked out from the letters' average width in the
 * serif (0.47 em) and the phone's text size, since web Text cannot shrink to fit.
 */
export function nameSize(name: string, width: number, base: number, fontScale = 1): number {
  const words = name.split(/\s+/);
  for (let size = base; size > base * 0.7; size -= 1) {
    const perLine = Math.max(1, Math.floor(width / (size * fontScale * 0.47)));
    let lines = 1;
    let used = 0;
    for (const w of words) {
      const need = used ? used + 1 + w.length : w.length;
      if (need <= perLine) used = need;
      else {
        lines += 1;
        used = w.length;
      }
    }
    if (lines <= 2) return size;
  }
  return Math.round(base * 0.7);
}
