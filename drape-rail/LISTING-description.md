Hangline is a clothing rail for fashion stores, as a React component in CSS 3D. Garments hang on one steel rail in true perspective against a plaster wall. The piece in front faces the shopper on a face-out arm, and the rest wait along the rail, edge on, each with its own soft shadow from one light. Step, drag or flick, and the rail travels: the pieces swing a little on their hangers and settle. An oak tray of accessories sits on the same wall, and the room pans across to it.

It is made for a small edit of 8 to 20 pieces, not for a catalogue grid.

## What a shopper can do

- Move along the rail with the arrows, the arrow keys, a drag or a flick, or click a waiting piece to bring it to the front. Several steps chain into one smooth move. The rail is endless: after the last piece comes the first, and the queue behind the front is always full. You can turn that off.
- Point at a waiting piece to see its name and price beside it, while the panel stays on the piece in front.
- Choose a colour (a clean crossfade between aligned pictures) and a size, with stock and a size guide in centimetres and inches, and add to the bag. The button says what it will do, with the price, and confirms on itself.
- Open a piece: the rest of the rail steps aside, and its own view opens with the worn, back and close-up pictures, a zoom, its material and care.
- Go to the accessory tray: pieces lift with their shadow under the pointer, and a chosen piece stays lifted while its panel is open.
- Use the bag: quantities, remove, subtotal and a checkout callback.

## Built for every screen

- A phone is a layout of its own. The piece in front opens as a card from the bottom, a vertical swipe scrolls the page, and the add-to-bag button stays on screen.
- Tablets and short laptop windows get their own arrangement, and every control can be reached at 14 window sizes from 320 to 3440 px.
- Light, dark, and auto (your site's dark class, then the system).
- Right to left, with every word and price yours to set.
- Reduced motion: a step becomes a short dip through the wall's tone, with no travel and no swing.
- Without JavaScript: a plain list of the pieces, with their pictures, names, prices and links.
- Keyboard and focus throughout, with labels and live announcements for assistive technology (not tried with a screen reader). axe found no violations, and text contrast is measured on the real pixels behind it.

## For developers

- React 19, no CSS framework and no 3D library: the room is DOM and CSS transforms, and the pictures are plain img elements. 21.6 KB of JavaScript gzipped, plus an 8.1 KB stylesheet.
- Works in Next.js (server-rendered, StrictMode, no hydration warnings) and in a plain Vite app.
- Controlled or uncontrolled: the open piece, the category and the bag. The open piece can live in the address, with back and deep links.
- Hooks for your shop: add to bag (a rejected promise shows that it failed), checkout, saved pieces, labels, price formatting and an accent colour.
- A plain mapper from Shopify products, with no network calls.
- Measured on a production build in Chrome: about 850 KB of pictures for the first view at 1440 px, LCP about 1.0 s on fast 4G, no layout shift, steps, colours and sizes answered in 24 to 104 ms, frames mostly at 60 per second during moves on a laptop's integrated graphics, and no animation frames while idle.

## Your pictures

The rail needs a straight-on photograph of each garment on a hanger, cut out, with its hook point marked. The component draws one hook for every hanger and hangs the picture from it. A shop's own product photos are usually not like that, and the rail will not look right until the pictures are redone. The photo pipeline that made the demo's set is included (Python): cut-out, hook point, colourways aligned for clean colour changes, sizes in WebP and AVIF, the shadow masks and the outline used for pointing.

## Said plainly

- The demo's garment and accessory pictures are AI-generated, most of them with Grok. They are not covered by the MIT licence, and the tools' terms for this use were not verified: replace them with your own.
- The demo rail has 14 different garments, one of them in two colours, and the tray six accessories. Each garment has its own front, back, worn and close-up pictures, and each accessory a view from above and a close-up.
- The wall and the tray are real scans from Poly Haven, under CC0.
- On a phone with a CPU slowed four times, the first view takes about 3 to 3.5 s to be complete, because the room is laid out in the browser.
- Ellund, its pieces and its prices are invented. Nothing in the demo is for sale.

Three demos are included: the full Ellund store, Hangline as one section of an ordinary page, and a small rail of eight pieces with no tray.
