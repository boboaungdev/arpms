import { listPolicyComplianceViews, listStaffMemberViews } from "@/features/compliance/service"
import { buildPortfolioOverview } from "@/features/dashboard/service"
import type { ResolvedScopeContext } from "@/features/dashboard/types"
import { queryLedgerViews } from "@/features/ledger/service"
import { getLocationTree } from "@/features/locations/service"
import type { ResolvedDateRange } from "@/lib/format/date"
import { getMockDb } from "@/lib/mock-db/store"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"
import {
  REPORT_TEMPLATES,
  type IncomeCategoryLine,
  type ReportBundle,
  type ReportTemplateId,
} from "./types"

export function isReportTemplateId(
  value?: string | null
): value is ReportTemplateId {
  return REPORT_TEMPLATES.some((t) => t.id === value)
}

export async function buildReportBundle(params: {
  template: ReportTemplateId
  scope: ResolvedScopeContext
  dateRange: ResolvedDateRange
  currency: CurrencyCode
  fxRates: FxRates
  preparedBy?: string
  approvedBy?: string
}): Promise<ReportBundle> {
  const db = getMockDb()
  const catMap = new Map(db.categories.map((c) => [c.id, c]))

  const [overview, descEntries, locationTree, staffRoster, policies] =
    await Promise.all([
      buildPortfolioOverview({
        scope: params.scope,
        dateRange: params.dateRange,
        currency: params.currency,
        fxRates: params.fxRates,
      }),
      queryLedgerViews({
        businessIds: params.scope.businessIds,
        from: params.dateRange.from,
        to: params.dateRange.to,
      }),
      getLocationTree(),
      listStaffMemberViews(params.scope.businessIds),
      listPolicyComplianceViews(params.scope.businessIds),
    ])

  // Chronological ascending order for formal A4 accounting statements
  const chronologicalEntries = [...descEntries].sort((a, b) => {
    if (a.entry.entryDate !== b.entry.entryDate) {
      return a.entry.entryDate.localeCompare(b.entry.entryDate)
    }
    return a.entry.createdAt.localeCompare(b.entry.createdAt)
  })

  const incomeAcc = new Map<string, { name: string; total: number; count: number }>()
  let payrollTotalMinorGbp = 0
  let rentAndUtilitiesMinorGbp = 0
  let fireInsuranceMinorGbp = 0

  for (const item of chronologicalEntries) {
    if (item.entry.entryKind === "income") {
      const catName = catMap.get(item.entry.categoryId)?.name ?? "Other Income"
      const prev = incomeAcc.get(item.entry.categoryId) ?? {
        name: catName,
        total: 0,
        count: 0,
      }
      prev.total += item.entry.amountMinorGbp
      prev.count += 1
      incomeAcc.set(item.entry.categoryId, prev)
    } else if (item.entry.entryKind === "expense") {
      if (item.behaviorKey === "salary") {
        payrollTotalMinorGbp += item.entry.amountMinorGbp
      } else if (
        item.behaviorKey === "rent" ||
        item.behaviorKey === "utilities"
      ) {
        rentAndUtilitiesMinorGbp += item.entry.amountMinorGbp
      } else if (item.behaviorKey === "fire_insurance") {
        fireInsuranceMinorGbp += item.entry.amountMinorGbp
      }
    }
  }

  const totalIncome = overview.totals.incomeMinorGbp
  const incomeBreakdown: IncomeCategoryLine[] = Array.from(incomeAcc.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.name,
      totalMinorGbp: data.total,
      entryCount: data.count,
      shareOfIncomePct:
        totalIncome > 0
          ? Math.round((data.total / totalIncome) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.totalMinorGbp - a.totalMinorGbp)

  const payrollEntries = chronologicalEntries.filter(
    (item) =>
      item.entry.entryKind === "expense" && item.behaviorKey === "salary"
  )
  const noteEntries = chronologicalEntries.filter(
    (item) => item.entry.entryKind === "note"
  )

  const templateMeta =
    REPORT_TEMPLATES.find((t) => t.id === params.template) ?? REPORT_TEMPLATES[0]

  const reportCode = `RPT-${params.template.toUpperCase()}-${params.dateRange.from.replace(/-/g, "")}`

  return {
    template: params.template,
    templateMeta,
    reportCode,
    generatedAtIso: new Date().toISOString(),
    preparedBy: params.preparedBy?.trim() || "Operations Controller",
    approvedBy: params.approvedBy?.trim() || "Managing Director",
    scope: params.scope,
    dateRange: params.dateRange,
    currency: params.currency,
    fxRates: params.fxRates,
    totals: {
      ...overview.totals,
      payrollTotalMinorGbp,
      rentAndUtilitiesMinorGbp,
      fireInsuranceMinorGbp,
    },
    incomeBreakdown,
    expenseBreakdown: overview.expenseDistribution,
    businesses: overview.businesses,
    buildingRollups: overview.buildingRollups,
    locationTree,
    chronologicalEntries,
    payrollEntries,
    noteEntries,
    staffRoster,
    policies,
  }
}
