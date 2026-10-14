import { ColorMatrix, Group, LinearToSRGBGamma, Paint, SRGBToLinearGamma } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';

/**
 * React Native Skia's web canvas marks its drawing buffer as Display P3 but draws the sRGB numbers it's given, so on
 * the web every saturated colour came out stronger than designed (#22C55E showed as #00C952; greys are unaffected).
 * Browsers without P3 canvases (Firefox) show the numbers as sRGB and need nothing.
 */
const gl2 = (globalThis as { WebGL2RenderingContext?: { prototype: object } }).WebGL2RenderingContext;
export const P3_CANVAS = Platform.OS === 'web' && !!gl2 && 'drawingBufferColorSpace' in gl2.prototype;

// Linear sRGB to linear Display P3: the same white, wider primaries.
// prettier-ignore
const SRGB_TO_P3 = [
  0.8224621, 0.177538, 0, 0, 0,
  0.0331941, 0.9668058, 0, 0, 0,
  0.0170827, 0.0723974, 0.9105199, 0, 0,
  0, 0, 0, 1, 0,
];

const TO_P3 = (
  <Paint>
    <LinearToSRGBGamma>
      <ColorMatrix matrix={SRGB_TO_P3}>
        <SRGBToLinearGamma />
      </ColorMatrix>
    </LinearToSRGBGamma>
  </Paint>
);

/**
 * Wrap a canvas's content in this and it shows the colours it was given on every platform. On a P3 web canvas it
 * draws into a layer and hands the layer over in P3 numbers, so everything converts at once, as composited:
 * shapes, gradients, blurs, shaders and pictures. Elsewhere it adds nothing.
 */
export function WebColors({ children }: { children: ReactNode }) {
  if (!P3_CANVAS) return <>{children}</>;
  return <Group layer={TO_P3}>{children}</Group>;
}
