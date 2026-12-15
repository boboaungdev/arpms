import Link from "next/link"
import { ArrowLeft, Download, Edit3, Printer } from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PmsDeleteButton } from "@/features/arpms/components/pms-delete-button"
import { PmsIncomeForm } from "@/features/arpms/components/pms-income-form"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"
import {
  formatDisplayDate,
  getCurrentYearMonth,
  getReferenceTodayIso,
} from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function IncomeRecordsPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext({
      ...sp,
      mode: pickParam(sp.mode) ?? "all",
    }),
  ])

  const dataset = await getPortfolioDataset(ctx.taxYear.id)
  const selectedUnitId = pickParam(sp.unit) || ""
  const isAddingNew = pickParam(sp.new) === "1"
  const editPaymentId = pickParam(sp.edit) || ""
  const editingPayment = editPaymentId
    ? dataset.allRentPayments.find((p) => p.id === editPaymentId)
    : undefined

  const todayIso = getReferenceTodayIso()
  const thisMonthYm = getCurrentYearMonth()

  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const rentPayments = dataset.allRentPayments
    .filter((p) => !selectedUnitId || p.unitId === selectedUnitId)
    .filter(
      (p) =>
        ctx.period.mode === "all" ||
        (p.paymentDate >= ctx.period.startDate &&
          p.paymentDate <= ctx.period.endDate)
    )
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))

  const totalCollectedMinor = rentPayments.reduce(
    (s, p) => s + p.amountMinorGbp,
    0
  )
  const totalCommissionMinor = rentPayments.reduce(
    (s, p) => s + (p.commissionMinorGbp ?? 0),
    0
  )
  const totalNettMinor = Math.max(
    0,
    totalCollectedMinor - totalCommissionMinor
  )

  const filterFrom =
    ctx.period.mode === "all" ? `${thisMonthYm}-01` : ctx.period.startDate
  const filterTo = ctx.period.mode === "all" ? todayIso : ctx.period.endDate

  const printHref = buildConsoleHref("/reports", {
    template: "income_ledger",
    mode: ctx.period.mode,
    month: ctx.period.yearMonth,
    from: ctx.period.startDate,
    to: ctx.period.endDate,
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
  })

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    mode: ctx.period.mode,
    month: ctx.period.yearMonth,
    from: ctx.period.startDate,
    to: ctx.period.endDate,
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
    inc: "1",
    exp: "0",
    tax: "0",
  })

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-5 text-base font-bold text-slate-900 hover:bg-slate-100"
          >
            <ArrowLeft className="size-5" />
            HOME
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">INCOME LIST</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isAddingNew ? (
            <Link
              href="/ledger?new=1"
              className="inline-flex h-11 items-center gap-2 bg-emerald-700 px-5 text-base font-bold text-white hover:bg-emerald-800"
            >
              + ADD INCOME
            </Link>
          ) : null}
          <Link
            href={printHref}
            className="inline-flex h-11 items-center gap-2 bg-slate-800 px-5 text-base font-bold text-white hover:bg-slate-900"
          >
            <Printer className="size-5" />
            PRINT A4
          </Link>
          <a
            href={exportHref}
            download
            className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-base font-bold text-slate-900 hover:bg-slate-100"
          >
            <Download className="size-5" />
            CSV
          </a>
        </div>
      </div>

      {/* Inline Add / Edit Form (No Dialog!) */}
      {isAddingNew || editingPayment ? (
        <PmsIncomeForm
          mode={editingPayment ? "edit" : "create"}
          taxYearId={ctx.taxYear.id}
          existingPayment={editingPayment}
          properties={dataset.properties}
          units={dataset.units}
          tenancies={dataset.tenancies}
          existingPayments={dataset.allRentPayments}
          defaultUnitId={selectedUnitId || undefined}
          cancelHref="/ledger"
        />
      ) : null}

      {/* Any-Date & Flat Filter Bar */}
      <div className="border-2 border-slate-300 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={buildConsoleHref("/ledger", {
              mode: "all",
              unit: selectedUnitId || undefined,
            })}
            className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
              ctx.period.mode === "all"
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            ALL DATES
          </Link>
          <Link
            href={buildConsoleHref("/ledger", {
              mode: "monthly",
              month: thisMonthYm,
              unit: selectedUnitId || undefined,
            })}
            className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
              ctx.period.mode === "monthly" &&
              ctx.period.yearMonth === thisMonthYm
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            THIS MONTH
          </Link>
          <Link
            href={buildConsoleHref("/ledger", {
              mode: "custom",
              from: todayIso,
              to: todayIso,
              unit: selectedUnitId || undefined,
            })}
            className={`inline-flex h-10 items-center px-4 text-sm font-bold ${
              ctx.period.mode === "custom" &&
              ctx.period.startDate === todayIso &&
              ctx.period.endDate === todayIso
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            TODAY
          </Link>
        </div>

        <form
          action="/ledger"
          method="get"
          className="mt-3 flex flex-wrap items-end gap-3 border-t-2 border-slate-200 pt-3"
        >
          <input type="hidden" name="mode" value="custom" />
          <div>
            <label
              htmlFor="filter-from"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              From Date
            </label>
            <input
              id="filter-from"
              name="from"
              type="date"
              defaultValue={filterFrom}
              className="mt-1 h-11 border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
            />
          </div>
          <div>
            <label
              htmlFor="filter-to"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              To Date
            </label>
            <input
              id="filter-to"
              name="to"
              type="date"
              defaultValue={filterTo}
              className="mt-1 h-11 border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
            />
          </div>
          <div>
            <label
              htmlFor="filter-unit"
              className="block text-xs font-bold uppercase text-slate-700"
            >
              Flat
            </label>
            <select
              id="filter-unit"
              name="unit"
              defaultValue={selectedUnitId}
              className="mt-1 h-11 border-2 border-slate-400 bg-white px-3 text-base font-bold"
            >
              <option value="">All Flats</option>
              {dataset.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-11 bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800"
          >
            FILTER
          </button>
        </form>
      </div>

      {/* 3 Big Totals */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="border-2 border-emerald-700 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Collected ({rentPayments.length})
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalCollectedMinor)}
          </div>
        </div>
        <div className="border-2 border-amber-600 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Commission
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalCommissionMinor)}
          </div>
        </div>
        <div className="border-2 border-blue-700 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Nett
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalNettMinor)}
          </div>
        </div>
      </div>

      {/* Income List */}
      <div className="border-2 border-slate-300 bg-white">
        {/* Mobile Cards */}
        <div className="divide-y-2 divide-slate-200 md:hidden">
          {rentPayments.length === 0 ? (
            <p className="py-10 text-center text-lg font-medium text-slate-500">
              No income records.
            </p>
          ) : (
            rentPayments.map((p) => {
              const unit = unitMap.get(p.unitId)
              const prop = unit ? propMap.get(unit.propertyId) : undefined
              const tenant = p.tenancyId
                ? tenancyMap.get(p.tenancyId)
                : undefined
              const comm = p.commissionMinorGbp ?? 0
              const nett = p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
              return (
                <div key={p.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-lg font-bold text-slate-900">
                        {tenant?.displayName ?? "Tenant"}
                      </div>
                      <div className="text-sm font-medium text-slate-600">
                        {unit?.unitLabel ?? "—"} · {prop?.name ?? ""} ·{" "}
                        {formatDisplayDate(p.paymentDate)}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-bold text-emerald-700">
                        {formatMoneyFromGbp(nett)}
                      </div>
                      <div className="text-xs font-semibold text-slate-600">
                        Amt {formatMoneyFromGbp(p.amountMinorGbp)}
                        {comm > 0 ? ` · Comm ${formatMoneyFromGbp(comm)}` : ""}
                      </div>
                    </div>
                  </div>
                  {p.notes ? (
                    <div className="text-sm text-slate-700">
                      Notes: {p.notes}
                    </div>
                  ) : null}
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <Link
                      href={`/ledger?edit=${p.id}`}
                      className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
                    >
                      <Edit3 className="size-4" />
                      EDIT
                    </Link>
                    <PmsDeleteButton entityType="rent_payment" entityId={p.id} />
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-100">
                <TableHead className="text-sm font-bold text-slate-900">
                  DATE
                </TableHead>
                <TableHead className="text-sm font-bold text-slate-900">
                  TENANT &amp; FLAT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  AMOUNT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  COMMISSION
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  NETT
                </TableHead>
                <TableHead className="text-right text-sm font-bold text-slate-900">
                  ACTIONS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rentPayments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-lg font-medium text-slate-500"
                  >
                    No income records.
                  </TableCell>
                </TableRow>
              ) : (
                rentPayments.map((p) => {
                  const unit = unitMap.get(p.unitId)
                  const prop = unit ? propMap.get(unit.propertyId) : undefined
                  const tenant = p.tenancyId
                    ? tenancyMap.get(p.tenancyId)
                    : undefined
                  const comm = p.commissionMinorGbp ?? 0
                  const nett =
                    p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-base font-bold whitespace-nowrap">
                        {formatDisplayDate(p.paymentDate)}
                      </TableCell>
                      <TableCell>
                        <div className="text-base font-bold text-slate-900">
                          {tenant?.displayName ?? "—"}
                        </div>
                        <div className="text-sm text-slate-700">
                          {unit?.unitLabel ?? "—"} · {prop?.name ?? ""}
                        </div>
                        {p.notes ? (
                          <div className="text-sm text-slate-600">
                            Notes: {p.notes}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right font-mono text-base font-bold tabular-nums">
                        {formatMoneyFromGbp(p.amountMinorGbp)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-base font-bold text-amber-700 tabular-nums">
                        {comm > 0 ? formatMoneyFromGbp(comm) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-base font-bold text-emerald-700 tabular-nums">
                        {formatMoneyFromGbp(nett)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/ledger?edit=${p.id}`}
                            className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white hover:bg-blue-800"
                          >
                            <Edit3 className="size-4" />
                            EDIT
                          </Link>
                          <PmsDeleteButton
                            entityType="rent_payment"
                            entityId={p.id}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
