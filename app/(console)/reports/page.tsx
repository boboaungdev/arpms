import { Suspense } from "react"

import {
  ArpmsReportToolbar,
  type ReportPrintOptions,
} from "@/features/arpms/components/a4-reports"
import { MonthlyReportView } from "@/features/arpms/components/monthly-report-view"
import { ReportsSkeleton } from "@/features/arpms/components/page-skeletons"
import { WhitePaperCrest } from "@/features/arpms/components/print-crest-logo"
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
import { formatDisplayDate } from "@/lib/format/date"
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
    inkMode: pickParam(sp.ink) === "bw" ? "bw" : "color",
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
    ink: pickParam(sp.ink),
  }

  const docCodePrefix = (companyProfile.shortCode || "21C")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
  const periodDocCode = `${docCodePrefix || "21C"}-${ctx.period.startDate.replace(/-/g, "")}-${template.toUpperCase()}`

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
          className={`a4-sheet flex flex-col justify-between text-[11px] leading-snug text-neutral-900 ${
            options.orientation === "landscape" ? "a4-sheet-landscape" : ""
          } ${options.inkMode === "bw" ? "a4-sheet-bw" : ""}`}
        >
          <div>
            {/* A4 Business Statement Header */}
            <header className="mb-4 border-b-2 border-neutral-900 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <WhitePaperCrest
                    shortCode={companyProfile.shortCode}
                    companyName={companyProfile.companyName}
                  />
                  <div>
                    <div className="text-sm font-bold tracking-tight uppercase text-neutral-950">
                      {companyProfile.companyName}
                    </div>
                    <div className="font-mono text-[9px] font-semibold uppercase tracking-widest text-neutral-700">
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
                    <h2 className="mt-1 text-base font-bold tracking-tight text-neutral-950">
                      {templateMeta.title}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-700">
                      Scope: <strong>{ctx.scope.scopeLabel}</strong> · Period:{" "}
                      <strong>{ctx.period.label}</strong>
                      {ctx.period.mode === "all"
                        ? " (All Recorded Dates)"
                        : ` (${formatDisplayDate(ctx.period.startDate)} → ${formatDisplayDate(ctx.period.endDate)})`}
                    </p>
                  </div>
                </div>

                <div className="text-right font-mono text-[10px] text-neutral-700">
                  <div className="font-semibold text-neutral-950">
                    {periodDocCode}
                  </div>
                  <div>Currency: GBP (£)</div>
                  <div>Mode: {ctx.period.mode.toUpperCase()}</div>
                  <div>Generated by: {session.user.username}</div>
                </div>
              </div>
            </header>

            {/* P&L / Income / Expense-Tax Print Templates */}
            {template === "pnl_statement" ||
            template === "income_ledger" ||
            template === "expense_tax" ? (
              <div className="space-y-4">
                {/* Executive Summary Strip */}
                <div className="a4-avoid-break grid grid-cols-4 gap-2 border border-neutral-800 bg-white p-3 font-mono">
                  <div>
                    <div className="text-[9px] font-semibold uppercase text-neutral-700">
                      Total Income
                    </div>
                    <div className="text-sm font-bold text-emerald-800 tabular-nums">
                      {formatMoneyFromGbp(filteredIncomeMinor)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-semibold uppercase text-neutral-700">
                      Total Expenses
                    </div>
                    <div className="text-sm font-bold text-rose-700 tabular-nums">
                      {formatMoneyFromGbp(filteredExpenseMinor)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-semibold uppercase text-neutral-700">
                      Total Tax
                    </div>
                    <div className="text-sm font-bold text-amber-800 tabular-nums">
                      {formatMoneyFromGbp(effectivePrintTaxMinor)}
                    </div>
                    {showEstimatedTaxOnSheet ? (
                      <div className="text-[9px] text-neutral-700">
                        Est. {(pnl.taxRateBps / 100).toFixed(1)}% reserve
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <div className="text-[9px] font-semibold uppercase text-neutral-700">
                      Net Profit
                    </div>
                    <div
                      className={`text-sm font-bold tabular-nums ${
                        effectivePrintNetMinor >= 0
                          ? "text-emerald-800"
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
                    <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-800">
                      Accountant Category Summary
                    </div>
                    <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                      <thead>
                        <tr className="border-b-2 border-neutral-800 bg-white text-neutral-900">
                          <th className="px-2 py-1.5 text-left">
                            Account Category
                          </th>
                          <th className="px-2 py-1.5 text-left">Type</th>
                          <th className="px-2 py-1.5 text-center">Entries</th>
                          <th className="px-2 py-1.5 text-right">Total (£)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleCategorySummary.map((cat) => (
                          <tr
                            key={`${cat.kind}:${cat.category}`}
                            className="border-b border-neutral-300"
                          >
                            <td className="px-2 py-1 font-medium">
                              {cat.label}
                            </td>
                            <td className="px-2 py-1 font-mono text-[9px] uppercase text-neutral-700">
                              {cat.kind}
                            </td>
                            <td className="px-2 py-1 text-center font-mono">
                              {cat.count}
                            </td>
                            <td
                              className={`px-2 py-1 text-right font-mono font-semibold tabular-nums ${
                                cat.kind === "income"
                                  ? "text-emerald-800"
                                  : cat.kind === "tax"
                                    ? "text-amber-800"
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
                    </table>
                  </div>
                ) : null}

                {/* Property Summary Table (for full P&L) */}
                {template === "pnl_statement" ? (
                  <div className="a4-avoid-break space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-800">
                      Property Profit &amp; Loss Breakdown
                    </div>
                    <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                      <thead>
                        <tr className="border-b-2 border-neutral-800 bg-white text-neutral-900">
                          <th className="px-2 py-1.5 text-left">Property</th>
                          <th className="px-2 py-1.5 text-center">Units</th>
                          <th className="px-2 py-1.5 text-right">Income</th>
                          <th className="px-2 py-1.5 text-right">Expenses</th>
                          <th className="px-2 py-1.5 text-right">Tax</th>
                          <th className="px-2 py-1.5 text-right">Net Profit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pnl.propertyPnl.map((p) => (
                          <tr
                            key={p.property.id}
                            className="border-b border-neutral-300"
                          >
                            <td className="px-2 py-1 font-medium">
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
                            <td className="px-2 py-1 text-right font-mono font-semibold tabular-nums">
                              {formatMoneyFromGbp(p.netProfitMinorGbp, {
                                signed: true,
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {/* Itemized Transaction Ledger */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-neutral-800">
                    <span>
                      Itemized Statement ({visibleTransactions.length} entries)
                    </span>
                    <span className="font-mono font-normal text-neutral-700">
                      {ctx.period.label}
                    </span>
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-800 bg-white text-neutral-900">
                        <th className="px-2 py-1.5 text-left">Date</th>
                        <th className="px-2 py-1.5 text-left">Type</th>
                        <th className="px-2 py-1.5 text-left">Property / Unit</th>
                        <th className="px-2 py-1.5 text-left">
                          Category &amp; Description
                        </th>
                        {options.showNotes ? (
                          <th className="px-2 py-1.5 text-left">
                            Reference (Ref), Payee &amp; Notes
                          </th>
                        ) : null}
                        {options.showRecordedBy ? (
                          <th className="px-2 py-1.5 text-left">By</th>
                        ) : null}
                        <th className="px-2 py-1.5 text-right">Amount (£)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTransactions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={
                              5 +
                              (options.showNotes ? 1 : 0) +
                              (options.showRecordedBy ? 1 : 0)
                            }
                            className="px-2 py-6 text-center text-neutral-600"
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
                              className="border-b border-neutral-300 align-top"
                            >
                              <td className="px-2 py-1 font-mono whitespace-nowrap">
                                {formatDisplayDate(row.entryDate)}
                              </td>
                              <td className="px-2 py-1 font-mono uppercase">
                                {row.kind}
                              </td>
                              <td className="px-2 py-1">
                                <div className="font-medium">
                                  {row.propertyName}
                                </div>
                                {row.unitLabel ? (
                                  <div className="text-[9px] text-neutral-700">
                                    {row.unitLabel}
                                  </div>
                                ) : null}
                              </td>
                              <td className="px-2 py-1">
                                <div className="font-medium">{row.title}</div>
                                <div className="text-[9px] text-neutral-700">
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
                                <td className="px-2 py-1 font-mono text-[9px]">
                                  {row.createdBy}
                                  {row.updatedBy &&
                                  row.updatedBy !== row.createdBy
                                    ? ` (Edited by ${row.updatedBy})`
                                    : ""}
                                </td>
                              ) : null}
                              <td
                                className={`px-2 py-1 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                                  isInc
                                    ? "text-emerald-800"
                                    : row.kind === "tax"
                                      ? "text-amber-800"
                                      : isOut
                                        ? "text-rose-700"
                                        : "text-neutral-700"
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
              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-800">
                    Compliance &amp; Safety Certificates ({compliance.length})
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-800 bg-white text-neutral-900">
                        <th className="px-2 py-1.5 text-left">Property / Unit</th>
                        <th className="px-2 py-1.5 text-left">Certificate</th>
                        <th className="px-2 py-1.5 text-left">
                          Reference (Ref)
                        </th>
                        <th className="px-2 py-1.5 text-left">Expires</th>
                        <th className="px-2 py-1.5 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compliance.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-2 py-5 text-center text-neutral-600"
                          >
                            No compliance certificates logged yet.
                          </td>
                        </tr>
                      ) : (
                        compliance.map((c) => (
                          <tr
                            key={c.record.id}
                            className="border-b border-neutral-300"
                          >
                            <td className="px-2 py-1 font-medium">
                              {c.unit ? c.unit.displayName : c.property.name}
                            </td>
                            <td className="px-2 py-1">{c.record.title}</td>
                            <td className="px-2 py-1 font-mono">
                              {c.record.referenceNumber}
                            </td>
                            <td className="px-2 py-1 font-mono">
                              {formatDisplayDate(c.record.expiryDate)}
                            </td>
                            <td className="px-2 py-1 font-mono uppercase">
                              {c.status.replace("_", " ")}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-800">
                    Notes &amp; Operational Entries ({opEntries.length})
                  </div>
                  <table className="a4-table w-full border-collapse border border-neutral-400 bg-white text-[10px]">
                    <thead>
                      <tr className="border-b-2 border-neutral-800 bg-white text-neutral-900">
                        <th className="px-2 py-1.5 text-left">Date</th>
                        <th className="px-2 py-1.5 text-left">Property / Unit</th>
                        <th className="px-2 py-1.5 text-left">Type / Title</th>
                        <th className="px-2 py-1.5 text-left">By</th>
                        <th className="px-2 py-1.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opEntries.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-2 py-5 text-center text-neutral-600"
                          >
                            No operational entries recorded.
                          </td>
                        </tr>
                      ) : (
                        opEntries.map(({ entry, property, unit }) => (
                          <tr
                            key={entry.id}
                            className="border-b border-neutral-300"
                          >
                            <td className="px-2 py-1 font-mono">
                              {formatDisplayDate(entry.entryDate)}
                            </td>
                            <td className="px-2 py-1 font-medium">
                              {unit ? unit.displayName : property.name}
                            </td>
                            <td className="px-2 py-1">
                              <span className="font-mono uppercase">
                                [{entry.kind}]
                              </span>{" "}
                              {entry.title}
                            </td>
                            <td className="px-2 py-1 font-mono">
                              {entry.createdBy ?? "system"}
                            </td>
                            <td className="px-2 py-1 text-right font-mono tabular-nums">
                              {entry.amountMinorGbp > 0
                                ? formatMoneyFromGbp(entry.amountMinorGbp)
                                : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>

          {/* A4 Signatory Footer */}
          <footer className="a4-avoid-break mt-6 border-t-2 border-neutral-800 pt-3">
            <div className="grid grid-cols-2 gap-8 text-[10px]">
              <div>
                <div className="text-neutral-700">Prepared By</div>
                <div className="mt-4 border-b border-neutral-700 pb-1 font-medium text-neutral-950">
                  {preparedBy}
                </div>
              </div>
              <div>
                <div className="text-neutral-700">Approved By</div>
                <div className="mt-4 border-b border-neutral-700 pb-1 font-medium text-neutral-950">
                  {approvedBy}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[9px] text-neutral-700">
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
