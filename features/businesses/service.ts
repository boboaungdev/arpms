import { calculateOperatingDays, daysUntilDate } from "@/lib/format/date"
import { getMockDb } from "@/lib/mock-db/store"
import type {
  BusinessPerformance,
  BusinessWithLocation,
  ExpenseCategorySubtotal,
} from "./types"

export async function listBusinessesWithLocation(): Promise<
  BusinessWithLocation[]
> {
  const db = getMockDb()
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]))
  const buildingMap = new Map(db.buildings.map((b) => [b.id, b]))
  const addressMap = new Map(db.addresses.map((a) => [a.id, a]))

  return db.businesses
    .map((business) => {
      const room = roomMap.get(business.roomId)
      const building = room ? buildingMap.get(room.buildingId) : undefined
      const address = building ? addressMap.get(building.addressId) : undefined
      if (!room || !building || !address) return null

      return {
        business,
        room,
        building,
        address,
        locationPath: `${address.label} · ${building.code} · ${room.roomNumber}`,
      }
    })
    .filter((item): item is BusinessWithLocation => item !== null)
}

export async function getBusinessesPerformance(params: {
  from: string
  to: string
  businessIds?: string[]
}): Promise<BusinessPerformance[]> {
  const db = getMockDb()
  const withLocations = await listBusinessesWithLocation()
  const categoryMap = new Map(db.categories.map((c) => [c.id, c]))

  const filtered = params.businessIds
    ? withLocations.filter((item) =>
        params.businessIds!.includes(item.business.id)
      )
    : withLocations

  return filtered.map(({ business, room, building, address, locationPath }) => {
    const entries = db.ledgerEntries.filter(
      (e) =>
        e.businessId === business.id &&
        e.entryDate >= params.from &&
        e.entryDate <= params.to
    )

    let incomeMinorGbp = 0
    let expenseMinorGbp = 0
    let taxExpenseMinorGbp = 0
    let noteCount = 0

    const expenseByCat = new Map<string, { amount: number; count: number }>()

    for (const entry of entries) {
      if (entry.entryKind === "income") {
        incomeMinorGbp += entry.amountMinorGbp
      } else if (entry.entryKind === "expense") {
        expenseMinorGbp += entry.amountMinorGbp
        const cat = categoryMap.get(entry.categoryId)
        if (cat?.behaviorKey === "tax") {
          taxExpenseMinorGbp += entry.amountMinorGbp
        }
        const prev = expenseByCat.get(entry.categoryId) ?? {
          amount: 0,
          count: 0,
        }
        prev.amount += entry.amountMinorGbp
        prev.count += 1
        expenseByCat.set(entry.categoryId, prev)
      } else if (entry.entryKind === "note") {
        noteCount += 1
      }
    }

    const operatingExpenseMinorGbp = expenseMinorGbp - taxExpenseMinorGbp
    const operatingProfitMinorGbp = incomeMinorGbp - operatingExpenseMinorGbp
    const netProfitMinorGbp = incomeMinorGbp - expenseMinorGbp
    const netMarginPct =
      incomeMinorGbp > 0
        ? Math.round((netProfitMinorGbp / incomeMinorGbp) * 1000) / 10
        : 0

    const expenseBreakdown: ExpenseCategorySubtotal[] = Array.from(
      expenseByCat.entries()
    )
      .map(([categoryId, data]) => {
        const cat = categoryMap.get(categoryId)
        return {
          categoryId,
          categoryName: cat?.name ?? "Other Expense",
          behaviorKey: cat?.behaviorKey ?? "general",
          totalMinorGbp: data.amount,
          entryCount: data.count,
          shareOfExpensePct:
            expenseMinorGbp > 0
              ? Math.round((data.amount / expenseMinorGbp) * 1000) / 10
              : 0,
        }
      })
      .sort((a, b) => b.totalMinorGbp - a.totalMinorGbp)

    const policies = db.insurancePolicies.filter(
      (p) => p.businessId === business.id
    )
    let expiringPoliciesCount = 0
    let expiredPoliciesCount = 0
    for (const pol of policies) {
      const daysLeft = daysUntilDate(pol.expiryDate)
      if (daysLeft < 0) expiredPoliciesCount += 1
      else if (daysLeft <= 30) expiringPoliciesCount += 1
    }

    const staffCount = db.staffMembers.filter(
      (s) => s.businessId === business.id && s.active
    ).length

    const operatingDays = calculateOperatingDays(
      business.openDate,
      params.from,
      params.to
    )

    return {
      business,
      location: { room, building, address, locationPath },
      incomeMinorGbp,
      expenseMinorGbp,
      taxExpenseMinorGbp,
      operatingExpenseMinorGbp,
      operatingProfitMinorGbp,
      netProfitMinorGbp,
      netMarginPct,
      noteCount,
      entryCount: entries.length,
      ...operatingDays,
      expenseBreakdown,
      expiringPoliciesCount,
      expiredPoliciesCount,
      staffCount,
    }
  })
}
