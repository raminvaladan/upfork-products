/**
 * Flies a copy of `from` (the product thumbnail) to `to` (the cart button) along a curved path, about 700 ms.
 * Resolves when it lands. The copy is decorative and removed afterwards.
 */
export function flyToCart(from: HTMLElement, to: HTMLElement, duration = 720): Promise<void> {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return Promise.resolve();

  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.setAttribute("aria-hidden", "true");
  ghost.removeAttribute("id");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: "0",
    zIndex: "100",
    pointerEvents: "none",
    borderRadius: "12px",
    boxShadow: "0 18px 40px -12px rgb(0 0 0 / 0.55)",
    willChange: "transform, opacity",
    transformOrigin: "50% 50%",
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(ghost);

  // A quadratic curve from the thumbnail's centre to the cart's: it rises first, then sweeps across into the
  // cart, and never leaves the screen.
  const sx = a.left + a.width / 2;
  const sy = a.top + a.height / 2;
  const ex = b.left + b.width / 2;
  const ey = b.top + b.height / 2;
  const cx = sx + (ex - sx) * 0.22;
  const cy = Math.max(12, Math.min(sy, ey) + Math.abs(sy - ey) * 0.08);
  const endScale = Math.max(0.12, Math.min(b.width, b.height) / Math.max(a.width, a.height) * 0.6);

  const frames: Keyframe[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * sx + 2 * u * t * cx + t * t * ex;
    const y = u * u * sy + 2 * u * t * cy + t * t * ey;
    const s = 1 + (endScale - 1) * Math.pow(t, 1.3);
    frames.push({
      offset: t,
      transform: `translate3d(${(x - sx).toFixed(1)}px, ${(y - sy).toFixed(1)}px, 0) scale(${s.toFixed(3)}) rotate(${(-14 * t).toFixed(1)}deg)`,
      opacity: t < 0.82 ? 1 : Math.max(0, (1 - t) / 0.18),
    });
  }

  const animation = ghost.animate(frames, { duration, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "forwards" });
  const done = () => ghost.remove();
  return animation.finished.then(done, done);
}
