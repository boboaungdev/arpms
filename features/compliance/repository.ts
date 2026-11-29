import { createMockId, getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { InsurancePolicy, StaffMember } from "./types"

export async function listInsurancePolicies(): Promise<InsurancePolicy[]> {
  return [...getMockDb().insurancePolicies]
}

export async function listStaffMembers(): Promise<StaffMember[]> {
  return [...getMockDb().staffMembers]
}

export async function createInsurancePolicy(
  input: Omit<InsurancePolicy, "id">
): Promise<InsurancePolicy> {
  return mutateMockDb((db) => {
    const created: InsurancePolicy = {
      id: createMockId("pol"),
      ...input,
    }
    db.insurancePolicies.unshift(created)
    return created
  })
}

export async function deleteInsurancePolicy(id: string): Promise<boolean> {
  return mutateMockDb((db) => {
    const before = db.insurancePolicies.length
    db.insurancePolicies = db.insurancePolicies.filter((p) => p.id !== id)
    return db.insurancePolicies.length < before
  })
}

export async function createStaffMember(
  input: Omit<StaffMember, "id">
): Promise<StaffMember> {
  return mutateMockDb((db) => {
    const created: StaffMember = {
      id: createMockId("stf"),
      ...input,
    }
    db.staffMembers.push(created)
    return created
  })
}

export async function toggleStaffActive(id: string): Promise<boolean> {
  return mutateMockDb((db) => {
    const target = db.staffMembers.find((s) => s.id === id)
    if (!target) return false
    target.active = !target.active
    return true
  })
}

export async function deleteStaffMember(id: string): Promise<boolean> {
  return mutateMockDb((db) => {
    const before = db.staffMembers.length
    db.staffMembers = db.staffMembers.filter((s) => s.id !== id)
    return db.staffMembers.length < before
  })
}
