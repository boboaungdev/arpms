import { createMockId, getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { Business } from "./types"

export async function listBusinesses(): Promise<Business[]> {
  return [...getMockDb().businesses]
}

export async function getBusinessById(id: string): Promise<Business | undefined> {
  return getMockDb().businesses.find((b) => b.id === id)
}

export async function createBusiness(
  input: Omit<Business, "id">
): Promise<{ business?: Business; error?: string }> {
  return mutateMockDb((db) => {
    const roomOccupied = db.businesses.find((b) => b.roomId === input.roomId)
    if (roomOccupied) {
      return {
        error: `Selected room is already occupied by ${roomOccupied.name}.`,
      }
    }
    const created: Business = {
      id: createMockId("biz"),
      ...input,
    }
    db.businesses.push(created)
    return { business: created }
  })
}

export async function updateBusiness(
  id: string,
  patch: Partial<Omit<Business, "id">>
): Promise<{ business?: Business; error?: string }> {
  return mutateMockDb((db) => {
    const target = db.businesses.find((b) => b.id === id)
    if (!target) return { error: "Business not found." }

    if (patch.roomId && patch.roomId !== target.roomId) {
      const roomOccupied = db.businesses.find(
        (b) => b.roomId === patch.roomId && b.id !== id
      )
      if (roomOccupied) {
        return {
          error: `Selected room is already occupied by ${roomOccupied.name}.`,
        }
      }
    }

    Object.assign(target, patch)
    return { business: { ...target } }
  })
}

export async function deleteBusiness(
  id: string,
  mode: "archive" | "permanent"
): Promise<{ ok: boolean; error?: string }> {
  return mutateMockDb((db) => {
    const target = db.businesses.find((b) => b.id === id)
    if (!target) return { ok: false, error: "Business not found." }

    if (mode === "archive") {
      target.status = "paused"
      return { ok: true }
    }

    db.businesses = db.businesses.filter((b) => b.id !== id)
    db.ledgerEntries = db.ledgerEntries.filter((e) => e.businessId !== id)
    db.staffMembers = db.staffMembers.filter((s) => s.businessId !== id)
    db.insurancePolicies = db.insurancePolicies.filter(
      (p) => p.businessId !== id
    )
    return { ok: true }
  })
}
