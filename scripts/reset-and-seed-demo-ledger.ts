import crypto from "node:crypto"
import { config } from "dotenv"
import { asc, eq } from "drizzle-orm"

config({ path: ".env.local" })
config({ path: ".env" })

import { getDb } from "../lib/db/client"
import { auditLogs } from "../lib/db/schemas/audit"
import { authUsers } from "../lib/db/schemas/auth"
import {
  complianceRecords,
  operationalEntries,
} from "../lib/db/schemas/compliance"
import { properties, rentalUnits } from "../lib/db/schemas/properties"
import {
  rentPayments,
  taxYears,
  weeklyRentCharges,
} from "../lib/db/schemas/rent-ledger"
import { tenancies } from "../lib/db/schemas/tenancies"
import { pickActiveTaxYear, snapToThursdayWcomm } from "../lib/format/date"

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

const MONTHS_APR_TO_DEC = [
  { ym: "2026-04", payDay: "06", shortRef: "2604" },
  { ym: "2026-05", payDay: "05", shortRef: "2605" },
  { ym: "2026-06", payDay: "04", shortRef: "2606" },
  { ym: "2026-07", payDay: "06", shortRef: "2607" },
  { ym: "2026-08", payDay: "05", shortRef: "2608" },
  { ym: "2026-09", payDay: "04", shortRef: "2609" },
  { ym: "2026-10", payDay: "05", shortRef: "2610" },
  { ym: "2026-11", payDay: "05", shortRef: "2611" },
  { ym: "2026-12", payDay: "03", shortRef: "2612" },
] as const

const DUE_CUTOFF_ISO = "2026-12-04"

async function main() {
  const clearOnly = process.argv.includes("--clear")
  const db = getDb()

  const [allProps, allUnits, allTenancies, allTaxYears, allUsers] =
    await Promise.all([
      db.select().from(properties).orderBy(asc(properties.code)),
      db.select().from(rentalUnits).orderBy(asc(rentalUnits.displayName)),
      db.select().from(tenancies).orderBy(asc(tenancies.startDate)),
      db.select().from(taxYears),
      db.select().from(authUsers).orderBy(asc(authUsers.username)),
    ])

  const activeTaxYear = pickActiveTaxYear(allTaxYears, DUE_CUTOFF_ISO)
  if (!activeTaxYear) {
    throw new Error("No active financial year found in tax_years.")
  }

  const adminUsers = allUsers.filter((u) => u.role === "admin")
  const primaryActor = adminUsers[0] ?? allUsers[0]
  const secondaryActor = adminUsers[1] ?? primaryActor

  // 1. Reset transactional ledger tables & clear legacy spreadsheet debt carry-over
  // Audit Log history (logins, user changes) is intentionally preserved.
  await db.delete(rentPayments)
  await db.delete(operationalEntries)
  await db.delete(complianceRecords)
  await db.update(tenancies).set({ openingBalanceMinorGbp: 0 })

  // Sync weekly_rent_charges occupancy & benchmark rates cleanly with active tenancies
  const activeTenancyByUnit = new Map(
    allTenancies
      .filter((t) => t.status === "active" || t.status === "notice_given")
      .map((t) => [t.unitId, t])
  )

  for (const unit of allUnits) {
    const activeTen = activeTenancyByUnit.get(unit.id)
    if (activeTen) {
      await db
        .update(weeklyRentCharges)
        .set({
          tenancyId: activeTen.id,
          isVoid: false,
          expectedRentMinorGbp: activeTen.weeklyRentMinorGbp,
          legacyVoidCarryMinorGbp: null,
        })
        .where(eq(weeklyRentCharges.unitId, unit.id))
    } else {
      await db
        .update(weeklyRentCharges)
        .set({
          tenancyId: null,
          isVoid: true,
          expectedRentMinorGbp: unit.weeklyRentMinorGbp,
          legacyVoidCarryMinorGbp: null,
        })
        .where(eq(weeklyRentCharges.unitId, unit.id))
    }
  }

  if (clearOnly) {
    console.log(
      `Cleared all income, expenses, tax, notes, compliance, and legacy debt. Preserved ${allProps.length} properties, ${allUnits.length} units, and ${allTenancies.length} tenancies.`
    )
    process.exit(0)
  }

  const chargesForYear = await db
    .select()
    .from(weeklyRentCharges)
    .where(eq(weeklyRentCharges.taxYearId, activeTaxYear.id))

  // 2. Build realistic Monthly Rent Payments across Apr 2026 -> Dec 2026
  const activeTenancies = allTenancies.filter(
    (t) => t.status === "active" || t.status === "notice_given"
  )
  const rentPaymentRows: Array<typeof rentPayments.$inferInsert> = []

  activeTenancies.forEach((ten, idx) => {
    // Monthly rent is paid in advance for the whole month (all weeks in that month)
    const unitCharges = chargesForYear.filter(
      (c) => c.unitId === ten.unitId && !c.isVoid
    )

    const method =
      ten.paymentSource === "housing_benefit"
        ? "housing_benefit"
        : idx % 3 === 0
          ? "standing_order"
          : "bank_transfer"
    const payerType =
      ten.paymentSource === "housing_benefit" ? "benefit_authority" : "tenant"
    const creator =
      idx % 2 === 0
        ? (primaryActor?.username ?? "admin")
        : (secondaryActor?.username ?? "admin")

    for (const m of MONTHS_APR_TO_DEC) {
      // Create realistic small arrears on 3 tenants:
      // - idx 4: missed Nov & Dec (~5 weeks overdue)
      // - idx 11: paid partial Nov (£160 short) & not yet paid Dec
      // - idx 15: paid through Nov, Dec payment still due on reminder strip
      if (idx === 4 && (m.ym === "2026-11" || m.ym === "2026-12")) continue
      if (idx === 11 && m.ym === "2026-12") continue
      if (idx === 15 && m.ym === "2026-12") continue

      const monthDueMinor = unitCharges
        .filter((c) => c.weekCommencing.startsWith(m.ym))
        .reduce((s, c) => s + c.expectedRentMinorGbp, 0)

      if (monthDueMinor <= 0) continue

      const amountMinor =
        idx === 11 && m.ym === "2026-11"
          ? Math.max(10000, monthDueMinor - 16000)
          : monthDueMinor

      const dayNum = Math.min(
        m.ym === "2026-12" ? 3 : 25,
        Number(m.payDay) + (idx % 3)
      )
      const paymentDate = `${m.ym}-${String(dayNum).padStart(2, "0")}`
      const refPrefix =
        method === "housing_benefit"
          ? "UC"
          : method === "standing_order"
            ? "SO"
            : "FPS"

      rentPaymentRows.push({
        id: uid("pay"),
        taxYearId: activeTaxYear.id,
        unitId: ten.unitId,
        tenancyId: ten.id,
        weekCommencing: snapToThursdayWcomm(paymentDate),
        paymentDate,
        amountMinorGbp: amountMinor,
        paymentMethod: method,
        payerType,
        referenceNo: `${refPrefix}-${m.shortRef}-${String(idx + 101)}`,
        notes:
          idx === 11 && m.ym === "2026-11"
            ? "Partial November rent received; balance promised next cycle."
            : `Monthly rent receipt (${m.ym})`,
        createdBy: creator,
        createdAt: `${paymentDate}T10:15:00.000Z`,
      })
    }
  })

  if (rentPaymentRows.length > 0) {
    await db.insert(rentPayments).values(rentPaymentRows)
  }

  // 3. Build Operational Entries: Extra Income + Property Expenses + Tax + Notes
  const opRows: Array<typeof operationalEntries.$inferInsert> = []
  const p = (i: number) => allProps[i % allProps.length]!
  const unitsByProp = (propId: string) =>
    allUnits.filter((u) => u.propertyId === propId)

  // 3a. Ancillary Income (8 entries across Apr - Dec 2026)
  const extraIncomes: Array<{
    propIdx: number
    date: string
    category:
      "service_charge" | "parking_storage" | "deposit_retained" | "other_income"
    title: string
    amountMinor: number
    party: string
    ref: string
    notes: string
  }> = [
    {
      propIdx: 0,
      date: "2026-04-18",
      category: "parking_storage",
      title: "Rear Yard Parking Bay Licence — Q1",
      amountMinor: 18000,
      party: "Private Licensee",
      ref: "PRK-2026-01",
      notes: "Quarterly off-street parking bay permit.",
    },
    {
      propIdx: 2,
      date: "2026-05-14",
      category: "service_charge",
      title: "Commercial Shop Communal Service Charge",
      amountMinor: 24500,
      party: "Ground Floor Shop Tenant",
      ref: "SVC-2026-04",
      notes: "Contribution toward communal lighting and refuse collection.",
    },
    {
      propIdx: 4,
      date: "2026-06-22",
      category: "parking_storage",
      title: "Lock-up Storage Unit Rental",
      amountMinor: 12000,
      party: "Storage Licensee",
      ref: "STR-2026-06",
      notes: "Basement dry storage room monthly fee.",
    },
    {
      propIdx: 5,
      date: "2026-07-19",
      category: "parking_storage",
      title: "Rear Yard Parking Bay Licence — Q2",
      amountMinor: 18000,
      party: "Private Licensee",
      ref: "PRK-2026-02",
      notes: "Quarterly off-street parking bay permit.",
    },
    {
      propIdx: 3,
      date: "2026-08-25",
      category: "deposit_retained",
      title: "Agreed End-of-Tenancy Cleaning Contribution",
      amountMinor: 14500,
      party: "Deposit Protection Scheme (DPS)",
      ref: "DPS-88412",
      notes: "Agreed deduction released toward deep clean.",
    },
    {
      propIdx: 6,
      date: "2026-09-17",
      category: "service_charge",
      title: "Half-Year Communal Maintenance Recharge",
      amountMinor: 21000,
      party: "Leasehold Contribution",
      ref: "SVC-2026-09",
      notes: "Shared hallway & entry intercom upkeep recharge.",
    },
    {
      propIdx: 0,
      date: "2026-10-16",
      category: "parking_storage",
      title: "Rear Yard Parking Bay Licence — Q3",
      amountMinor: 18000,
      party: "Private Licensee",
      ref: "PRK-2026-03",
      notes: "Quarterly off-street parking bay permit.",
    },
    {
      propIdx: 7,
      date: "2026-11-20",
      category: "other_income",
      title: "Replacement Key Fob & Meter Card Reimbursement",
      amountMinor: 6500,
      party: "Tenant Reimbursement",
      ref: "MISC-2026-11",
      notes: "Spare security fob issued and reimbursed.",
    },
  ]

  for (const [i, inc] of extraIncomes.entries()) {
    const prop = p(inc.propIdx)
    const creator =
      i % 2 === 0
        ? (primaryActor?.username ?? "admin")
        : (secondaryActor?.username ?? "admin")
    opRows.push({
      id: uid("op"),
      propertyId: prop.id,
      unitId: null,
      tenancyId: null,
      entryDate: inc.date,
      kind: "income",
      category: inc.category,
      title: inc.title,
      amountMinorGbp: inc.amountMinor,
      paymentMethod: "bank_transfer",
      referenceNo: inc.ref,
      holderOrVendor: inc.party,
      notes: inc.notes,
      createdBy: creator,
      updatedBy: creator,
      createdAt: `${inc.date}T11:00:00.000Z`,
      updatedAt: new Date(`${inc.date}T11:00:00.000Z`),
    })
  }

  // 3b. Realistic Property Expenses across all 8 properties & all 9 months (36 entries)
  const expenseItems: Array<{
    propIdx: number
    date: string
    category:
      | "repairs"
      | "maintenance"
      | "cleaning_gardening"
      | "utilities"
      | "insurance"
      | "compliance"
      | "furnishings"
      | "mortgage_finance"
      | "management_fee"
      | "accounting_admin"
    title: string
    amountMinor: number
    vendor: string
    ref: string
    notes: string
    pickFirstUnit?: boolean
  }> = [
    // April 2026
    {
      propIdx: 0,
      date: "2026-04-09",
      category: "insurance",
      title: "Annual Landlord Buildings Insurance — Block A",
      amountMinor: 64000,
      vendor: "Direct Line Landlord Cover",
      ref: "POL-DL-4401",
      notes: "12-month multi-unit residential buildings insurance.",
    },
    {
      propIdx: 1,
      date: "2026-04-15",
      category: "repairs",
      title: "Boiler Pressure Relief Valve & Inhibitor Service",
      amountMinor: 18500,
      vendor: "NorthWest Heating Ltd",
      ref: "INV-2026-104",
      notes: "Resolved pressure drop and bled radiators.",
      pickFirstUnit: true,
    },
    {
      propIdx: 2,
      date: "2026-04-22",
      category: "cleaning_gardening",
      title: "Communal Stairwell & Entrance Cleaning (Apr)",
      amountMinor: 9500,
      vendor: "Sparkle Property Care",
      ref: "INV-2026-112",
      notes: "Monthly hallway mopping, glass, and bin store tidy.",
    },
    {
      propIdx: 3,
      date: "2026-04-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — April",
      amountMinor: 125000,
      vendor: " Shawbrook Commercial Mortgages",
      ref: "MTG-2604",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // May 2026
    {
      propIdx: 4,
      date: "2026-05-08",
      category: "compliance",
      title: "Annual Gas Safety Certificates (CP12) — 3 Flats",
      amountMinor: 21000,
      vendor: "SafeFlame Gas Engineers",
      ref: "INV-2026-149",
      notes: "Annual CP12 inspection and certificate issue.",
    },
    {
      propIdx: 5,
      date: "2026-05-16",
      category: "utilities",
      title: "Landlord Communal Electricity — Q1",
      amountMinor: 14200,
      vendor: "Octopus Business Energy",
      ref: "OBE-77310",
      notes: "Hallway emergency lighting & entry system electricity.",
    },
    {
      propIdx: 6,
      date: "2026-05-21",
      category: "repairs",
      title: "Kitchen Mixer Tap & Trap Replacement",
      amountMinor: 13500,
      vendor: "Mersey Plumbing Services",
      ref: "INV-2026-163",
      notes: "Replaced leaking monobloc tap and P-trap.",
      pickFirstUnit: true,
    },
    {
      propIdx: 7,
      date: "2026-05-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — May",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2605",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // June 2026
    {
      propIdx: 2,
      date: "2026-06-06",
      category: "maintenance",
      title: "Roof Gutter Clearance & Downpipe Reseal",
      amountMinor: 26000,
      vendor: "Apex Roofing & Maintenance",
      ref: "INV-2026-198",
      notes: "Cleared moss buildup and sealed rear hopper joint.",
    },
    {
      propIdx: 0,
      date: "2026-06-14",
      category: "cleaning_gardening",
      title: "Summer Rear Courtyard & Hedge Maintenance",
      amountMinor: 11000,
      vendor: "GreenLeaf Grounds",
      ref: "INV-2026-205",
      notes: "Weed treatment, hedge trim, and communal bin wash.",
    },
    {
      propIdx: 1,
      date: "2026-06-19",
      category: "management_fee",
      title: "Tenant Referencing & Inventory Check-In",
      amountMinor: 19500,
      vendor: "CityWide Lettings",
      ref: "INV-2026-219",
      notes: "Credit check and photographic schedule of condition.",
    },
    {
      propIdx: 3,
      date: "2026-06-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — June",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2606",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // July 2026
    {
      propIdx: 5,
      date: "2026-07-07",
      category: "furnishings",
      title: "Replacement Freestanding Washer-Dryer",
      amountMinor: 38900,
      vendor: "AO Trade Appliances",
      ref: "AO-992140",
      notes: "Delivered, installed, and recycled old faulty unit.",
      pickFirstUnit: true,
    },
    {
      propIdx: 7,
      date: "2026-07-15",
      category: "compliance",
      title: "5-Year Electrical Safety Certificate (EICR)",
      amountMinor: 24000,
      vendor: "VoltCheck NICEIC Contractors",
      ref: "INV-2026-254",
      notes: "Full consumer unit inspection and satisfactory EICR.",
    },
    {
      propIdx: 4,
      date: "2026-07-22",
      category: "cleaning_gardening",
      title: "Communal Stairwell & Carpet Clean",
      amountMinor: 12500,
      vendor: "Sparkle Property Care",
      ref: "INV-2026-268",
      notes: "Deep carpet extraction in shared corridor.",
    },
    {
      propIdx: 6,
      date: "2026-07-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — July",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2607",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // August 2026
    {
      propIdx: 3,
      date: "2026-08-05",
      category: "insurance",
      title: "Commercial & Residential Block Insurance — Block B",
      amountMinor: 68500,
      vendor: "Aviva Property Owners",
      ref: "POL-AV-8820",
      notes: "Annual buildings & property owner liability cover.",
    },
    {
      propIdx: 1,
      date: "2026-08-13",
      category: "repairs",
      title: "UPVC Window Hinge & Draught Seal Repair",
      amountMinor: 14500,
      vendor: "ClearView Glazing",
      ref: "INV-2026-301",
      notes: "Replaced friction stays on bedroom casement window.",
      pickFirstUnit: true,
    },
    {
      propIdx: 2,
      date: "2026-08-20",
      category: "utilities",
      title: "Landlord Communal Electricity & Water — Q2",
      amountMinor: 15800,
      vendor: "Octopus Business Energy",
      ref: "OBE-84109",
      notes: "Quarterly communal corridor supply.",
    },
    {
      propIdx: 0,
      date: "2026-08-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — August",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2608",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // September 2026
    {
      propIdx: 6,
      date: "2026-09-08",
      category: "maintenance",
      title: "Fire Alarm & Emergency Light 6-Month Test",
      amountMinor: 22500,
      vendor: "Shield Fire & Security",
      ref: "INV-2026-339",
      notes: "BS 5839 panel check and logbook sign-off.",
    },
    {
      propIdx: 4,
      date: "2026-09-16",
      category: "accounting_admin",
      title: "Half-Year Bookkeeping & VAT Reconciliation",
      amountMinor: 35000,
      vendor: " Sterling Chartered Accountants",
      ref: "SCA-2026-09",
      notes: "Interim management accounts and tax schedule review.",
    },
    {
      propIdx: 7,
      date: "2026-09-23",
      category: "repairs",
      title: "Front Communal Door Closer & Euro Cylinder",
      amountMinor: 16000,
      vendor: "SecureLock Locksmiths",
      ref: "INV-2026-352",
      notes: "Adjusted hydraulic overhead closer and cut 4 tenant keys.",
    },
    {
      propIdx: 5,
      date: "2026-09-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — September",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2609",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // October 2026
    {
      propIdx: 0,
      date: "2026-10-07",
      category: "maintenance",
      title: "Autumn Heating System Service & Bleed Check",
      amountMinor: 27500,
      vendor: "NorthWest Heating Ltd",
      ref: "INV-2026-388",
      notes: "Pre-winter boiler service across flats.",
    },
    {
      propIdx: 2,
      date: "2026-10-14",
      category: "repairs",
      title: "Bathroom Extractor Fan Replacement (Humidistat)",
      amountMinor: 12800,
      vendor: "VoltCheck NICEIC Contractors",
      ref: "INV-2026-402",
      notes: "Installed silent timer/humidistat fan to prevent condensation.",
      pickFirstUnit: true,
    },
    {
      propIdx: 5,
      date: "2026-10-21",
      category: "cleaning_gardening",
      title: "Autumn Leaf Clearance & Communal Hallway Clean",
      amountMinor: 11500,
      vendor: "Sparkle Property Care",
      ref: "INV-2026-415",
      notes: "Cleared rear yard gullies and cleaned common areas.",
    },
    {
      propIdx: 1,
      date: "2026-10-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — October",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2610",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // November 2026
    {
      propIdx: 3,
      date: "2026-11-06",
      category: "repairs",
      title: "Storm Ridge Tile Re-bedding & Flashing Check",
      amountMinor: 29000,
      vendor: "Apex Roofing & Maintenance",
      ref: "INV-2026-447",
      notes: "Secured 2 loose ridge tiles after November high winds.",
    },
    {
      propIdx: 6,
      date: "2026-11-14",
      category: "utilities",
      title: "Landlord Communal Electricity — Q3",
      amountMinor: 16900,
      vendor: "Octopus Business Energy",
      ref: "OBE-91504",
      notes: "Winter communal hallway lighting electricity.",
    },
    {
      propIdx: 7,
      date: "2026-11-20",
      category: "management_fee",
      title: "Quarterly Portfolio Inspection & Rent Roll Admin",
      amountMinor: 22000,
      vendor: "CityWide Lettings",
      ref: "INV-2026-466",
      notes: "Routine periodic inspections across occupied flats.",
    },
    {
      propIdx: 4,
      date: "2026-11-28",
      category: "mortgage_finance",
      title: "Portfolio Facility Interest — November",
      amountMinor: 125000,
      vendor: "Shawbrook Commercial Mortgages",
      ref: "MTG-2611",
      notes: "Monthly buy-to-let interest-only payment.",
    },

    // Early December 2026 (up to 2026-12-04)
    {
      propIdx: 1,
      date: "2026-12-01",
      category: "cleaning_gardening",
      title: "Communal Stairwell & Entrance Cleaning (Dec)",
      amountMinor: 9500,
      vendor: "Sparkle Property Care",
      ref: "INV-2026-490",
      notes: "Monthly communal cleaning across entrance & stairs.",
    },
    {
      propIdx: 5,
      date: "2026-12-02",
      category: "repairs",
      title: "Thermostatic Radiator Valve (TRV) Replacement",
      amountMinor: 11000,
      vendor: "NorthWest Heating Ltd",
      ref: "INV-2026-494",
      notes: "Fitted new Drayton TRV head and balanced lounge radiator.",
      pickFirstUnit: true,
    },
  ]

  for (const [i, exp] of expenseItems.entries()) {
    const prop = p(exp.propIdx)
    const propUnits = unitsByProp(prop.id)
    const unit = exp.pickFirstUnit ? propUnits[0] : undefined
    const creator =
      i % 3 === 0
        ? (secondaryActor?.username ?? "admin")
        : (primaryActor?.username ?? "admin")

    opRows.push({
      id: uid("op"),
      propertyId: prop.id,
      unitId: unit?.id ?? null,
      tenancyId: null,
      entryDate: exp.date,
      kind: "expense",
      category: exp.category,
      title: exp.title.trim(),
      amountMinorGbp: exp.amountMinor,
      paymentMethod: "bank_transfer",
      referenceNo: exp.ref,
      holderOrVendor: exp.vendor.trim(),
      notes: exp.notes,
      createdBy: creator,
      updatedBy: creator,
      createdAt: `${exp.date}T14:20:00.000Z`,
      updatedAt: new Date(`${exp.date}T14:20:00.000Z`),
    })
  }

  // 3c. Tax Entries (6 entries across Apr - Dec 2026)
  const taxItems: Array<{
    propIdx: number
    date: string
    category: "corporation_tax" | "income_tax" | "vat" | "council_tax"
    title: string
    amountMinor: number
    authority: string
    ref: string
    notes: string
  }> = [
    {
      propIdx: 2,
      date: "2026-05-19",
      category: "vat",
      title: "Commercial Unit Value Added Tax (VAT) — Q1",
      amountMinor: 31000,
      authority: "HM Revenue & Customs (HMRC)",
      ref: "HMRC-VAT-26Q1",
      notes: "Quarterly commercial unit VAT return settlement.",
    },
    {
      propIdx: 1,
      date: "2026-06-15",
      category: "council_tax",
      title: "Vacant Flat Council Tax — Empty Period Charge",
      amountMinor: 16500,
      authority: "Local Borough Council",
      ref: "CTAX-2026-61",
      notes: "Council tax liability during vacant turnaround period.",
    },
    {
      propIdx: 0,
      date: "2026-07-29",
      category: "income_tax",
      title: "Mid-Year Tax Payment on Account",
      amountMinor: 85000,
      authority: "HM Revenue & Customs (HMRC)",
      ref: "HMRC-POA-2607",
      notes: "July balancing / payment on account remittance.",
    },
    {
      propIdx: 3,
      date: "2026-08-19",
      category: "vat",
      title: "Commercial Unit Value Added Tax (VAT) — Q2",
      amountMinor: 32500,
      authority: "HM Revenue & Customs (HMRC)",
      ref: "HMRC-VAT-26Q2",
      notes: "Quarterly commercial unit VAT return settlement.",
    },
    {
      propIdx: 6,
      date: "2026-10-15",
      category: "council_tax",
      title: "Vacant Unit Council Tax — Autumn Billing",
      amountMinor: 16500,
      authority: "Local Borough Council",
      ref: "CTAX-2026-10",
      notes: "Vacant unit council tax while marketing for new tenant.",
    },
    {
      propIdx: 4,
      date: "2026-11-24",
      category: "corporation_tax",
      title: "Corporation Tax Instalment — 21 Century Co., Ltd",
      amountMinor: 115000,
      authority: "HM Revenue & Customs (HMRC)",
      ref: "HMRC-CT-2611",
      notes: "Company corporation tax provision payment.",
    },
  ]

  for (const txItem of taxItems) {
    const prop = p(txItem.propIdx)
    const creator = primaryActor?.username ?? "admin"
    opRows.push({
      id: uid("op"),
      propertyId: prop.id,
      unitId: null,
      tenancyId: null,
      entryDate: txItem.date,
      kind: "tax",
      category: txItem.category,
      title: txItem.title,
      amountMinorGbp: txItem.amountMinor,
      paymentMethod: "bank_transfer",
      referenceNo: txItem.ref,
      holderOrVendor: txItem.authority,
      notes: txItem.notes,
      createdBy: creator,
      updatedBy: creator,
      createdAt: `${txItem.date}T15:30:00.000Z`,
      updatedAt: new Date(`${txItem.date}T15:30:00.000Z`),
    })
  }

  // 3d. Property Handover & Inspection Notes (8 notes — 1 per property)
  const noteTemplates = [
    "Routine quarterly building walk-through completed; smoke alarms tested and hallways clear.",
    "Meter readings photographed for communal electric and vacant flat supply.",
    "Shopfront shutter lubricated and fire exit signage verified clear.",
    "Rear courtyard drainage gullies inspected after heavy rain — flowing cleanly.",
    "Updated tenant emergency contact numbers confirmed on file.",
    "Checked loft insulation and pipe lagging ahead of winter frost season.",
    "Intercom handset audio tested across all flats; all units responding.",
    "Stopcock locations labelled clearly inside ground-floor service cupboard.",
  ]

  allProps.forEach((prop, idx) => {
    const monthStr = String(4 + idx).padStart(2, "0")
    const entryDate = `2026-${monthStr}-12`
    const creator = primaryActor?.username ?? "admin"
    opRows.push({
      id: uid("op"),
      propertyId: prop.id,
      unitId: null,
      tenancyId: null,
      entryDate,
      kind: "note",
      category: "handover_note",
      title: `Property Inspection Note — ${prop.name}`,
      amountMinorGbp: 0,
      paymentMethod: "bank_transfer",
      referenceNo: `INSP-26-${idx + 1}`,
      holderOrVendor: "Property Manager",
      notes: noteTemplates[idx % noteTemplates.length]!,
      createdBy: creator,
      updatedBy: creator,
      createdAt: `${entryDate}T09:45:00.000Z`,
      updatedAt: new Date(`${entryDate}T09:45:00.000Z`),
    })
  })

  if (opRows.length > 0) {
    await db.insert(operationalEntries).values(opRows)
  }

  // 4. Compliance & Safety Certificates (16 records — 2 per property, 2 expiring soon)
  const certRows: Array<typeof complianceRecords.$inferInsert> = []
  allProps.forEach((prop, idx) => {
    const creator = primaryActor?.username ?? "admin"
    const expiringSoonGas = idx === 1
    const expiringSoonEicr = idx === 5

    certRows.push({
      id: uid("comp"),
      propertyId: prop.id,
      unitId: null,
      certType: "gas_safety",
      title: `Gas Safety Certificate (CP12) — ${prop.name}`,
      providerName: "SafeFlame Gas Engineers",
      referenceNumber: `CP12-2026-${100 + idx}`,
      issueDate: expiringSoonGas ? "2025-12-28" : "2026-05-08",
      expiryDate: expiringSoonGas ? "2026-12-28" : "2027-05-08",
      actionRequired: expiringSoonGas,
      costMinorGbp: 7500,
      notes: expiringSoonGas
        ? "Annual renewal due late December — engineer booking scheduled."
        : "All gas appliances tested and certified safe.",
      createdBy: creator,
      updatedBy: creator,
      updatedAt: new Date("2026-05-08T12:00:00.000Z"),
    })

    certRows.push({
      id: uid("comp"),
      propertyId: prop.id,
      unitId: null,
      certType: idx % 2 === 0 ? "eicr" : "epc",
      title:
        idx % 2 === 0
          ? `Electrical Safety Certificate (EICR) — ${prop.name}`
          : `Energy Performance Certificate (EPC) — ${prop.name}`,
      providerName:
        idx % 2 === 0
          ? "VoltCheck NICEIC Contractors"
          : "Accredited Domestic Energy Assessors",
      referenceNumber:
        idx % 2 === 0 ? `EICR-2026-${200 + idx}` : `EPC-2026-${300 + idx}`,
      issueDate: expiringSoonEicr ? "2022-01-09" : "2025-07-15",
      expiryDate: expiringSoonEicr
        ? "2027-01-09"
        : idx % 2 === 0
          ? "2030-07-15"
          : "2034-07-15",
      actionRequired: expiringSoonEicr,
      costMinorGbp: idx % 2 === 0 ? 18000 : 6500,
      notes: expiringSoonEicr
        ? "5-year EICR renewal due January 2027."
        : "Valid certificate filed on register.",
      createdBy: creator,
      updatedBy: creator,
      updatedAt: new Date("2026-07-15T12:00:00.000Z"),
    })
  })

  if (certRows.length > 0) {
    await db.insert(complianceRecords).values(certRows)
  }

  // 5. Record clean Audit Log entry
  if (primaryActor) {
    await db.insert(auditLogs).values({
      id: uid("aud"),
      actorUserId: primaryActor.id,
      actorUsername: primaryActor.username,
      actorRole: primaryActor.role,
      action: "create",
      entityType: "operational_entry",
      entityId: activeTaxYear.id,
      entityLabel: `${activeTaxYear.label} Financial Ledger`,
      summary: `Reset ledger and populated fresh Apr–Dec 2026 dataset (${rentPaymentRows.length} rent receipts, ${extraIncomes.length} extra incomes, ${expenseItems.length} expenses, ${taxItems.length} tax payments, ${allProps.length} notes, ${certRows.length} certificates).`,
      metadata: {
        rentPayments: rentPaymentRows.length,
        extraIncomes: extraIncomes.length,
        expenses: expenseItems.length,
        taxes: taxItems.length,
        notes: allProps.length,
        complianceCertificates: certRows.length,
      },
    })
  }

  console.log("Successfully reset & seeded fresh dataset:")
  console.log({
    preservedProperties: allProps.length,
    preservedUnits: allUnits.length,
    preservedTenancies: allTenancies.length,
    insertedRentPayments: rentPaymentRows.length,
    insertedExtraIncomes: extraIncomes.length,
    insertedExpenses: expenseItems.length,
    insertedTaxes: taxItems.length,
    insertedNotes: allProps.length,
    insertedCertificates: certRows.length,
  })
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
