import Link from "next/link"
import { FileSpreadsheet, ShieldAlert, Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { listBusinesses } from "@/features/businesses/repository"
import {
  AddPolicyDialog,
  AddStaffDialog,
  PolicyRowActions,
  StaffRowActions,
} from "@/features/compliance/components/compliance-crud-panels"
import {
  listPolicyComplianceViews,
  listStaffMemberViews,
} from "@/features/compliance/service"
import {
  pickParam,
  resolveConsoleContext,
  type ConsolePageSearchParams,
} from "@/features/dashboard/query"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function CompliancePage({
  searchParams,
}: {
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveConsoleContext(sp)

  const [businesses, policies, staffList] = await Promise.all([
    listBusinesses(),
    listPolicyComplianceViews(ctx.scope.businessIds),
    listStaffMemberViews(ctx.scope.businessIds),
  ])

  const currentQuery: Record<string, string | undefined> = {
    scope: pickParam(sp.scope),
    preset: pickParam(sp.preset),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Fire Insurance, Permits &amp; Staff Roster
          </h1>
          <p className="text-xs text-muted-foreground">
            {ctx.scope.scopeLabel} · Track government fire insurance certificates,
            expiry dates, and payroll baseline in memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "compliance",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Print A4 Compliance
          </Button>
          <AddStaffDialog
            businesses={businesses}
            activeCurrency={ctx.currency}
            defaultBusinessId={ctx.scope.businessIds[0]}
          />
          <AddPolicyDialog
            businesses={businesses}
            activeCurrency={ctx.currency}
            defaultBusinessId={ctx.scope.businessIds[0]}
          />
        </div>
      </div>

      {/* Fire Insurance & Statutory Permits */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-primary" />
            Fire Insurance &amp; Statutory Permits ({policies.length})
          </CardTitle>
          <CardDescription>
            Policies expiring within 30 days are automatically highlighted across the
            console and compliance reports.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Policy / Permit</TableHead>
                <TableHead>Business &amp; Room</TableHead>
                <TableHead>Provider / Authority</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead className="text-right">Premium</TableHead>
                <TableHead className="text-right">Coverage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12 text-right">Remove</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map(
                ({
                  policy,
                  businessCode,
                  businessName,
                  locationLabel,
                  daysRemaining,
                  status,
                }) => (
                  <TableRow key={policy.id}>
                    <TableCell>
                      <div className="font-medium">{policy.title}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {policy.policyNumber} · {policy.policyType.replace("_", " ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {businessCode} · {businessName}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {locationLabel}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">{policy.providerName}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatDisplayDate(policy.expiryDate)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatMoneyFromGbp(
                        policy.premiumMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatMoneyFromGbp(
                        policy.coverageMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          status === "active"
                            ? "secondary"
                            : status === "expiring_soon"
                              ? "outline"
                              : "destructive"
                        }
                      >
                        {daysRemaining < 0
                          ? `Expired (${Math.abs(daysRemaining)}d)`
                          : status === "expiring_soon"
                            ? `Renew in ${daysRemaining}d`
                            : `Active (${daysRemaining}d)`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <PolicyRowActions id={policy.id} />
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Staff Roster */}
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4 text-primary" />
                Staff Roster &amp; Monthly Base Salary ({staffList.length})
              </CardTitle>
              <CardDescription>
                Baseline monthly salaries for quick entry and A4 Payroll Register
                comparison.
              </CardDescription>
            </div>
            <Button
              size="xs"
              variant="outline"
              render={
                <Link
                  href={buildConsoleHref("/reports", currentQuery, {
                    template: "payroll",
                  })}
                />
              }
            >
              A4 Payroll Sheet →
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff Name</TableHead>
                <TableHead>Business</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Monthly Base</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staffList.map(({ staff, businessCode, businessName }) => (
                <TableRow key={staff.id}>
                  <TableCell className="font-medium">{staff.fullName}</TableCell>
                  <TableCell>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {businessCode}
                    </span>{" "}
                    {businessName}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {staff.role}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {formatDisplayDate(staff.startDate)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatMoneyFromGbp(
                      staff.monthlyBaseMinorGbp,
                      ctx.currency,
                      ctx.fxRates
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={staff.active ? "secondary" : "outline"}>
                      {staff.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <StaffRowActions id={staff.id} active={staff.active} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
