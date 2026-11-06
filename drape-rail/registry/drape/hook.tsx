// One drawn hook for every hanger: brushed steel, a stem rising from the hanger's neck and a curl that wraps
// the bar. Its geometry is fixed so the layout can put the curl's inner top exactly on the rail's top edge.

export const HOOK_VIEW = { w: 40, h: 100 };
/** y (in view units) of the curl's inner top, which rests on the rail's top edge. */
export const HOOK_INNER_TOP = 17;
/** x (in view units) of the stem, which meets the hook point. */
export const HOOK_STEM_X = 24;
/** x (in view units) of the curl's centre, where the bar passes through it. */
export const HOOK_CURL_X = 15;
/** The stem's offset from the bar, as a share of the hook's height (inner top to hook point). */
export const HOOK_STEM_OFFSET = (HOOK_STEM_X - HOOK_CURL_X) / (HOOK_VIEW.h - HOOK_INNER_TOP);

/** Drawn with its origin on the bar: the curl's inner top at (0, 0), the stem's foot at
 * (HOOK_STEM_OFFSET * height, height), where the garment's hook point goes. */
export function Hook({ height, id }: { height: number; id: string }) {
  const unit = height / (HOOK_VIEW.h - HOOK_INNER_TOP);
  const w = HOOK_VIEW.w * unit;
  const h = HOOK_VIEW.h * unit;
  return (
    <svg
      className="dr-hook"
      width={w}
      height={h}
      viewBox={`0 0 ${HOOK_VIEW.w} ${HOOK_VIEW.h}`}
      style={{ left: -HOOK_CURL_X * unit, top: -HOOK_INNER_TOP * unit }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--dr-steel-dark)" />
          <stop offset="0.42" stopColor="var(--dr-steel-light)" />
          <stop offset="0.6" stopColor="var(--dr-steel-mid)" />
          <stop offset="1" stopColor="var(--dr-steel-dark)" />
        </linearGradient>
      </defs>
      {/* stem from the neck up, the curl over the bar, a short turned-down tip */}
      <path
        d={`M ${HOOK_STEM_X} 100 L ${HOOK_STEM_X} 30 C ${HOOK_STEM_X} 19 ${HOOK_STEM_X - 3} 14.5 ${HOOK_STEM_X - 9} 14.5 C ${HOOK_STEM_X - 15} 14.5 ${HOOK_STEM_X - 18.5} 19 ${HOOK_STEM_X - 18.5} 25 C ${HOOK_STEM_X - 18.5} 28.5 ${HOOK_STEM_X - 17} 31 ${HOOK_STEM_X - 15} 32`}
        fill="none"
        stroke={`url(#${id}-steel)`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
