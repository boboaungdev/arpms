import { createMockId, getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { LedgerEntry } from "./types"

export async function listAllLedgerEntries(): Promise<LedgerEntry[]> {
  return [...getMockDb().ledgerEntries]
}

export async function createLedgerEntry(
  input: Omit<LedgerEntry, "id" | "createdAt">
): Promise<LedgerEntry> {
  return mutateMockDb((db) => {
    const created: LedgerEntry = {
      id: createMockId("led"),
      ...input,
      createdAt: new Date().toISOString(),
    }
    db.ledgerEntries.unshift(created)

    // Keep Fire Insurance / Compliance tracker synchronized when policy details are entered
    if (
      input.entryKind === "expense" &&
      input.metadata.policyNumber &&
      input.metadata.expiryDate
    ) {
      const biz = db.businesses.find((b) => b.id === input.businessId)
      if (biz) {
        const existing = db.insurancePolicies.find(
          (p) =>
            p.businessId === input.businessId &&
            p.policyNumber === input.metadata.policyNumber
        )
        if (existing) {
          existing.expiryDate = input.metadata.expiryDate
          existing.premiumMinorGbp = input.amountMinorGbp
          existing.providerName =
            input.metadata.providerName || existing.providerName
        } else {
          db.insurancePolicies.push({
            id: createMockId("pol"),
            businessId: input.businessId,
            roomId: biz.roomId,
            policyType: "fire_insurance",
            title: input.title,
            providerName: input.metadata.providerName || "Commercial Insurer",
            policyNumber: input.metadata.policyNumber,
            startDate: input.entryDate,
            expiryDate: input.metadata.expiryDate,
            premiumMinorGbp: input.amountMinorGbp,
            coverageMinorGbp: input.metadata.coverageMinorGbp ?? 25000000,
            notes: input.noteText,
          })
        }
      }
    }

    return created
  })
}

export async function updateLedgerEntry(
  id: string,
  patch: Omit<LedgerEntry, "id" | "createdAt">
): Promise<LedgerEntry | null> {
  return mutateMockDb((db) => {
    const existing = db.ledgerEntries.find((e) => e.id === id)
    if (!existing) return null
    Object.assign(existing, patch)
    return { ...existing }
  })
}

export async function deleteLedgerEntry(id: string): Promise<boolean> {
  return mutateMockDb((db) => {
    const before = db.ledgerEntries.length
    db.ledgerEntries = db.ledgerEntries.filter((e) => e.id !== id)
    return db.ledgerEntries.length < before
  })
}
