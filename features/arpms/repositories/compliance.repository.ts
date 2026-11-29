import { eq } from "drizzle-orm"

import { getDb } from "@/lib/db"
import { complianceRecords, operationalEntries } from "@/lib/db/schemas"
import { getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { ComplianceRecord, OperationalEntry } from "@/features/arpms/types"

function mapDbCompliance(
  row: typeof complianceRecords.$inferSelect
): ComplianceRecord {
  return {
    id: row.id,
    propertyId: row.propertyId,
    unitId: row.unitId ?? undefined,
    certType: row.certType,
    title: row.title,
    providerName: row.providerName,
    referenceNumber: row.referenceNumber,
    issueDate: row.issueDate,
    expiryDate: row.expiryDate,
    actionRequired: row.actionRequired,
    costMinorGbp: row.costMinorGbp,
    notes: row.notes,
  }
}

function mapDbOperationalEntry(
  row: typeof operationalEntries.$inferSelect
): OperationalEntry {
  return {
    id: row.id,
    propertyId: row.propertyId,
    unitId: row.unitId ?? undefined,
    tenancyId: row.tenancyId ?? undefined,
    entryDate: row.entryDate,
    kind: row.kind,
    category: row.category,
    title: row.title,
    amountMinorGbp: row.amountMinorGbp,
    referenceNo: row.referenceNo ?? undefined,
    holderOrVendor: row.holderOrVendor ?? undefined,
    notes: row.notes,
    createdAt: row.createdAt,
  }
}

export async function findAllComplianceRecords(): Promise<ComplianceRecord[]> {
  const db = getDb()
  if (!db) return [...getMockDb().complianceRecords]
  const rows = await db.select().from(complianceRecords)
  return rows.map(mapDbCompliance)
}

export async function insertComplianceRecord(
  record: ComplianceRecord
): Promise<ComplianceRecord> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.complianceRecords.push(record)
    })
    return record
  }
  const [inserted] = await db
    .insert(complianceRecords)
    .values({
      id: record.id,
      propertyId: record.propertyId,
      unitId: record.unitId ?? null,
      certType: record.certType,
      title: record.title,
      providerName: record.providerName,
      referenceNumber: record.referenceNumber,
      issueDate: record.issueDate,
      expiryDate: record.expiryDate,
      actionRequired: Boolean(record.actionRequired),
      costMinorGbp: record.costMinorGbp,
      notes: record.notes,
    })
    .returning()
  return mapDbCompliance(inserted)
}

export async function markComplianceRecordRenewed(
  recordId: string,
  issueDate: string,
  expiryDate: string
): Promise<boolean> {
  const db = getDb()
  if (!db) {
    return mutateMockDb((mock) => {
      const rec = mock.complianceRecords.find((c) => c.id === recordId)
      if (!rec) return false
      rec.actionRequired = false
      rec.issueDate = issueDate
      rec.expiryDate = expiryDate
      return true
    })
  }
  const updated = await db
    .update(complianceRecords)
    .set({ actionRequired: false, issueDate, expiryDate })
    .where(eq(complianceRecords.id, recordId))
    .returning({ id: complianceRecords.id })
  return updated.length > 0
}

export async function deleteComplianceRecordById(
  recordId: string
): Promise<boolean> {
  const db = getDb()
  if (!db) {
    return mutateMockDb((mock) => {
      const idx = mock.complianceRecords.findIndex((c) => c.id === recordId)
      if (idx === -1) return false
      mock.complianceRecords.splice(idx, 1)
      return true
    })
  }
  const deleted = await db
    .delete(complianceRecords)
    .where(eq(complianceRecords.id, recordId))
    .returning({ id: complianceRecords.id })
  return deleted.length > 0
}

export async function findAllOperationalEntries(): Promise<OperationalEntry[]> {
  const db = getDb()
  if (!db) return [...getMockDb().operationalEntries]
  const rows = await db.select().from(operationalEntries)
  return rows.map(mapDbOperationalEntry)
}

export async function insertOperationalEntry(
  entry: OperationalEntry
): Promise<OperationalEntry> {
  const db = getDb()
  if (!db) {
    mutateMockDb((mock) => {
      mock.operationalEntries.push(entry)
    })
    return entry
  }
  const [inserted] = await db
    .insert(operationalEntries)
    .values({
      id: entry.id,
      propertyId: entry.propertyId,
      unitId: entry.unitId ?? null,
      tenancyId: entry.tenancyId ?? null,
      entryDate: entry.entryDate,
      kind: entry.kind,
      category: entry.category,
      title: entry.title,
      amountMinorGbp: entry.amountMinorGbp,
      referenceNo: entry.referenceNo ?? null,
      holderOrVendor: entry.holderOrVendor ?? null,
      notes: entry.notes,
      createdAt: entry.createdAt,
    })
    .returning()
  return mapDbOperationalEntry(inserted)
}

export async function deleteOperationalEntryById(
  entryId: string
): Promise<boolean> {
  const db = getDb()
  if (!db) {
    return mutateMockDb((mock) => {
      const idx = mock.operationalEntries.findIndex((e) => e.id === entryId)
      if (idx === -1) return false
      mock.operationalEntries.splice(idx, 1)
      return true
    })
  }
  const deleted = await db
    .delete(operationalEntries)
    .where(eq(operationalEntries.id, entryId))
    .returning({ id: operationalEntries.id })
  return deleted.length > 0
}
