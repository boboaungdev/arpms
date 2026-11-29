import { Suspense } from "react"

import { ArpmsReportToolbar } from "@/features/arpms/components/a4-reports"
import {
  ARPMS_REPORT_TEMPLATES,
  isArpmsReportTemplateId,
} from "@/features/arpms/types"
import { MonthlyReportView } from "@/features/arpms/components/monthly-report-view"
import { PortfolioCharts } from "@/features/arpms/components/portfolio-charts"
import { YearEndSummaryView } from "@/features/arpms/components/year-end-summary-view"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
  buildMonthlyReport,
  buildPortfolioOverview,
  buildYearEndSummary,
  getUnitSnapshotById,
  listComplianceViews,
  listOperationalEntryViews,
} from "@/features/arpms/services"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import { formatDisplayDate } from "@/lib/format/date"
import { CURRENCY_META, formatMoneyFromGbp } from "@/lib/format/money"

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)
  const dataset = await getPortfolioDataset(ctx.taxYear.id)

  const rawTpl = pickParam(sp.template)
  const template = isArpmsReportTemplateId(rawTpl) ? rawTpl : "monthly"
  const templateMeta =
    ARPMS_REPORT_TEMPLATES.find((t) => t.id === template) ??
    ARPMS_REPORT_TEMPLATES[0]

  const preparedBy = pickParam(sp.preparedBy) || "Portfolio Manager"
  const approvedBy = pickParam(sp.approvedBy) || "Property Director"

  const rawUnitParam = pickParam(sp.unit)
  const selectedUnit =
    (rawUnitParam
      ? dataset.units.find((u) => u.id === rawUnitParam)
      : undefined) ??
    (ctx.scope.unitIds.length === 1
      ? dataset.units.find((u) => u.id === ctx.scope.unitIds[0])
      : undefined) ??
    dataset.units.find((u) => u.id === "unit-173-1") ??
    dataset.units[0]

  const [
    overview,
    monthlyReport,
    yearEndSummary,
    unitSnapRaw,
    compliance,
    opEntries,
  ] = await Promise.all([
    buildPortfolioOverview({
      taxYear: ctx.taxYear,
      scope: ctx.scope,
      currency: ctx.currency,
      fxRates: ctx.fxRates,
    }),
    buildMonthlyReport(ctx.taxYear, ctx.month, ctx.scope.unitIds),
    buildYearEndSummary(ctx.taxYear, ctx.scope.unitIds),
    getUnitSnapshotById(selectedUnit.id, ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
    listOperationalEntryViews(ctx.scope.unitIds),
  ])

  const unitSnap = unitSnapRaw!

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: ctx.month,
    preparedBy: pickParam(sp.preparedBy),
    approvedBy: pickParam(sp.approvedBy),
  }

  const currencyMeta = CURRENCY_META[ctx.currency]

  return (
    <Suspense fallback={<div className="p-4 text-xs">Loading Report Studio...</div>}>
      <ArpmsReportToolbar
        activeTemplate={template}
        units={dataset.units}
        selectedUnitId={selectedUnit.id}
        preparedBy={preparedBy}
        approvedBy={approvedBy}
      >
        <article className="a4-sheet flex flex-col justify-between text-[11px] leading-snug text-neutral-900">
          <div>
            {/* Formal ARPMS Letterhead */}
            <header className="border-b-2 border-neutral-900 pb-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-neutral-500">
                    ARPMS · Automated Rental Property Management System
                  </div>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-neutral-950">
                    {template === "monthly"
                      ? `${templateMeta.title} — ${monthlyReport.monthLabel}`
                      : template === "unit_statement"
                        ? `${templateMeta.title} — ${unitSnap.unit.displayName}`
                        : templateMeta.title}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-neutral-600">
                    {ctx.scope.scopeLabel} — {ctx.scope.scopeSubtitle}
                  </p>
                </div>

                <div className="shrink-0 border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-right font-mono text-[10px]">
                  <div className="font-bold text-neutral-900">
                    ARPMS-{ctx.taxYear.shortCode}-{template.toUpperCase()}
                  </div>
                  <div className="text-neutral-600">
                    Currency: {ctx.currency} ({currencyMeta.symbol})
                  </div>
                  <div className="text-neutral-600">
                    Units: {ctx.scope.unitIds.length}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3 border-t border-neutral-200 pt-2 text-[10px]">
                <div>
                  <span className="font-semibold uppercase text-neutral-500">
                    Tax Year:
                  </span>{" "}
                  <span className="font-mono font-semibold text-neutral-900">
                    {ctx.taxYear.label}
                  </span>
                </div>
                <div>
                  <span className="font-semibold uppercase text-neutral-500">
                    W.COMM Span:
                  </span>{" "}
                  <span className="font-mono font-semibold text-neutral-900">
                    {formatDisplayDate(ctx.taxYear.startDate)} –{" "}
                    {formatDisplayDate(ctx.taxYear.endDate)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-semibold uppercase text-neutral-500">
                    FX Reference:
                  </span>{" "}
                  <span className="font-mono text-neutral-900">
                    {ctx.currency === "GBP"
                      ? "Base GBP (1.0000)"
                      : `1 GBP = ${ctx.fxRates[ctx.currency]} ${ctx.currency}`}
                  </span>
                </div>
              </div>
            </header>

            <div className="mt-4 space-y-4">
              {template === "monthly" ? (
                <MonthlyReportView
                  report={monthlyReport}
                  currency={ctx.currency}
                  fxRates={ctx.fxRates}
                  currentQuery={currentQuery}
                />
              ) : null}

              {template === "year_end" ? (
                <YearEndSummaryView
                  summary={yearEndSummary}
                  currency={ctx.currency}
                  fxRates={ctx.fxRates}
                />
              ) : null}

              {template === "unit_statement" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2 border border-neutral-300 bg-neutral-50 p-2.5 text-[10px]">
                    <div>
                      <div className="text-neutral-500">Current Occupancy</div>
                      <div className="font-semibold">
                        {unitSnap.currentTenantDisplay}
                      </div>
                    </div>
                    <div>
                      <div className="text-neutral-500">Weekly Rent</div>
                      <div className="font-mono font-semibold">
                        {formatMoneyFromGbp(
                          unitSnap.unit.weeklyRentMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-neutral-500">Total Collected</div>
                      <div className="font-mono font-semibold text-emerald-700">
                        {formatMoneyFromGbp(
                          unitSnap.collectedMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-neutral-500">
                        Tenancy Bal. / Void Loss
                      </div>
                      <div className="font-mono font-semibold">
                        {unitSnap.activeTenancy
                          ? formatMoneyFromGbp(
                              unitSnap.activeBalanceMinorGbp,
                              ctx.currency,
                              ctx.fxRates,
                              { signed: true }
                            )
                          : "Empty"}{" "}
                        {unitSnap.voidLossMinorGbp > 0
                          ? `(Void ${formatMoneyFromGbp(
                              unitSnap.voidLossMinorGbp,
                              ctx.currency,
                              ctx.fxRates
                            )})`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <table className="a4-table w-full border-collapse border border-neutral-300 text-[10px]">
                    <thead>
                      <tr className="border-b border-neutral-300 bg-neutral-100">
                        <th className="px-2 py-1 text-left">Wk</th>
                        <th className="px-2 py-1 text-left">W.COMM</th>
                        <th className="px-2 py-1 text-left">Tenant / Status</th>
                        <th className="px-2 py-1 text-right">Paid</th>
                        <th className="px-2 py-1 text-right">Weekly</th>
                        <th className="px-2 py-1 text-right">Diff</th>
                        <th className="px-2 py-1 text-right">Cumm Bal.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {unitSnap.weeklyRows.map((r) => (
                        <tr
                          key={r.chargeId}
                          className="border-b border-neutral-200"
                        >
                          <td className="px-2 py-0.5 font-mono">{r.weekNumber}</td>
                          <td className="px-2 py-0.5 font-mono">
                            {r.weekCommencing}
                          </td>
                          <td className="px-2 py-0.5">{r.tenantDisplay}</td>
                          <td className="px-2 py-0.5 text-right font-mono">
                            {formatMoneyFromGbp(
                              r.rentPaidMinorGbp,
                              ctx.currency,
                              ctx.fxRates
                            )}
                          </td>
                          <td className="px-2 py-0.5 text-right font-mono">
                            {formatMoneyFromGbp(
                              r.expectedRentMinorGbp,
                              ctx.currency,
                              ctx.fxRates
                            )}
                          </td>
                          <td className="px-2 py-0.5 text-right font-mono">
                            {formatMoneyFromGbp(
                              r.weeklyDiffMinorGbp,
                              ctx.currency,
                              ctx.fxRates,
                              { signed: true }
                            )}
                          </td>
                          <td className="px-2 py-0.5 text-right font-mono font-semibold">
                            {r.tenancyBalanceMinorGbp !== null
                              ? formatMoneyFromGbp(
                                  r.tenancyBalanceMinorGbp,
                                  ctx.currency,
                                  ctx.fxRates,
                                  { signed: true }
                                )
                              : `Void ${formatMoneyFromGbp(
                                  r.voidRunningMinorGbp ?? 0,
                                  ctx.currency,
                                  ctx.fxRates
                                )}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {template === "arrears_void" ? (
                <div className="space-y-4">
                  <PortfolioCharts model={overview} printMode />
                  <table className="a4-table w-full border-collapse border border-neutral-300 text-[10px]">
                    <thead>
                      <tr className="border-b border-neutral-300 bg-neutral-100">
                        <th className="px-2 py-1 text-left">Unit</th>
                        <th className="px-2 py-1 text-left">Active Tenant</th>
                        <th className="px-2 py-1 text-right">Weekly Rent</th>
                        <th className="px-2 py-1 text-right">Arrears Owed</th>
                        <th className="px-2 py-1 text-right">Void Loss</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.unitSnapshots
                        .filter(
                          (s) =>
                            s.activeArrearsMinorGbp > 0 ||
                            s.voidLossMinorGbp > 0
                        )
                        .map((s) => (
                          <tr
                            key={s.unit.id}
                            className="border-b border-neutral-200"
                          >
                            <td className="px-2 py-1 font-medium">
                              {s.unit.displayName}
                            </td>
                            <td className="px-2 py-1">
                              {s.currentTenantDisplay}
                            </td>
                            <td className="px-2 py-1 text-right font-mono">
                              {formatMoneyFromGbp(
                                s.unit.weeklyRentMinorGbp,
                                ctx.currency,
                                ctx.fxRates
                              )}
                            </td>
                            <td className="px-2 py-1 text-right font-mono text-rose-700">
                              {s.activeArrearsMinorGbp > 0
                                ? `-${formatMoneyFromGbp(
                                    s.activeArrearsMinorGbp,
                                    ctx.currency,
                                    ctx.fxRates
                                  )}`
                                : "—"}
                            </td>
                            <td className="px-2 py-1 text-right font-mono text-amber-700">
                              {s.voidLossMinorGbp > 0
                                ? formatMoneyFromGbp(
                                    s.voidLossMinorGbp,
                                    ctx.currency,
                                    ctx.fxRates
                                  )
                                : "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {template === "compliance" ? (
                <div className="space-y-4">
                  <table className="a4-table w-full border-collapse border border-neutral-300 text-[10px]">
                    <thead>
                      <tr className="border-b border-neutral-300 bg-neutral-100">
                        <th className="px-2 py-1 text-left">Location</th>
                        <th className="px-2 py-1 text-left">Certificate</th>
                        <th className="px-2 py-1 text-left">Ref</th>
                        <th className="px-2 py-1 text-left">Expiry</th>
                        <th className="px-2 py-1 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {compliance.map((c) => (
                        <tr
                          key={c.record.id}
                          className="border-b border-neutral-200"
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
                      ))}
                    </tbody>
                  </table>

                  <table className="a4-table w-full border-collapse border border-neutral-300 text-[10px]">
                    <thead>
                      <tr className="border-b border-neutral-300 bg-neutral-100">
                        <th className="px-2 py-1 text-left">Date</th>
                        <th className="px-2 py-1 text-left">Unit</th>
                        <th className="px-2 py-1 text-left">Type</th>
                        <th className="px-2 py-1 text-left">Note / Claim</th>
                        <th className="px-2 py-1 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {opEntries.map((o) => (
                        <tr
                          key={o.entry.id}
                          className="border-b border-neutral-200"
                        >
                          <td className="px-2 py-1 font-mono">
                            {o.entry.entryDate}
                          </td>
                          <td className="px-2 py-1">
                            {o.unit ? o.unit.displayName : o.property.name}
                          </td>
                          <td className="px-2 py-1 uppercase">{o.entry.kind}</td>
                          <td className="px-2 py-1">{o.entry.notes}</td>
                          <td className="px-2 py-1 text-right font-mono">
                            {o.entry.amountMinorGbp > 0
                              ? formatMoneyFromGbp(
                                  o.entry.amountMinorGbp,
                                  ctx.currency,
                                  ctx.fxRates
                                )
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          </div>

          <footer className="a4-avoid-break mt-8 border-t border-neutral-300 pt-4">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Prepared By
                </div>
                <div className="mt-5 border-b border-neutral-400 pb-1 font-medium text-neutral-900">
                  {preparedBy}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-500">
                  Approved By
                </div>
                <div className="mt-5 border-b border-neutral-400 pb-1 font-medium text-neutral-900">
                  {approvedBy}
                </div>
              </div>
            </div>
          </footer>
        </article>
      </ArpmsReportToolbar>
    </Suspense>
  )
}
