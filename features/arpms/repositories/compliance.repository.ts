import { asc, desc, eq } from "drizzle-orm"

import type {
  ComplianceRecord,
  OperationalEntry,
} from "@/features/arpms/types/domain"
import { getDb } from "@/lib/db/client"
import {
  complianceRecords,
  operationalEntries,
} from "@/lib/db/schemas/compliance"

function toIsoOptional(
  val: Date | string | null | undefined
): string | undefined {
  if (!val) return undefined
  return val instanceof Date ? val.toISOString() : String(val)
}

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
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: toIsoOptional(row.updatedAt),
  }
}

function mapDbOperationalEntry(
  row: typeof operationalEntries.$inferSelect
): OperationalEntry {
  return {
    id: row.id,
    propertyId: row.propertyId ?? undefined,
    unitId: row.unitId ?? undefined,
    tenancyId: row.tenancyId ?? undefined,
    entryDate: row.entryDate,
    kind: row.kind,
    category: row.category,
    title: row.title,
    amountMinorGbp: row.amountMinorGbp,
    paymentMethod: row.paymentMethod,
    referenceNo: row.referenceNo ?? undefined,
    holderOrVendor: row.holderOrVendor ?? undefined,
    notes: row.notes,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy ?? undefined,
    createdAt: row.createdAt,
    updatedAt: toIsoOptional(row.updatedAt),
  }
}

export async function findAllComplianceRecords(): Promise<ComplianceRecord[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(complianceRecords)
    .orderBy(asc(complianceRecords.expiryDate))
  return rows.map(mapDbCompliance)
}

export async function findComplianceRecordById(
  recordId: string
): Promise<ComplianceRecord | null> {
  const db = getDb()
  const [row] = await db
    .select()
    .from(complianceRecords)
    .where(eq(complianceRecords.id, recordId))
  return row ? mapDbCompliance(row) : null
}

export async function insertComplianceRecord(
  record: ComplianceRecord
): Promise<ComplianceRecord> {
  const db = getDb()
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
      createdBy: record.createdBy ?? "system",
      updatedBy: record.updatedBy ?? record.createdBy ?? "system",
    })
    .returning()
  return mapDbCompliance(inserted)
}

export async function updateComplianceRecordFields(
  recordId: string,
  patch: {
    propertyId: string
    unitId: string | null
    certType: ComplianceRecord["certType"]
    title: string
    providerName: string
    referenceNumber: string
    issueDate: string
    expiryDate: string
    actionRequired: boolean
    costMinorGbp: number
    notes: string
    updatedBy: string
  }
): Promise<ComplianceRecord | null> {
  const db = getDb()
  const [updated] = await db
    .update(complianceRecords)
    .set({
      propertyId: patch.propertyId,
      unitId: patch.unitId,
      certType: patch.certType,
      title: patch.title,
      providerName: patch.providerName,
      referenceNumber: patch.referenceNumber,
      issueDate: patch.issueDate,
      expiryDate: patch.expiryDate,
      actionRequired: patch.actionRequired,
      costMinorGbp: patch.costMinorGbp,
      notes: patch.notes,
      updatedBy: patch.updatedBy,
      updatedAt: new Date(),
    })
    .where(eq(complianceRecords.id, recordId))
    .returning()
  return updated ? mapDbCompliance(updated) : null
}

export async function markComplianceRecordRenewed(
  recordId: string,
  issueDate: string,
  expiryDate: string,
  updatedBy?: string
): Promise<boolean> {
  const db = getDb()
  const updated = await db
    .update(complianceRecords)
    .set({
      actionRequired: false,
      issueDate,
      expiryDate,
      ...(updatedBy ? { updatedBy } : {}),
    })
    .where(eq(complianceRecords.id, recordId))
    .returning({ id: complianceRecords.id })
  return updated.length > 0
}

export async function deleteComplianceRecordById(
  recordId: string
): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(complianceRecords)
    .where(eq(complianceRecords.id, recordId))
    .returning({ id: complianceRecords.id })
  return deleted.length > 0
}

export async function findAllOperationalEntries(): Promise<OperationalEntry[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(operationalEntries)
    .orderBy(desc(operationalEntries.entryDate))
  return rows.map(mapDbOperationalEntry)
}

export async function findOperationalEntryById(
  entryId: string
): Promise<OperationalEntry | null> {
  const db = getDb()
  const [row] = await db
    .select()
    .from(operationalEntries)
    .where(eq(operationalEntries.id, entryId))
  return row ? mapDbOperationalEntry(row) : null
}

export async function insertOperationalEntry(
  entry: OperationalEntry
): Promise<OperationalEntry> {
  const db = getDb()
  const [inserted] = await db
    .insert(operationalEntries)
    .values({
      id: entry.id,
      propertyId: entry.propertyId ?? null,
      unitId: entry.unitId ?? null,
      tenancyId: entry.tenancyId ?? null,
      entryDate: entry.entryDate,
      kind: entry.kind,
      category: entry.category,
      title: entry.title,
      amountMinorGbp: entry.amountMinorGbp,
      paymentMethod: entry.paymentMethod,
      referenceNo: entry.referenceNo ?? null,
      holderOrVendor: entry.holderOrVendor ?? null,
      notes: entry.notes,
      createdBy: entry.createdBy ?? "system",
      updatedBy: entry.updatedBy ?? entry.createdBy ?? "system",
      createdAt: entry.createdAt,
    })
    .returning()
  return mapDbOperationalEntry(inserted)
}

export async function updateOperationalEntryFields(
  entryId: string,
  patch: {
    propertyId: string | null
    unitId: string | null
    entryDate: string
    kind: OperationalEntry["kind"]
    category: OperationalEntry["category"]
    title: string
    amountMinorGbp: number
    paymentMethod: OperationalEntry["paymentMethod"]
    referenceNo: string | null
    holderOrVendor: string | null
    notes: string
    updatedBy: string
  }
): Promise<OperationalEntry | null> {
  const db = getDb()
  const [updated] = await db
    .update(operationalEntries)
    .set({
      propertyId: patch.propertyId,
      unitId: patch.unitId,
      entryDate: patch.entryDate,
      kind: patch.kind,
      category: patch.category,
      title: patch.title,
      amountMinorGbp: patch.amountMinorGbp,
      paymentMethod: patch.paymentMethod,
      referenceNo: patch.referenceNo,
      holderOrVendor: patch.holderOrVendor,
      notes: patch.notes,
      updatedBy: patch.updatedBy,
      updatedAt: new Date(),
    })
    .where(eq(operationalEntries.id, entryId))
    .returning()
  return updated ? mapDbOperationalEntry(updated) : null
}

export async function deleteOperationalEntryById(
  entryId: string
): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(operationalEntries)
    .where(eq(operationalEntries.id, entryId))
    .returning({ id: operationalEntries.id })
  return deleted.length > 0
}
