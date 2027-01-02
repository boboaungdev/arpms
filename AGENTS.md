<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ARPMS — Project Guide for Coding Agents

**ARPMS** (**Automated Rental Property Management Systems**) is an internal property income, expense, commission, and reporting application built for single-operator and owner-supervised use in an old-school PMS style.

Note: [CLAUDE.md](CLAUDE.md) imports this file (`@AGENTS.md`). Keep all project rules here.

## Stack & Key Files

- **Framework:** Next.js `16.4.6` (App Router + Turbopack) + React `19.3.1` + TypeScript (`strict: true`, `@/*` path alias in `tsconfig.json`)
- **Styling:** Tailwind CSS v4 (`app/globals.css`) + `lucide-react` icons + `@base-ui/react` / shadcn primitives in `components/ui/`
- **Database:** PostgreSQL + Drizzle ORM (`lib/db/client.ts`, schemas in `lib/db/schemas/*.ts`, aggregated in `lib/db/schema.ts`, configured by `drizzle.config.ts`)
- **Request Proxy:** `proxy.ts` (Next.js 16 proxy — enforces cross-origin checks on mutating requests, session cookie verification, `/audit` & `/api/export/*` role gates; `/api/health` and `/robots.txt` are public)
- **Constants:** `constants/app.ts` (`APP_CONSTANTS`) and `constants/auth.ts` (`AUTH_CONSTANTS`)

## Directory Layout & Imports

```text
app/
  not-found.tsx, error.tsx  # Root PMS 404 & error recovery pages
  (auth)/login/          # Login page & LoginSkeleton loading state
  (console)/             # Authenticated PMS UI:
    page.tsx             # Home dashboard (current calendar month 4 totals + action tiles)
    not-found.tsx, error.tsx  # Console-scoped PMS 404 & error recovery pages
    ledger/              # Record List + /add-income + /add-expense
    properties/          # Property, Flat & Tenant setup
    reports/             # Printable A4 statement toolbar & paper layout
    audit/               # MY LOG (admin) / ALL LOGS (owner)
    settings/            # Account, default commission %, & owner user management
    compliance/, tenancies/, units/[id]/  # Secondary legacy detail routes
  api/
    health/route.ts      # Public DB healthcheck
    export/cashbook/     # Authenticated CSV export
constants/               # App & auth configuration constants
features/
  arpms/                 # actions/, components/, repositories/, schemas/, services/, types/
  auth/                  # actions/, components/, repositories/, schemas/, services/, types/
  audit/                 # components/, repositories/, services/, types/
lib/
  db/                    # client.ts, schema.ts, schemas/*.ts
  format/                # date.ts, money.ts, url.ts
components/ui/           # Shared UI primitives
```

- **No barrel files:** Do NOT create `index.ts` or `index.tsx` inside `app/`, `components/`, `constants/`, `features/`, or `lib/`. Import directly from concrete files using `@/...`.

## UI, UX & Domain Rules

1. **Old-School PMS UI (50+ User Friendly):**
   - White light theme only (`no-print` / print CSS in `app/globals.css`).
   - Large, high-contrast colorful action tiles and buttons, icon + text labels (`PmsFieldLabel`), and clear uppercase headings.
   - Avoid modal dialogs for primary Add/Edit flows; use dedicated routes or inline forms.
   - Keep `Properties`, `Record List`, and `Print` responsive across mobile/tablet/desktop (`sm` / `md` / `lg`) without horizontal scrollbars on data tables.
   - Keep headers separated by concern: Record List (`/ledger`) header omits Add Income/Expense/Print/CSV buttons; Print (`/reports`) header uses `PRINT` label without extra navigation/PDF clutter and supports automatic print page numbering in `@media print`.
2. **Dates & 24-Hour Time:**
   - All dates and 24-hour timestamps use the `Asia/Bangkok` (`UTC+7`) timezone (`APP_CONSTANTS.TIME_ZONE` in `constants/app.ts` and `Intl.DateTimeFormat` helpers in `lib/format/date.ts`).
   - Display dates as `DD/MM/YYYY` (`formatDisplayDate` in `lib/format/date.ts`) and timestamps in 24-hour format (`formatDisplayDateTime`, `formatDisplayDateTimeSeconds`, `PmsLiveClock`).
   - Store dates internally as ISO `YYYY-MM-DD`.
   - **Never allow future dates** when adding income or expense entries: enforce both client-side (`PmsDateInput` max today + validation) and server-side (`isNotFutureIsoDate`).
3. **Strict Form Defaults & Validation:**
   - Add Income / Add Expense forms must NOT pre-select a default flat, date, or non-zero amount (`""` initial state).
   - Validate all inputs on both client and server (Zod schemas in `features/*/schemas/`), and disable inputs/buttons while server actions are pending.
   - Use `AppSelect` with `buildGroupedUnitSelectGroups` (custom scrollable dropdowns via `ScrollArea` / `ScrollBar`, no native `<select>`) for property-grouped flat (`Flat (Property)` selected label) and all other select dropdowns, and `PmsPagination` (`Prev / 1 / 2 / 3 / Next`, `APP_CONSTANTS.DEFAULT_PAGE_SIZE = 25`) on long lists.
   - Show custom date range inputs in `PmsFilterBar` only when `custom` period mode is selected; include `APP_CONSTANTS.NON_PROPERTY_SCOPE_ID` (`Business / Non-Property`) in the flat filter alongside property-grouped flats.
4. **Money & Commission:**
   - Store currency as integer minor GBP units (pence, `amountMinorGbp`) and format via `formatMoneyFromGbp` (`lib/format/money.ts`).
   - Add Income accepts only the `Amount (£)` input and shows read-only calculated Commission & Nett displays; default commission is `10%` (`company_profiles.default_commission_bps = 1000`, `APP_CONSTANTS.DEFAULT_COMMISSION_PCT`, presets `[0, 10, 12, 15]`) and is configurable by the `owner` role in `/settings`.
   - Non-property / business income (`Director's Loan`, `Utility In`, `Misc`, stored in `operational_entries` with `kind = "income"` and `property_id = null`) always has `0%` commission (`£0.00`).
   - `operational_entries.property_id` is nullable to support business-wide/shared expenses (`Tax (Business)`, `Bank Expenses`, `Misc Expenses`, `Director's Loan Repaid`) and non-property income; `compliance_records.property_id` remains required.
5. **Auth & Single-Device Enforcement:**
   - Roles are `owner` and `admin` only (`userRoleEnum` in `lib/db/schemas/enums.ts`).
   - Every authenticated request checks `auth_users.activeSessionId` against the signed `arpms_session` cookie (`features/auth/services/session.service.ts`); signing in on another device invalidates the previous device session (`/login?reason=session_replaced`).
   - Do not log into live browser sessions with production/test accounts during automated QA if it would evict the user's active session.
6. **0ms Navigation & Caching:**
   - `next.config.ts` sets `experimental.staleTimes` (`dynamic: 60`, `static: 300`).
   - Portfolio/audit reads use `unstable_cache` with tags invalidated on mutations via `invalidateArpmsCaches` (`features/arpms/services/cache.service.ts`).
   - Use `<Link prefetch>` on primary navigation links and avoid adding `loading.tsx` skeletons under `app/(console)/`.

## Verification Commands

Run after code changes before finishing:

```bash
npm run format        # Prettier (no semis, double quotes, 2-space indent, tailwindcss plugin)
npx next typegen      # Regenerate .next/types
npm run typecheck     # tsc --noEmit
npm run lint          # eslint (Next core-web-vitals + typescript)
npm run build         # Production Next.js build
```

Verify zero barrel files exist:

```bash
test -z "$(find app components features lib constants -name 'index.ts' -o -name 'index.tsx')"
```

Database tasks (when schema changes):

```bash
npm run db:generate
npm run db:push
npm run db:migrate
```
