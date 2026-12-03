import { Database, Shield } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { AutomationPanel } from "@/features/arpms/components/automation-panel"
import { BusinessTaxSettingsCard } from "@/features/arpms/components/business-tax-settings-card"
import { CsvImporterPanel } from "@/features/arpms/components/csv-importer-panel"
import {
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildPortfolioOverview } from "@/features/arpms/services/portfolio.service"
import { ChangePasswordCard } from "@/features/auth/components/change-password-card"
import { TeamManagementCard } from "@/features/auth/components/team-management-card"
import { requireSession } from "@/features/auth/services/session.service"
import { listAuthUsersService } from "@/features/auth/services/user-management.service"
import { isAdminRole } from "@/features/auth/types/auth.types"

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
  const isAdmin = isAdminRole(session.user.role)

  const [overview, teamUsers] = await Promise.all([
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
    }),
    isAdmin ? listAuthUsersService() : Promise.resolve([]),
  ])

  const roleSummary = isAdmin
    ? "Full Access (View, Print, Create, Edit, Delete, Team & Audit)"
    : "Viewer (Strictly View Only — no printing or edits)"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">
          {isAdmin
            ? "Account, Team Access, Database, Automation & CSV Import"
            : "Account & Access Profile"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAdmin
            ? "Manage your username and password, team accounts, Supabase PostgreSQL connection, Business Tax settings, Monthly Billing & Financial Year (FY) rollover, and CSV property imports."
            : "Update your own username and password, and review your signed-in permissions and database status."}
        </p>
      </div>

      {!isAdmin ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Shield className="size-4" />
                Signed-In Account &amp; Role
              </CardTitle>
              <CardDescription className="text-xs">
                {roleSummary}
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-[11px] uppercase">
              {session.user.username} · {session.user.role}
            </Badge>
          </CardHeader>
          <CardContent className="pt-3 text-xs text-muted-foreground">
            Portfolio data edits and report printing are restricted to Admin
            accounts. You can update your own username and password below.
          </CardContent>
        </Card>
      ) : null}

      <ChangePasswordCard user={session.user} />

      {isAdmin ? (
        <TeamManagementCard
          users={teamUsers}
          currentUserId={session.user.id}
        />
      ) : null}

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

      {isAdmin ? (
        <>
          <BusinessTaxSettingsCard automationRule={overview.automationRule} />

          <AutomationPanel
            taxYear={overview.taxYear}
            taxYears={overview.taxYears}
            automationRule={overview.automationRule}
            maxWeeksGenerated={overview.totals.maxWeeksGenerated}
            unitsBehindWeek52={overview.totals.unitsBehindWeek52}
          />

          <CsvImporterPanel taxYearId={ctx.taxYear.id} />
        </>
      ) : null}
    </div>
  )
}
