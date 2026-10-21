// A focus ring drawn as an SVG stroke on a pill shape: unlike a masked 1 px ring, it keeps one width on the
// round ends. It shows when its parent matches :focus-visible (see .mh-ring in maple-hero.css).

export function PillRing({ className }: { className?: string }) {
  return (
    <svg className={`mh-ring${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false">
      <rect />
    </svg>
  );
}
