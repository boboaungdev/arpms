import Link from "next/link"
import { redirect } from "next/navigation"
import {
  ArrowLeft,
  Download,
  Edit3,
  MinusCircle,
  PlusCircle,
  Printer,
} from "lucide-react"

import { PmsDeleteButton } from "@/features/arpms/components/pms-delete-button"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import { requireSession } from "@/features/auth/services/session.service"
import {
  formatDisplayDate,
  getCurrentYearMonth,
  getReferenceTodayIso,
} from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

type RecordTypeFilter = "all" | "income" | "expense"

interface LedgerListRow {
  id: string
  kind: "income" | "expense"
  entityType: "rent_payment" | "operational_entry"
  entryDate: string
  createdAt: string
  title: string
  subtitle: string
  notes: string
  amountMinorGbp: number
  commissionMinorGbp: number
  netMinorGbp: number
  editHref: string
}

export default async function RecordsListPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams & { type?: string | string[] }>
}) {
  const sp = await searchParams

  if (pickParam(sp.new) === "1") {
    redirect("/ledger/add-income")
  }
  const editParam = pickParam(sp.edit)
  if (editParam) {
    redirect(`/ledger/add-income?edit=${encodeURIComponent(editParam)}`)
  }

  const [, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext({
      ...sp,
      mode: pickParam(sp.mode) ?? "all",
    }),
  ])

  const dataset = await getPortfolioDataset(ctx.taxYear.id)
  const selectedUnitId = pickParam(sp.unit) || ""
  const rawType = pickParam(sp.type)
  const recordType: RecordTypeFilter =
    rawType === "income" || rawType === "expense" ? rawType : "all"

  const todayIso = getReferenceTodayIso()
  const thisMonthYm = getCurrentYearMonth()

  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const inPeriod = (isoDate: string) =>
    ctx.period.mode === "all" ||
    (isoDate >= ctx.period.startDate && isoDate <= ctx.period.endDate)

  const incomeRows: LedgerListRow[] = dataset.allRentPayments
    .filter((p) => !selectedUnitId || p.unitId === selectedUnitId)
    .filter((p) => inPeriod(p.paymentDate))
    .map((p) => {
      const unit = unitMap.get(p.unitId)
      const prop = unit ? propMap.get(unit.propertyId) : undefined
      const tenant = p.tenancyId ? tenancyMap.get(p.tenancyId) : undefined
      const comm = p.commissionMinorGbp ?? 0
      const nett = p.netMinorGbp ?? Math.max(0, p.amountMinorGbp - comm)
      return {
        id: p.id,
        kind: "income",
        entityType: "rent_payment",
        entryDate: p.paymentDate,
        createdAt: p.createdAt,
        title: tenant?.displayName ?? "Tenant",
        subtitle: `${unit?.unitLabel ?? "—"} · ${prop?.name ?? ""}`,
        notes: p.notes,
        amountMinorGbp: p.amountMinorGbp,
        commissionMinorGbp: comm,
        netMinorGbp: nett,
        editHref: `/ledger/add-income?edit=${p.id}`,
      }
    })

  const expenseRows: LedgerListRow[] = dataset.operationalEntries
    .filter((e) => e.kind === "expense")
    .filter((e) => !selectedUnitId || e.unitId === selectedUnitId)
    .filter((e) => inPeriod(e.entryDate))
    .map((e) => {
      const prop = propMap.get(e.propertyId)
      const unit = e.unitId ? unitMap.get(e.unitId) : undefined
      const catLabel = CATEGORY_LABELS[e.category] ?? "Expense"
      const locLabel = unit
        ? `${unit.unitLabel} · ${prop?.name ?? ""}`
        : (prop?.name ?? "Property")
      return {
        id: e.id,
        kind: "expense",
        entityType: "operational_entry",
        entryDate: e.entryDate,
        createdAt: e.createdAt,
        title: e.title,
        subtitle: `${catLabel} · ${locLabel}${
          e.holderOrVendor ? ` · ${e.holderOrVendor}` : ""
        }`,
        notes: e.notes,
        amountMinorGbp: e.amountMinorGbp,
        commissionMinorGbp: 0,
        netMinorGbp: -e.amountMinorGbp,
        editHref: `/ledger/add-expense?edit=${e.id}`,
      }
    })

  const visibleRows = (
    recordType === "income"
      ? incomeRows
      : recordType === "expense"
        ? expenseRows
        : [...incomeRows, ...expenseRows]
  ).sort((a, b) => {
    const byDate = b.entryDate.localeCompare(a.entryDate)
    if (byDate !== 0) return byDate
    return b.createdAt.localeCompare(a.createdAt)
  })

  const totalIncomeMinor = incomeRows.reduce((s, r) => s + r.amountMinorGbp, 0)
  const totalCommissionMinor = incomeRows.reduce(
    (s, r) => s + r.commissionMinorGbp,
    0
  )
  const totalExpenseMinor = expenseRows.reduce(
    (s, r) => s + r.amountMinorGbp,
    0
  )
  const totalNettMinor =
    totalIncomeMinor - totalCommissionMinor - totalExpenseMinor

  const filterFrom =
    ctx.period.mode === "all" ? `${thisMonthYm}-01` : ctx.period.startDate
  const filterTo = ctx.period.mode === "all" ? todayIso : ctx.period.endDate

  const printInc = recordType === "expense" ? "0" : "1"
  const printExp = recordType === "income" ? "0" : "1"

  const printHref = buildConsoleHref("/reports", {
    template: recordType === "income" ? "income_ledger" : "pnl_statement",
    mode: ctx.period.mode,
    month: ctx.period.yearMonth,
    from: ctx.period.startDate,
    to: ctx.period.endDate,
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
    inc: printInc,
    exp: printExp,
    tax: "0",
  })

  const exportHref = buildConsoleHref("/api/export/cashbook", {
    mode: ctx.period.mode,
    month: ctx.period.yearMonth,
    from: ctx.period.startDate,
    to: ctx.period.endDate,
    scope: selectedUnitId ? `unit:${selectedUnitId}` : "all",
    inc: printInc,
    exp: printExp,
    tax: "0",
  })

  function typeTabHref(nextType: RecordTypeFilter) {
    return buildConsoleHref("/ledger", {
      type: nextType,
      mode: ctx.period.mode,
      month: ctx.period.mode === "monthly" ? ctx.period.yearMonth : undefined,
      from: ctx.period.mode === "custom" ? ctx.period.startDate : undefined,
      to: ctx.period.mode === "custom" ? ctx.period.endDate : undefined,
      unit: selectedUnitId || undefined,
    })
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-base font-bold text-slate-900 hover:bg-slate-100 sm:px-5"
          >
            <ArrowLeft className="size-5" />
            HOME
          </Link>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            RECORD LIST
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Link
            href="/ledger/add-income"
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 sm:px-5 sm:text-base"
          >
            <PlusCircle className="size-5" />+ ADD INCOME
          </Link>
          <Link
            href="/ledger/add-expense"
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 sm:px-5 sm:text-base"
          >
            <MinusCircle className="size-5" />+ ADD EXPENSE
          </Link>
          <Link
            href={printHref}
            className="inline-flex h-11 items-center justify-center gap-1.5 bg-slate-800 px-4 text-sm font-bold text-white hover:bg-slate-900 sm:px-5 sm:text-base"
          >
            <Printer className="size-5" />
            PRINT A4
          </Link>
          <a
            href={exportHref}
            download
            className="inline-flex h-11 items-center justify-center gap-1.5 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:text-base"
          >
            <Download className="size-5" />
            CSV
          </a>
        </div>
      </div>

      {/* Type & Any-Date Filter Bar */}
      <div className="space-y-3 border-2 border-slate-300 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Type Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={typeTabHref("all")}
              className={`inline-flex h-11 items-center px-5 text-base font-bold ${
                recordType === "all"
                  ? "bg-slate-900 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              ALL ({incomeRows.length + expenseRows.length})
            </Link>
            <Link
              href={typeTabHref("income")}
              className={`inline-flex h-11 items-center px-5 text-base font-bold ${
                recordType === "income"
                  ? "bg-emerald-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              INCOME ({incomeRows.length})
            </Link>
            <Link
              href={typeTabHref("expense")}
              className={`inline-flex h-11 items-center px-5 text-base font-bold ${
                recordType === "expense"
                  ? "bg-red-700 text-white"
                  : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
              }`}
            >
              EXPENSE ({expenseRows.length})
            </Link>
          </div>

          {/* Quick Date Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildConsoleHref("/ledger", {
                type: recordType,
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
                type: recordType,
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
                type: recordType,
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
        </div>

        <form
          action="/ledger"
          method="get"
          className="grid grid-cols-1 gap-3 border-t-2 border-slate-200 pt-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <input type="hidden" name="mode" value="custom" />
          <input type="hidden" name="type" value={recordType} />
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
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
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
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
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
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold"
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
            className="h-11 w-full bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800"
          >
            FILTER
          </button>
        </form>
      </div>

      {/* 4 Big Totals */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-2 border-emerald-700 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Income ({incomeRows.length})
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalIncomeMinor)}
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
        <div className="border-2 border-red-700 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Expense ({expenseRows.length})
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalExpenseMinor)}
          </div>
        </div>
        <div className="border-2 border-blue-700 bg-white p-4">
          <div className="text-xs font-bold uppercase text-slate-600">
            Nett
          </div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl ${
              totalNettMinor >= 0 ? "text-blue-700" : "text-red-700"
            }`}
          >
            {formatMoneyFromGbp(totalNettMinor, { signed: totalNettMinor < 0 })}
          </div>
        </div>
      </div>

      {/* Unified Record List */}
      <div className="border-2 border-slate-300 bg-white">
        {/* Mobile Cards */}
        <div className="divide-y-2 divide-slate-200 md:hidden">
          {visibleRows.length === 0 ? (
            <p className="py-10 text-center text-lg font-medium text-slate-500">
              No records found.
            </p>
          ) : (
            visibleRows.map((row) => (
              <div key={`${row.kind}-${row.id}`} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-xs font-bold uppercase text-white ${
                          row.kind === "income"
                            ? "bg-emerald-700"
                            : "bg-red-700"
                        }`}
                      >
                        {row.kind}
                      </span>
                      <span className="font-mono text-sm font-bold text-slate-600">
                        {formatDisplayDate(row.entryDate)}
                      </span>
                    </div>
                    <div className="mt-1 text-lg font-bold text-slate-900">
                      {row.title}
                    </div>
                    <div className="text-sm font-medium text-slate-600">
                      {row.subtitle}
                    </div>
                  </div>

                  <div className="text-right font-mono">
                    <div
                      className={`text-lg font-bold ${
                        row.kind === "income"
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {row.kind === "expense" ? "-" : ""}
                      {formatMoneyFromGbp(row.amountMinorGbp)}
                    </div>
                    {row.kind === "income" && row.commissionMinorGbp > 0 ? (
                      <div className="text-xs font-semibold text-slate-600">
                        Comm {formatMoneyFromGbp(row.commissionMinorGbp)} · Nett{" "}
                        {formatMoneyFromGbp(row.netMinorGbp)}
                      </div>
                    ) : null}
                  </div>
                </div>

                {row.notes ? (
                  <div className="text-sm text-slate-700">
                    Notes: {row.notes}
                  </div>
                ) : null}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <Link
                    href={row.editHref}
                    className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
                  >
                    <Edit3 className="size-4" />
                    EDIT
                  </Link>
                  <PmsDeleteButton
                    entityType={row.entityType}
                    entityId={row.id}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-100">
                <th className="p-2.5 text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  DATE
                </th>
                <th className="p-2.5 text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  TYPE
                </th>
                <th className="p-2.5 text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  DETAILS
                </th>
                <th className="p-2.5 text-right text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  AMOUNT
                </th>
                <th className="p-2.5 text-right text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  COMM
                </th>
                <th className="p-2.5 text-right text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  NETT
                </th>
                <th className="p-2.5 text-right text-xs font-bold uppercase text-slate-900 lg:p-3 lg:text-sm">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-lg font-medium text-slate-500"
                  >
                    No records found.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono text-sm font-bold whitespace-nowrap text-slate-900 lg:p-3 lg:text-base">
                      {formatDisplayDate(row.entryDate)}
                    </td>
                    <td className="p-2.5 lg:p-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-bold uppercase text-white ${
                          row.kind === "income"
                            ? "bg-emerald-700"
                            : "bg-red-700"
                        }`}
                      >
                        {row.kind}
                      </span>
                    </td>
                    <td className="min-w-0 p-2.5 lg:p-3">
                      <div className="text-sm font-bold text-slate-900 lg:text-base">
                        {row.title}
                      </div>
                      <div className="text-xs text-slate-700 lg:text-sm">
                        {row.subtitle}
                      </div>
                      {row.notes ? (
                        <div className="text-xs text-slate-600 lg:text-sm">
                          Notes: {row.notes}
                        </div>
                      ) : null}
                    </td>
                    <td
                      className={`p-2.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums lg:p-3 lg:text-base ${
                        row.kind === "income"
                          ? "text-slate-900"
                          : "text-red-700"
                      }`}
                    >
                      {row.kind === "expense" ? "-" : ""}
                      {formatMoneyFromGbp(row.amountMinorGbp)}
                    </td>
                    <td className="p-2.5 text-right font-mono text-sm font-bold whitespace-nowrap text-amber-700 tabular-nums lg:p-3 lg:text-base">
                      {row.commissionMinorGbp > 0
                        ? formatMoneyFromGbp(row.commissionMinorGbp)
                        : "—"}
                    </td>
                    <td
                      className={`p-2.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums lg:p-3 lg:text-base ${
                        row.netMinorGbp >= 0
                          ? "text-emerald-700"
                          : "text-red-700"
                      }`}
                    >
                      {formatMoneyFromGbp(row.netMinorGbp, {
                        signed: row.netMinorGbp < 0,
                      })}
                    </td>
                    <td className="p-2.5 text-right lg:p-3">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={row.editHref}
                          className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 lg:px-3.5 lg:text-sm"
                        >
                          <Edit3 className="size-4" />
                          EDIT
                        </Link>
                        <PmsDeleteButton
                          entityType={row.entityType}
                          entityId={row.id}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
