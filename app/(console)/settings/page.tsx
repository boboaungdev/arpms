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
import { ChangePasswordCard } from "@/features/auth/components/change-password-card"
import { requireSession } from "@/features/auth/services"

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp),
  ])
  const overview = await buildPortfolioOverview({
    taxYear: ctx.taxYear,
    scope: ctx.scope,
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">
          Account, Database, Automation &amp; CSV Import
        </h1>
        <p className="text-xs text-muted-foreground">
          Manage your password, Supabase PostgreSQL connection, Thursday W.COMM
          schedule automation, and CSV property imports. Base accounting
          currency is locked to British Pound (GBP £).
        </p>
      </div>

      <ChangePasswordCard user={session.user} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Database className="size-4" />
            Database Layer Status (Supabase PostgreSQL + Drizzle ORM)
          </CardTitle>
          <Badge variant="outline" className="font-mono text-[11px]">
            Connected: Supabase PostgreSQL
          </Badge>
        </CardHeader>
        <CardContent className="pt-3 text-xs text-muted-foreground">
          <p className="text-emerald-600 dark:text-emerald-400">
            All repositories in <code>features/arpms/repositories/</code> and{" "}
            <code>features/auth/repositories/</code> read and write directly to
            your Supabase PostgreSQL database via Drizzle ORM.
          </p>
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
    </div>
  )
}
