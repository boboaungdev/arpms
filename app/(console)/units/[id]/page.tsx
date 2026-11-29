import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeft,
  CalendarCheck,
  FileSpreadsheet,
  ShieldAlert,
} from "lucide-react"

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
import {
  EditTenancyDialog,
  MoveInTenantDialog,
} from "@/features/arpms/components/property-unit-dialogs"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { DeletePaymentButton } from "@/features/arpms/components/unit-statement-actions"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
  getUnitSnapshotById,
  listComplianceViews,
  listOperationalEntryViews,
} from "@/features/arpms/services"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function UnitDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ArpmsSearchParams>
}) {
  const { id } = await params
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)

  const [dataset, snap, compliance, notes] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    getUnitSnapshotById(id, ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, [id]),
    listOperationalEntryViews([id]),
  ])

  if (!snap) notFound()
  const unit = snap.unit

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1">
            <Link
              href={buildConsoleHref("/properties", currentQuery)}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3" />
              Back to Properties &amp; Units
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              {snap.unit.displayName}
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {snap.property.name} · {snap.unit.floor}
            </Badge>
            <Badge
              variant={
                snap.occupancyStatus === "vacant" ? "secondary" : "outline"
              }
              className="text-[11px]"
            >
              {snap.occupancyStatus === "occupied"
                ? `Occupied: ${snap.currentTenantDisplay}`
                : snap.occupancyStatus === "notice_given"
                  ? `Notice: ${snap.currentTenantDisplay}`
                  : "Empty (Vacant)"}
            </Badge>
          </div>
          {snap.unit.notes ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {snap.unit.notes}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RecordPaymentDialog
            taxYearId={ctx.taxYear.id}
            units={dataset.units}
            tenancies={dataset.tenancies}
            activeCurrency={ctx.currency}
            fxRates={ctx.fxRates}
            defaultUnitId={unit.id}
          />
          {snap.activeTenancy ? (
            <EditTenancyDialog
              tenancy={snap.activeTenancy}
              activeCurrency={ctx.currency}
              fxRates={ctx.fxRates}
            />
          ) : null}
          <MoveInTenantDialog
            units={dataset.units}
            defaultUnitId={unit.id}
            activeCurrency={ctx.currency}
            fxRates={ctx.fxRates}
            trigger={
              <Button size="sm" variant="outline">
                {snap.activeTenancy ? "New Turnover Move-In" : "Move In Tenant"}
              </Button>
            }
          />
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "unit_statement",
                  unit: unit.id,
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Print A4 Statement
          </Button>
        </div>
      </div>

      {/* Snapshot Summary Cards (mirrors the left snapshot box in old sheet) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Weekly Rent Rate
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums">
              {formatMoneyFromGbp(
                snap.unit.weeklyRentMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              PCM eq.{" "}
              {formatMoneyFromGbp(
                Math.round((snap.unit.weeklyRentMinorGbp * 52) / 12),
                ctx.currency,
                ctx.fxRates
              )}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total Collected ({ctx.taxYear.shortCode})
            </div>
            <div className="font-mono text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(
                snap.collectedMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Last paid:{" "}
              {snap.lastPaymentDate
                ? `${formatDisplayDate(snap.lastPaymentDate)} (${formatMoneyFromGbp(
                    snap.lastPaymentMinorGbp,
                    ctx.currency,
                    ctx.fxRates
                  )})`
                : "No payments"}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Scheduled Occupied Rent
            </div>
            <div className="font-mono text-lg font-semibold tabular-nums">
              {formatMoneyFromGbp(
                snap.occupiedExpectedMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {snap.occupiedWeeksCount} occupied wk(s) / {snap.weeksGenerated} total
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Tenancy Balance
            </div>
            <div
              className={`font-mono text-lg font-semibold tabular-nums ${
                snap.activeBalanceMinorGbp < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : snap.activeBalanceMinorGbp > 0
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-foreground"
              }`}
            >
              {snap.activeTenancy
                ? formatMoneyFromGbp(
                    snap.activeBalanceMinorGbp,
                    ctx.currency,
                    ctx.fxRates,
                    { signed: true }
                  )
                : "Vacant"}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {snap.activeArrearsMinorGbp > 0
                ? "Tenant arrears owed"
                : snap.activeCreditMinorGbp > 0
                  ? "Tenant in credit"
                  : "Settled / empty"}
            </div>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardContent className="space-y-1 py-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Void Loss ({snap.voidWeeksCount} wks)
            </div>
            <div className="font-mono text-lg font-semibold text-amber-600 tabular-nums dark:text-amber-400">
              {formatMoneyFromGbp(
                snap.voidLossMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Isolated from tenant balance
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tenancy History & Isolation Proof */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-sm">Tenancy Spells &amp; Deposits</CardTitle>
          <CardDescription className="text-xs">
            Each tenancy maintains its own Opening Balance, Charged, Paid, and Closing
            Balance so turnover &amp; co-tenant edits never corrupt history.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant(s)</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Opening Bal.</TableHead>
                <TableHead className="text-right">Charged</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Closing Bal.</TableHead>
                <TableHead className="text-right">Deposit / Bond</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snap.tenancySummaries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-5 text-center text-xs text-muted-foreground"
                  >
                    No tenancies recorded for this unit yet.
                  </TableCell>
                </TableRow>
              ) : (
                snap.tenancySummaries.map((ts) => (
                  <TableRow key={ts.tenancy.id}>
                    <TableCell className="font-medium">
                      <div>{ts.tenancy.displayName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {ts.tenancy.billingCadence.replace("_", " ")} ·{" "}
                        {ts.tenancy.paymentSource.replace("_", " ")}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatDisplayDate(ts.tenancy.startDate)} →{" "}
                      {ts.tenancy.endDate
                        ? formatDisplayDate(ts.tenancy.endDate)
                        : "Present"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ts.tenancy.status === "ended" ? "secondary" : "outline"
                        }
                        className="text-[10px]"
                      >
                        {ts.tenancy.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatMoneyFromGbp(
                        ts.openingBalanceMinorGbp,
                        ctx.currency,
                        ctx.fxRates,
                        { signed: true }
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatMoneyFromGbp(
                        ts.chargedMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-medium text-emerald-600 tabular-nums dark:text-emerald-400">
                      {formatMoneyFromGbp(
                        ts.paidMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        ts.closingBalanceMinorGbp < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-sky-600 dark:text-sky-400"
                      }`}
                    >
                      {formatMoneyFromGbp(
                        ts.closingBalanceMinorGbp,
                        ctx.currency,
                        ctx.fxRates,
                        { signed: true }
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {ts.tenancy.depositMinorGbp > 0 ? (
                        <div>
                          <div>
                            {formatMoneyFromGbp(
                              ts.tenancy.depositMinorGbp,
                              ctx.currency,
                              ctx.fxRates
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {ts.tenancy.depositHolder}
                          </div>
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Compliance & Operational Notes if any */}
      {compliance.length > 0 || notes.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldAlert className="size-4 text-amber-600" />
                Unit &amp; Building Compliance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3 text-xs">
              {compliance.map((c) => (
                <div
                  key={c.record.id}
                  className="flex items-center justify-between border border-border px-3 py-2"
                >
                  <div>
                    <div className="font-medium">{c.record.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {c.record.notes || c.record.providerName}
                    </div>
                  </div>
                  <Badge
                    variant={
                      c.status === "valid" ? "outline" : "destructive"
                    }
                    className="font-mono text-[10px]"
                  >
                    {c.status.replace("_", " ")}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-sm">
                Unit Notes, Repairs &amp; Held Funds
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-3 text-xs">
              {notes.length === 0 ? (
                <p className="text-muted-foreground">No operational notes.</p>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.entry.id}
                    className="border border-border px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{n.entry.title}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {formatDisplayDate(n.entry.entryDate)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {n.entry.notes}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Full 52-Week W.COMM Ledger Table */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <CalendarCheck className="size-4" />
            Weekly W.COMM Payment History ({snap.weeklyRows.length} weeks)
          </CardTitle>
          <CardDescription className="text-xs">
            Direct upgrade of the unit 52-week spreadsheet block: W.COMM, Rent Paid,
            Rent/Week, Weekly Diff, and separated Tenancy Cumm Diff vs Void Loss.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14">Wk #</TableHead>
                <TableHead>W.COMM</TableHead>
                <TableHead>Occupancy / Tenant</TableHead>
                <TableHead className="text-right">Rent Paid</TableHead>
                <TableHead className="text-right">Rent / Week</TableHead>
                <TableHead className="text-right">Weekly Diff</TableHead>
                <TableHead className="text-right">Cumm Diff (Tenancy)</TableHead>
                <TableHead className="text-right">Void Loss</TableHead>
                <TableHead className="text-right">Receipts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {snap.weeklyRows.map((row) => (
                <TableRow
                  key={row.chargeId}
                  className={row.isVoid ? "bg-amber-500/[0.04]" : undefined}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {row.weekNumber}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {row.weekCommencing}
                  </TableCell>
                  <TableCell className="text-xs">
                    {row.isVoid ? (
                      <Badge
                        variant="secondary"
                        className="text-[10px] text-amber-700 dark:text-amber-300"
                      >
                        Empty (Void)
                      </Badge>
                    ) : (
                      <span className="font-medium">{row.tenantDisplay}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium tabular-nums">
                    {row.rentPaidMinorGbp > 0 ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {formatMoneyFromGbp(
                          row.rentPaidMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">£0.00</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {formatMoneyFromGbp(
                      row.expectedRentMinorGbp,
                      ctx.currency,
                      ctx.fxRates
                    )}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs tabular-nums ${
                      row.weeklyDiffMinorGbp > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : row.weeklyDiffMinorGbp < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground"
                    }`}
                  >
                    {formatMoneyFromGbp(
                      row.weeklyDiffMinorGbp,
                      ctx.currency,
                      ctx.fxRates,
                      { signed: true }
                    )}
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono text-xs font-semibold tabular-nums ${
                      row.tenancyBalanceMinorGbp === null
                        ? "text-muted-foreground"
                        : row.tenancyBalanceMinorGbp < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-sky-600 dark:text-sky-400"
                    }`}
                  >
                    {row.tenancyBalanceMinorGbp !== null
                      ? formatMoneyFromGbp(
                          row.tenancyBalanceMinorGbp,
                          ctx.currency,
                          ctx.fxRates,
                          { signed: true }
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                    {row.voidRunningMinorGbp !== null
                      ? formatMoneyFromGbp(
                          row.voidRunningMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {row.payments.map((p) => (
                        <DeletePaymentButton
                          key={p.id}
                          paymentId={p.id}
                          label={formatMoneyFromGbp(
                            p.amountMinorGbp,
                            ctx.currency,
                            ctx.fxRates
                          )}
                        />
                      ))}
                      <RecordPaymentDialog
                        taxYearId={ctx.taxYear.id}
                        units={dataset.units}
                        tenancies={dataset.tenancies}
                        activeCurrency={ctx.currency}
                        fxRates={ctx.fxRates}
                        defaultUnitId={unit.id}
                        defaultWeekCommencing={row.weekCommencing}
                        trigger={
                          <Button size="xs" variant="ghost">
                            +Pay
                          </Button>
                        }
                      />
                    </div>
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
