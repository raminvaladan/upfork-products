# Roofline on UpFork

What goes into Admin → New product for Roofline, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Roofline — Real Estate Map Search for React, shadcn/ui & Tailwind (Property Listings) |
| URL name | `real-estate-map-listings-react-shadcn` |
| Summary | A complete real estate property search for React and shadcn/ui: a clustered MapLibre map with price pills, synced to a fast listings panel, smart search, filters with a price histogram, a property page with gallery, reviews and a visit request form, favourites and compare. Light and dark, desktop to phone. |
| Categories | Maps, Real estate, Lists, Search Bars (in that order: the first shows on the card). Real estate is new, under Templates → By industry |
| Tags | property, rental, listings, maplibre, mapcn, shadcn, nextjs, tailwind |
| Plan | Your call (a paid product: Pro, like Marketly and OrbitGallery) |
| Files | the 31 files in `registry/components/explorer/` (made by `pnpm registry`), plus `registry/demos/roofline-theme.css`, which only the demos use (built into the preview, never installed) |
| Demos | `registry/demos/`: `default` (all 60 listings), `new-york` (opens on New York with Chelsea Studio open) and `your-data` (a slice of the listings, another brand, a visit handler); each starts with `// @upfork layout=full-page` and imports the emerald palette |
| Assets | 298 files from `public/images/` (about 20 MB): 120 property photos (60 listings × 640/1600 px), 120 gallery photos (4 types × 15 × 2 sizes), 24 agents, 30 reviewers and the 4 map style previews; the code names their folders (`/images/property/`, `/images/agents/`…). The asset cap is 300 |
| shadcn/ui | avatar, button, calendar, collapsible, dialog, dropdown-menu, kbd, popover, skeleton, sonner, switch, tabs, toggle-group, tooltip (found from the imports) |
| Packages | `maplibre-gl`, `supercluster`, `@tanstack/react-virtual`, `embla-carousel-react`, `vaul`, `react-hook-form`, `@hookform/resolvers`, `zod`, `date-fns`, `motion`, `zustand`, `cmdk`, `sonner`, `next-themes`, `lucide-react` (found from the imports) |

Drop `roofline.zip` (made by `pnpm zip`, without `node_modules`, `.next`, `.review` and the photo cache) or the whole
`roofline` folder on the wizard: with `registry/` there, only it is listed. Checked on 2026-10-15 with the site's
importer (component, 31 files and 1 demo file, 3 full-page demos, 298 assets, 369,285 of the 400,000 characters, no
warnings) and its preview builder (`builder/build.mjs`: all three demos `ok`, light and dark posters).

**The live preview needs the site's preview policy from 2026-10-15** (`worker-src blob:` and `data:` in
`connect-src`, `PreviewsController.Policy`): MapLibre draws on a Web Worker, which the earlier policy refused, and
the map stayed empty. Deploy that before listing.

The installed explorer follows the buyer's shadcn/ui theme; the demos show Roofline's emerald palette through
`roofline-theme.css`, scoped to `html.roofline-demo` (the site refuses `:root`/`.dark` rules in a product's
stylesheets, demo files included), a class each demo puts on the page while it's shown.

## Description

```markdown
Roofline is the property search at the heart of a real estate site: a full-screen map with your listings, a floating panel to browse them, and a property page with everything a renter needs to decide, finished to the level of the big property portals. Drop it on a page with `<PropertyExplorer />` and pass your listings.

## The map

- **Clusters that tell you what's inside:** a ring of property-type colours and a breakdown on hover; listings at the same address fan out instead of hiding each other.
- **Price pills from city zoom,** 32 px type markers below it, a pulsing halo on the selected listing, muted pills for the ones you've viewed and a photo preview on hover.
- **Always framed right:** results are fitted between the floating panels on load and after every search or filter, and flying to a listing keeps it in the visible part of the map.
- "Search this area" and "Search as I move the map", three basemaps with real previews (the default follows light and dark), 3D buildings, your location with sort by distance, and a legend that filters by type.

## The listings panel

- A title that follows what you're looking at ("Villas · Dubai") and an announced count.
- Search with suggestions for cities, neighbourhoods and properties, recent searches and the `/` key.
- Quick filter chips, removable active filters, card and list views, favourites with a count, sort.
- Photo carousels that load only the first photo until you look, hover sync with the map, keyboard navigation, skeletons and an empty state with ways out. Collapse it to a rail or drag it wider.

## Filters

Sort, availability, property type tiles with counts, a price histogram over a two-thumb slider with exact inputs, bedrooms, bathrooms, furnishing, parking, rating and amenities. Changed sections are marked, the "Show N properties" button counts live, and searches can be saved.

## The property page

- A gallery with thumbnails, a full-screen viewer (arrow keys, swipe, zoom) and "Show all photos".
- The price with savings, deposit, move-in cost and a six-month trend; key facts with sq ft or m².
- Overview, Location (a mini map and walking times to transit, schools, groceries and parks), Reviews with a rating breakdown, and Similar listings.
- The agent with photo, listing count, reply time, call, email, message and their other listings.
- Request a Visit: validated fields, past and fully booked days closed, time slots, and a confirmation that adds the visit to your calendar.

## Built right

- shadcn/ui, Tailwind CSS and MapLibre GL, light and dark, from 390 px phones (a bottom sheet with a swipeable card row) to wide screens.
- Keyboard first: named, focusable markers, shortcuts for everything behind `?`, focus rings, screen-reader announcements; reduced motion turns every animation off.
- 60 demo listings in 19 cities with real photos, agents and reviewers; favourites and filters remembered, the view kept in the address bar for sharing.
- One typed data shape: pass your listings and a visit handler, and the rest (reviews, nearby places, price history) is derived until your API provides it.
```
