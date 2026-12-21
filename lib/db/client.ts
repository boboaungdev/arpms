import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema"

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

export function getDb(): PostgresJsDatabase<typeof schema> {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL is not configured or still contains [YOUR-PASSWORD]. Configure a valid PostgreSQL connection string."
    )
  }

  if (!globalThis.__arpmsDrizzleDb) {
    const url = process.env.DATABASE_URL!.trim()
    // Supabase Transaction Pooler (port 6543 / Supavisor / PgBouncer):
    // - prepare: false disables extended prepared statements unsupported in transaction mode
    // - max_pipeline: 1 prevents pipelining multiple queries onto one pooled socket (which stalls Supavisor)
    // - fetch_types: false avoids extra pg_type catalog round-trips (Drizzle maps all columns explicitly)
    const client =
      globalThis.__arpmsPgSql ??
      postgres(url, {
        prepare: false,
        max: process.env.NODE_ENV === "production" ? 3 : 8,
        max_pipeline: 1,
        fetch_types: false,
        idle_timeout: 20,
        connect_timeout: 15,
      })
    globalThis.__arpmsPgSql = client
    globalThis.__arpmsDrizzleDb = drizzle(client, { schema })
  }

  return globalThis.__arpmsDrizzleDb
}

export type ArpmsDrizzleDb = PostgresJsDatabase<typeof schema>
export { schema }
