import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schemas"

declare global {
  var __arpmsPgSql: postgres.Sql | undefined
  var __arpmsDrizzleDb: PostgresJsDatabase<typeof schema> | undefined
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) return false
  if (url.includes("[YOUR-PASSWORD]")) return false
  return url.startsWith("postgres://") || url.startsWith("postgresql://")
}

export function getDb(): PostgresJsDatabase<typeof schema> | null {
  if (!isDatabaseConfigured()) return null

  if (!globalThis.__arpmsDrizzleDb) {
    const url = process.env.DATABASE_URL!
    // Supabase Transaction Pooler (port 6543 / PgBouncer) requires prepare: false
    const client =
      globalThis.__arpmsPgSql ??
      postgres(url, {
        prepare: false,
        max: 10,
      })
    globalThis.__arpmsPgSql = client
    globalThis.__arpmsDrizzleDb = drizzle(client, { schema })
  }

  return globalThis.__arpmsDrizzleDb
}

export type ArpmsDrizzleDb = PostgresJsDatabase<typeof schema>
export { schema }
