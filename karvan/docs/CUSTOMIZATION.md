# Customizing Karvan

The full guide is written in P8. These are the parts P1 settled, so later phases and buyers can rely on them.

## Rename it

`src/config/site.ts` is the only place the product name is written: name and tagline per language, the fictional company,
social links and the "Get Karvan" link. Change it there and everything follows.

## Your company's facts

`siteConfig.company` in the same file holds the address, phones, licence, offices, working hours and reply time. The footer, the contact page's slots and its open-now line read them, so they can't disagree. The words about the company are data too: `src/lib/content/about.ts`, `careers.ts`, `partners.ts`, `gift-cards.ts`, and `legal/`.

**The legal pages are sample text for a fictional company: get a lawyer to write your own before real use.** They describe this template as it ships. If you add an analytics script, or anything that writes to the browser, read the answer under `karvan-consent` first and change `legal/cookies.ts` and `legal/privacy.ts`. `tests/unit/legal.spec.ts` fails when a key or an outside host isn't listed.

## Before you take real money

`siteConfig.payment` holds a USDT address and an IBAN that are **samples and fail their own checksums**, so nobody's money can reach a real account by accident. Replace both. The card form, PayPal and the wallets are demos with no provider behind them: connect yours in `components/site/checkout`, at `bookingsApi.checkout`. `lib/site/checkout.ts`'s `holdFor` is where a real backend reserves seats, and `loadCurrentCustomer` is where a real session goes.

## Before real people sign in

Sign-in is a demo that runs in the browser (DECISIONS P5b). Before real accounts:

- **Move the session to your server.** `useRoleStore` in `stores/shell.ts` is the one place the site asks who's signed in; give it your session (an httpOnly cookie, read by `src/proxy.ts`, which can then guard `/account` and `/admin` before a page is sent) and keep `data-role` on `<html>` from the boot script, so the header still never jumps.
- **Hash on the server.** `lib/auth/hash.ts` is PBKDF2 in the browser so the demo never keeps a password as text; a real site uses Argon2id or bcrypt on its server. `lib/auth/accounts.ts` is where `register`, `passwordMatches` and `setPassword` call your API.
- **Remove the demo accounts and their chip:** `DEMO_ACCOUNTS` in `lib/auth/accounts.ts`, the chips in `components/auth/login-form.tsx`, `DEMO_RECOVERY` in `lib/auth/tokens.ts`.
- **Send the e-mails.** Each `DemoInbox` marks where your mailer sends the link or code; `issueToken` and `consumeToken` move to your server.
- **Social sign-in** opens our own step in `components/auth/social.tsx`: replace it with your OAuth provider's redirect.
- `NEXT_PUBLIC_STATUS_URL` adds a status link to the error page; `NEXT_PUBLIC_MAINTENANCE_UNTIL` and `NEXT_PUBLIC_LAUNCH_AT` (ISO moments) set the maintenance and coming-soon countdowns.
- **Offline:** there's no service worker. To make `/offline` the page shown when a navigation fails, add one that serves it on a failed navigation, and test with Playwright's `serviceWorkers: "block"` off.
- **Two-step sign-in** (P6b): `lib/auth/totp.ts` is a standard RFC 6238 TOTP; move the secret and the recovery codes' fingerprints from the browser (`lib/auth/security.ts`) to your server, check codes there, and drop the "what your app shows now" demo box in `components/auth/two-factor.tsx` and the setup's `DemoCode`.
- **My Karvan's files and photo** stay in the visitor's browser (IndexedDB `karvan-files`, `karvan-avatar`). A live site uploads them to encrypted storage at `putFile` (`lib/account/file-store.ts`) and `setAvatar` (`lib/account/avatar.ts`).
- **Merge a guest's hearts at sign-in** on your server: the demo shows them as "Saved on this device" instead (DECISIONS P6b.1).
- **Deleting an account** (`lib/account/close.ts`) closes a customer as "Former traveler" and keeps bookings and payments: word the page's "as the law asks" for your country with your lawyer.
- **Saved cards** keep a brand, four digits and an expiry; with a payment provider, keep its token instead and let it hold the card.

## Colours

Components use semantic tokens only (`bg-primary`, `text-muted-foreground`), and `pnpm check:tokens` fails on a raw colour.
A preset is a list of hex anchors in `scripts/themes/presets.mjs`:

1. Add an entry there, or edit one. Soft tints and text-on-tint colours are derived; any of them can be overridden in the
   entry's `tokens`.
2. Add its id to `PRESET_IDS` in `src/config/theme.ts`, an `@import` to `src/styles/globals.css`, and a name and mood under
   `designSystem.presets` in `messages/*.json`.
3. `pnpm themes:build` writes `src/styles/themes/<id>.css`.
4. `pnpm check:contrast` measures every text pair (4.5:1), focus ring and mark (3:1) in light and dark, and simulates three
   kinds of colour blindness on the chart palette. It fails if anything drops below its minimum.

## A language

`LOCALES` and `RTL_LOCALES` in `src/config/routes.ts` list the languages. For Arabic: add `"ar"` to both and drop in
`messages/ar.json`. Its direction, `Intl` tag and label are already in `src/lib/i18n/locales.ts`, and Vazirmatn carries the
Arabic letters. `pnpm check:messages` compares every dictionary's keys and arguments.

## Adding a shadcn component

```bash
pnpm exec shadcn add <name> --yes --overwrite
```

```bash
pnpm shadcn:restyle
```

The first adds it through the CLI on Base UI, with logical properties (`"rtl": true` in `components.json`). The second moves
it to Karvan's tokens: in shadcn `accent` is the neutral hover fill, in Karvan it is Saffron. Then check `package.json`: the
CLI can change pinned versions (`docs/LESSONS.md`, P1.1).

## Voice

Warm, confident, specific, never salesy. Short sentences. Concrete details over adjectives: "sunrise at Kinkaku-ji before the
crowds", not "amazing destinations". No exclamation marks in the interface, except a real celebration. Persian reads as
natural, fluent Persian, never word for word.

## The shell

The header, footer and everything that floats live in `src/components/site/`, and the (site) layout puts them together.

- **A page over a photograph:** put `<HeaderOverPhoto />` first in the page. **A page with its own sticky subnav:** `<HeaderPinned />`. Both are one attribute in the page's HTML, read by CSS.
- **Menus and footer:** `src/lib/site/shell-data.server.ts` computes what they show from the same services as the pages. Nothing in them is typed.
- **A new panel that loads on intent:** add it to `panelLoaders` in `src/components/site/panels/open.ts`, with its strings in a namespace listed in `src/lib/site/lazy-strings.ts`.
- **The Demo Navigator** appears only with `NEXT_PUBLIC_DEMO_MODE=true`. Its code isn't loaded unless someone opens it.
- **Sample bookings on `/track-booking`** show only with `?samples=1` in the address or in demo mode, and never with `NEXT_PUBLIC_API_MODE=http` or `NEXT_PUBLIC_TRACK_SAMPLES=off`. On a plain page no reference from the seeded book is in the HTML.
- **The Concierge** is `MockAIProvider` in `src/lib/ai/`. To connect a real model, implement `AiProvider` from `src/lib/ai/types.ts`, yield the same events, and construct yours in `concierge-panel.tsx`. Keep the words "demo" out of the panel's strings once it's real.
- **A header over your own photographs:** `pnpm images:header` measures light text against every picture in `public/images`, in every theme, and prints the scrim strength each needs. `--header-scrim` in `src/styles/shell.css` is that number.

## The demo data

Everything the demo shows comes from one seeded book in `src/lib/mock/`: a pure function of the day. `pnpm seed:check` prints every
volume and checks every number against every other; `pnpm seed:sweep` does that across two years of days.

- **Your own tours and destinations:** the hand-written files are under `src/lib/mock/content/`. A tour is a small core file plus a body
  file; `pnpm test:unit` checks that the days, meals, stays and photos agree.
- **Going live:** pages use services (`src/lib/api/*`) and never touch the book. Set `NEXT_PUBLIC_API_MODE=http` and
  `NEXT_PUBLIC_API_URL`, and answer `POST <url>/<service>/<method>` with the same shapes, or replace the stub in `src/lib/api/client.ts`.
- **"Today":** use `demoToday()` on the server and `useToday()` in a component. ESLint fails on `new Date()` and `Date.now()` elsewhere.
- **A visitor's changes** live in `localStorage` under `karvan:demo-data`. If you change a stored record's shape, bump `OVERLAY_VERSION` in
  `src/lib/api/overlay-store.ts`, and add a migration if the old data is worth keeping. "Reset demo data" just drops the key.
