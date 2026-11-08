# Karvan — phase map

The brief's §16 has nine phases. They are kept in the same order, but the big ones are split so each session stays
focused, because Karvan is about 125 routes against Meridian's 22. One session per row, strictly one after another: they
share one working tree, and Windows locks `.next` during a build. The orchestrator verifies each from git before the next.

| Id | Name | Brief sections | Scope |
|---|---|---|---|
| **P0** | Plan | all of it, §4, §16 | Folder scaffold only as far as `package.json` + `.gitignore`; `PLAN.md` (every route, component, widget, §12 matrix row, §10.2 admin route); `docs/STACK.md` from `npm view` of each §3 package (latest stable; TypeScript per BUILD-RULES); `src/config/routes.ts`; `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/LESSONS.md`. No UI |
| **P1** | Foundation | §3, §4, §5, §13, §2 | Next.js scaffold, tokens + 6 presets, fonts (Latin + Persian), dark mode, next-intl + RTL, motion primitives, shadcn (Base UI) restyled, brand logo + icon set + favicons, custom travel icons, `.grain` / `.topo` / ticket utilities, `/design-system` |
| **P2a** | Data | §4, §11 | Zod schemas, seeded mock db (all §11 entities and volumes, relative dates, computed KPIs), service layer + React Query hooks, localStorage persistence + reset, currency and format utils, hand-written flagship content (12 tours, 30 destinations) in EN + FA. The photo slots reference ids from P2b's manifest, resolved through a stub until then |
| **P2b** | Media | §6 | Image pipeline end to end, **see "P2b rules" below**. `<KarvanImage>`, `image-meta.json`, `CREDITS.md`, placeholders + restore, DiceBear avatars, empty-state SVG illustrations. Every contact sheet looked at |
| **P3** | Global shell | §7, §4 (Demo Navigator), §12 rows 1–3, 16–20 | Site header + mega menus + mobile sheet + bottom tabs, Trip Search Console, command palette, AI Concierge, footer, Demo Navigator, theme customizer, currency + locale switcher, wishlist + compare + recently viewed stores and UI, cookie consent, toasts, back-to-top, route progress, offline banner, skip link |
| **P4a** | Home | §8.1, §12 rows 4–15, Tour Card v2 and Destination Card v2 | The 15 home sections, Tour Card v2 (grid + list + compact), Destination Card v2, ticket coupon, review wall |
| **P4b** | Tours | §8.2, §8.3, §12 rows 21–31 | `/tours` (filters, histogram, grid/list/map, infinite scroll, quick view, saved search), `/tours/[slug]` (the money page, everything in §8.3 including the booking widget and the itinerary PDF) |
| **P4c** | Discover | §8.4–8.9 | Destinations index + detail, travel styles, deals, plan-a-trip wizard, compare, track-booking |
| **P4d** | Editorial | §8.10–8.14 | Journal + article, about, contact, help + article, gift cards, partners, careers, legal ×4, credits, human sitemap |
| **P5a** | Checkout | §8.15, §12 row 28 | `/checkout` 4 steps, success, failed, voucher and invoice PDFs, .ics; the booking lands in the shared mock db |
| **P5b** | Auth + system | §8.16, §8.17, §12 rows 32–33 | All auth pages, onboarding, demo autofill, role handling, 404, 500, maintenance, coming soon, offline, OG image route, PWA manifest |
| **P6a** | My Karvan I | §9 (shell), §9.1–9.3, §12 rows 34–37 | Account shell + mobile tabs, overview, trips, trip detail with all 7 tabs |
| **P6b** | My Karvan II | §9.4–9.11, §12 rows 38–41 | Wishlist + collections, payments, rewards, reviews, travelers, messages, notifications, settings ×4 |
| **P7a** | Ops: shell + kit | §10.1, §10.3, §12 rows 42–49 and the Shared DataTable | Console shell, DataTable, chart kit, form kit, dashboard. Everything P7b–P7g reuse |
| **P7b** | Ops: bookings, departures | §10.4, §10.5, §12 rows 50–52 | Bookings list, calendar, board, new, detail, edit; departures list, calendar, manifest |
| **P7c** | Ops: catalog | §10.7, §10.8, §12 rows 54–56 | Tours list, builder wizard, overview, edit; destinations, extras, stays |
| **P7d** | Ops: customers | §10.9–10.11, §12 rows 53, 64 | CRM list + profile, segments, reviews moderation, support inbox + ticket |
| **P7e** | Ops: money | §10.13, §10.14, §12 rows 57–59 | Promotions + builder, gift cards, referrals, banners; ledger, refunds, invoices + builder, payouts, finance reports |
| **P7f** | Ops: pipeline, partners, content | §10.6, §10.12, §10.15 | Leads + proposal builder, suppliers, guides, agents, journal editor, pages, FAQs, media library |
| **P7g** | Ops: reports, settings | §10.16, §10.17, §12 rows 60–63, 65 | Reports hub, all settings pages |
| **P8** | Polish + QA | §14, §15, §16 QA, §17 | Motion, states, RTL, dark, a11y, performance passes across everything; `qa:screens`, `qa:a11y`, `qa:links`, Lighthouse; the demo journey of §17 end to end; README, docs, CHANGELOG, marketplace screenshots; review server `pnpm start:lan` on :6600 in its own window, so Ramin gets a local link |

## P2b rules (the orchestrator measured this network on 2026-11-02)

- **Reachable from this network:** Wikimedia Commons (API and `thumb.wikimedia.org`, ~53 KB/s, a 1920px picture is
  ~750 KB). **Not reachable right now:** `images.unsplash.com`, `api.unsplash.com` ("could not connect"), and Pexels.
  **Flaky:** Openverse (its root answered 200 in 1.2 s, searches timed out at 25–30 s). The fetch script keeps all four
  providers in the brief's order, skips the ones that don't answer, and works without keys. Wikimedia is enough to start:
  this is not the "stop and ask for keys" case of §6.2 unless it stops working. If a category is thin on Commons (hotel
  rooms, activities), try Openverse with retries and note what's left weak under "Open questions for Ramin": a VPN or an
  Unsplash/Pexels key could raise it later.
- **Be polite and cheap:** Wikimedia requires a descriptive `User-Agent`. Choose candidates from small thumbnails (e.g.
  `iiurlwidth=480`) on the contact sheets, and download full size only for the chosen one. Never download full-size
  candidates. Keep the raw cache resumable, since at this speed the run takes hours and may be cut. Run it in the background.
- **Licences:** accept only CC0, PD, CC BY, CC BY-SA and record author + licence + link for each; never NC or ND.
- **Storage (replaces §6.4's `{avif,webp}`):** one stored format, WebP, because `next/image` serves AVIF at runtime
  anyway. Budget **≤ 60 MB in git**, pushes from this network are slow and get reset. Heroes max 2400w, others max 1600w,
  tune quality to the budget. Commit and push **in batches by category** so a reset loses little.
- **No hero video:** crossfade + Ken Burns (§8.1 allows it).
- **Visual check is required:** look at every contact sheet; replace wrong places, watermarks, collages, HDR, close-up
  faces, and anything that doesn't fit a warm, natural grade. Accuracy of place matters: Iranian destinations will be read
  by Iranians.

## Carried to P8 (the orchestrator adds to this as phases report)

- `PriceTicker`: a large Persian number looks letterspaced, because `tabular-nums` pads each digit to the width of ۳.
  Measured and fix proposed in `docs/LESSONS.md` P1.12; the fix itself is untested.
- A blank page is 246 KB gzipped before the shell, of which React DOM and Next are about 163 KB and the rest P1's root
  providers (`docs/PROGRESS.md`, P2a). See what the providers can defer once all routes exist.
- The Persian copy, the visa lines and the promises in the help articles (`docs/DECISIONS.md` §D and P2a.11) go in front
  of Ramin at the review.
- Photos P2b itself called weak (food, some stays and activities; list in `docs/PROGRESS.md`, P2b), and `dest-yazd-cover`,
  which has scaffolding and small black flags. Ramin decides at the review, with a VPN or a key if he wants better ones.
- Whether the photographs ship with the template at all: 195 are CC BY-SA and MIT doesn't cover them; `pnpm images:placeholders`
  makes a copy without them. His call before listing.
- From P3: the document is 28.7 KB gzipped against a blank page's 4.9 KB; the palette's first open is 59.4 KB gzipped; the
  blur's cost was measured only in headless Chrome here, so measure it on a real phone. Safari and Firefox are untested too.
- About 600 new Persian strings from P3 (route names, the concierge's sentences) join the Persian Ramin reads at the review.
- From P4a: the Persian home's document is 99.3 KB against the 100 target; CLS 0.00086 on Persian pages at wide widths, from
  the font swap; the footer's top edge is a hard line in light mode; the globe's GPU cost and the scroll timelines' fallback
  are unmeasured on real hardware, Safari and Firefox.
- At the review, from P4a: Isfahan's slide is `dest-isfahan-landmark` (the bridge at night, 1600 px), not `hero-4`, one line
  to undo; 200 new Persian strings and 8 new FAQ answers that make promises (refused visas, moved dates); the stats are the
  book's real 640 travelers and 18 guides, not the brief's "12k+".
- From P4b: Axe on the tours pages ran in light only, at the top of the page, not at 1366 and with no dialog open, so run it
  in dark and with every dialog open. CLS up to 0.00127 on Persian pages at 1440, P4a's font swap. The dark map is OpenFreeMap's
  neutral dark, not the page's blue-black. The live map's GPU cost and the fallbacks for `::details-content` and scroll timelines
  are unmeasured on real hardware, Safari and Firefox. The first `/tours` after `next start` took 2592 ms, the optimizer resizing
  every card photo for the first time, so warm the review server before Ramin opens it.
- Seen by the orchestrator on P4b: `activity-upgrade` is a hotel room and also illustrates "Personal photographer", so that extra
  needs its own photo; the Persian PDF's route has a small spur at the first pin, where two days share a place.
- At the review, from P4b: about 480 new Persian strings. «تاریخ بازی نیست» on the sold-out bar reads as "the date isn't a game":
  say «هیچ تاریخی باز نیست» or similar. «قیمت‌ها به IRT» shows a code where a Persian reader expects «تومان». P4b's own questions
  in `docs/PROGRESS.md`: its list of promises, OpenStreetMap's Persian map labels (not fixable from here), the header hiding on
  the tour page (one line to pin it, P4b.1), and three phrases.
- From P4c: CLS up to 0.00322 on Persian pages from the font swap, on nearly every fresh load and at 390 too, so it isn't only a
  wide-screen matter. On `/tours` on slow 3G after a first visit, 0.0005 to 0.0024, the header's nav moving sideways once. Two
  earlier contrast runs read about 1.0 on a few destination pages, cause not established: the script keeps the picture if it comes
  back. Search on `/destinations` matches only the page's language and the slug. `/compare` paints a skeleton first, even for a
  shared link. Two `.filter-chip`s, rounded on the home and square on `/tours` (P4c.17). The phone keyboard was tested only with a
  stubbed `visualViewport`, so try it on a real phone.
- Found by the orchestrator re-running P4c's suite across the demo's midnight (21:00 UTC, 00:30 in Iran): a page rendered on an
  earlier day fetches the book on mount, because `useLiveDepartures` in `booking-store.tsx` refreshes the dates when `day` isn't
  today. The data is right, but with `revalidate = 86_400` every tour page can be a day old for hours after each midnight, and
  "nothing fetches the book on mount" doesn't hold in those hours. P4c measured it: 339 KB raw, about 103 KB gzipped, and a date
  that has left stays on screen for 0.6 to 0.8 s. Choose: a shorter `revalidate`, a revalidation at the operator's midnight, or a
  lighter source for one tour's dates. Ramin's review server hits this too.
- From P4c's second pass: the live map gives up on one reset, and from this network about one fresh load in six gets
  `ERR_CONNECTION_RESET` from the tile server, so decide whether one automatic retry is worth it. Eight of the ten observers fixed
  under P4c.32 were fixed from reading them, and nothing tests those eight with a delivery of two. `/destinations` once read
  `+60.0` KB against `+44.0` on six fresh loads, unexplained, under the target of 70. What took down the second server in the
  overlapping run (P4c.30) isn't established. The quick view reads `tour.next` unguarded (DECISIONS P4c.24).
- At the review, from P4c's second pass: a short page's footer is now one scroll away, on `/track-booking` and the like, with some
  empty page above it, the price of the layout-shift fix (DECISIONS P4c.22).
- After the review: P4c.32 (`IntersectionObserver` delivers several changes, `([entry])` reads the oldest) isn't in UpFork's index,
  so it's a candidate for `draft_lesson`.
- At the review, from P4c: 625 new Persian strings and the eight styles' editorial (33.5 KB). `/track-booking?samples=1` shows one
  booking per status (`NEXT_PUBLIC_TRACK_SAMPLES=off` removes it). P4c's six questions in `docs/PROGRESS.md`: two new promises, the
  styles' claims, the tab's name "Plan with AI" (no model behind it), crowd level as "our own reading", five phrases, the two chips.
  Flash and Seasonal deals are rules, not campaigns, because the book has no flash campaign.
- From P4d: CLS up to 0.00967 on `/fa/partners` and 0.00667 on `/fa/legal/terms` on cold loads, the Persian font swap again, a
  section moving 27 px. About's scroll-driven route and the reading bar have fallbacks that ran only under reduced motion and by
  reading the code, never on a browser without timelines, so open them in Firefox. The filter for MapLibre's worker rejection
  (P4d.13) comes from reading it, one load in 192. `/credits` with scripting off loads all 280 thumbnails. 260 of P4d's 340 sheets
  are from the build before its last three changes (its reasons are in `docs/PROGRESS.md`); P8's final sheets replace them.
- Seen by the orchestrator on P4d: About's title at 1440 still crosses the caravan's legs (`about-1440-light-en.jpg`), readable,
  but look at it at the review. The live map's test skipped itself once in my re-run because the tile server didn't answer, and
  passed when run alone: the same reset P4c counted, so a full run can read 301 and 1 skipped without anything being wrong.
- Before listing, from P4d: search the web for every invented name, which nobody has yet: Ashgrove Medal, Whitethorn Prize, Slow
  Mile Prize, The Longitude Letter, Orrin & Vale, Northway Monthly, Tessera Journal. Replace any that belongs to a real body.
- At the review, from P4d: about 400 new Persian strings, four legal documents, About, careers, partners, gift cards, 52 journal
  blocks and 98 headings, read by nobody but the writers. P4d's seven questions in `docs/PROGRESS.md`: five new promises, the consent
  card's words against what the code does, a newsletter that says it sent a link and doesn't, "the price on the page is the price
  you pay" beside 8% taxes, the invented press and prizes, five phrases, and the Hafez line in About's Persian. Also one word for a
  deposit (the footer says «پیش‌پرداخت», the articles «بیعانه»), and the Isfahan desk, a second office P4d added (DECISIONS P4d.5).
- From P5a: CLS up to about 0.024 on `/fa/checkout` at 1440, the Persian font swap again. LCP is under 600 ms everywhere but
  `/fa/checkout` extras at 1440 (1428 ms), where a row's photo can outrank the step's Persian lead. Older pages still put "·"
  before Persian digits: sweep them with `separator(locale)`. `src/lib/pdf/itinerary.tsx` (P4b) keeps `ui.alignStart` on three
  columns, the pattern P5a.21 took out of the booking documents; its Persian page was never opened. An Enter in the palette before
  the tour index arrives asks Karvan instead of opening the tour (P3 made "Ask Karvan" always match): weigh it. In a 2-hour suite
  one tour page stayed blank for 120 s and ended in `ERR_CONNECTION_RESET`; alone it passed 5 of 5, unexplained. The `.ics` was
  parsed by a test but never opened in a real calendar. P5a's screenshots, axe and PDFs are from the build before its last dock,
  hero and timer fixes; P8's final sheets replace them, and `.cache/qa/p5a/pdf/ticket-success-card-fa-2.png` is a stale page.
- At the review, from P5a: the secure badge's words ("Your details stay in this tab", no seal claimed); eight promises it invented
  (USDT's 30 minutes, lead traveler 18 or over, three installments only at 90 days or more, a night before or after at $85, a gift
  card sent on its date, "your coordinator writes within a working day", payment by phone on the failed page, "the seats went back
  on sale"); four phrases («جاهایتان قطعی است», «پرداخت‌شده», «نوشته‌هایتان سر جایش است», «واچر»); the e-ticket's two-row refund
  table on a free-cancellation tour. The two nights are new extras (seed 25 → 27). P5a also changed P3's dock (`dock-parts.tsx`)
  and P4a's hero (`hero-stage.tsx`), both for faults a visitor could meet (LESSONS P5a.25, P5a.26).
- Seen by the orchestrator re-running P5a on 48e39ea (2026-11-06, 02:28 to 04:18 Iran): every check, 252 unit, 377 fixtures,
  all 306 sitemap URLs, the three hold tests 15 of 15 and the four hero tests 20 of 20 with `--repeat-each=5`. The first e2e run
  read 45 of 46 in 15.3 min with Floodlit building on the same laptop: `tests/e2e/design-system.spec.ts` "the language switch
  keeps the route" stayed on `/design-system` for 15 s after the click on «فارسی». Alone it passed 8 of 8, and a second whole run
  passed 46 of 46 in 5.5 min. P1's `LocaleSwitcher`, untouched since P2b, so not P5a's; the cause under load isn't established.
  Also checked: the sample IBAN (mod 97 gives 80) and USDT address (base58check) both fail, PayPal's step explains and imitates
  nothing, no PCI badge, `noindex` on all three checkout routes, and no `/checkout` 404 allowance left in older specs.
- From P5b: the Persian home's document is 101.0 KB against P4a's 100 (P5b's share about 0.7 KB). Reset, verify and two-factor
  move their heading 97 px at 1440 with nothing waiting (CLS up to 0.0042), and `/500`'s copy button slides at 390 (0.0013).
  Axe's target-size pair on the home with "Picked for you" at 1440 (P4a's hero tab against P3's logo, both off screen). Register's
  English quote at 1440 reads 3.90:1 over Antelope Canyon, AA for 24 px but the lowest of 82. `public/og/photo.jpg` is a crop of
  `hero-1` that `pnpm images:placeholders` doesn't swap yet. The manifest serves English with Persian in `translations`. The guard
  runs in the browser, so a private page's HTML still reaches a guest (mock data only; `docs/CUSTOMIZATION.md` says to guard on the
  server). P4c's `earlier-day.spec.ts` "next day, at 390" failed in both of P5b's e2e runs (CLS 0.0106 against 0.01), passed 5 of 5
  alone and passed in the orchestrator's run: watch it in P6a. The OG image is about 1 MB of PNG: some apps skip a preview that
  heavy (WhatsApp's limit is often given as about 300 KB, unmeasured here), so weigh a lighter card.
- At the review, from P5b: its seven questions in `docs/PROGRESS.md`. The demo passwords shown by the chip (`travel-demo-2026`,
  `staff-demo-2026`); staff always get the second step; the invented promises (two e-mails a month, maintenance's four lines, every
  link's and code's lifetime, 30 days for a trusted device and for "Keep me signed in", "we never ask for your location"); the
  CC BY-SA photograph on the OG card; no service worker, so `/offline` says nothing is saved; five Persian phrases («مرا به خاطر
  بسپار», «صندوق دمو», «داریم سایت را سروسامان می‌دهیم», «این جاده به جایی نمی‌رسد؛ فعلاً», «برگزیده برای شما»); the auth pages'
  photographs. Also: "Keep me signed in" starts ticked.
- Seen by the orchestrator on P5b (2026-11-06): `safeNext` in de5163b let `/x/..//evil.example`, `/fa//evil.example` and eight
  more through as `//evil.example`, and P5b's own fixture test then showed four of them taking the browser to `http://evil.example/`
  after signing in. Fixed in d658544 (LESSONS P5b.14); the orchestrator's 12 such values and 19 older ones all give null now, and
  site paths still pass. Re-run on d658544 (17:21 to 19:06 Iran, on mains): every check, 264 unit, e2e 46 of 46 in 8.3 min, 306
  sitemap URLs, 404 fixtures in 1.5 h. On `next start`: 404 for unknown paths in both languages (`/404`, `/fa/404`, an unknown
  tour), 200 and `noindex` on all 12 auth and system pages in both, no `value` on a password field in any page's HTML, no
  third-party script on `/login`, the manifest and its five icons, and the OG image in both languages (the Persian one opened:
  joined letters, right to left). P5b's time: 09:47 to 16:00 building and proving, plus about an hour for the fix.
- From P6a: P4c's `earlier-day.spec.ts` "with the browser on the next day, at 1440" failed in e2e and 5 of 5 alone on 2026-11-07:
  `/deals` re-sorts the server's cards by the browser's own day (`dealsFor`), so a row slides one place (CLS 0.040), and once in
  five a block on `/` moved from y 847 to 381, unexplained (LESSONS P6a.12). P4a's `home.spec.ts` axe at 390 fails 5 of 5: the app
  band's clipped back phone sits behind the press marquee's wordmark and axe reads 2.41:1 that nobody sees (P6a.14); keeping
  `.app-devices` inside the band's box at 390 ends it. `next start` sends `force-static` route handlers' JSON uncompressed (P6a.9:
  the account's two files, every tour's `trip` file, P3's tour index and panel strings): move them into `public/` or say a proxy
  compresses them. Avatar addresses spell the seed's readable ids (`/api/avatar/cus-sara-ahmadi.svg`, P6a.7): hash the seed.
  `pickDate` and `openList` are copied into `account.spec.ts` from `checkout.spec.ts`: one test kit. The guard still runs in the
  browser (P5b's gap); nothing private is in the HTML, every row is fetched after the session is read.
- At the review, from P6a: its 11 questions in `docs/PROGRESS.md`, all new promises: "Give $100, get $100"; the tiers (Explorer 0,
  Voyager 5,000, Nomad Elite 15,000; «کاوشگر»، «رهنورد»، «کوچ‌نشین ویژه»); a date change costs only the fare difference, no fee;
  a coupon keeps its amount on a re-price; an added traveler buys a seat at today's fare for their age; "replies within one working
  day" and the refund's 2 + 5 to 10 working days; six months' passport validity; the trip pack two weeks before; attachments and
  review photos stay in the browser; the new visa support letter and insurance certificate; one insurance per booking. Phrases:
  «پسندها» (the phone's Wishlist tab), «آمادگی سفر», the weather line «میانگین سال‌ها، نه پیش‌بینی», «سفرم را نگه می‌دارم», the visa
  letter's opening. Also: the weather chips are climate averages, said as such; "Visa applied" left out because the book has no
  visa field; Pay now is card only.
- Seen by the orchestrator re-running P6a on 44f702c (2026-11-07, 03:15 to 04:43 Iran, on mains): every check, 276 unit, plain
  build, e2e 45 of 46 (the same P4c earlier-day test at 1440 as P6a's), and the whole fixture suite 427 passed, 1 failed, 1
  skipped in 1.0 h. P4a's home axe test passed this time. **The failure is P6a's own** `account.spec.ts:709` "axe finds nothing
  serious on the overview …": `target-size` on the phone tab bar's first link at 390 in English, "partially obscured (smallest
  space is 77.6px by 11px)". Alone, `--repeat-each=5`: **2 of 5 failed**, so it isn't load. P6a's own whole run passed it. The
  likely cover is the dock's "Demo" pill (`DemoPill`, shown when `siteConfig.demoMode`), which the page snapshot lists right after
  the "My Karvan on this phone" navigation; not measured. If so, a visitor to the demo can meet it, so **P6b looks at it first**: where
  the dock sits over the account tab bar at 390, and when. On `next start` (`p6a-facts.mts`, installed Chrome, signed in as the
  demo traveler): 200 and `noindex` on the three routes in both languages; another customer's ref, a guest-of-someone-else's ref
  and `TRV-ZZZZZZ` give the same 200, the same words and server HTML identical to the character; `not-a-ref` and P6b's eight
  pages 404; `/api/account/me` holds only `cus-sara-ahmadi` rows and no other customer's e-mail; no other
  customer's trip card or e-mail on `/account` or `/account/trips`; a guest at `/account/trips` lands on
  `/login?next=%2Faccount%2Ftrips`. Also checked: `LANDING.traveler` is `/account`; `cancelQuote` is `refundPct` of what was paid;
  no MapLibre in the account code, the world map is a 32 KB gzipped file fetched when near the screen. The sitemap crawl wasn't
  run: its script lived in a scratch folder that is gone. P6a's time: 19:19 to 03:13 with the restart's stop, about 6.3 h of work.
- From P6b: P4c's earlier-day test at 1440 still fails in e2e (P6a.12's `/deals` re-sort). **`checkout.spec.ts:545`** "the full
  number and the code never reach storage …" failed once in the orchestrator's whole run on 2898e61, and not for a leak: its bare
  `987` (the test's card code) matched a booking's `createdAt` `…T11:50:34.987Z`, and storage held no `cvc` key. Alone it then
  failed 1 of 10 (that message was lost to the next run's clean), passed 10 of 10 and 30 of 30. Look for the code outside timestamps
  and generated ids (`INV-` numbers are six random digits), or check the `cvc` key and the code as a whole value. P6b's Known gaps:
  a review written here doesn't reach its tour page (the seed renders those on the server, P6b.4); the guest hearts aren't merged
  into the account; the vault's files and the profile photo stay in this browser (P6b.6); `checkout.spec.ts` and `account.spec.ts`
  keep their own `openList` and `pickDate` while `tests/fixtures/kit.ts` has them; opening an unread thread loads the demo's book
  (about 137 KB gzipped) to mark it read; axe ran at 390, 768 and 1440 for 43 of the 44 states (the wishlist at all five). The
  traveler's TOTP secret sits in localStorage (DECISIONS P6b.10): the docs must tell a buyer it lives on the server. `robots.txt`
  writes `Host: http://localhost` when `NEXT_PUBLIC_SITE_URL` is unset (`.env.example` sets it): the review link and the listing's
  README must set it.
- At the review, from P6b: its 11 questions in `docs/PROGRESS.md`, all new promises: a point is worth 10 cents (1% back) and the
  catalog ($25, $50, $100 of credit for 250, 500, 1,000 points, a private transfer for 800, a room upgrade for 1,500, credit valid a
  year); the referral reward is now 1,000 points, the $100 the card promises (the seed gave 500); the tier benefits, which no code
  checks; saved cards are Visa, Mastercard and American Express only, "never the number or the security code", no PCI claim; the
  notification words ("Security e-mails stay on", quiet hours, the newsletter "about once a month"); login history kept 90 days,
  three example devices; what deleting an account does ("as the law asks" wants a lawyer's wording for the operator's country);
  anonymous reviews as "A Karvan traveler" and the country, their 150 points kept if deleted; ten recovery codes of eight
  characters; the files and photo in the browser; units kept, not applied. Still open from P6a: "Give $100, get $100" and the tiers.
  Phrases: the wishlist's lead «…قیمتشان را هم ما زیر نظر داریم», «نگه‌داشته در همین دستگاه», «گاوصندوق مدارک», «ساعت‌های آرام»,
  «ورود دومرحله‌ای» and «برنامهٔ احراز هویت», «مسافر پیشین», «یکی از مسافران کاروان», «حذف», «{give} بدهید، {get} بگیرید», «تیم
  ما هنوز آن را باز نکرده». Also: the shared demo traveler's password can't be changed (P5b.3), her two-step can be turned on in
  this browser; the payment history isn't TanStack Table (P6b.5); "Share" a collection sends the trips' public links.
- Seen by the orchestrator re-running P6b on 2898e61 (2026-11-07, 14:58 to 16:23 Iran, on mains; tree clean, HEAD = origin/main,
  only `karvan/` changed): every check, 290 unit, plain build, e2e 45 of 46 (the earlier-day test above), the sitemap crawl (rewritten
  as `p6b-sitemap.mjs`): 306 addresses, all 200 with no `noindex` and their own canonical, none private, and 682 same-site links not
  in it followed, none at 400 or above; the whole fixture suite 449 passed, 1 failed (`checkout.spec.ts:545`, above) in 56 min.
  P6a's axe case, now `account.spec.ts:702`, alone `--repeat-each=10`: **10 passed** (16.5 min), so P6b.1's `--dock-base` holds.
  On `next start` (`p6b-facts.mts`, installed Chrome, as the demo traveler): the 13 pages plus another's and a missing collection
  and thread, in both languages, 200 and `noindex` with no other customer's e-mail in the HTML; `/account/settings` 307 to
  `…/profile`; another's collection (`col-001`, `col-077`) and thread (`TCK-1005`, `TCK-1043`) give server HTML identical to
  `col-zzzz99`'s and `TCK-9998`'s once the id is swapped, and in the browser the same status and words (143 and 121 characters);
  eight malformed ids 404; `/api/account/me` holds only `cus-sara-ahmadi` rows, saved cards with exactly their seven fields,
  passports only masked, no run of 13 to 19 digits; no page draws a foreign id or another customer's e-mail or full name. Adding
  4242 4242 4242 4242 (code 737): the wallet 2 to 3, the overlay keeps the seven fields, and neither storage nor any request
  address holds the number, the name or the code. A passport edited to K99887766 shows "•••• 7766" only. The data download holds
  Sara's rows only (7 bookings, 3 cards) and no secret. Two-step end to end through `/login`: set up with a real TOTP code, 10
  recovery codes; the next sign-in asks for the code and the app's code lets her in, a wrong one doesn't; a recovery code works
  once; turning it off refuses a wrong password. A guest on all 13 pages lands on `/login?next=`. P6b's time: 09:14 to 14:56,
  about 5.7 h.
- From P7a: **the console's code on `/admin` is 232 KB over the shell against 200** (P7a's reading; the mock book's 142 KB listed
  apart as data), all of the excess Recharts (127 KB) drawing the revenue chart and the pipeline donut on the first screen: open
  question 10 below, P7a suggests plain SVG for those two, in P8 or with P7g's reports. P7a's Known gaps: every console link but
  `/admin` 404s until its phase (the allowance is the registry's `planned`, so a flip ends it with no test edit); the window-scrolled
  card list (a list page with no `maxHeight`) has no page yet and was last seen working before P7a.16, so P7b's bookings list proves
  it; Mentions is empty until P7b's booking notes; the type check takes 1.1 GB and 58 s and ran out of heap without the console's
  strings (P7a.1): watch it as P7b–P7g add namespaces; P4a's `home.spec.ts` "axe and no sideways scroll on / at 390" still fails on
  the press marquee's fourth wordmark (2.41:1, P6a.14), in P7a's whole run and 5 of 5 alone, and passed in the orchestrator's
  whole run: a marquee that moves, so it depends on where the wordmark is when axe reads it. P4c's earlier-day test at 1440 failed
  in P7a's e2e (`/deals` 0.04003) and passed in the orchestrator's. The QA script is `scripts/qa/admin.mts`.
- At the review, from P7a: its 10 questions in `docs/PROGRESS.md`: the workspace switcher's two offices from `siteConfig`
  ("Istanbul, head office", "Isfahan, trip desk", and `company.shortName` "Karvan Journeys"); "What's new"'s four entries about the
  console; the action center's words and buttons ("Remind" opens the bookings list and sends nothing; the six-month passport rule);
  the CSV's columns in the reader's language with statuses as words, not codes; money in US dollars in the console in both
  languages; Mentions as notes naming @First; the role line "Owner, full access"; the greeting by the reader's clock ("Working
  late" after midnight); the revenue card keeps its own 7D/30D/90D/12M tabs and doesn't follow the page's range; and Recharts on the
  first screen (keep it and move the target to about 240, or draw two charts plain). Phrases: «کنسول», «همکاران» (Partners),
  «سرنخ‌ها», «کارهای منتظر», «کارنامهٔ کانال‌ها», «پرشدگی», «وقت بخیر», «نام بردن از شما», «حرکت‌ها», «فهرست مسافران»,
  «قطعی / در خطر / در حال فروش», «ذخیرهٔ نما», «سنجاق».
- Seen by the orchestrator re-running P7a on 7f475ae (2026-11-08, from 02:15 Iran, on mains; tree clean, HEAD = origin/main, only
  `karvan/` changed): every check (751 files under the token guard), 300 unit, plain build, **e2e 46 of 46**, the sitemap crawl
  (`p6b-sitemap.mjs`): 306 addresses, all 200 with no `noindex` and their own canonical, none private (`/admin` is disallowed in
  robots), 682 same-site links not in it followed, none at 400 or above; **the whole fixture suite 470 passed, 0 failed, 1 skipped**
  of 471 (1.1 h, 02:37 to 03:48; P4a's home axe test at 390 passed in it); the skip is `tours.spec.ts:405`'s live map, which skips
  itself when the tile server doesn't answer: alone `--repeat-each=3` at 03:48, 2 passed and 1 skipped again, so openfreemap
  answers this network only some of the time. On `next start` (`p7a-facts.mts`, installed
  Chrome): `/admin` and `/fa/admin` 200 with `noindex` and no customer e-mail in the HTML; a guest lands on `(/fa)/login?next=%2Fadmin`;
  the demo traveler gets the forbidden answer at the same address and no KPI card; staff through `/login` with the password, a wrong
  second-step code kept out, the demo inbox's code lands on `/admin`. Every console address on the dashboard (84, the sidebar's 53
  among them) checked against the registry: the one built route 200, the 83 planned ones 404, none else. The five sidebar badges
  equal `consoleBadges` and the action center (refunds 5, reviews 11, leads 7, support 35, bookings 33). The six KPIs and their
  previous values and deltas for 30 days equal `kpis`; the funnel's table (7,312 > 2,630 > 242 > 43 > 42) holds its own rates and
  drop-offs; the donut adds to 320, the book. Approve on a seed refund (`rfd-012`) writes `completed` and `processedBy` staff and the
  badge drops; **the whole loop on the demo traveler:** Sara cancels `TRV-W4CA9N` in My Karvan, her refund reads `pending` on her
  payments page, appears in the console's inbox with the badge 4 to 5, staff approve it, the badge is 4 again and her page reads
  `completed`. A booking made through `/checkout` (2 adults, deposit) moves Bookings 9 to 10 over 7 days, gross bookings by exactly its
  total, the donut by one, and heads the activity. The map: no tile or MapLibre request and a still before scrolling, live in view.
  The DataTable on `/design-system`: `aria-rowcount` 322 for 321 bookings with at most 28 rows in the DOM, the last row reachable;
  sorting writes `sort=total.desc`, the largest total first, through a reload; the CSV has a BOM, CRLF, 321 rows, no e-mail and no
  cell that would run as a formula; at 390 in Persian, cards with Persian digits and no sideways scroll. 1,323 same-site addresses
  and requests: none holds an e-mail, a name, a phone, a card or a passport. Weight by my own count (gzipped scripts within 2.5 s of
  load, fresh context after a warming visit): 650.4 KB on `/admin` in both languages at both widths, 350.1 over `/checkout/failed`'s
  300.3 by the same count, so about 208 of code once the book's 142.4 is set apart: over 200 either way, as P7a says. Documents 29.2
  and 32.3 KB. P7a's time: 18:05 to 02:12, about 8.1 h, with one stop when the internet dropped.
- From P7b: **Persian pages at 1440 move on some loads, CLS 0 to 0.0115**, every source Vazirmatn replacing its fallback (the top
  bar's range and Create, the search's placeholder, a description re-wrapping, the sidebar's foot): it isn't preloaded (P1's
  `lib/fonts.ts`, so English pages don't pay for it) and its fallback's metrics aren't exact; English and every page at 390 read 0.
  Preload the Persian file on `/fa` routes only, or tighten the fallback. The Demo pill floats over the calendar's filter column and
  the board's first column at 1440 (P7a's dock). A pointer drag on the timeline to a date outside its visible weeks relies on
  dnd-kit's auto-scroll; the keyboard and the card's date list reach every date. "Message all travelers" writes to each booking's
  lead, since a traveler has no address of their own (§11). P7b changed older shared code where its pages needed it, each checked
  by the whole run: P7a's DataTable (sort, filter and view as transitions, a view's `count`, `rowOpens`, `facet.hidden`, the first
  view as default), the form kit, `PageHeader`, the heatmap's step 4 ink, the shell's accessible names, and P1's
  `lib/i18n/format.ts` (formatters made once). The type check now peaks at 693 MB warm and 1,382 MB cold (150 s): watch it. P4a's
  home axe at 390 failed in P7b's whole run and 5 of 5 alone (the marquee). A booking's page answers a lower-case reference
  (`/admin/bookings/trv-…`) with the booking: harmless, but the canonical form is upper case.
- At the review, from P7b: its 14 questions in `docs/PROGRESS.md`: a press on a bookings row opens the side peek, as §10.4 asks,
  not the page as BUILD-RULES' clickable rows say (one prop, `rowOpens`); the message templates' words (confirmed, reminder,
  payment link, getting ready, the departure note), signed with the staff member's first name; "Send a payment link" holds the
  seats with no timer; "Nothing leaves the demo: the traveler reads it in My Karvan" wherever something would be sent; WIP limits
  Pending 12, Confirmed 15; the board's allowed moves (paid can't go back to Pending, Completed only after the trip with nothing
  owed, Completed and Cancelled final); the recurrence wording and that out-of-season days are skipped; seasonal pricing as −30%
  to +50% on the base; the two invented blackouts (Nowruz, year end); the manifest's five flags (a medical note shows only that one
  exists); the rooming rules (twin share "to be matched" by the guide, children in the party's first room, never across bookings);
  staff's price changes and whether a discount's reason shows on the traveler's invoice; Cancel's three refunds (the policy's
  share, all, nothing); tour styles in six colours, two pairs sharing. Phrases: «نیازمند اقدام», «مانده‌حساب پرداخت‌نشده»,
  «حرکت‌های پیش رو», «تابلو», «خط زمانی», «فهرست مسافران», «فهرست اتاق‌ها», «دو تخت اشتراکی، هم‌اتاقی در راه», «دونفرهٔ تخت دبل»
  and «دونفرهٔ دو تخت», «نام در راه است», «حد قطعی شدن», «روزهای بسته», «نقشهٔ پرشدگی», «تعدیل قیمت», «پیوند پرداخت»,
  «رونوشت», «کارهای سریع». Still open from P7a: question 10, Recharts on the dashboard's first screen.
- Seen by the orchestrator re-running P7b on e2c4443 (2026-11-08, from 18:04 Iran, on mains; tree clean, HEAD = origin/main, only
  `karvan/` changed): every check (789 files under the token guard, 6,686 message keys), 319 unit, plain build, **e2e 46 of 46**,
  the sitemap crawl (rebuilt as `~/.claude/karvan-orchestrator/sitemap-crawl.mjs`, the scratch copy having been cleaned away):
  306 addresses, all 200 with no `noindex` and their own canonical, none private, 682 same-site links not in it followed, none at
  400 or above; **the whole fixture suite 488 passed, 1 failed** of 489 (1.5 h, 18:33 to 20:03, with P7b's list test as fixed
  after its own whole run): the one is P4a's home axe at 390, the press marquee's fourth wordmark at 2.41:1, P8's. On `next start` (`p7b-facts.mts`, installed Chrome): the nine routes in both languages 200 with
  `noindex` and no customer e-mail in the HTML, six malformed references and ids 404; a guest at `/admin/bookings` lands on
  `/login?next=%2Fadmin%2Fbookings`, Sara at `/fa/admin/departures` gets the forbidden answer. The five views' counts (All 320,
  Needs action 33, Upcoming 72, Unpaid 78, Cancelled 40) equal `bookingQueues`; Needs action equals `bookingsNeedingAction` and the
  sidebar's badge, and its table holds 33 rows. Three departures' seats left and sold agree in the manifest, the selector and the
  tour page's dates. A move from the calendar's card list (`TRV-UWWLXQ`, 14 dates offered) confirms with `previewMove`'s total and
  refund and writes that departure and total. Bulk-create on `persian-heartland`, Mondays April to October 2027: the preview's 30
  dates in `planDepartures`' states (17 new, 13 out of season), exactly those 17 made, the first on the tour page in the same
  browser (DECISIONS P7b.11); a daily rule over Nowruz plans 5 blackout days and nothing new. The manifest's CSV: BOM, 7 rows for 7
  travelers, 7 masked passports, nothing like a whole number, no e-mail, no formula cell. An unknown booking and departure get their
  designed answers. **§17's journey on Sara:** she books `persian-heartland` at checkout (deposit), the booking is hers and is found
  in the console's list, staff record the balance (due 450,360 to 0, fully paid), two payments sum to its total, her trip shows 2 of
  2 parts paid and her payments page both. 1,307 same-site addresses and requests: none holds an e-mail, a name, a phone, a card or
  a passport. Weight by my own count at 1440 (gzipped scripts within 2.5 s, fresh context after a warming visit): 253 to 312 KB over
  `/checkout/failed`'s 301.1, so about 106 to 165 of code once P7b's 147.0 KB of book is set apart, under 200 on all nine; documents
  32.8 to 39.9 KB. P7b's time: 09:51 to 18:15, about 8.4 h, the first 1.3 h on battery.

## Notes for later phases (from the orchestrator)

- **P7c–P7g (from P7b):** read P7b's Handover in `docs/PROGRESS.md` first: the mutations it added and what reads each, a list
  page with views (a hidden column with `facet.hidden` whose tab shows the selector's `count`), bulk actions that ask (a dialog the
  page draws) or don't (a toast), the calendar and board pieces (`components/admin/ops-dnd.ts`: `jumpCoordinates`, `useDropGuard`;
  `lib/admin/calendar-days.ts`), and the wizard's shape. **Import nothing but types from a list page** (P7b.11: a value brings the
  DataTable, 40 KB); shared pieces live in `bookings/views.tsx` and `departures/views.tsx`. P7c: the tour builder can copy the
  wizard (one `useForm`, steps with their fields, the summary aside, `draftId` made in an event, edit as `diffValues` over a flat
  shape); a season by price band is yours (P7b's seasonal pricing is a share on the base); a departure made in the console reaches
  the tour page in the same browser (P7b.11). P7d: booking notes with @mentions and staff messages are `threads` rows with `channel`
  and `template`. P7e: read the `refunds`, `payments` (with `reference`), `adjustment` lines and the `payment.recorded` audit's
  `detail` written here. P7f: the lead pipeline can take the board's shape with its own machine.

- **P7b–P7g (from P7a; P7b's part done: cards at 390 after scrolling, Needs action = `bookingsNeedingAction`, Mentions filled,
  "Open manifest" lands, all in P7b's spec; Needs action also in the orchestrator's re-run):** read P7a's Handover in `docs/PROGRESS.md` first: joining the console (flip the route to `built`, nothing
  else to list), `PageHeader` and `.console-page`, the DataTable written as columns (`useBookingRows` is every booking with its
  money, customer and tour), the chart and form kits, `Near` with the lazy drawings for anything heavy below the first screen,
  ⌘K's `searchIndex`, `SHORTCUTS`, badges from `consoleBadges`. P7b: the bookings list is the first window-scrolled card list:
  its spec must see cards drawn at 390 after scrolling (P7a.10, a component calling `useWindowVirtualizer` needs `"use no memo"`);
  "Needs action" is `bookingsNeedingAction`, the sidebar's count (33 in the seed); booking notes naming `@First` fill Mentions;
  the departures card opens `admin.departures.detail`. P7e: "Approve refund" is `decideRefund` on the same rows, and the
  orchestrator saw the traveler's page follow it. P7g: the KPI cards open the reports with `?tab=…&kpi=<id>`. Every phase: measure
  the type check's memory (P7a.1) and list the book apart from code when weighing.

- **P7a, P7d and P7e (from P6b):** read P6b's Handover in `docs/PROGRESS.md` first. P7a: the payment history is a plain `<table>`,
  nothing to extend (`.tx-table` in `styles/account-mine.css` turns rows into cards on a phone); the dock's corners stand on the tab
  bar from the first paint (`--dock-base`), and the console's wrapper wants its own copy of `html:has(.account-app) .dock-corners`
  so the Demo pill doesn't sit on its sidebar; size grids by the content column, not the window (about 650 px beside a rail at 768,
  P6b.12), and look at 768 first; `PageMessages` gives a page its own namespaces. P7d: reviews' `anonymous` (the console still shows
  the name), `threads` (clearing `unreadByStaff` is what the traveler sees as opened), customers' `deactivated` and new preference
  fields, `documents`, `exportOf` for an export, `disableTwoStep(customerId)` for an admin reset. P7e: `savedMethods`, rewards
  redemptions and travel credit as `giftCards` rows, `referrals` with `REFERRAL_POINTS`, refunds' road from `status`,
  `requestedAt` and `processedAt`, receipts through `DocumentButton kind="receipt"`.

- **P6b (from P6a, done: the pill measured and fixed in the shell, P6b.1; the axe case passed 10 of 10 alone in P6b and in the
  orchestrator's re-run):** first, the orchestrator's finding above: `account.spec.ts:709`'s axe fails 2 of 5 alone at 390 in English
  on the tab bar's first link, likely under the dock's "Demo" pill. Read P6a's Handover in `docs/PROGRESS.md` first. A page under `(account)/account/…` sits in `AccountShell`
  behind the guard with nothing to add; its sidebar, "More" and tab-bar row is already in `ACCOUNT_NAV`. Read rows only through
  `useAccount()` and never trust an id from the address: find it in `rows`, and give "not yours" and "no such" one answer, as
  P6a's trip page does (DECISIONS P6a.3). Take each page out of `P6B_ALLOWED` in `tests/fixtures/account.spec.ts` as you build it
  (the test fails while a built page is still listed). The rewards page reads `rewardStanding`, as the tier card does. The weather
  label's placeholder on the overview wants a full line's height (CLS 0.00004, P6a's Known gaps).

- **P6a and P7a (from P5b; P6a's part done: `LANDING.traveler` is `/account`, the checkout's `/account/trips/<ref>` allowance is gone):** read P5b's Handover in `docs/PROGRESS.md` first: the session and role API, the guard on `/account/*`
  and `/admin/*` (how a new prefix gets it), `loadCurrentCustomer`, the claimed bookings, and where the home reads the onboarding
  choices. Signing in to an unbuilt private page lands on its 404 until you build it; `LANDING` sends people home until then.
  A traveler's two-step switch is P6b's security page. `next` goes through `safeNext` only: never read `?next=` anywhere else.

- **P5b and P6a (from P5a; P5b's part done: the `/register` allowance is gone, `loadCurrentCustomer` reads the session):** read P5a's Handover in `docs/PROGRESS.md` first. `tests/fixtures/checkout.spec.ts` allows exactly two
  404s, `/register` (P5b) and `/account/trips/<ref>` (P6a): the phase that builds each route removes its allowance. P5b answers
  `loadCurrentCustomer(role)` from a real session and claims the guests' `customers` rows (matched by e-mail) on sign-up.

- **P5a (from P4d, done: `deliverOn` asserted in Tehran, Kiritimati and Los Angeles; `/checkout?gift=draft` answers 200):** the gift calendar's test reads back that a day was picked, not which, so L-VHAN (a picked day a day early
  east of UTC) isn't proven on it. `deliverOn` reaches your review step: test the exact day there. Flip the `/checkout?gift=draft`
  allowance in `tests/fixtures/editorial.spec.ts` when the route is real.

- **P4a (done):** the hero opens on `hero-1`, Ramin's choice. `hero-5` is the spare (B12): it's soft and has a mast in frame.
- **Correction, 2026-11-03:** the orchestrator wrote here that `hero-1` shows brand writing on its balloons. That was wrong:
  `hero-1` is clean (P2b cropped its one brand out). The photograph with the writing is `activity-balloon-cappadocia`
  ("100% Premium Colombian Coffee", a Chinese logo). Ramin's approval was of `hero-1` and doesn't cover it.
- **P4b:** replace `activity-balloon-cappadocia`: house rule, no third-party brands, and tour pages show extras' photos.
