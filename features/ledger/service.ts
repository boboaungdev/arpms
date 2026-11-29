import { getMockDb } from "@/lib/mock-db/store"
import type { LedgerEntryView, LedgerQueryFilter } from "./types"

export async function queryLedgerViews(
  filter: LedgerQueryFilter
): Promise<LedgerEntryView[]> {
  const db = getMockDb()
  const bizMap = new Map(db.businesses.map((b) => [b.id, b]))
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]))
  const buildingMap = new Map(db.buildings.map((b) => [b.id, b]))
  const addressMap = new Map(db.addresses.map((a) => [a.id, a]))
  const catMap = new Map(db.categories.map((c) => [c.id, c]))

  const q = filter.search?.trim().toLowerCase() ?? ""

  const matched = db.ledgerEntries.filter((entry) => {
    if (filter.businessIds && !filter.businessIds.includes(entry.businessId)) {
      return false
    }
    if (entry.entryDate < filter.from || entry.entryDate > filter.to) {
      return false
    }
    if (
      filter.entryKind &&
      filter.entryKind !== "all" &&
      entry.entryKind !== filter.entryKind
    ) {
      return false
    }
    if (
      filter.categoryId &&
      filter.categoryId !== "all" &&
      entry.categoryId !== filter.categoryId
    ) {
      return false
    }
    if (q) {
      const catName = catMap.get(entry.categoryId)?.name.toLowerCase() ?? ""
      const bizName = bizMap.get(entry.businessId)?.name.toLowerCase() ?? ""
      const hay = [
        entry.title,
        entry.noteText,
        entry.metadata.staffName,
        entry.metadata.referenceNo,
        entry.metadata.policyNumber,
        catName,
        bizName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  return matched
    .sort((a, b) => {
      if (a.entryDate !== b.entryDate) {
        return b.entryDate.localeCompare(a.entryDate)
      }
      return b.createdAt.localeCompare(a.createdAt)
    })
    .map((entry) => {
      const biz = bizMap.get(entry.businessId)
      const room = biz ? roomMap.get(biz.roomId) : undefined
      const building = room ? buildingMap.get(room.buildingId) : undefined
      const address = building ? addressMap.get(building.addressId) : undefined
      const category = catMap.get(entry.categoryId)

      return {
        entry,
        businessName: biz?.name ?? "Unknown Business",
        businessCode: biz?.code ?? "BIZ",
        locationLabel:
          address && building && room
            ? `${address.label} · ${building.code} · ${room.roomNumber}`
            : "Unassigned Room",
        categoryName: category?.name ?? "Uncategorized",
        behaviorKey: category?.behaviorKey ?? "general",
      }
    })
}
