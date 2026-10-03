# Interactive SaaS Hero

A cinematic hero for a visual website builder. At the top are a badge, a headline, a subheading, two calls to
action and social proof. Below them, a large app window that is not a picture: it runs a small working demo of
the product, which visitors can play with and which plays itself when left alone.

Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript, `motion` and `lucide-react`.

> This README grows with the build. Full usage, props and theming notes arrive with phase 4.

## Run the demo

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000/demo/interactive-hero>. The switch in the top right corner moves the page between
light, dark and the system theme. `pnpm build && pnpm start` for the production build, `pnpm lint` for ESLint.

## Implementation plan

The work is in four phases, with build and lint run after each one.

1. **Static layout:** the background (aurora, dot grid, grain, cursor spotlight, horizon light), the badge,
   the headline (a CSS word-by-word entrance, so the text is in the server HTML), the subheading, both calls to
   action, social proof, and the app window in its default state, responsive from 360px to wide screens.
   Done.
2. **Demo state and live controls:** a `useReducer` store with undo and redo (one history entry per finished
   change, a slider drag recorded once on release), layer selection and search, breakpoints with a resizing
   frame and container-query reflow, the properties, the publish flow with a toast and a live announcement,
   share, the video dialog, and bottom sheets on small screens. Done.
3. **Motion polish:** the scroll tilt (motion `useScroll` + `useSpring`), particles and the magnetic call to
   action, collaborator cursors, the ghost-cursor tour driven by `data-tour-id` targets, and reduced motion
   everywhere. Done.
4. **Performance and accessibility:** the demo loaded with `next/dynamic` and hydrated only near the viewport
   behind a same-size skeleton, every loop paused off screen or in a hidden tab, a keyboard pass, and a clean
   `build` and `lint`.

## Files

```
components/sections/interactive-hero/
  interactive-hero.tsx      the section (Server Component)
  interactive-hero.css      tokens (light, dark, accents) and effects, every class prefixed ih-
  headline.tsx, announcement-badge.tsx, social-proof.tsx, count-up.tsx, cursor-spotlight.tsx
  primary-cta.tsx, secondary-cta.tsx, demo-video-dialog.tsx
  data.ts, types.ts
  product-demo/
    app-window.tsx, title-bar.tsx, outline-panel.tsx, canvas.tsx, properties-panel.tsx, publish-button.tsx
    hero-visual.tsx         the ring, orb and prism, CSS gradients only
    use-demo-store.tsx      the demo's state, history and context
    demo-types.ts, collaborators.ts
    ghost-cursor.tsx        the autoplay tour runner and its cursor
    tour-script.ts          the tour's steps, as data
    collaborator-cursors.tsx
```

public/videos/demo.mp4    the Watch demo video: one loop of the demo's own tour, recorded and encoded to H.264 (no sound)

The demo avatars are portraits from Unsplash (Unsplash License). The product, project and people named in the
demo are fictional.
