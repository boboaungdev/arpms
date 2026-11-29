import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowLeft,
  Building2,
  Calendar,
  FileSpreadsheet,
  ShieldAlert,
  UserCheck,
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
  BusinessFormDialog,
  DeleteBusinessDialog,
} from "@/features/businesses/components/business-crud-dialog"
import { getBusinessesPerformance } from "@/features/businesses/service"
import { listCategories } from "@/features/categories/repository"
import {
  AddPolicyDialog,
  AddStaffDialog,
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
import { EntryDrawer } from "@/features/ledger/components/entry-drawer"
import { LedgerTable } from "@/features/ledger/components/ledger-table"
import { queryLedgerViews } from "@/features/ledger/service"
import { listRooms } from "@/features/locations/repository"
import { listRoomsWithHierarchy } from "@/features/locations/service"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function BusinessDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const { id } = await params
  const sp = await searchParams
  const ctx = await resolveConsoleContext(sp, { forcedScopeKey: `business:${id}` })

  const [
    perfList,
    ledgerItems,
    policies,
    staffList,
    roomsWithHierarchy,
    categories,
    rooms,
  ] = await Promise.all([
    getBusinessesPerformance({
      from: ctx.dateRange.from,
      to: ctx.dateRange.to,
      businessIds: [id],
    }),
    queryLedgerViews({
      businessIds: [id],
      from: ctx.dateRange.from,
      to: ctx.dateRange.to,
    }),
    listPolicyComplianceViews([id]),
    listStaffMemberViews([id]),
    listRoomsWithHierarchy(),
    listCategories(),
    listRooms(),
  ])

  const perf = perfList[0]
  if (!perf) {
    notFound()
  }

  const { business, location } = perf
  const currentQuery: Record<string, string | undefined> = {
    preset: pickParam(sp.preset),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={buildConsoleHref("/", currentQuery)}
            className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3" />
            Back to Portfolio Overview
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground">
              {business.code}
            </span>
            <h1 className="text-lg font-semibold tracking-tight">
              {business.name}
            </h1>
            <Badge variant="outline" className="uppercase">
              {business.status.replace("_", " ")}
            </Badge>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Building2 className="size-3.5" />
              {location.address.label} ({location.address.street}) ·{" "}
              {location.building.code} · {location.room.roomNumber}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Calendar className="size-3.5" />
              Opened {formatDisplayDate(business.openDate)} ({perf.totalDaysSinceOpen}d
              running)
            </span>
            <span className="inline-flex items-center gap-1">
              <UserCheck className="size-3.5" />
              Manager: {business.managerName}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EntryDrawer
            businesses={[business]}
            rooms={rooms}
            categories={categories}
            staffMembers={staffList.map((s) => s.staff)}
            activeCurrency={ctx.currency}
            fxRates={ctx.fxRates}
            defaultBusinessId={business.id}
          />
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  scope: `business:${business.id}`,
                  template: "pnl",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Print A4 P&amp;L
          </Button>
          <BusinessFormDialog
            roomsWithHierarchy={roomsWithHierarchy}
            existingBusiness={business}
          />
          <DeleteBusinessDialog
            business={business}
            entryCount={ledgerItems.length}
          />
        </div>
      </div>

      {perf.openedDuringOrAfterRange ? (
        <div className="border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Note: Selected report range starts on{" "}
          <strong className="text-foreground">
            {formatDisplayDate(ctx.dateRange.from)}
          </strong>
          , while this business opened on{" "}
          <strong className="text-foreground">
            {formatDisplayDate(business.openDate)}
          </strong>{" "}
          ({perf.daysInRange} active days inside this window).
        </div>
      ) : null}

      {/* KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              + Gross Income
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoneyFromGbp(perf.incomeMinorGbp, ctx.currency, ctx.fxRates)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              - Total Expenses
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoneyFromGbp(perf.expenseMinorGbp, ctx.currency, ctx.fxRates)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              Net Profit (After Tax)
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {formatMoneyFromGbp(
                perf.netProfitMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Margin {perf.netMarginPct}%
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              Room Rent Baseline
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {formatMoneyFromGbp(
                location.room.monthlyRentMinorGbp,
                ctx.currency,
                ctx.fxRates
              )}
              <span className="text-xs font-normal text-muted-foreground">
                /mo
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              {location.room.areaSqm} m² · {location.room.floor}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense Category Breakdown + Compliance/Staff */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="border-b">
            <CardTitle>Expense (-) Breakdown by Category</CardTitle>
            <CardDescription>
              {ctx.dateRange.label} ({formatDisplayDate(ctx.dateRange.from)} –{" "}
              {formatDisplayDate(ctx.dateRange.to)})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-3">
            {perf.expenseBreakdown.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No expenses recorded for this period.
              </p>
            ) : (
              perf.expenseBreakdown.map((item) => (
                <div key={item.categoryId} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{item.categoryName}</span>
                    <span className="font-mono tabular-nums">
                      {formatMoneyFromGbp(
                        item.totalMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}{" "}
                      <span className="text-muted-foreground">
                        ({item.shareOfExpensePct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-muted">
                    <div
                      className="h-full bg-foreground/80"
                      style={{ width: `${Math.max(2, item.shareOfExpensePct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Fire Insurance, Permits &amp; Staff</CardTitle>
                <CardDescription>
                  Active premises policies and assigned team members
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <AddStaffDialog
                  businesses={[business]}
                  activeCurrency={ctx.currency}
                  defaultBusinessId={business.id}
                />
                <AddPolicyDialog
                  businesses={[business]}
                  activeCurrency={ctx.currency}
                  defaultBusinessId={business.id}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-3 text-xs">
            {policies.map(({ policy, status, daysRemaining }) => (
              <div
                key={policy.id}
                className="flex flex-wrap items-center justify-between gap-2 border border-border p-2.5"
              >
                <div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <ShieldAlert className="size-3.5 text-primary" />
                    {policy.title}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {policy.policyNumber} · {policy.providerName} · Expires{" "}
                    {formatDisplayDate(policy.expiryDate)}
                  </div>
                </div>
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
                    ? `Expired ${Math.abs(daysRemaining)}d ago`
                    : `${daysRemaining}d left`}
                </Badge>
              </div>
            ))}

            <div className="border-t pt-2">
              <div className="mb-1.5 font-medium text-muted-foreground">
                Staff Roster ({staffList.length})
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {staffList.map(({ staff }) => (
                  <div
                    key={staff.id}
                    className="flex items-center justify-between border border-border px-2.5 py-1.5"
                  >
                    <div>
                      <div className="font-medium">{staff.fullName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {staff.role}
                      </div>
                    </div>
                    <div className="font-mono text-[11px]">
                      {formatMoneyFromGbp(
                        staff.monthlyBaseMinorGbp,
                        ctx.currency,
                        ctx.fxRates
                      )}
                      /mo
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dated Ledger & Notes for this Business */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle>
            Dated Ledger &amp; Operational Notes ({ledgerItems.length})
          </CardTitle>
          <CardDescription>
            Every dated + Income, - Expense, and Note recorded between{" "}
            {formatDisplayDate(ctx.dateRange.from)} and{" "}
            {formatDisplayDate(ctx.dateRange.to)}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pt-0">
          <LedgerTable
            items={ledgerItems}
            businesses={[business]}
            rooms={rooms}
            categories={categories}
            staffMembers={staffList.map((s) => s.staff)}
            currency={ctx.currency}
            fxRates={ctx.fxRates}
            compact
          />
        </CardContent>
      </Card>
    </div>
  )
}
