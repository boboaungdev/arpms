import { unstable_cache } from "next/cache"

import { ARPMS_CACHE_TAGS } from "@/features/arpms/services/cache.service"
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

const fetchAuditLogsCached = unstable_cache(
  async (
    actorUsername: string,
    entityType: string,
    action: string,
    query: string,
    startDate: string,
    endDate: string,
    limit: number
  ): Promise<AuditLogDto[]> => {
    return findAuditLogs({
      actorUsername: actorUsername || undefined,
      entityType: (entityType || undefined) as AuditEntityType | undefined,
      action: (action || undefined) as AuditAction | undefined,
      query: query || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      limit,
    })
  },
  ["arpms-audit-logs"],
  { tags: [ARPMS_CACHE_TAGS.AUDIT], revalidate: 120 }
)

export async function listAuditLogsService(
  filter?: AuditLogFilter
): Promise<AuditLogDto[]> {
  return fetchAuditLogsCached(
    filter?.actorUsername ?? "",
    filter?.entityType ?? "",
    filter?.action ?? "",
    filter?.query ?? "",
    filter?.startDate ?? "",
    filter?.endDate ?? "",
    filter?.limit ?? 120
  )
}
