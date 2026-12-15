import { and, asc, desc, eq, gte } from "drizzle-orm"

import type {
  RentPayment,
  TaxYear,
  WeeklyRentCharge,
} from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import {
  rentPayments,
  taxYears,
  weeklyRentCharges,
} from "@/lib/db/schemas/rent-ledger"
import {
  buildUkTaxYearRecord,
  getCurrentUkTaxYearStartYear,
} from "@/lib/format/date"

function mapDbCharge(
  row: typeof weeklyRentCharges.$inferSelect
): WeeklyRentCharge {
  return {
    id: row.id,
    taxYearId: row.taxYearId,
    unitId: row.unitId,
    tenancyId: row.tenancyId ?? null,
    weekNumber: row.weekNumber,
    weekCommencing: row.weekCommencing,
    expectedRentMinorGbp: row.expectedRentMinorGbp,
    isVoid: row.isVoid,
    legacyVoidCarryMinorGbp: row.legacyVoidCarryMinorGbp ?? undefined,
  }
}

function mapDbPayment(row: typeof rentPayments.$inferSelect): RentPayment {
  const commissionMinorGbp = row.commissionMinorGbp ?? 0
  const netMinorGbp =
    row.netMinorGbp && row.netMinorGbp !== 0
      ? row.netMinorGbp
      : Math.max(0, row.amountMinorGbp - commissionMinorGbp)
  return {
    id: row.id,
    taxYearId: row.taxYearId,
    unitId: row.unitId,
    tenancyId: row.tenancyId ?? null,
    weekCommencing: row.weekCommencing,
    paymentDate: row.paymentDate,
    amountMinorGbp: row.amountMinorGbp,
    commissionMinorGbp,
    netMinorGbp,
    paymentMethod: row.paymentMethod,
    payerType: row.payerType,
    referenceNo: row.referenceNo,
    notes: row.notes,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt ?? undefined,
  }
}

export async function findAllTaxYears(): Promise<TaxYear[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(taxYears)
    .orderBy(desc(taxYears.startDate))

  if (rows.length > 0) return rows

  // Ensure an active UK financial year always exists on a fresh database.
  const fallback = buildUkTaxYearRecord(getCurrentUkTaxYearStartYear())
  await db
    .insert(taxYears)
    .values(fallback)
    .onConflictDoNothing({ target: taxYears.id })

  return db.select().from(taxYears).orderBy(desc(taxYears.startDate))
}

export async function insertTaxYear(ty: TaxYear): Promise<TaxYear> {
  const db = getDb()
  const [inserted] = await db.insert(taxYears).values(ty).returning()
  return inserted
}

export async function updateTaxYearEndDate(
  taxYearId: string,
  endDate: string
): Promise<void> {
  const db = getDb()
  await db.update(taxYears).set({ endDate }).where(eq(taxYears.id, taxYearId))
}

export async function findWeeklyChargesByTaxYear(
  taxYearId: string
): Promise<WeeklyRentCharge[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(weeklyRentCharges)
    .where(eq(weeklyRentCharges.taxYearId, taxYearId))
    .orderBy(asc(weeklyRentCharges.weekNumber))
  return rows.map(mapDbCharge)
}

export async function insertWeeklyCharges(
  charges: WeeklyRentCharge[]
): Promise<void> {
  if (charges.length === 0) return
  const db = getDb()

  await db.transaction(async (tx) => {
    for (let i = 0; i < charges.length; i += 250) {
      const batch = charges.slice(i, i + 250)
      await tx
        .insert(weeklyRentCharges)
        .values(
          batch.map((c) => ({
            id: c.id,
            taxYearId: c.taxYearId,
            unitId: c.unitId,
            tenancyId: c.tenancyId,
            weekNumber: c.weekNumber,
            weekCommencing: c.weekCommencing,
            expectedRentMinorGbp: c.expectedRentMinorGbp,
            isVoid: c.isVoid,
            legacyVoidCarryMinorGbp: c.legacyVoidCarryMinorGbp ?? null,
          }))
        )
        .onConflictDoNothing()
    }
  })
}

export async function convertFutureVoidChargesToTenancy(
  unitId: string,
  fromDateInclusive: string,
  tenancyId: string,
  weeklyRentMinorGbp: number
): Promise<void> {
  const db = getDb()
  await db
    .update(weeklyRentCharges)
    .set({
      isVoid: false,
      tenancyId,
      expectedRentMinorGbp: weeklyRentMinorGbp,
    })
    .where(
      and(
        eq(weeklyRentCharges.unitId, unitId),
        eq(weeklyRentCharges.isVoid, true),
        gte(weeklyRentCharges.weekCommencing, fromDateInclusive)
      )
    )
}

export async function markFutureChargesVoidForTenancy(
  tenancyId: string,
  fromDateInclusive: string
): Promise<void> {
  const db = getDb()
  await db
    .update(weeklyRentCharges)
    .set({ tenancyId: null, isVoid: true })
    .where(
      and(
        eq(weeklyRentCharges.tenancyId, tenancyId),
        gte(weeklyRentCharges.weekCommencing, fromDateInclusive)
      )
    )
}

export async function clearTenancyChargesOnDelete(
  tenancyId: string
): Promise<void> {
  const db = getDb()
  await db
    .update(weeklyRentCharges)
    .set({ tenancyId: null, isVoid: true })
    .where(eq(weeklyRentCharges.tenancyId, tenancyId))
}

export async function findAllRentPayments(): Promise<RentPayment[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(rentPayments)
    .orderBy(desc(rentPayments.paymentDate))
  return rows.map(mapDbPayment)
}

export async function findRentPaymentsByTaxYear(
  taxYearId: string
): Promise<RentPayment[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(rentPayments)
    .where(eq(rentPayments.taxYearId, taxYearId))
    .orderBy(desc(rentPayments.paymentDate))
  return rows.map(mapDbPayment)
}

export async function insertRentPayment(
  payment: RentPayment
): Promise<RentPayment> {
  const db = getDb()
  const [inserted] = await db
    .insert(rentPayments)
    .values({
      id: payment.id,
      taxYearId: payment.taxYearId,
      unitId: payment.unitId,
      tenancyId: payment.tenancyId,
      weekCommencing: payment.weekCommencing,
      paymentDate: payment.paymentDate,
      amountMinorGbp: payment.amountMinorGbp,
      commissionMinorGbp: payment.commissionMinorGbp ?? 0,
      netMinorGbp:
        payment.netMinorGbp ??
        Math.max(0, payment.amountMinorGbp - (payment.commissionMinorGbp ?? 0)),
      paymentMethod: payment.paymentMethod,
      payerType: payment.payerType,
      referenceNo: payment.referenceNo,
      notes: payment.notes,
      createdBy: payment.createdBy ?? "system",
      createdAt: payment.createdAt,
    })
    .returning()
  return mapDbPayment(inserted)
}

export async function findRentPaymentById(
  paymentId: string
): Promise<RentPayment | null> {
  const db = getDb()
  const [row] = await db
    .select()
    .from(rentPayments)
    .where(eq(rentPayments.id, paymentId))
  return row ? mapDbPayment(row) : null
}

export async function updateRentPaymentFields(
  paymentId: string,
  patch: {
    taxYearId: string
    unitId: string
    tenancyId: string | null
    weekCommencing: string
    paymentDate: string
    amountMinorGbp: number
    commissionMinorGbp?: number
    netMinorGbp?: number
    paymentMethod: RentPayment["paymentMethod"]
    payerType: RentPayment["payerType"]
    referenceNo: string
    notes: string
    updatedBy?: string
    updatedAt?: string
  }
): Promise<RentPayment | null> {
  const db = getDb()
  const [updated] = await db
    .update(rentPayments)
    .set({
      taxYearId: patch.taxYearId,
      unitId: patch.unitId,
      tenancyId: patch.tenancyId,
      weekCommencing: patch.weekCommencing,
      paymentDate: patch.paymentDate,
      amountMinorGbp: patch.amountMinorGbp,
      commissionMinorGbp: patch.commissionMinorGbp ?? 0,
      netMinorGbp:
        patch.netMinorGbp ??
        Math.max(0, patch.amountMinorGbp - (patch.commissionMinorGbp ?? 0)),
      paymentMethod: patch.paymentMethod,
      payerType: patch.payerType,
      referenceNo: patch.referenceNo,
      notes: patch.notes,
      updatedBy: patch.updatedBy,
      updatedAt: patch.updatedAt,
    })
    .where(eq(rentPayments.id, paymentId))
    .returning()
  return updated ? mapDbPayment(updated) : null
}

export async function deleteRentPaymentById(
  paymentId: string
): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(rentPayments)
    .where(eq(rentPayments.id, paymentId))
    .returning({ id: rentPayments.id })
  return deleted.length > 0
}
