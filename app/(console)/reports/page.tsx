import Image from "next/image"

import { APP_CONSTANTS } from "@/constants/app"
import {
  ArpmsReportToolbar,
  PrintedLocalTimestamp,
  type PrintRecordType,
} from "@/features/arpms/components/a4-reports"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import { requireSession } from "@/features/auth/services/session.service"
import { canPrintReports } from "@/features/auth/types/auth.types"
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/format/date"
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

  const isNonPropertyFilter =
    selectedUnitId === APP_CONSTANTS.NON_PROPERTY_SCOPE_ID

  const rentIncomeRows: PrintStatementRow[] = dataset.allRentPayments
    .filter(
      (p) =>
        !isNonPropertyFilter && (!selectedUnitId || p.unitId === selectedUnitId)
    )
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

  const opIncomeRows: PrintStatementRow[] = dataset.operationalEntries
    .filter((e) => e.kind === "income")
    .filter((e) =>
      isNonPropertyFilter
        ? !e.propertyId && !e.unitId
        : !selectedUnitId || e.unitId === selectedUnitId
    )
    .filter((e) => inPeriod(e.entryDate))
    .map((e) => {
      const prop = e.propertyId ? propMap.get(e.propertyId) : undefined
      const unit = e.unitId ? unitMap.get(e.unitId) : undefined
      const location = e.propertyId
        ? unit
          ? `${unit.unitLabel} · ${prop?.name ?? ""}`
          : (prop?.name ?? "Property")
        : APP_CONSTANTS.NON_PROPERTY_LABEL
      return {
        id: e.id,
        kind: "income",
        entryDate: e.entryDate,
        createdAt: e.createdAt,
        location,
        title: CATEGORY_LABELS[e.category] ?? e.title,
        notes: e.notes,
        amountMinorGbp: e.amountMinorGbp,
        commissionMinorGbp: 0,
        netMinorGbp: e.amountMinorGbp,
      }
    })

  const incomeRows: PrintStatementRow[] = [...rentIncomeRows, ...opIncomeRows]

  const expenseRows: PrintStatementRow[] = dataset.operationalEntries
    .filter((e) => e.kind === "expense")
    .filter((e) =>
      isNonPropertyFilter
        ? !e.propertyId && !e.unitId
        : !selectedUnitId || e.unitId === selectedUnitId
    )
    .filter((e) => inPeriod(e.entryDate))
    .map((e) => {
      const prop = e.propertyId ? propMap.get(e.propertyId) : undefined
      const unit = e.unitId ? unitMap.get(e.unitId) : undefined
      const catLabel = CATEGORY_LABELS[e.category] ?? "Expense"
      const location = e.propertyId
        ? unit
          ? `${unit.unitLabel} · ${prop?.name ?? ""}`
          : (prop?.name ?? "Property")
        : APP_CONSTANTS.NON_PROPERTY_LABEL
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
    companyProfile.email || APP_CONSTANTS.DEFAULT_COMPANY_EMAIL,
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

  const flatScopeText = isNonPropertyFilter
    ? APP_CONSTANTS.NON_PROPERTY_LABEL
    : selectedUnit
      ? selectedUnit.displayName
      : "All Flats"
  const printedDateText = formatDisplayDateTime(new Date())

  return (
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
          <header className="flex flex-col gap-3 border-b-2 border-neutral-900 pb-4 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
            <div className="flex items-start gap-3 sm:gap-3.5">
              <Image
                src="/logo.png"
                alt={companyProfile.companyName}
                width={56}
                height={56}
                priority
                unoptimized
                className="size-12 shrink-0 bg-white object-contain sm:size-14 print:size-14"
              />
              <div className="min-w-0">
                <div className="text-base font-bold tracking-tight text-neutral-950 uppercase sm:text-lg print:text-lg">
                  {companyProfile.companyName}
                </div>
                {companyProfile.tagline ? (
                  <div className="text-[11px] font-semibold text-neutral-700 uppercase">
                    {companyProfile.tagline}
                  </div>
                ) : null}
                {companyContactLine ? (
                  <div className="mt-0.5 text-[11px] break-all text-neutral-700 sm:break-normal">
                    {companyContactLine}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="text-left sm:shrink-0 sm:text-right print:shrink-0 print:text-right">
              <div className="text-sm font-bold text-neutral-950 uppercase sm:text-base print:text-base">
                {reportTitle}
              </div>
              <div className="mt-1 text-[11px] text-neutral-800">
                <strong>Period:</strong> {periodText}
              </div>
              <div className="text-[11px] text-neutral-800">
                <strong>Flat:</strong> {flatScopeText}
              </div>
              <div className="text-[11px] text-neutral-700">
                <strong>Printed:</strong>{" "}
                <PrintedLocalTimestamp fallbackText={printedDateText} />
              </div>
            </div>
          </header>

          {/* Clean Classic Summary Boxes */}
          {recordType === "all" ? (
            <div className="a4-avoid-break grid grid-cols-2 gap-2.5 sm:grid-cols-4 print:grid-cols-4">
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Income ({incomeRows.length})
                </div>
                <div className="mt-1 font-mono text-base font-bold text-emerald-800 tabular-nums">
                  {formatMoneyFromGbp(totalIncomeMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Commission
                </div>
                <div className="mt-1 font-mono text-base font-bold text-amber-800 tabular-nums">
                  {formatMoneyFromGbp(totalCommissionMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Expense ({expenseRows.length})
                </div>
                <div className="mt-1 font-mono text-base font-bold text-red-800 tabular-nums">
                  {formatMoneyFromGbp(totalExpenseMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-950 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-900 uppercase">
                  Nett Balance
                </div>
                <div
                  className={`mt-1 font-mono text-base font-bold tabular-nums ${
                    overallNettMinor >= 0 ? "text-blue-900" : "text-red-800"
                  }`}
                >
                  {formatMoneyFromGbp(overallNettMinor, {
                    signed: overallNettMinor < 0,
                  })}
                </div>
              </div>
            </div>
          ) : recordType === "income" ? (
            <div className="a4-avoid-break grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 print:grid-cols-3">
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Collected ({incomeRows.length})
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                  {formatMoneyFromGbp(totalIncomeMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Commission
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                  {formatMoneyFromGbp(totalCommissionMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-950 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-900 uppercase">
                  Nett Income
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-blue-900 tabular-nums">
                  {formatMoneyFromGbp(totalNettIncomeMinor)}
                </div>
              </div>
            </div>
          ) : recordType === "commission" ? (
            <div className="a4-avoid-break grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 print:grid-cols-3">
              <div className="border-2 border-neutral-900 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Total Commission
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                  {formatMoneyFromGbp(totalCommissionMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Rent Collected
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                  {formatMoneyFromGbp(commissionRentMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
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
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Total Expense
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-red-800 tabular-nums">
                  {formatMoneyFromGbp(totalExpenseMinor)}
                </div>
              </div>
              <div className="border-2 border-neutral-800 bg-white p-3">
                <div className="text-[10px] font-bold text-neutral-700 uppercase">
                  Expense Entries
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-neutral-950 tabular-nums">
                  {expenseRows.length}
                </div>
              </div>
            </div>
          )}

          {/* One Clean Statement Table */}
          <div className="overflow-x-auto print:overflow-visible">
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
                    <td
                      colSpan={3}
                      className="px-3 py-2.5 text-right uppercase"
                    >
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
        <footer className="a4-avoid-break mt-8 flex flex-wrap items-end justify-between gap-4 border-t-2 border-neutral-800 pt-4 text-xs text-neutral-800">
          <div>
            <strong>Printed by:</strong>{" "}
            <span className="font-mono font-bold">{session.user.username}</span>
          </div>
          <div className="text-left sm:text-right print:text-right">
            <div>
              <strong>Approved by ({companyProfile.defaultApprovedBy}):</strong>{" "}
              <span className="inline-block w-36 border-b border-neutral-700 sm:w-44 print:w-44" />
            </div>
          </div>
        </footer>
      </article>
    </ArpmsReportToolbar>
  )
}
