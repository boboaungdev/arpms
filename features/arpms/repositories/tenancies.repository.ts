import { and, asc, eq, ne } from "drizzle-orm"

import type { Tenancy } from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import { tenancies } from "@/lib/db/schemas/tenancies"

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val)
}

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
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: toIso(row.updatedAt),
  }
}

export async function findAllTenancies(): Promise<Tenancy[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(tenancies)
    .orderBy(asc(tenancies.startDate))
  return rows.map(mapDbTenancy)
}

export async function findTenancyById(id: string): Promise<Tenancy | null> {
  const db = getDb()
  const [row] = await db.select().from(tenancies).where(eq(tenancies.id, id))
  return row ? mapDbTenancy(row) : null
}

export async function closeActiveTenanciesForUnit(
  unitId: string,
  endDate: string,
  updatedBy?: string
): Promise<void> {
  const db = getDb()
  await db
    .update(tenancies)
    .set({
      status: "ended",
      endDate,
      ...(updatedBy ? { updatedBy } : {}),
    })
    .where(and(eq(tenancies.unitId, unitId), ne(tenancies.status, "ended")))
}

export async function insertTenancy(tenancy: Tenancy): Promise<Tenancy> {
  const db = getDb()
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
      createdBy: tenancy.createdBy ?? "system",
      updatedBy: tenancy.updatedBy ?? tenancy.createdBy ?? "system",
    })
    .returning()
  return mapDbTenancy(inserted)
}

export async function updateTenancyFields(
  tenancyId: string,
  patch: Partial<Tenancy>
): Promise<Tenancy | null> {
  const db = getDb()
  const updateData: Partial<typeof tenancies.$inferInsert> = {}
  if (patch.tenantNames !== undefined)
    updateData.tenantNames = patch.tenantNames
  if (patch.displayName !== undefined)
    updateData.displayName = patch.displayName
  if (patch.status !== undefined) updateData.status = patch.status
  if (patch.startDate !== undefined) updateData.startDate = patch.startDate
  if ("noticeLeaveDate" in patch) {
    updateData.noticeLeaveDate = patch.noticeLeaveDate ?? null
  }
  if ("endDate" in patch) {
    updateData.endDate = patch.endDate ?? null
  }
  if (patch.weeklyRentMinorGbp !== undefined) {
    updateData.weeklyRentMinorGbp = patch.weeklyRentMinorGbp
  }
  if (patch.billingCadence !== undefined) {
    updateData.billingCadence = patch.billingCadence
  }
  if ("agreedPcmMinorGbp" in patch) {
    updateData.agreedPcmMinorGbp = patch.agreedPcmMinorGbp ?? null
  }
  if (patch.paymentSource !== undefined) {
    updateData.paymentSource = patch.paymentSource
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
  if (patch.updatedBy !== undefined) {
    updateData.updatedBy = patch.updatedBy
  }

  const [updated] = await db
    .update(tenancies)
    .set(updateData)
    .where(eq(tenancies.id, tenancyId))
    .returning()
  return updated ? mapDbTenancy(updated) : null
}

export async function deleteTenancyById(tenancyId: string): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(tenancies)
    .where(eq(tenancies.id, tenancyId))
    .returning({ id: tenancies.id })
  return deleted.length > 0
}

export async function bulkUpdateOpeningBalances(
  updates: Array<{ tenancyId: string; openingBalanceMinorGbp: number }>
): Promise<void> {
  if (updates.length === 0) return
  const db = getDb()
  await db.transaction(async (tx) => {
    for (const u of updates) {
      await tx
        .update(tenancies)
        .set({ openingBalanceMinorGbp: u.openingBalanceMinorGbp })
        .where(eq(tenancies.id, u.tenancyId))
    }
  })
}
