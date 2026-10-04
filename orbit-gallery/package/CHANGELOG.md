# Changelog

## 1.0.0 — 2026-10-04

The first release.

- **The arc.** Project cards bent round a convex arc over a reflective floor, on a dark or a paper stage. Drag (1:1,
  with a 4 px threshold so clicks still register), wheel and trackpad on both axes, touch, and the keyboard. Flings
  glide on an exponential re-solved to stop exactly on a card; keys, clicks and autoplay use a critically damped
  spring; neither can overshoot. An endless ring repeats short lists so its wrap point stays behind the arc.
- **The cards.** One shader program: bend, wind ripple and RGB split with speed, SDF corners with a 1 px hairline, hover
  tilt with a light sweep and picture parallax, brightness by distance from the front, a focus ring, blur-up from a
  placeholder, and the active card's video (crossfaded in once a frame is on screen). Rim glow in each item's accent,
  measured from its picture when not given.
- **The stage.** A blurred reflector floor with a 1 px grid that draws in from the horizon and turns with the arc, a
  key light that follows the active card, fog, and the balanced and cinematic effect presets (bloom on the glow only,
  vignette, grain, chromatic aberration with speed; cinematic defocuses the cards in their own shader).
- **The overlay.** Title with a masked character roll, index with a progress arc in the active card's accent,
  subtitle, four corners for your own content, Featured / Full, a magnetic cursor.
- **Open.** A shared-element transition (one GSAP timeline, reversible mid-flight and safe under repeated clicks): the
  card flies to the camera, un-bends and fills the stage, then the case-study view fades in; `renderDetail` for your
  own.
- **Layouts.** Arc, grid and stack as pure functions, morphing from wherever each card is.
- **Headless.** `useOrbitGallery` and `createOrbitStore` hold all interaction state and physics; `useInertialDrag`
  wires a DOM element to them; `fromLenis` binds page scroll.
- **Accessible and indexable.** Server-rendered list of links with live announcements and roving focus, a modal
  detail view, visible focus everywhere, `prefers-reduced-motion`, a CSS scroll-snap fallback without WebGL.
- **Fast.** Shaders compile in parallel before the first frame, textures decode off the main thread and upload one per
  frame, adaptive quality, about 39 KB gzipped without peers.
