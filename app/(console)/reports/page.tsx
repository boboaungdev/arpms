import { Suspense } from "react"
import Image from "next/image"

import {
  ArpmsReportToolbar,
  type PrintRecordType,
} from "@/features/arpms/components/a4-reports"
import { ReportsSkeleton } from "@/features/arpms/components/page-skeletons"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import { requireSession } from "@/features/auth/services/session.service"
import { canPrintReports } from "@/features/auth/types/auth.types"
import { formatDisplayDate, getReferenceTodayIso } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

interface PrintStatementRow {
  id: string
  kind: "income" | "expense"
  entryDate: string
  createdAt: string
  location: string
  title: string
  notes: string
  amountMinorGbp: number
  commissionMinorGbp: number
  netMinorGbp: number
}

function resolvePrintType(sp: {
  type?: string | string[]
  template?: string | string[]
  inc?: string | string[]
  exp?: string | string[]
  commOnly?: string | string[]
}): PrintRecordType {
  const rawType = pickParam(sp.type)
  if (
    rawType === "income" ||
    rawType === "expense" ||
    rawType === "commission" ||
    rawType === "all"
  ) {
    return rawType
  }
  if (pickParam(sp.commOnly) === "1") return "commission"
  const tpl = pickParam(sp.template)
  if (tpl === "income_ledger") return "income"
  const inc = pickParam(sp.inc)
  const exp = pickParam(sp.exp)
  if (inc === "1" && exp === "0") return "income"
  if (inc === "0" && exp === "1") return "expense"
  return "all"
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<
    ArpmsSearchParams & {
      type?: string | string[]
      inc?: string | string[]
      exp?: string | string[]
      commOnly?: string | string[]
    }
  >
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext({
      ...sp,
      mode: pickParam(sp.mode) ?? "all",
    }),
  ])

  const canPrint = canPrintReports(session.user.role)
  const dataset = await getPortfolioDataset(ctx.taxYear.id)

  const recordType = resolvePrintType(sp)
  const rawScope = pickParam(sp.scope) ?? ""
  const scopeUnitId = rawScope.startsWith("unit:") ? rawScope.slice(5) : ""
  const selectedUnitId = pickParam(sp.unit) || scopeUnitId || ""
  const selectedUnit = selectedUnitId
    ? dataset.units.find((u) => u.id === selectedUnitId)
    : undefined

  const propMap = new Map(dataset.properties.map((p) => [p.id, p]))
  const unitMap = new Map(dataset.units.map((u) => [u.id, u]))
  const tenancyMap = new Map(dataset.tenancies.map((t) => [t.id, t]))

  const inPeriod = (isoDate: string) =>
    ctx.period.mode === "all" ||
    (isoDate >= ctx.period.startDate && isoDate <= ctx.period.endDate)

  const incomeRows: PrintStatementRow[] = dataset.allRentPayments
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
        entryDate: p.paymentDate,
        createdAt: p.createdAt,
        location: `${unit?.unitLabel ?? "—"} · ${prop?.name ?? ""}`,
        title: tenant?.displayName ?? "Tenant",
        notes: p.notes,
        amountMinorGbp: p.amountMinorGbp,
        commissionMinorGbp: comm,
        netMinorGbp: nett,
      }
    })

  const expenseRows: PrintStatementRow[] = dataset.operationalEntries
    .filter((e) => e.kind === "expense")
    .filter((e) => !selectedUnitId || e.unitId === selectedUnitId)
    .filter((e) => inPeriod(e.entryDate))
    .map((e) => {
      const prop = propMap.get(e.propertyId)
      const unit = e.unitId ? unitMap.get(e.unitId) : undefined
      const catLabel = CATEGORY_LABELS[e.category] ?? "Expense"
      const location = unit
        ? `${unit.unitLabel} · ${prop?.name ?? ""}`
        : (prop?.name ?? "Property")
      return {
        id: e.id,
        kind: "expense",
        entryDate: e.entryDate,
        createdAt: e.createdAt,
        location,
        title: `${e.title} (${catLabel})`,
        notes: [e.holderOrVendor, e.notes].filter(Boolean).join(" — "),
        amountMinorGbp: e.amountMinorGbp,
        commissionMinorGbp: 0,
        netMinorGbp: -e.amountMinorGbp,
      }
    })

  const commissionRows = incomeRows.filter((r) => r.commissionMinorGbp > 0)

  const visibleRows = (
    recordType === "income"
      ? incomeRows
      : recordType === "expense"
        ? expenseRows
        : recordType === "commission"
          ? commissionRows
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
  const commissionRentMinor = commissionRows.reduce(
    (s, r) => s + r.amountMinorGbp,
    0
  )
  const commissionNettMinor = commissionRows.reduce(
    (s, r) => s + r.netMinorGbp,
    0
  )
  const totalNettIncomeMinor = Math.max(
    0,
    totalIncomeMinor - totalCommissionMinor
  )
  const totalExpenseMinor = expenseRows.reduce(
    (s, r) => s + r.amountMinorGbp,
    0
  )
  const overallNettMinor =
    totalIncomeMinor - totalCommissionMinor - totalExpenseMinor

  const companyProfile = dataset.companyProfile
  const companyContactLine = [
    companyProfile.addressLine,
    companyProfile.phone,
    companyProfile.email,
  ]
    .filter(Boolean)
    .join(" · ")

  const reportTitle =
    recordType === "income"
      ? "INCOME STATEMENT"
      : recordType === "expense"
        ? "EXPENSE STATEMENT"
        : recordType === "commission"
          ? "COMMISSION STATEMENT"
          : "INCOME & EXPENSE STATEMENT"

  const periodText =
    ctx.period.mode === "all"
      ? "All Dates"
      : `${formatDisplayDate(ctx.period.startDate)} to ${formatDisplayDate(ctx.period.endDate)}`

  const flatScopeText = selectedUnit ? selectedUnit.displayName : "All Flats"
  const printedDateText = formatDisplayDate(getReferenceTodayIso())

  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <ArpmsReportToolbar
        recordType={recordType}
        period={ctx.period}
        properties={dataset.properties}
        units={dataset.units}
        selectedUnitId={selectedUnitId}
        canPrint={canPrint}
      >
        <article className="a4-sheet flex flex-col justify-between bg-white text-xs leading-normal text-neutral-950">
          <div className="space-y-5">
            {/* Simple Classic Letterhead Header */}
            <header className="flex items-start justify-between gap-4 border-b-2 border-neutral-900 pb-4">
              <div className="flex items-start gap-3.5">
                <Image
                  src="/logo.png"
                  alt={companyProfile.companyName}
                  width={56}
                  height={56}
                  priority
                  unoptimized
                  className="size-14 shrink-0 border border-neutral-400 bg-white object-cover"
                />
                <div>
                  <div className="text-lg font-bold uppercase tracking-tight text-neutral-950">
                    {companyProfile.companyName}
                  </div>
                  {companyProfile.tagline ? (
                    <div className="text-[11px] font-semibold uppercase text-neutral-700">
                      {companyProfile.tagline}
                    </div>
                  ) : null}
                  {companyContactLine ? (
                    <div className="mt-0.5 text-[11px] text-neutral-700">
                      {companyContactLine}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="text-base font-bold uppercase text-neutral-950">
                  {reportTitle}
                </div>
                <div className="mt-1 text-[11px] text-neutral-800">
                  <strong>Period:</strong> {periodText}
                </div>
                <div className="text-[11px] text-neutral-800">
                  <strong>Flat:</strong> {flatScopeText}
                </div>
                <div className="text-[11px] text-neutral-700">
                  <strong>Printed:</strong> {printedDateText}
                </div>
              </div>
            </header>

            {/* Clean Classic Summary Boxes */}
            {recordType === "all" ? (
              <div className="a4-avoid-break grid grid-cols-4 gap-2.5">
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Income ({incomeRows.length})
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-800 tabular-nums">
                    {formatMoneyFromGbp(totalIncomeMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Commission
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-800 tabular-nums">
                    {formatMoneyFromGbp(totalCommissionMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Expense ({expenseRows.length})
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-red-800 tabular-nums">
                    {formatMoneyFromGbp(totalExpenseMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-950 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-900">
                    Nett Balance
                  </div>
                  <div
                    className={`mt-1 font-mono text-base font-bold tabular-nums ${
                      overallNettMinor >= 0
                        ? "text-blue-900"
                        : "text-red-800"
                    }`}
                  >
                    {formatMoneyFromGbp(overallNettMinor, {
                      signed: overallNettMinor < 0,
                    })}
                  </div>
                </div>
              </div>
            ) : recordType === "income" ? (
              <div className="a4-avoid-break grid grid-cols-3 gap-3">
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Collected ({incomeRows.length})
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                    {formatMoneyFromGbp(totalIncomeMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Commission
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                    {formatMoneyFromGbp(totalCommissionMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-950 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-900">
                    Nett Income
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-blue-900 tabular-nums">
                    {formatMoneyFromGbp(totalNettIncomeMinor)}
                  </div>
                </div>
              </div>
            ) : recordType === "commission" ? (
              <div className="a4-avoid-break grid grid-cols-3 gap-3">
                <div className="border-2 border-neutral-900 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Total Commission
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                    {formatMoneyFromGbp(totalCommissionMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Rent Collected
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                    {formatMoneyFromGbp(commissionRentMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Entries
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                    {commissionRows.length}
                  </div>
                </div>
              </div>
            ) : (
              <div className="a4-avoid-break grid grid-cols-2 gap-3">
                <div className="border-2 border-neutral-900 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Total Expense
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-red-800 tabular-nums">
                    {formatMoneyFromGbp(totalExpenseMinor)}
                  </div>
                </div>
                <div className="border-2 border-neutral-800 bg-white p-3">
                  <div className="text-[10px] font-bold uppercase text-neutral-700">
                    Expense Entries
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                    {expenseRows.length}
                  </div>
                </div>
              </div>
            )}

            {/* One Clean Statement Table */}
            <div>
              {recordType === "expense" ? (
                <table className="a4-table w-full border-collapse border-2 border-neutral-800 bg-white text-xs">
                  <thead>
                    <tr className="border-b-2 border-neutral-900 bg-neutral-100 text-neutral-950">
                      <th className="border-r border-neutral-300 px-3 py-2 text-left font-bold uppercase">
                        Date
                      </th>
                      <th className="border-r border-neutral-300 px-3 py-2 text-left font-bold uppercase">
                        Flat / Property
                      </th>
                      <th className="border-r border-neutral-300 px-3 py-2 text-left font-bold uppercase">
                        Description &amp; Notes
                      </th>
                      <th className="px-3 py-2 text-right font-bold uppercase">
                        Amount (£)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-8 text-center text-sm text-neutral-600"
                        >
                          No expense records found.
                        </td>
                      </tr>
                    ) : (
                      visibleRows.map((row) => (
                        <tr
                          key={row.id}
                          className="border-b border-neutral-300 bg-white"
                        >
                          <td className="border-r border-neutral-200 px-3 py-2 font-mono font-semibold whitespace-nowrap">
                            {formatDisplayDate(row.entryDate)}
                          </td>
                          <td className="border-r border-neutral-200 px-3 py-2 font-medium">
                            {row.location}
                          </td>
                          <td className="border-r border-neutral-200 px-3 py-2">
                            <div className="font-bold text-neutral-950">
                              {row.title}
                            </div>
                            {row.notes ? (
                              <div className="text-[11px] text-neutral-700">
                                {row.notes}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-red-800 tabular-nums">
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-neutral-900 bg-neutral-100 font-bold text-neutral-950">
                      <td colSpan={3} className="px-3 py-2.5 text-right uppercase">
                        Total Expense ({visibleRows.length})
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-sm text-red-800 tabular-nums">
                        {formatMoneyFromGbp(totalExpenseMinor)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              ) : (
                <table className="a4-table w-full border-collapse border-2 border-neutral-800 bg-white text-xs">
                  <thead>
                    <tr className="border-b-2 border-neutral-900 bg-neutral-100 text-neutral-950">
                      <th className="border-r border-neutral-300 px-2.5 py-2 text-left font-bold uppercase">
                        Date
                      </th>
                      {recordType === "all" ? (
                        <th className="border-r border-neutral-300 px-2.5 py-2 text-left font-bold uppercase">
                          Type
                        </th>
                      ) : null}
                      <th className="border-r border-neutral-300 px-2.5 py-2 text-left font-bold uppercase">
                        {recordType === "income"
                          ? "Tenant, Flat & Notes"
                          : "Details, Flat & Notes"}
                      </th>
                      <th className="border-r border-neutral-300 px-2.5 py-2 text-right font-bold uppercase">
                        Amount
                      </th>
                      <th className="border-r border-neutral-300 px-2.5 py-2 text-right font-bold uppercase">
                        Comm
                      </th>
                      <th className="px-2.5 py-2 text-right font-bold uppercase">
                        Nett
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={recordType === "all" ? 6 : 5}
                          className="px-3 py-8 text-center text-sm text-neutral-600"
                        >
                          No records found.
                        </td>
                      </tr>
                    ) : (
                      visibleRows.map((row) => (
                        <tr
                          key={`${row.kind}-${row.id}`}
                          className="border-b border-neutral-300 bg-white"
                        >
                          <td className="border-r border-neutral-200 px-2.5 py-2 font-mono font-semibold whitespace-nowrap">
                            {formatDisplayDate(row.entryDate)}
                          </td>
                          {recordType === "all" ? (
                            <td className="border-r border-neutral-200 px-2.5 py-2 font-mono text-[10px] font-bold uppercase">
                              <span
                                className={
                                  row.kind === "income"
                                    ? "text-emerald-800"
                                    : "text-red-800"
                                }
                              >
                                {row.kind}
                              </span>
                            </td>
                          ) : null}
                          <td className="border-r border-neutral-200 px-2.5 py-2">
                            <div className="font-bold text-neutral-950">
                              {row.title}
                            </div>
                            <div className="text-[11px] text-neutral-700">
                              {row.location}
                            </div>
                            {row.notes ? (
                              <div className="text-[11px] text-neutral-700">
                                Notes: {row.notes}
                              </div>
                            ) : null}
                          </td>
                          <td
                            className={`border-r border-neutral-200 px-2.5 py-2 text-right font-mono font-bold tabular-nums ${
                              row.kind === "expense"
                                ? "text-red-800"
                                : "text-neutral-950"
                            }`}
                          >
                            {row.kind === "expense" ? "-" : ""}
                            {formatMoneyFromGbp(row.amountMinorGbp)}
                          </td>
                          <td className="border-r border-neutral-200 px-2.5 py-2 text-right font-mono font-semibold text-amber-800 tabular-nums">
                            {row.commissionMinorGbp > 0
                              ? formatMoneyFromGbp(row.commissionMinorGbp)
                              : "—"}
                          </td>
                          <td
                            className={`px-2.5 py-2 text-right font-mono font-bold tabular-nums ${
                              row.netMinorGbp >= 0
                                ? "text-emerald-800"
                                : "text-red-800"
                            }`}
                          >
                            {formatMoneyFromGbp(row.netMinorGbp, {
                              signed: row.netMinorGbp < 0,
                            })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-neutral-900 bg-neutral-100 font-bold text-neutral-950">
                      <td
                        colSpan={recordType === "all" ? 3 : 2}
                        className="px-2.5 py-2.5 text-right uppercase"
                      >
                        Total ({visibleRows.length})
                      </td>
                      <td className="border-l border-neutral-300 px-2.5 py-2.5 text-right font-mono tabular-nums">
                        {recordType === "income"
                          ? formatMoneyFromGbp(totalIncomeMinor)
                          : recordType === "commission"
                            ? formatMoneyFromGbp(commissionRentMinor)
                            : `${formatMoneyFromGbp(totalIncomeMinor)} / -${formatMoneyFromGbp(totalExpenseMinor)}`}
                      </td>
                      <td className="border-l border-neutral-300 px-2.5 py-2.5 text-right font-mono text-amber-800 tabular-nums">
                        {formatMoneyFromGbp(totalCommissionMinor)}
                      </td>
                      <td
                        className={`border-l border-neutral-300 px-2.5 py-2.5 text-right font-mono text-sm tabular-nums ${
                          (recordType === "income"
                            ? totalNettIncomeMinor
                            : recordType === "commission"
                              ? commissionNettMinor
                              : overallNettMinor) >= 0
                            ? "text-blue-900"
                            : "text-red-800"
                        }`}
                      >
                        {recordType === "income"
                          ? formatMoneyFromGbp(totalNettIncomeMinor)
                          : recordType === "commission"
                            ? formatMoneyFromGbp(commissionNettMinor)
                            : formatMoneyFromGbp(overallNettMinor, {
                                signed: overallNettMinor < 0,
                              })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          </div>

          {/* Simple Classic Footer */}
          <footer className="a4-avoid-break mt-8 flex items-end justify-between border-t-2 border-neutral-800 pt-4 text-xs text-neutral-800">
            <div>
              <strong>Printed by:</strong>{" "}
              <span className="font-mono font-bold">
                {session.user.username}
              </span>
            </div>
            <div className="text-right">
              <div>
                <strong>Approved by ({companyProfile.defaultApprovedBy}):</strong>{" "}
                <span className="inline-block w-44 border-b border-neutral-700" />
              </div>
            </div>
          </footer>
        </article>
      </ArpmsReportToolbar>
    </Suspense>
  )
}
