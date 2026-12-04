import { sql } from "drizzle-orm"
import { NextResponse } from "next/server"

import { getDb, isDatabaseConfigured } from "@/lib/db/client"

export const dynamic = "force-dynamic"

const HEALTH_CACHE_TTL_MS = 5000
let lastCheckAt = 0
let lastCheckOk = false

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }

  const now = Date.now()
  if (now - lastCheckAt < HEALTH_CACHE_TTL_MS) {
    return NextResponse.json(
      { ok: lastCheckOk },
      {
        status: lastCheckOk ? 200 : 503,
        headers: { "Cache-Control": "no-store" },
      }
    )
  }

  try {
    await getDb().execute(sql`select 1`)
    lastCheckAt = now
    lastCheckOk = true
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    lastCheckAt = now
    lastCheckOk = false
    return NextResponse.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    )
  }
}
