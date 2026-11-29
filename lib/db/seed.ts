import { hashPassword } from "@/features/auth/services/password.service"
import {
  buildUkTaxYearRecord,
  getCurrentUkTaxYearStartYear,
} from "@/lib/format/date"
import { getDb, isDatabaseConfigured, type ArpmsDrizzleDb } from "./index"
import { authUsers, automationRules, taxYears } from "./schemas"

export const DEFAULT_AUTOMATION_RULE_ROW = {
  id: "auto-weekly-rent",
  name: "Thursday W.COMM Rent Charge Engine",
  description:
    "Automatically accrues weekly rent for active tenancies every Thursday while isolating Vacant (Void) weeks so empty periods never inflate tenant arrears.",
  enabled: true,
  scheduleDay: "Thursday",
  arrearsAlertThresholdWeeks: 2,
  autoSeparateVoidLoss: true,
  lastRunAt: null as string | null,
}

/**
 * Idempotently seeds production baseline records in PostgreSQL:
 * - Default admin accounts (`admin`, `bobo`) without overwriting existing passwords
 * - Active UK financial tax year if no tax years exist yet
 * - Default Thursday W.COMM automation rule if missing
 */
export async function seedPostgresDatabase(db: ArpmsDrizzleDb) {
  const [adminHash, boboHash] = await Promise.all([
    hashPassword("admin"),
    hashPassword("bobo"),
  ])

  await db
    .insert(authUsers)
    .values([
      {
        id: "usr-admin",
        username: "admin",
        passwordHash: adminHash,
        role: "admin",
        activeSessionId: null,
      },
      {
        id: "usr-bobo",
        username: "bobo",
        passwordHash: boboHash,
        role: "admin",
        activeSessionId: null,
      },
    ])
    .onConflictDoNothing({ target: authUsers.username })

  const existingTaxYears = await db
    .select({ id: taxYears.id })
    .from(taxYears)
    .limit(1)

  if (existingTaxYears.length === 0) {
    const defaultFy = buildUkTaxYearRecord(getCurrentUkTaxYearStartYear())
    await db
      .insert(taxYears)
      .values(defaultFy)
      .onConflictDoNothing({ target: taxYears.id })
  }

  await db
    .insert(automationRules)
    .values(DEFAULT_AUTOMATION_RULE_ROW)
    .onConflictDoNothing({ target: automationRules.id })
}

async function runCli() {
  const { config } = await import("dotenv")
  config({ path: ".env.local" })
  config({ path: ".env" })

  if (!isDatabaseConfigured()) {
    console.error(
      "DATABASE_URL is missing or still contains [YOUR-PASSWORD]. Update .env.local first."
    )
    process.exit(1)
  }

  const db = getDb()
  console.log("Seeding PostgreSQL with production users and baseline config...")
  await seedPostgresDatabase(db)
  console.log("Seed completed successfully.")
  process.exit(0)
}

const isDirectCli =
  typeof process !== "undefined" &&
  process.argv[1]?.endsWith("lib/db/seed.ts")

if (isDirectCli) {
  runCli().catch((err) => {
    console.error("Seed failed:", err)
    process.exit(1)
  })
}
