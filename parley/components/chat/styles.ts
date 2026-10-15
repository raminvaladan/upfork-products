/**
 * Class strings shared by the icon buttons that have to be a menu, popover or tooltip trigger themselves (so they
 * can't be the shared IconButton): one look for all of them.
 */

/** Composer toolbar buttons and triggers: 32 px, 40 px on touch screens. */
export const toolButton =
  "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-muted aria-expanded:text-foreground pointer-coarse:size-10 [&_svg]:size-4"

/** The buttons of a message's hover bar: 28 px. */
export const barButton =
  "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-muted aria-expanded:text-foreground [&_svg]:size-4"

/** A list row's hover actions: 28 px, on the row's muted background. */
export const rowButton =
  "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-background aria-expanded:text-foreground [&_svg]:size-4"
