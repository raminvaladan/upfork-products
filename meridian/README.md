# Meridian

An enterprise finance dashboard template for Next.js and shadcn/ui: cash flow, net worth, transactions,
budgets, accounts and cards, five kinds of investments, insurance and loans, and a full invoicing suite —
22 screens with a designed light and dark mode. Every name, company and figure in it is invented mock data.

> Work in progress: the project is being built in phases (see `docs/PROGRESS.md`). This README is finished in
> the last phase.

## Run it

Requires Node.js 22+ and pnpm.

```bash
pnpm install
pnpm dev          # http://localhost:6501
```

| Script | What it does |
| --- | --- |
| `pnpm dev` | Development server on port 6501 |
| `pnpm build` / `pnpm start` | Production build, served on port 6500 |
| `pnpm typecheck` | TypeScript (strict) |
| `pnpm lint` | ESLint (Next.js rules + Tailwind CSS plugin) |
| `pnpm test` | Playwright tests in your installed Chrome, against a build on port 6502 |

## Where things live

| Path | Contents |
| --- | --- |
| `src/app/(app)/` | Every screen, inside the app shell (sidebar + header) |
| `src/components/ui/` | shadcn/ui primitives |
| `src/components/shell/` | Sidebar, header, command palette, notifications, theme customizer |
| `src/components/kit/` | Page header, stat cards, money and delta, status badges, lists, meters |
| `src/components/charts/` | The chart kit (Recharts) |
| `src/components/data-table/` | The one data table (TanStack Table) |
| `src/features/<domain>/` | Page-specific widgets |
| `src/lib/` | `site-config.ts` (the product name, in one place), formatting, status, mock data and queries |

Rename the product in `src/lib/site-config.ts`; set `NEXT_PUBLIC_LANDING_URL` to point the sidebar's
"Landing page" link at your own site.

## License

MIT — see [LICENSE](LICENSE).
