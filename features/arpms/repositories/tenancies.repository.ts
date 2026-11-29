import { and, eq, ne } from "drizzle-orm"

import { getDb } from "@/lib/db"
import { tenancies } from "@/lib/db/schemas"
import { getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { Tenancy } from "@/features/arpms/types"

function mapDbTenancy(row: typeof tenancies.$inferSelect): Tenancy {
  return {
    id: row.id,
    unitId: row.unitId,
    tenantNames: row.tenantNames,
    displayName: row.displayName,
    status: row.status,
    startDate: row.startDate,
    endDate: row.endDate ?? undefined,
    noticeLeaveDate: row.noticeLeaveDate ?? undefined,
    weeklyRentMinorGbp: row.weeklyRentMinorGbp,
    billingCadence: row.billingCadence,
    agreedPcmMinorGbp: row.agreedPcmMinorGbp ?? undefined,
    openingBalanceMinorGbp: row.openingBalanceMinorGbp,
    depositMinorGbp: row.depositMinorGbp,
    depositHolder: row.depositHolder,
    paymentSource: row.paymentSource,
    notes: row.notes,
  }
}

export async function findAllTenancies(): Promise<Tenancy[]> {
  const db = getDb()
  if (!db) return [...getMockDb().tenancies]
  const rows = await db.select().from(tenancies)
  return rows.map(mapDbTenancy)
}

export async function findTenancyById(id: string): Promise<Tenancy | null> {
  const db = getDb()
  if (!db) return getMockDb().tenancies.find((t) => t.id === id) ?? null
  const [row] = await db.select().from(tenancies).where(eq(tenancies.id, id))
  return row ? mapDbTenancy(row) : null
}

export async function closeActiveTenanciesForUnit(
  unitId: string,
  endDate: string
): Promise<void> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      for (const t of mock.tenancies) {
        if (t.unitId === unitId && t.status !== "ended") {
          t.status = "ended"
          t.endDate = endDate
        }
      }
    })
    return
  }

  await db
    .update(tenancies)
    .set({ status: "ended", endDate })
    .where(and(eq(tenancies.unitId, unitId), ne(tenancies.status, "ended")))
}

export async function insertTenancy(tenancy: Tenancy): Promise<Tenancy> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.tenancies.push(tenancy)
    })
    return tenancy
  }

  const [inserted] = await db
    .insert(tenancies)
    .values({
      id: tenancy.id,
      unitId: tenancy.unitId,
      tenantNames: tenancy.tenantNames,
      displayName: tenancy.displayName,
      status: tenancy.status,
      startDate: tenancy.startDate,
      endDate: tenancy.endDate ?? null,
      noticeLeaveDate: tenancy.noticeLeaveDate ?? null,
      weeklyRentMinorGbp: tenancy.weeklyRentMinorGbp,
      billingCadence: tenancy.billingCadence,
      agreedPcmMinorGbp: tenancy.agreedPcmMinorGbp ?? null,
      openingBalanceMinorGbp: tenancy.openingBalanceMinorGbp,
      depositMinorGbp: tenancy.depositMinorGbp,
      depositHolder: tenancy.depositHolder,
      paymentSource: tenancy.paymentSource,
      notes: tenancy.notes,
    })
    .returning()
  return mapDbTenancy(inserted)
}

export async function updateTenancyFields(
  tenancyId: string,
  patch: Partial<Tenancy>
): Promise<Tenancy | null> {
  const db = getDb()
  if (!db) {
    return mutateMockDb((mock) => {
      const existing = mock.tenancies.find((t) => t.id === tenancyId)
      if (!existing) return null
      Object.assign(existing, patch)
      return { ...existing }
    })
  }

  const updateData: Partial<typeof tenancies.$inferInsert> = {}
  if (patch.tenantNames !== undefined) updateData.tenantNames = patch.tenantNames
  if (patch.displayName !== undefined) updateData.displayName = patch.displayName
  if (patch.status !== undefined) updateData.status = patch.status
  if ("noticeLeaveDate" in patch) {
    updateData.noticeLeaveDate = patch.noticeLeaveDate ?? null
  }
  if ("endDate" in patch) {
    updateData.endDate = patch.endDate ?? null
  }
  if (patch.weeklyRentMinorGbp !== undefined) {
    updateData.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
  }
  if (patch.depositMinorGbp !== undefined) {
    updateData.depositMinorGbp = patch.depositMinorGbp
  }
  if (patch.depositHolder !== undefined) {
    updateData.depositHolder = patch.depositHolder
  }
  if (patch.notes !== undefined) updateData.notes = patch.notes
  if (patch.openingBalanceMinorGbp !== undefined) {
    updateData.openingBalanceMinorGbp = patch.openingBalanceMinorGbp
  }

  const [updated] = await db
    .update(tenancies)
    .set(updateData)
    .where(eq(tenancies.id, tenancyId))
    .returning()
  return updated ? mapDbTenancy(updated) : null
}

export async function bulkUpdateOpeningBalances(
  updates: Array<{ tenancyId: string; openingBalanceMinorGbp: number }>
): Promise<void> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      for (const u of updates) {
        const t = mock.tenancies.find((x) => x.id === u.tenancyId)
        if (t) t.openingBalanceMinorGbp = u.openingBalanceMinorGbp
      }
    })
    return
  }

  await db.transaction(async (tx) => {
    for (const u of updates) {
      await tx
        .update(tenancies)
        .set({ openingBalanceMinorGbp: u.openingBalanceMinorGbp })
        .where(eq(tenancies.id, u.tenancyId))
    }
  })
}
