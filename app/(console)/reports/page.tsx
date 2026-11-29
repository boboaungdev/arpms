import { Suspense } from "react"

import {
  pickParam,
  resolveConsoleContext,
  type ConsolePageSearchParams,
} from "@/features/dashboard/query"
import { A4SheetFrame } from "@/features/reports/components/a4-sheet-frame"
import { ReportStudioToolbar } from "@/features/reports/components/report-studio-toolbar"
import { ComplianceTemplate } from "@/features/reports/components/templates/compliance-template"
import { ConsolidatedTemplate } from "@/features/reports/components/templates/consolidated-template"
import { ExecutiveTemplate } from "@/features/reports/components/templates/executive-template"
import { LedgerTemplate } from "@/features/reports/components/templates/ledger-template"
import { LocationsTemplate } from "@/features/reports/components/templates/locations-template"
import { PayrollTemplate } from "@/features/reports/components/templates/payroll-template"
import { PnlTemplate } from "@/features/reports/components/templates/pnl-template"
import {
  buildReportBundle,
  isReportTemplateId,
} from "@/features/reports/service"

export default async function ReportsStudioPage({
  searchParams,
}: {
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveConsoleContext(sp)

  const rawTpl = pickParam(sp.template)
  const template = isReportTemplateId(rawTpl)
    ? rawTpl
    : ctx.scope.businessIds.length > 1
      ? "consolidated"
      : "pnl"

  const bundle = await buildReportBundle({
    template,
    scope: ctx.scope,
    dateRange: ctx.dateRange,
    currency: ctx.currency,
    fxRates: ctx.fxRates,
    preparedBy: pickParam(sp.preparedBy),
    approvedBy: pickParam(sp.approvedBy),
  })

  return (
    <Suspense fallback={<div className="p-4 text-xs">Loading A4 Studio...</div>}>
      <ReportStudioToolbar
        activeTemplate={template}
        preparedBy={bundle.preparedBy}
        approvedBy={bundle.approvedBy}
      >
        <A4SheetFrame bundle={bundle}>
          {template === "pnl" ? <PnlTemplate bundle={bundle} /> : null}
          {template === "consolidated" ? (
            <ConsolidatedTemplate bundle={bundle} />
          ) : null}
          {template === "locations" ? (
            <LocationsTemplate bundle={bundle} />
          ) : null}
          {template === "ledger" ? <LedgerTemplate bundle={bundle} /> : null}
          {template === "payroll" ? <PayrollTemplate bundle={bundle} /> : null}
          {template === "compliance" ? (
            <ComplianceTemplate bundle={bundle} />
          ) : null}
          {template === "executive" ? (
            <ExecutiveTemplate bundle={bundle} />
          ) : null}
        </A4SheetFrame>
      </ReportStudioToolbar>
    </Suspense>
  )
}
