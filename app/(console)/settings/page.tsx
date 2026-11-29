import { Database } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AutomationPanel } from "@/features/arpms/components/automation-panel"
import { CsvImporterPanel } from "@/features/arpms/components/csv-importer-panel"
import {
  buildPortfolioOverview,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services"
import { FxSettingsForm } from "@/features/currency/components/fx-settings-form"

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)
  const overview = await buildPortfolioOverview({
    taxYear: ctx.taxYear,
    scope: ctx.scope,
    currency: ctx.currency,
    fxRates: ctx.fxRates,
  })

  const isPgLive = overview.storageMode === "supabase_postgres"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">
          Database, Automation, CSV Import &amp; Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Supabase PostgreSQL + Drizzle ORM connection, Thursday W.COMM schedule
          automation, legacy CSV import, FX rates, and seed reset.
        </p>
      </div>

      {/* Supabase + Drizzle Connection Status */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Database className="size-4" />
            Database Layer Status (Supabase PostgreSQL + Drizzle ORM)
          </CardTitle>
          <Badge variant={isPgLive ? "outline" : "secondary"} className="font-mono text-[11px]">
            {isPgLive
              ? "Connected: Supabase PostgreSQL"
              : "Fallback: In-Memory Store"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2 pt-3 text-xs text-muted-foreground">
          {isPgLive ? (
            <p className="text-emerald-600 dark:text-emerald-400">
              All repositories in <code>features/arpms/repositories/</code> are reading
              and writing directly to your Supabase PostgreSQL pooler via Drizzle ORM.
            </p>
          ) : (
            <div className="space-y-1.5">
              <p>
                <code>.env.local</code> still contains the{" "}
                <code>[YOUR-PASSWORD]</code> placeholder, so repositories gracefully
                use the in-memory store until your database password is set.
              </p>
              <p className="font-mono text-[11px] text-foreground">
                1. Update DATABASE_URL in .env.local &nbsp;→&nbsp; 2. Run{" "}
                <code>npm run db:push</code> &nbsp;→&nbsp; 3. Run{" "}
                <code>npm run db:seed</code>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <AutomationPanel
        taxYear={overview.taxYear}
        taxYears={overview.taxYears}
        automationRule={overview.automationRule}
        maxWeeksGenerated={overview.totals.maxWeeksGenerated}
        unitsBehindWeek52={overview.totals.unitsBehindWeek52}
      />

      <CsvImporterPanel taxYearId={ctx.taxYear.id} />

      <FxSettingsForm fxRates={ctx.fxRates} />
    </div>
  )
}
