import { Suspense } from "react"
import Image from "next/image"

import {
  ArpmsReportToolbar,
  type ReportPrintOptions,
} from "@/features/arpms/components/a4-reports"
import { MonthlyReportView } from "@/features/arpms/components/monthly-report-view"
import { ReportsSkeleton } from "@/features/arpms/components/page-skeletons"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  listComplianceViews,
  listOperationalEntryViews,
} from "@/features/arpms/services/compliance.service"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import { buildMonthlyReport } from "@/features/arpms/services/reports.service"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import {
  ARPMS_REPORT_TEMPLATES,
  isArpmsReportTemplateId,
} from "@/features/arpms/types/reports"
import { requireSession } from "@/features/auth/services/session.service"
import { canPrintReports } from "@/features/auth/types/auth.types"
import { formatDisplayDate, getReferenceTodayIso } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

function parseBoolFlag(raw: string | undefined, defaultVal: boolean): boolean {
  if (raw === "0") return false
  if (raw === "1") return true
  return defaultVal
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp),
  ])
  const canPrint = canPrintReports(session.user.role)

  const rawTpl = pickParam(sp.template)
  const template = isArpmsReportTemplateId(rawTpl) ? rawTpl : "pnl_statement"
  const templateMeta =
    ARPMS_REPORT_TEMPLATES.find((t) => t.id === template) ??
    ARPMS_REPORT_TEMPLATES[0]

  const options: ReportPrintOptions = {
    includeIncome: parseBoolFlag(pickParam(sp.inc), true),
    includeExpense: parseBoolFlag(pickParam(sp.exp), true),
    includeTax: parseBoolFlag(pickParam(sp.tax), true),
    showNotes: parseBoolFlag(pickParam(sp.notes), true),
    showRecordedBy: parseBoolFlag(pickParam(sp.meta), true),
    orientation:
      pickParam(sp.orient) === "landscape" ? "landscape" : "portrait",
  }

  const [dataset, pnl, monthlyReport, compliance, opEntries] =
    await Promise.all([
      getPortfolioDataset(ctx.taxYear.id),
      buildBusinessPnlSummary({
        taxYear: ctx.taxYear,
        period: ctx.period,
        scope: ctx.scope,
      }),
      buildMonthlyReport(ctx.taxYear, ctx.month, ctx.scope.unitIds),
      listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
      listOperationalEntryViews(ctx.scope.unitIds),
    ])

  const companyProfile = dataset.companyProfile
  const preparedBy = pickParam(sp.preparedBy) || session.user.username
  const approvedBy =
    pickParam(sp.approvedBy) || companyProfile.defaultApprovedBy || "Director"
  const issuedDateLabel = formatDisplayDate(getReferenceTodayIso())

  const visibleTransactions = pnl.transactions.filter((row) => {
    if (template === "income_ledger") return row.kind === "income"
    if (template === "expense_tax") {
      return row.kind === "expense" || row.kind === "tax"
    }
    if (row.kind === "income") return options.includeIncome
    if (row.kind === "expense") return options.includeExpense
    if (row.kind === "tax") return options.includeTax
    return options.showNotes
  })

  const filteredIncomeMinor = visibleTransactions
    .filter((r) => r.kind === "income")
    .reduce((s, r) => s + r.amountMinorGbp, 0)
  const filteredExpenseMinor = visibleTransactions
    .filter((r) => r.kind === "expense")
    .reduce((s, r) => s + r.amountMinorGbp, 0)
  const filteredTaxMinor = visibleTransactions
    .filter((r) => r.kind === "tax")
    .reduce((s, r) => s + r.amountMinorGbp, 0)
  const itemizedSignedNetMinor =
    filteredIncomeMinor - filteredExpenseMinor - filteredTaxMinor

  const showEstimatedTaxOnSheet =
    template === "pnl_statement" &&
    options.includeTax &&
    options.includeIncome &&
    filteredTaxMinor === 0 &&
    pnl.totals.estimatedTaxMinorGbp > 0
  const effectivePrintTaxMinor = showEstimatedTaxOnSheet
    ? pnl.totals.estimatedTaxMinorGbp
    : filteredTaxMinor
  const effectivePrintNetMinor =
    filteredIncomeMinor - filteredExpenseMinor - effectivePrintTaxMinor

  const visibleCategorySummary = pnl.categoryBreakdown.filter((cat) => {
    if (cat.kind === "income") return options.includeIncome
    if (cat.kind === "expense") return options.includeExpense
    if (cat.kind === "tax") return options.includeTax
    return false
  })

  const categoryEntriesCount = visibleCategorySummary.reduce(
    (s, c) => s + c.count,
    0
  )

  const propRollupTotals = pnl.propertyPnl.reduce(
    (acc, p) => {
      acc.occupied += p.occupiedCount
      acc.units += p.unitCount
      acc.income += p.incomeMinorGbp
      acc.expense += p.expenseMinorGbp
      acc.tax += p.taxMinorGbp
      acc.net += p.netProfitMinorGbp
      return acc
    },
    { occupied: 0, units: 0, income: 0, expense: 0, tax: 0, net: 0 }
  )

  const opEntriesTotalMinor = opEntries.reduce(
    (s, item) => s + item.entry.amountMinorGbp,
    0
  )

  const companyContactLine = [
    companyProfile.addressLine,
    companyProfile.phone,
    companyProfile.email,
  ]
    .filter(Boolean)
    .join(" · ")

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    mode: pickParam(sp.mode),
    month: ctx.month,
    week: pickParam(sp.week),
    year: pickParam(sp.year),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
    preparedBy: pickParam(sp.preparedBy),
    approvedBy: pickParam(sp.approvedBy),
    orient: pickParam(sp.orient),
  }

  const docCodePrefix = (companyProfile.shortCode || "21C")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
  const periodDocCode = `${docCodePrefix || "21C"}-${ctx.period.startDate.replace(/-/g, "")}-${template.toUpperCase()}`

  const itemizedColSpan =
    4 + (options.showNotes ? 1 : 0) + (options.showRecordedBy ? 1 : 0)

  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <ArpmsReportToolbar
        activeTemplate={template}
        period={ctx.period}
        taxYears={ctx.taxYears}
        options={options}
        preparedBy={preparedBy}
        approvedBy={approvedBy}
        canPrint={canPrint}
      >
        <article
          className={`a4-sheet flex flex-col justify-between bg-white text-[11px] leading-snug text-neutral-900 ${
            options.orientation === "landscape" ? "a4-sheet-landscape" : ""
          }`}
        >
          <div>
            {/* Official Company A4 Letterhead */}
            <header className="mb-4 border-b-2 border-neutral-950 pb-3.5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <Image
                    src="/logo.png"
                    alt={companyProfile.companyName}
                    width={52}
                    height={52}
                    priority
                    unoptimized
                    className="size-13 shrink-0 border border-neutral-300 bg-white object-cover"
                  />
                  <div>
                    <div className="text-[15px] font-bold tracking-tight uppercase text-neutral-950">
                      {companyProfile.companyName}
                    </div>
                    <div className="font-mono text-[9px] font-semibold uppercase tracking-widest text-neutral-600">
                      {companyProfile.tagline ||
                        "Property Management & Accounts"}
                      {companyProfile.registrationNumber
                        ? ` · ${companyProfile.registrationNumber}`
                        : ""}
                    </div>
                    {companyContactLine ? (
                      <div className="mt-0.5 text-[10px] text-neutral-700">
                        {companyContactLine}
                      </div>
                    ) : null}
                    <h2 className="mt-1.5 text-base font-bold tracking-tight text-neutral-950">
                      {templateMeta.title}
                    </h2>
                    <p className="mt-0.5 text-[10.5px] text-neutral-700">
                      Scope: <strong>{ctx.scope.scopeLabel}</strong> · Period:{" "}
                      <strong>{ctx.period.label}</strong>
                      {ctx.period.mode === "all"
                        ? " (All Recorded Dates)"
                        : ` (${formatDisplayDate(ctx.period.startDate)} → ${formatDisplayDate(ctx.period.endDate)})`}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 border-l border-neutral-300 pl-3.5 text-right font-mono text-[9.5px] leading-relaxed text-neutral-700">
                  <div className="font-bold text-neutral-950">
                    {periodDocCode}
                  </div>
                  <div>Issued: {issuedDateLabel}</div>
                  <div>Currency: GBP (£)</div>
                  <div>Prepared: {session.user.username}</div>
                </div>
              </div>
            </header>

            {/* P&L / Income / Expense-Tax Print Templates */}
            {template === "pnl_statement" ||
            template === "income_ledger" ||
            template === "expense_tax" ? (
              <div className="space-y-5">
                {/* Executive Summary Strip — Pure White Paper with Hairline Dividers */}
                <div className="a4-avoid-break grid grid-cols-4 divide-x divide-neutral-300 border-y-2 border-neutral-900 bg-white py-2.5 font-mono">
                  <div className="pr-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                      Total Income
                    </div>
                    <div className="mt-0.5 text-[15px] font-bold text-emerald-700 tabular-nums">
                      {formatMoneyFromGbp(filteredIncomeMinor)}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                      Total Expenses
                    </div>
                    <div className="mt-0.5 text-[15px] font-bold text-rose-700 tabular-nums">
                      {formatMoneyFromGbp(filteredExpenseMinor)}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                      Total Tax
                    </div>
                    <div className="mt-0.5 text-[15px] font-bold text-amber-700 tabular-nums">
                      {formatMoneyFromGbp(effectivePrintTaxMinor)}
                    </div>
                    {showEstimatedTaxOnSheet ? (
                      <div className="text-[8.5px] text-neutral-600">
                        Est. {(pnl.taxRateBps / 100).toFixed(1)}% reserve
                      </div>
                    ) : null}
                  </div>
                  <div className="pl-3">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                      Net Profit
                    </div>
                    <div
                      className={`mt-0.5 text-[15px] font-bold tabular-nums ${
                        effectivePrintNetMinor >= 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }`}
                    >
                      {formatMoneyFromGbp(effectivePrintNetMinor, {
                        signed: true,
                      })}
                    </div>
                  </div>
                </div>

                {/* Accountant Category Summary (shown when transactions exist on P&L) */}
                {template === "pnl_statement" &&
                visibleCategorySummary.length > 0 ? (
                  <div className="a4-avoid-break space-y-1.5">
                    <div className="flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900">
                      <span>Accountant Category Summary</span>
                      <span className="font-mono text-[9px] font-normal text-neutral-600">
                        {visibleCategorySummary.length} categories
                      </span>
                    </div>
                    <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                      <thead>
                        <tr className="border-b-2 border-neutral-900 bg-white text-neutral-950">
                          <th className="px-2.5 py-1.5 text-left font-bold">
                            Account Category
                          </th>
                          <th className="px-2 py-1.5 text-left font-bold">
                            Type
                          </th>
                          <th className="px-2 py-1.5 text-center font-bold">
                            Entries
                          </th>
                          <th className="px-2.5 py-1.5 text-right font-bold">
                            Total (£)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleCategorySummary.map((cat) => (
                          <tr
                            key={`${cat.kind}:${cat.category}`}
                            className="border-b border-neutral-300 bg-white"
                          >
                            <td className="px-2.5 py-1 font-medium text-neutral-950">
                              {cat.label}
                            </td>
                            <td className="px-2 py-1 font-mono text-[9px] uppercase text-neutral-600">
                              {cat.kind}
                            </td>
                            <td className="px-2 py-1 text-center font-mono">
                              {cat.count}
                            </td>
                            <td
                              className={`px-2.5 py-1 text-right font-mono font-semibold tabular-nums ${
                                cat.kind === "income"
                                  ? "text-emerald-700"
                                  : cat.kind === "tax"
                                    ? "text-amber-700"
                                    : "text-rose-700"
                              }`}
                            >
                              {cat.kind === "income"
                                ? `+${formatMoneyFromGbp(cat.totalMinorGbp)}`
                                : `-${formatMoneyFromGbp(cat.totalMinorGbp)}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-neutral-900 bg-white font-bold text-neutral-950">
                          <td colSpan={2} className="px-2.5 py-1.5">
                            NET CATEGORY BALANCE
                          </td>
                          <td className="px-2 py-1.5 text-center font-mono">
                            {categoryEntriesCount}
                          </td>
                          <td
                            className={`px-2.5 py-1.5 text-right font-mono tabular-nums ${
                              itemizedSignedNetMinor >= 0
                                ? "text-emerald-700"
                                : "text-rose-700"
                            }`}
                          >
                            {formatMoneyFromGbp(itemizedSignedNetMinor, {
                              signed: true,
                            })}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : null}

                {/* Property Summary Table (for full P&L) */}
                {template === "pnl_statement" ? (
                  <div className="a4-avoid-break space-y-1.5">
                    <div className="flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900">
                      <span>Property Profit &amp; Loss Breakdown</span>
                      <span className="font-mono text-[9px] font-normal text-neutral-600">
                        {pnl.propertyPnl.length} properties
                      </span>
                    </div>
                    <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                      <thead>
                        <tr className="border-b-2 border-neutral-900 bg-white text-neutral-950">
                          <th className="px-2.5 py-1.5 text-left font-bold">
                            Property
                          </th>
                          <th className="px-2 py-1.5 text-center font-bold">
                            Occupied
                          </th>
                          <th className="px-2 py-1.5 text-right font-bold">
                            Income
                          </th>
                          <th className="px-2 py-1.5 text-right font-bold">
                            Expenses
                          </th>
                          <th className="px-2 py-1.5 text-right font-bold">
                            Tax
                          </th>
                          <th className="px-2.5 py-1.5 text-right font-bold">
                            Net Profit
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pnl.propertyPnl.map((p) => (
                          <tr
                            key={p.property.id}
                            className="border-b border-neutral-300 bg-white"
                          >
                            <td className="px-2.5 py-1 font-medium text-neutral-950">
                              {p.property.name}
                            </td>
                            <td className="px-2 py-1 text-center font-mono">
                              {p.occupiedCount}/{p.unitCount}
                            </td>
                            <td className="px-2 py-1 text-right font-mono tabular-nums">
                              {formatMoneyFromGbp(p.incomeMinorGbp)}
                            </td>
                            <td className="px-2 py-1 text-right font-mono tabular-nums">
                              {p.expenseMinorGbp > 0
                                ? `-${formatMoneyFromGbp(p.expenseMinorGbp)}`
                                : "—"}
                            </td>
                            <td className="px-2 py-1 text-right font-mono tabular-nums">
                              {p.taxMinorGbp > 0
                                ? `-${formatMoneyFromGbp(p.taxMinorGbp)}`
                                : "—"}
                            </td>
                            <td
                              className={`px-2.5 py-1 text-right font-mono font-semibold tabular-nums ${
                                p.netProfitMinorGbp >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }`}
                            >
                              {formatMoneyFromGbp(p.netProfitMinorGbp, {
                                signed: true,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {pnl.propertyPnl.length > 0 ? (
                        <tfoot>
                          <tr className="border-t-2 border-neutral-900 bg-white font-bold text-neutral-950">
                            <td className="px-2.5 py-1.5">PORTFOLIO TOTAL</td>
                            <td className="px-2 py-1.5 text-center font-mono">
                              {propRollupTotals.occupied}/{propRollupTotals.units}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-emerald-700 tabular-nums">
                              {formatMoneyFromGbp(propRollupTotals.income)}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-rose-700 tabular-nums">
                              {propRollupTotals.expense > 0
                                ? `-${formatMoneyFromGbp(propRollupTotals.expense)}`
                                : "£0.00"}
                            </td>
                            <td className="px-2 py-1.5 text-right font-mono text-amber-700 tabular-nums">
                              {propRollupTotals.tax > 0
                                ? `-${formatMoneyFromGbp(propRollupTotals.tax)}`
                                : "£0.00"}
                            </td>
                            <td
                              className={`px-2.5 py-1.5 text-right font-mono tabular-nums ${
                                propRollupTotals.net >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }`}
                            >
                              {formatMoneyFromGbp(propRollupTotals.net, {
                                signed: true,
                              })}
                            </td>
                          </tr>
                        </tfoot>
                      ) : null}
                    </table>
                  </div>
                ) : null}

                {/* Itemized Transaction Ledger */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900">
                    <span>
                      Itemized Statement ({visibleTransactions.length} entries)
                    </span>
                    <span className="font-mono text-[9px] font-normal text-neutral-600">
                      {ctx.period.label}
                    </span>
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-900 bg-white text-neutral-950">
                        <th className="px-2.5 py-1.5 text-left font-bold">
                          Date
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Type
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Property / Unit
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Category &amp; Description
                        </th>
                        {options.showNotes ? (
                          <th className="px-2 py-1.5 text-left font-bold">
                            Reference (Ref), Payee &amp; Notes
                          </th>
                        ) : null}
                        {options.showRecordedBy ? (
                          <th className="px-2 py-1.5 text-left font-bold">
                            By
                          </th>
                        ) : null}
                        <th className="px-2.5 py-1.5 text-right font-bold">
                          Amount (£)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTransactions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={itemizedColSpan + 1}
                            className="px-2.5 py-6 text-center text-neutral-600"
                          >
                            No matching entries in {ctx.period.label}.
                          </td>
                        </tr>
                      ) : (
                        visibleTransactions.map((row) => {
                          const isInc = row.kind === "income"
                          const isOut =
                            row.kind === "expense" || row.kind === "tax"
                          return (
                            <tr
                              key={`${row.sourceTable}:${row.id}`}
                              className="border-b border-neutral-300 bg-white align-top"
                            >
                              <td className="px-2.5 py-1 font-mono whitespace-nowrap">
                                {formatDisplayDate(row.entryDate)}
                              </td>
                              <td className="px-2 py-1 font-mono text-[9px] uppercase text-neutral-700">
                                {row.kind}
                              </td>
                              <td className="px-2 py-1">
                                <div className="font-medium text-neutral-950">
                                  {row.propertyName}
                                </div>
                                {row.unitLabel ? (
                                  <div className="text-[9px] text-neutral-600">
                                    {row.unitLabel}
                                  </div>
                                ) : null}
                              </td>
                              <td className="px-2 py-1">
                                <div className="font-medium text-neutral-950">
                                  {row.title}
                                </div>
                                <div className="text-[9px] text-neutral-600">
                                  {CATEGORY_LABELS[row.category] ?? row.category}{" "}
                                  · {row.paymentMethod.replace("_", " ")}
                                </div>
                              </td>
                              {options.showNotes ? (
                                <td className="px-2 py-1 text-[9px] text-neutral-700">
                                  <div>
                                    {[row.party, row.referenceNo]
                                      .filter(Boolean)
                                      .join(" · ") || "—"}
                                  </div>
                                  {row.notes ? (
                                    <div className="mt-0.5 text-neutral-600">
                                      {row.notes}
                                    </div>
                                  ) : null}
                                </td>
                              ) : null}
                              {options.showRecordedBy ? (
                                <td className="px-2 py-1 font-mono text-[9px] text-neutral-700">
                                  {row.createdBy}
                                  {row.updatedBy &&
                                  row.updatedBy !== row.createdBy
                                    ? ` (Edited by ${row.updatedBy})`
                                    : ""}
                                </td>
                              ) : null}
                              <td
                                className={`px-2.5 py-1 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                                  isInc
                                    ? "text-emerald-700"
                                    : row.kind === "tax"
                                      ? "text-amber-700"
                                      : isOut
                                        ? "text-rose-700"
                                        : "text-neutral-600"
                                }`}
                              >
                                {row.kind === "note"
                                  ? "—"
                                  : isInc
                                    ? `+${formatMoneyFromGbp(row.amountMinorGbp)}`
                                    : `-${formatMoneyFromGbp(row.amountMinorGbp)}`}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                    {visibleTransactions.length > 0 ? (
                      <tfoot>
                        <tr className="border-t-2 border-neutral-900 bg-white font-bold text-neutral-950">
                          <td colSpan={itemizedColSpan} className="px-2.5 py-1.5">
                            STATEMENT NET TOTAL ({visibleTransactions.length}{" "}
                            entries)
                          </td>
                          <td
                            className={`px-2.5 py-1.5 text-right font-mono whitespace-nowrap tabular-nums ${
                              itemizedSignedNetMinor >= 0
                                ? "text-emerald-700"
                                : "text-rose-700"
                            }`}
                          >
                            {formatMoneyFromGbp(itemizedSignedNetMinor, {
                              signed: true,
                            })}
                          </td>
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                </div>
              </div>
            ) : null}

            {/* Monthly Rent Roll Template */}
            {template === "monthly" ? (
              <MonthlyReportView
                report={monthlyReport}
                currentQuery={currentQuery}
                printMode
              />
            ) : null}

            {/* Compliance & Claims Template */}
            {template === "compliance" ? (
              <div className="space-y-5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900">
                    <span>Compliance &amp; Safety Certificates</span>
                    <span className="font-mono text-[9px] font-normal text-neutral-600">
                      {compliance.length} records
                    </span>
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-900 bg-white text-neutral-950">
                        <th className="px-2.5 py-1.5 text-left font-bold">
                          Property / Unit
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Certificate
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Reference (Ref)
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Expires
                        </th>
                        <th className="px-2.5 py-1.5 text-left font-bold">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {compliance.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-2.5 py-5 text-center text-neutral-600"
                          >
                            No compliance certificates logged yet.
                          </td>
                        </tr>
                      ) : (
                        compliance.map((c) => (
                          <tr
                            key={c.record.id}
                            className="border-b border-neutral-300 bg-white"
                          >
                            <td className="px-2.5 py-1 font-medium text-neutral-950">
                              {c.unit ? c.unit.displayName : c.property.name}
                            </td>
                            <td className="px-2 py-1">{c.record.title}</td>
                            <td className="px-2 py-1 font-mono">
                              {c.record.referenceNumber}
                            </td>
                            <td className="px-2 py-1 font-mono">
                              {formatDisplayDate(c.record.expiryDate)}
                            </td>
                            <td
                              className={`px-2.5 py-1 font-mono text-[9px] font-semibold uppercase ${
                                c.status === "valid"
                                  ? "text-emerald-700"
                                  : c.status === "expiring_soon"
                                    ? "text-amber-700"
                                    : "text-rose-700"
                              }`}
                            >
                              {c.status.replace("_", " ")}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-900">
                    <span>Notes &amp; Operational Entries</span>
                    <span className="font-mono text-[9px] font-normal text-neutral-600">
                      {opEntries.length} records
                    </span>
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-900 bg-white text-neutral-950">
                        <th className="px-2.5 py-1.5 text-left font-bold">
                          Date
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Property / Unit
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">
                          Type / Title
                        </th>
                        <th className="px-2 py-1.5 text-left font-bold">By</th>
                        <th className="px-2.5 py-1.5 text-right font-bold">
                          Amount (£)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {opEntries.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-2.5 py-5 text-center text-neutral-600"
                          >
                            No operational entries recorded.
                          </td>
                        </tr>
                      ) : (
                        opEntries.map(({ entry, property, unit }) => (
                          <tr
                            key={entry.id}
                            className="border-b border-neutral-300 bg-white"
                          >
                            <td className="px-2.5 py-1 font-mono">
                              {formatDisplayDate(entry.entryDate)}
                            </td>
                            <td className="px-2 py-1 font-medium text-neutral-950">
                              {unit ? unit.displayName : property.name}
                            </td>
                            <td className="px-2 py-1">
                              <span className="font-mono text-[9px] uppercase text-neutral-600">
                                [{entry.kind}]
                              </span>{" "}
                              {entry.title}
                            </td>
                            <td className="px-2 py-1 font-mono text-[9px] text-neutral-700">
                              {entry.createdBy ?? "system"}
                            </td>
                            <td className="px-2.5 py-1 text-right font-mono tabular-nums">
                              {entry.amountMinorGbp > 0
                                ? formatMoneyFromGbp(entry.amountMinorGbp)
                                : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {opEntries.length > 0 ? (
                      <tfoot>
                        <tr className="border-t-2 border-neutral-900 bg-white font-bold text-neutral-950">
                          <td colSpan={4} className="px-2.5 py-1.5">
                            TOTAL RECORDED AMOUNT ({opEntries.length} entries)
                          </td>
                          <td className="px-2.5 py-1.5 text-right font-mono tabular-nums">
                            {formatMoneyFromGbp(opEntriesTotalMinor)}
                          </td>
                        </tr>
                      </tfoot>
                    ) : null}
                  </table>
                </div>
              </div>
            ) : null}
          </div>

          {/* Executive A4 Signatory & Statement Footer */}
          <footer className="a4-avoid-break mt-6 border-t-2 border-neutral-900 bg-white pt-3.5">
            <div className="grid grid-cols-2 gap-10 text-[10px]">
              <div>
                <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                  Prepared By
                </div>
                <div className="mt-5 flex items-end justify-between border-b border-neutral-700 pb-1">
                  <span className="font-semibold text-neutral-950">
                    {preparedBy}
                  </span>
                  <span className="font-mono text-[9px] text-neutral-500">
                    Date: {issuedDateLabel}
                  </span>
                </div>
              </div>
              <div>
                <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-neutral-600">
                  Approved By
                </div>
                <div className="mt-5 flex items-end justify-between border-b border-neutral-700 pb-1">
                  <span className="font-semibold text-neutral-950">
                    {approvedBy}
                  </span>
                  <span className="font-mono text-[9px] text-neutral-500">
                    Signature &amp; Date
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[9px] text-neutral-600">
              <span>
                {companyProfile.companyName} ·{" "}
                {companyProfile.tagline || "Property Management & Accounts"}
              </span>
              <span>
                {ctx.period.label} · {ctx.scope.scopeLabel}
              </span>
            </div>
          </footer>
        </article>
      </ArpmsReportToolbar>
    </Suspense>
  )
}
