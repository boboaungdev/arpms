# ARPMS — Automated Rental Property Management Systems

Internal property income, expense, commission, and reporting web application for **21 Century Property** (`info@21stcenturygroup.org`), designed in a high-contrast light-theme old-school PMS style for single-operator and owner-supervised property management across mobile, tablet, and desktop.

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router + Turbopack)
- **UI:** React `19.3.1`, TypeScript (`strict`), Tailwind CSS v4, `lucide-react`, `@base-ui/react` / shadcn primitives
- **Database:** PostgreSQL with Drizzle ORM (`postgres` driver)
- **Auth & Security:** Signed HMAC-SHA256 HTTP-only session cookie (`arpms_session`), single-active-device enforcement (`active_session_id`), DB-backed brute-force lockout (`login_attempts`), Next.js 16 request proxy (`proxy.ts`) with CSRF/origin & rate-limit guards, and PostgreSQL Row-Level Security (RLS) on all tables

## Key Features

- **Home Dashboard (`/`):** Current calendar month summary totals (`Asia/Bangkok`, resetting fresh each month) for **Income**, **Commission**, **Expense**, and **Nett**, plus large colorful action tiles and a single-row mobile navbar with dual UK & Thailand live clocks (flags and day/night icons).
- **Income & Expense Entry (`/ledger/add-income`, `/ledger/add-expense`):** Dedicated add/edit forms with explicit flat/date/amount selection, `DD/MM/YYYY` date input, same-date duplicate warnings, and client + server future-date validation (`Asia/Bangkok`). Add Income supports both flat rent (accepts **Amount (£)** with read-only calculated Commission & Nett using the owner-configured default commission, `10%` default) and **Non-Property / Business** income (**`Director's Loan`**, **`Utility In`**, **`Misc`** at **`0%` commission**). Add Expense supports **Business / Non-Property (Misc / Shared)** entries, `Misc` flat options, business categories (**`Tax (Business)`**, **`Bank Expenses`**, **`Misc Expenses`**, **`Director's Loan Repaid`**), and preset payees (including `HMRC / Tax`, `Bank`, and `Director`).
- **Record List (`/ledger`):** Icon-labeled dropdown filters (`All`, `Income`, `Expense`, `Commission`), preset & custom date ranges, property-grouped flat filter with **`Business / Non-Property`** (showing `Flat (Property)` when a flat is selected), and `Prev / 1 / 2 / 3 / Next` pagination (`25` per page).
- **Properties, Flats & Tenants (`/properties`):** Categorized, reorderable property list with collapsible flat lists (hidden by default), inline setup/editing, and delete protection when ledger or tenancy data exists.
- **Print & CSV Export (`/reports`, `/api/export/cashbook`):** Print-ready A4 statement layout with the `21 Century Property` letterhead, local print time, automatic `Page X of Y` numbering, and formula-safe CSV export.
- **Activity Audit Log (`/audit`):** `MY LOG` for `admin` users and `ALL LOGS` across users for `owner` accounts, displayed in 24-hour `Asia/Bangkok` time.
- **Settings (`/settings`):** Account username/password updates, owner-configurable default commission % (`0%`, `10%`, `12%`, `15%` presets or custom), and `owner`-only user & session management.
- **Security & Resilience:** Custom PMS `404` (`not-found.tsx`) and `error` (`error.tsx`) recovery pages, security headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`, `noindex`), `robots.txt` disallowing indexing, and RLS enabled on every database table.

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
app/            App Router routes ((auth), (console), api/health, api/export/cashbook, not-found.tsx, error.tsx)
components/ui/  Shared @base-ui/react & shadcn UI primitives
constants/      Centralized app and auth configuration (APP_CONSTANTS, AUTH_CONSTANTS)
features/       Domain modules (arpms/, auth/, audit/) split into actions, components, repositories, schemas, services, types
lib/            Database client & schemas (lib/db/) and formatting helpers (lib/format/)
scripts/        Database seeding and maintenance scripts
proxy.ts        Next.js 16 proxy enforcing origin checks, rate limits, session auth, and route gates
```
