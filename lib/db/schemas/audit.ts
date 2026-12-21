import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { authUsers } from "./auth"
import { auditActionEnum, auditEntityEnum, userRoleEnum } from "./enums"

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorUserId: text("actor_user_id").references(() => authUsers.id, {
      onDelete: "set null",
    }),
    actorUsername: text("actor_username").notNull(),
    actorRole: userRoleEnum("actor_role").notNull(),
    action: auditActionEnum("action").notNull(),
    entityType: auditEntityEnum("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    entityLabel: text("entity_label").notNull(),
    summary: text("summary").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_created_at_idx").on(table.createdAt),
    index("audit_logs_actor_username_idx").on(table.actorUsername),
  ]
).enableRLS()
