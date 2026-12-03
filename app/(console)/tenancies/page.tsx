import Link from "next/link"
import { ShieldCheck, Users } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import {
  EditTenancyDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildPortfolioOverview } from "@/features/arpms/services/portfolio.service"
import { requireSession } from "@/features/auth/services/session.service"
import { canEditPortfolio } from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function TenanciesPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp),
  ])
  const canEdit = canEditPortfolio(session.user.role)

  const [dataset, overview] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
    }),
  ])

  const allTenancyRows = overview.unitSnapshots.flatMap((snap) =>
    snap.tenancySummaries.map((ts) => ({ snap, ts }))
  )

  const totalDepositsMinor = allTenancyRows
    .filter((r) => r.ts.tenancy.status !== "ended")
    .reduce((s, r) => s + r.ts.tenancy.depositMinorGbp, 0)

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Tenants, Leases &amp; Deposits / Bonds
          </h1>
          <p className="text-xs text-muted-foreground">
            Track co-tenants, move-in/move-out dates, opening balances, payment
            cadences, and protected deposits/bonds without resetting balances on edits.
          </p>
        </div>

        {canEdit ? (
          <MoveInTenantDialog
            properties={dataset.properties}
            units={dataset.units}
          />
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active / Notice Tenancies
            </div>
            <div className="font-mono text-xl font-semibold">
              {
                allTenancyRows.filter((r) => r.ts.tenancy.status !== "ended")
                  .length
              }
            </div>
            <div className="text-[11px] text-muted-foreground">
              {
                allTenancyRows.filter((r) => r.ts.tenancy.status === "ended")
                  .length
              }{" "}
              historical ended tenancies preserved
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Deposits / Bonds Held
            </div>
            <div className="font-mono text-xl font-semibold text-sky-600 tabular-nums dark:text-sky-400">
              {formatMoneyFromGbp(totalDepositsMinor)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Protected across active &amp; notice tenancies
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Agency Held Funds / Claims
            </div>
            <div className="font-mono text-xl font-semibold tabular-nums">
              {formatMoneyFromGbp(overview.totals.heldClaimsMinorGbp)}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Total logged claims &amp; agency-held balances
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="size-4" />
            All Tenancies ({allTenancyRows.length}) — {ctx.taxYear.label}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Tenant(s)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead className="text-right">Monthly Rent (PCM)</TableHead>
                <TableHead className="text-right">Opening Balance</TableHead>
                <TableHead className="text-right">Closing Balance</TableHead>
                <TableHead className="text-right">Bond / Deposit</TableHead>
                <TableHead>Logged By</TableHead>
                {canEdit ? (
                  <TableHead className="text-right">Edit</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {allTenancyRows.map(({ snap, ts }) => (
                <TableRow
                  key={ts.tenancy.id}
                  className={
                    ts.tenancy.status === "ended" ? "opacity-75" : undefined
                  }
                >
                  <TableCell>
                    <Link
                      href={buildConsoleHref(
                        `/units/${snap.unit.id}`,
                        currentQuery
                      )}
                      className="font-medium hover:underline"
                    >
                      {snap.unit.displayName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{ts.tenancy.displayName}</div>
                    <div className="max-w-xs truncate text-[11px] text-muted-foreground">
                      {ts.tenancy.notes ||
                        ts.tenancy.paymentSource.replace("_", " ")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        ts.tenancy.status === "ended"
                          ? "secondary"
                          : ts.tenancy.status === "notice_given"
                            ? "destructive"
                            : "outline"
                      }
                      className="text-[10px]"
                    >
                      {ts.tenancy.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    <div>{formatDisplayDate(ts.tenancy.startDate)}</div>
                    {ts.tenancy.endDate ? (
                      <div>→ {formatDisplayDate(ts.tenancy.endDate)}</div>
                    ) : ts.tenancy.noticeLeaveDate ? (
                      <div className="text-sky-600 dark:text-sky-400">
                        Notice {formatDisplayDate(ts.tenancy.noticeLeaveDate)}
                      </div>
                    ) : (
                      <div>→ Active</div>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    <div>
                      {formatMoneyFromGbp(
                        ts.tenancy.agreedPcmMinorGbp ??
                          Math.round((ts.tenancy.weeklyRentMinorGbp * 52) / 12)
                      )}
                      /mo
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {ts.tenancy.billingCadence === "pcm"
                        ? "Calendar Monthly (PCM)"
                        : ts.tenancy.billingCadence === "four_weekly"
                          ? "4-Weekly"
                          : "Weekly"}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatMoneyFromGbp(ts.openingBalanceMinorGbp, {
                      signed: true,
                    })}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-semibold tabular-nums ${
                      ts.closingBalanceMinorGbp < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-sky-600 dark:text-sky-400"
                    }`}
                  >
                    {formatMoneyFromGbp(ts.closingBalanceMinorGbp, {
                      signed: true,
                    })}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {ts.tenancy.depositMinorGbp > 0 ? (
                      <div className="inline-flex items-center gap-1">
                        <ShieldCheck className="size-3 text-emerald-600" />
                        <span>
                          {formatMoneyFromGbp(ts.tenancy.depositMinorGbp)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {ts.tenancy.updatedBy || ts.tenancy.createdBy || "system"}
                  </TableCell>
                  {canEdit ? (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <EditTenancyDialog tenancy={ts.tenancy} />
                        <ConfirmDeleteDialog
                          entityType="tenancy"
                          entityId={ts.tenancy.id}
                          title={`Remove ${ts.tenancy.displayName}?`}
                          description={`Removes the tenancy record for "${ts.tenancy.displayName}" (${snap.unit.displayName}) and reverts linked weekly charges to vacant.`}
                          confirmLabel="Remove Tenancy"
                        />
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
