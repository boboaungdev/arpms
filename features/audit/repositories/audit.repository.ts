import { and, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm"

import type {
  AuditAction,
  AuditEntityType,
  AuditLogDto,
  AuditLogFilter,
} from "@/features/audit/types/audit.types"
import type { UserRole } from "@/features/auth/types/auth.types"
import { getDb } from "@/lib/db/client"
import { auditLogs } from "@/lib/db/schemas/audit"
import { isValidIsoDate } from "@/lib/format/date"

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val)
}

function mapDbAuditLog(row: typeof auditLogs.$inferSelect): AuditLogDto {
  return {
    id: row.id,
    actorUserId: row.actorUserId ?? null,
    actorUsername: row.actorUsername,
    actorRole: row.actorRole,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    entityLabel: row.entityLabel,
    summary: row.summary,
    metadata: row.metadata ?? null,
    createdAt: toIso(row.createdAt),
  }
}

export async function insertAuditLog(input: {
  id: string
  actorUserId: string | null
  actorUsername: string
  actorRole: UserRole
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  entityLabel: string
  summary: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  const db = getDb()
  await db.insert(auditLogs).values({
    id: input.id,
    actorUserId: input.actorUserId,
    actorUsername: input.actorUsername,
    actorRole: input.actorRole,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    entityLabel: input.entityLabel,
    summary: input.summary,
    metadata: input.metadata ?? null,
  })
}

export async function findAuditLogs(
  filter?: AuditLogFilter
): Promise<AuditLogDto[]> {
  const db = getDb()
  const conditions: SQL[] = []

  if (filter?.actorUsername) {
    conditions.push(eq(auditLogs.actorUsername, filter.actorUsername))
  }
  if (filter?.entityType) {
    conditions.push(eq(auditLogs.entityType, filter.entityType))
  }
  if (filter?.action) {
    conditions.push(eq(auditLogs.action, filter.action))
  }
  if (filter?.query?.trim()) {
    const q = `%${filter.query.trim()}%`
    const searchCond = or(
      ilike(auditLogs.entityLabel, q),
      ilike(auditLogs.summary, q),
      ilike(auditLogs.actorUsername, q)
    )
    if (searchCond) conditions.push(searchCond)
  }
  if (filter?.startDate && isValidIsoDate(filter.startDate)) {
    const startUtc = new Date(`${filter.startDate}T00:00:00.000+07:00`)
    if (!Number.isNaN(startUtc.getTime())) {
      conditions.push(gte(auditLogs.createdAt, startUtc))
    }
  }
  if (filter?.endDate && isValidIsoDate(filter.endDate)) {
    const endUtc = new Date(`${filter.endDate}T23:59:59.999+07:00`)
    if (!Number.isNaN(endUtc.getTime())) {
      conditions.push(lte(auditLogs.createdAt, endUtc))
    }
  }

  const limit = Math.min(1000, Math.max(10, filter?.limit ?? 120))
  const rows = await db
    .select()
    .from(auditLogs)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)

  return rows.map(mapDbAuditLog)
}
