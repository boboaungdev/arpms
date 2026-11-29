import { createSeedDatabase } from "@/lib/mock-db/seed"
import { getDb, isDatabaseConfigured, type ArpmsDrizzleDb } from "./index"
import {
  automationRules,
  complianceRecords,
  fxRates,
  operationalEntries,
  properties,
  rentalUnits,
  rentPayments,
  taxYears,
  tenancies,
  weeklyRentCharges,
} from "./schemas"

function chunkArray<T>(items: T[], size = 250): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

/**
 * Clears and seeds the PostgreSQL database with the 24-unit FY 2020-21 ARPMS portfolio.
 */
export async function seedPostgresDatabase(db: ArpmsDrizzleDb) {
  const seed = createSeedDatabase()

  await db.transaction(async (tx) => {
    // Delete in dependency-safe order
    await tx.delete(rentPayments)
    await tx.delete(weeklyRentCharges)
    await tx.delete(operationalEntries)
    await tx.delete(complianceRecords)
    await tx.delete(tenancies)
    await tx.delete(rentalUnits)
    await tx.delete(properties)
    await tx.delete(taxYears)
    await tx.delete(automationRules)
    await tx.delete(fxRates)

    await tx.insert(taxYears).values(seed.taxYears)
    await tx.insert(properties).values(seed.properties)
    await tx.insert(rentalUnits).values(seed.units)
    await tx.insert(tenancies).values(seed.tenancies)

    for (const batch of chunkArray(seed.weeklyCharges, 250)) {
      await tx.insert(weeklyRentCharges).values(batch)
    }
    for (const batch of chunkArray(seed.rentPayments, 250)) {
      await tx.insert(rentPayments).values(batch)
    }

    if (seed.complianceRecords.length > 0) {
      await tx.insert(complianceRecords).values(seed.complianceRecords)
    }
    if (seed.operationalEntries.length > 0) {
      await tx.insert(operationalEntries).values(seed.operationalEntries)
    }

    await tx.insert(automationRules).values(seed.automationRule)
    await tx.insert(fxRates).values(
      Object.entries(seed.fxRates).map(([code, ratePerGbp]) => ({
        code,
        ratePerGbp,
      }))
    )
  })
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
  if (!db) {
    console.error("Could not initialize Drizzle PostgreSQL client.")
    process.exit(1)
  }

  console.log("Seeding Supabase PostgreSQL with ARPMS 24-unit FY 2020–21 data...")
  await seedPostgresDatabase(db)
  console.log("Seed completed successfully.")
  process.exit(0)
}

// Run only when executed directly via `tsx lib/db/seed.ts`
const isDirectCli =
  typeof process !== "undefined" &&
  process.argv[1]?.endsWith("lib/db/seed.ts")

if (isDirectCli) {
  runCli().catch((err) => {
    console.error("Seed failed:", err)
    process.exit(1)
  })
}
