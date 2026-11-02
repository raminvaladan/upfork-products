/**
 * Put this first inside a page whose top is a photograph or a night band: the page slides under the header, which starts with
 * light text over an eased scrim. No client code: `shell.css` reads the attribute with `:has()`, so the first paint is right.
 * Readable over every photograph in the book, in every preset and mode (`pnpm images:header`, DECISIONS P3.1).
 */
export function HeaderOverPhoto() {
  return <span hidden data-header-tone="photo" />
}

/** For a page with its own sticky subnav: the header stays in view instead of hiding on scroll-down (§7.1). */
export function HeaderPinned() {
  return <span hidden data-header-pin="" />
}
