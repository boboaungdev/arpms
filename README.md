# ARPMS — Automated Rental Property Management Systems

Internal property income, expense, commission, and reporting web application designed in an old-school PMS style for single-operator and owner-supervised property management.

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router + Turbopack)
- **UI:** React `19.3.1`, TypeScript (`strict`), Tailwind CSS v4, `lucide-react`, `@base-ui/react` / shadcn primitives
- **Database:** PostgreSQL with Drizzle ORM (`postgres` driver)
- **Auth & Security:** Signed HMAC-SHA256 HTTP-only session cookie (`arpms_session`), single-active-device enforcement (`active_session_id`), login rate limiting (`login_attempts`), and Next.js 16 request proxy (`proxy.ts`)

## Key Features

- **Home Dashboard (`/`):** Portfolio totals for **Income**, **Commission**, **Expense**, and **Nett** plus large high-contrast navigation tiles.
- **Income & Expense Entry (`/ledger/add-income`, `/ledger/add-expense`):** Dedicated add/edit forms with explicit flat/date/amount selection, editable commission percentage (`10%` default with `0%`, `10%`, `12%`, `15%` presets), `DD/MM/YYYY` date input, and client + server future-date validation.
- **Record List (`/ledger`):** Filterable by record type (`All`, `Income`, `Expense`, `Commission`), preset/custom date ranges, and property-grouped flats with `Prev / 1 / 2 / 3 / Next` pagination (`25` per page).
- **Properties, Flats & Tenants (`/properties`):** Inline setup, editing, notes, monthly rent, and tenant deposits.
- **Print & CSV Export (`/reports`, `/api/export/cashbook`):** Print-ready A4 statement layout with automatic `Page X of Y` numbering and CSV download.
- **Activity Audit Log (`/audit`):** `MY LOG` for `admin` users and `ALL LOGS` across users for `owner` accounts.
- **Settings (`/settings`):** Account username/password updates, company letterhead configuration, and `owner`-only user & session management.

## Environment Setup

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `DATABASE_URL` — PostgreSQL connection string
- `AUTH_SECRET` — HMAC-SHA256 signing secret (generate with `openssl rand -hex 32`)

## Scripts

### Development & Build

```bash
npm run dev         # Start Next.js development server
npm run format      # Format .ts/.tsx files with Prettier
npx next typegen    # Regenerate Next.js route types
npm run typecheck   # Run TypeScript type checker (tsc --noEmit)
npm run lint        # Run ESLint
npm run build       # Build for production
npm run start       # Start production server
```

### Database (Drizzle ORM)

```bash
npm run db:generate     # Generate SQL migrations from lib/db/schema.ts
npm run db:push         # Push schema changes directly to PostgreSQL
npm run db:migrate      # Apply generated migrations
npm run db:studio       # Open Drizzle Studio
npm run db:seed-demo    # Seed demo properties, flats, tenants, and ledger data
npm run db:clear-ledger # Clear seeded ledger entries
```

## Directory Layout

```text
app/            App Router routes ((auth), (console), api/health, api/export/cashbook)
components/ui/  Shared @base-ui/react & shadcn UI primitives
constants/      Centralized app and auth configuration (APP_CONSTANTS, AUTH_CONSTANTS)
features/       Domain modules (arpms/, auth/, audit/) split into actions, components, repositories, schemas, services, types
lib/            Database client & schemas (lib/db/) and formatting helpers (lib/format/)
scripts/        Database seeding and maintenance scripts
proxy.ts        Next.js 16 proxy enforcing origin checks, session auth, and route gates
```
