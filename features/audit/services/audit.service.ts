import {
  findAuditLogs,
  insertAuditLog,
} from "@/features/audit/repositories/audit.repository"
import type {
  AuditAction,
  AuditEntityType,
  AuditLogDto,
  AuditLogFilter,
} from "@/features/audit/types/audit.types"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import { createId } from "@/lib/utils"

export interface RecordAuditParams {
  actor: Pick<AuthUserDto, "id" | "username" | "role">
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  entityLabel: string
  summary: string
  metadata?: Record<string, unknown>
}

export async function recordAuditLog(params: RecordAuditParams): Promise<void> {
  await insertAuditLog({
    id: createId("aud"),
    actorUserId: params.actor.id,
    actorUsername: params.actor.username,
    actorRole: params.actor.role,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    entityLabel: params.entityLabel,
    summary: params.summary,
    metadata: params.metadata,
  })
}

export async function listAuditLogsService(
  filter?: AuditLogFilter
): Promise<AuditLogDto[]> {
  return findAuditLogs(filter)
}
