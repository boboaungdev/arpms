import type { UserRole } from "@/features/auth/types/auth.types"

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "vacate"
  | "login"
  | "logout"
  | "password_change"
  | "user_manage"
  | "automation_run"
  | "csv_import"

export type AuditEntityType =
  | "property"
  | "unit"
  | "tenancy"
  | "payment"
  | "compliance"
  | "operational_entry"
  | "tax_year"
  | "user"
  | "automation"

export interface AuditLogDto {
  id: string
  actorUserId: string | null
  actorUsername: string
  actorRole: UserRole
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  entityLabel: string
  summary: string
  metadata: Record<string, unknown> | null
  createdAt: string
}

export interface AuditLogFilter {
  actorUsername?: string
  entityType?: AuditEntityType
  action?: AuditAction
  query?: string
  startDate?: string
  endDate?: string
  limit?: number
}
