import { sql } from "drizzle-orm"
import { NextResponse } from "next/server"

import { getDb, isDatabaseConfigured } from "@/lib/db/client"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, database: "not_configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }

  try {
    await getDb().execute(sql`select 1`)
    return NextResponse.json(
      {
        ok: true,
        database: "connected",
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    return NextResponse.json(
      { ok: false, database: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }
}
