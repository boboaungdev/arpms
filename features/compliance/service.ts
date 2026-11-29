import { daysUntilDate } from "@/lib/format/date"
import { getMockDb } from "@/lib/mock-db/store"
import type {
  PolicyComplianceView,
  PolicyHealthStatus,
  StaffMemberView,
} from "./types"

export async function listPolicyComplianceViews(
  businessIds?: string[]
): Promise<PolicyComplianceView[]> {
  const db = getMockDb()
  const bizMap = new Map(db.businesses.map((b) => [b.id, b]))
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]))
  const buildingMap = new Map(db.buildings.map((b) => [b.id, b]))
  const addressMap = new Map(db.addresses.map((a) => [a.id, a]))

  return db.insurancePolicies
    .filter((p) => !businessIds || businessIds.includes(p.businessId))
    .map((policy) => {
      const biz = bizMap.get(policy.businessId)
      const room = roomMap.get(policy.roomId)
      const building = room ? buildingMap.get(room.buildingId) : undefined
      const address = building ? addressMap.get(building.addressId) : undefined

      const daysRemaining = daysUntilDate(policy.expiryDate)
      let status: PolicyHealthStatus = "active"
      if (daysRemaining < 0) status = "expired"
      else if (daysRemaining <= 30) status = "expiring_soon"

      return {
        policy,
        businessName: biz?.name ?? "Unknown Business",
        businessCode: biz?.code ?? "BIZ",
        locationLabel:
          address && building && room
            ? `${address.label} · ${building.code} · ${room.roomNumber}`
            : "Unassigned Room",
        daysRemaining,
        status,
      }
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
}

export async function listStaffMemberViews(
  businessIds?: string[]
): Promise<StaffMemberView[]> {
  const db = getMockDb()
  const bizMap = new Map(db.businesses.map((b) => [b.id, b]))

  return db.staffMembers
    .filter((s) => !businessIds || businessIds.includes(s.businessId))
    .map((staff) => {
      const biz = bizMap.get(staff.businessId)
      return {
        staff,
        businessName: biz?.name ?? "Unknown Business",
        businessCode: biz?.code ?? "BIZ",
      }
    })
}
