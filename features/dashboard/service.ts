import type { ExpenseCategorySubtotal } from "@/features/businesses/types"
import { getBusinessesPerformance } from "@/features/businesses/service"
import { listPolicyComplianceViews } from "@/features/compliance/service"
import { queryLedgerViews } from "@/features/ledger/service"
import type { ResolvedDateRange } from "@/lib/format/date"
import { getMockDb } from "@/lib/mock-db/store"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"
import type {
  BuildingRollup,
  PortfolioOverviewModel,
  ResolvedScopeContext,
} from "./types"

export async function buildPortfolioOverview(params: {
  scope: ResolvedScopeContext
  dateRange: ResolvedDateRange
  currency: CurrencyCode
  fxRates: FxRates
}): Promise<PortfolioOverviewModel> {
  const db = getMockDb()

  const [businesses, allLedger, policies] = await Promise.all([
    getBusinessesPerformance({
      from: params.dateRange.from,
      to: params.dateRange.to,
      businessIds: params.scope.businessIds,
    }),
    queryLedgerViews({
      from: params.dateRange.from,
      to: params.dateRange.to,
      businessIds: params.scope.businessIds,
    }),
    listPolicyComplianceViews(params.scope.businessIds),
  ])

  const incomeMinorGbp = businesses.reduce((s, b) => s + b.incomeMinorGbp, 0)
  const expenseMinorGbp = businesses.reduce((s, b) => s + b.expenseMinorGbp, 0)
  const taxExpenseMinorGbp = businesses.reduce(
    (s, b) => s + b.taxExpenseMinorGbp,
    0
  )
  const operatingExpenseMinorGbp = expenseMinorGbp - taxExpenseMinorGbp
  const operatingProfitMinorGbp = incomeMinorGbp - operatingExpenseMinorGbp
  const netProfitMinorGbp = incomeMinorGbp - expenseMinorGbp
  const netMarginPct =
    incomeMinorGbp > 0
      ? Math.round((netProfitMinorGbp / incomeMinorGbp) * 1000) / 10
      : 0
  const entryCount = businesses.reduce((s, b) => s + b.entryCount, 0)
  const noteCount = businesses.reduce((s, b) => s + b.noteCount, 0)
  const activeBusinessCount = businesses.filter(
    (b) => b.business.status === "active"
  ).length

  // Aggregate expense categories across scoped businesses
  const catAcc = new Map<
    string,
    { categoryName: string; behaviorKey: string; total: number; count: number }
  >()
  for (const biz of businesses) {
    for (const item of biz.expenseBreakdown) {
      const prev = catAcc.get(item.categoryId) ?? {
        categoryName: item.categoryName,
        behaviorKey: item.behaviorKey,
        total: 0,
        count: 0,
      }
      prev.total += item.totalMinorGbp
      prev.count += item.entryCount
      catAcc.set(item.categoryId, prev)
    }
  }

  const expenseDistribution: ExpenseCategorySubtotal[] = Array.from(
    catAcc.entries()
  )
    .map(([categoryId, data]) => ({
      categoryId,
      categoryName: data.categoryName,
      behaviorKey: data.behaviorKey,
      totalMinorGbp: data.total,
      entryCount: data.count,
      shareOfExpensePct:
        expenseMinorGbp > 0
          ? Math.round((data.total / expenseMinorGbp) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.totalMinorGbp - a.totalMinorGbp)

  // Group businesses by Address -> Building
  const buildingMap = new Map<string, BuildingRollup>()
  for (const perf of businesses) {
    const bld = perf.location.building
    const existing = buildingMap.get(bld.id)
    if (existing) {
      existing.businesses.push(perf)
      existing.incomeMinorGbp += perf.incomeMinorGbp
      existing.expenseMinorGbp += perf.expenseMinorGbp
      existing.netProfitMinorGbp += perf.netProfitMinorGbp
    } else {
      const totalRentBudgetMinorGbp = db.rooms
        .filter((r) => r.buildingId === bld.id)
        .reduce((s, r) => s + r.monthlyRentMinorGbp, 0)

      buildingMap.set(bld.id, {
        address: perf.location.address,
        building: bld,
        businesses: [perf],
        totalRentBudgetMinorGbp,
        incomeMinorGbp: perf.incomeMinorGbp,
        expenseMinorGbp: perf.expenseMinorGbp,
        netProfitMinorGbp: perf.netProfitMinorGbp,
      })
    }
  }

  return {
    scope: params.scope,
    dateRange: params.dateRange,
    currency: params.currency,
    fxRates: params.fxRates,
    totals: {
      incomeMinorGbp,
      expenseMinorGbp,
      taxExpenseMinorGbp,
      operatingExpenseMinorGbp,
      operatingProfitMinorGbp,
      netProfitMinorGbp,
      netMarginPct,
      entryCount,
      noteCount,
      activeBusinessCount,
    },
    businesses,
    expenseDistribution,
    buildingRollups: Array.from(buildingMap.values()),
    recentEntries: allLedger.slice(0, 8),
    complianceAlerts: policies.filter(
      (p) => p.status === "expired" || p.status === "expiring_soon"
    ),
  }
}
